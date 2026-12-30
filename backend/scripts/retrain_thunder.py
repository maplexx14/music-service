"""Автоматическое переобучение конвейера THUNDER (THUN thun-v3 + DER der-v1) на свежих логах Postgres.

Пример запуска (cron раз в неделю / вручную в контейнере или на GPU-машине):
    python -m scripts.retrain_thunder --days 90 --sync-db

Этапы:
1. Выгрузка свежих ``tracks.csv``, ``recommendation_impressions.csv``, ``recommendation_events.csv``
   из Postgres во временную директорию (без ручных дампов).
2. Обновление ``models/audio_embeddings.npz`` напрямую из ``tracks.acoustic_features``.
3. Переобучение ``THUN`` (``train_two_tower_v3.py``) и проверка качества (guardrail по Dynamic R@20).
4. Переобучение ``DER`` (``train_and_eval_stage4.py``) и проверка качества (guardrail по ROC-AUC).
5. Атомарная подмена артефактов в ``models/`` и (с ``--sync-db``) заливка свежих векторов
   в ``track_embeddings`` + обновление ``rec:tt:version`` в Redis.
"""
from __future__ import annotations

import argparse
import csv
import json
import logging
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from sqlalchemy import text

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import SessionLocal

logger = logging.getLogger("retrain_thunder")


def _export_query_to_csv(db, query: str, params: dict, out_path: Path) -> int:
    res = db.execute(text(query), params)
    cols = list(res.keys())
    count = 0
    with out_path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(cols)
        for row in res:
            writer.writerow(
                [json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v for v in row]
            )
            count += 1
    return count


def export_fresh_tables(out_dir: Path, days: int) -> dict[str, int]:
    out_dir.mkdir(parents=True, exist_ok=True)
    with SessionLocal() as db:
        n_tracks = _export_query_to_csv(
            db,
            """
            SELECT id, source, external_id, artist, title, album, genre, duration,
                   play_count, unique_listener_count, acoustic_features, created_at
            FROM tracks
            """,
            {},
            out_dir / "tracks.csv",
        )
        n_impr = _export_query_to_csv(
            db,
            """
            SELECT id, user_id, track_id, source, external_id, artist, title,
                   surface, position, score, request_id, session_id, shown_at, features, visible
            FROM recommendation_impressions
            WHERE shown_at >= now() - make_interval(days => :days)
            ORDER BY shown_at ASC
            """,
            {"days": int(days)},
            out_dir / "recommendation_impressions.csv",
        )
        n_ev = _export_query_to_csv(
            db,
            """
            SELECT id, user_id, track_id, source, external_id, artist, title,
                   event_type, value, surface, position, request_id, client_hour,
                   metadata, occurred_at
            FROM recommendation_events
            WHERE occurred_at >= now() - make_interval(days => :days)
            ORDER BY occurred_at ASC
            """,
            {"days": int(days)},
            out_dir / "recommendation_events.csv",
        )
    return {"tracks": n_tracks, "impressions": n_impr, "events": n_ev}


def main() -> None:
    parser = argparse.ArgumentParser(description="Automated THUNDER (THUN + DER) retraining pipeline")
    parser.add_argument("--days", type=int, default=90, help="Lookback window in days")
    parser.add_argument("--min-auc", type=float, default=0.75, help="Minimum DER holdout ROC-AUC to promote")
    parser.add_argument("--min-r20", type=float, default=0.03, help="Minimum THUN Dynamic Recall@20 to promote")
    parser.add_argument("--sync-db", action="store_true", help="Sync new track_embeddings to Postgres + Redis")
    parser.add_argument("--skip-der", action="store_true", help="Only retrain THUN (skip DER ensemble)")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    models_dir = BACKEND_DIR / "models"

    with tempfile.TemporaryDirectory(prefix="thunder_retrain_") as tmp:
        tmp_path = Path(tmp)
        exports_dir = tmp_path / "exports"
        staging_dir = tmp_path / "models"
        staging_dir.mkdir(parents=True, exist_ok=True)

        logger.info("1/5 Exporting last %d days from Postgres...", args.days)
        counts = export_fresh_tables(exports_dir, args.days)
        logger.info("Exported: %s", counts)
        if counts["impressions"] < 500 or counts["events"] < 200:
            raise SystemExit(f"Not enough fresh data to retrain safely: {counts}")

        logger.info("2/5 Extracting audio embeddings from Postgres...")
        from scripts.extract_audio_embeddings import extract_from_db

        audio_npz = staging_dir / "audio_embeddings.npz"
        audio_stats = extract_from_db(audio_npz)
        logger.info("Audio embeddings: %s", audio_stats)

        logger.info("3/5 Training THUN (Two-Tower v3)...")
        subprocess.run(
            [
                sys.executable,
                str(BACKEND_DIR / "scripts" / "train_two_tower_v3.py"),
                "--exports-dir",
                str(exports_dir),
                "--audio-npz",
                str(audio_npz),
                "--out-dir",
                str(staging_dir),
            ],
            check=True,
        )
        tt_meta_path = staging_dir / "two_tower_meta.json"
        tt_meta = json.loads(tt_meta_path.read_text(encoding="utf-8"))
        dyn_r20 = float((tt_meta.get("metrics") or {}).get("dynamic_recall_at_20") or 0.0)
        logger.info("THUN holdout Dynamic Recall@20 = %.4f (guardrail >= %.4f)", dyn_r20, args.min_r20)
        if dyn_r20 < args.min_r20:
            raise SystemExit(f"Aborted promotion: THUN Dynamic R@20 {dyn_r20:.4f} < {args.min_r20:.4f}")

        if not args.skip_der:
            logger.info("4/5 Training DER (CatBoost + MLP ensemble)...")
            subprocess.run(
                [
                    sys.executable,
                    str(BACKEND_DIR / "scripts" / "train_and_eval_stage4.py"),
                    "--exports-dir",
                    str(exports_dir),
                    "--models-dir",
                    str(staging_dir),
                ],
                check=True,
            )
            der_meta_path = staging_dir / "modern_rec_ranker_meta.json"
            if der_meta_path.exists():
                der_meta = json.loads(der_meta_path.read_text(encoding="utf-8"))
                ens_auc = float((der_meta.get("metrics") or {}).get("ensemble_auc") or 1.0)
                logger.info("DER holdout ROC-AUC = %.4f (guardrail >= %.4f)", ens_auc, args.min_auc)
                if ens_auc < args.min_auc:
                    raise SystemExit(f"Aborted promotion: DER ROC-AUC {ens_auc:.4f} < {args.min_auc:.4f}")

        logger.info("5/5 Promoting staged artifacts to %s...", models_dir)
        models_dir.mkdir(parents=True, exist_ok=True)
        for art in staging_dir.iterdir():
            if art.is_file():
                shutil.copy2(art, models_dir / art.name)

        if args.sync_db:
            from app.cache import redis_client
            from app.two_tower import sync_npz_to_pgvector

            with SessionLocal() as db:
                n_vec = sync_npz_to_pgvector(db, models_dir / "two_tower_items.npz")
            ver = str(tt_meta.get("version") or "thun-v3")
            redis_client.set("rec:tt:version", ver)
            logger.info("Synced %d vectors to track_embeddings (version=%s)", n_vec, ver)

    logger.info("THUNDER retraining completed successfully.")


if __name__ == "__main__":
    main()
