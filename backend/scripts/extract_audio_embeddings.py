"""Извлечение аудио-эмбеддингов треков для Этапа 4 (CLAP / MERT + акустический профиль).

Режимы работы:
1. ``--backend clap`` / ``--backend mert`` — прогоняет локальные аудиофайлы каталога
   через открытую аудио-модель (``laion/clap-htsat-unfused`` или ``m-a-p/MERT-v1-95M``),
   сжимает до 16-мерного L2-нормированного вектора через PCA и сохраняет в
   ``models/audio_embeddings.npz``.
2. ``--backend acoustic`` (по умолчанию, работает без GPU и без скачивания аудио) —
   строит 16-мерный L2-нормированный аудио-вектор из ``Track.acoustic_features``
   (tempo, loudness, dynamics, brightness, bass, zero_crossing, pulse_clarity, bpm,
   dbfs, peak, duration, bitrate + взаимодействия) для всего каталога.

Обе ветки дают единый контракт ``audio_embeddings.npz`` (``item_keys``, ``audio_embs (N, 16)``),
который подаётся на вход ``ItemTower`` (Этап 4) и используется для расчёта косинусной
близости звучания трека к последним лайкам пользователя (``audio_sim``).
"""
from __future__ import annotations

import argparse
import csv
import json
import logging
import math
from pathlib import Path
import sys
from typing import Any, Mapping, Optional

import numpy as np

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.rec_features import canonical_item_key

logger = logging.getLogger("extract_audio_embeddings")

AUDIO_EMB_DIM = 16
_ACOUSTIC_KEYS = (
    "tempo",
    "loudness",
    "dynamics",
    "brightness",
    "bass",
    "zero_crossing",
    "pulse_clarity",
)


def acoustic_features_to_vec16(
    acoustic_features: Optional[Mapping[str, Any] | str],
    duration: float = 0.0,
) -> np.ndarray:
    """Преобразует ``Track.acoustic_features`` в 16-мерный L2-нормированный аудио-вектор."""
    if isinstance(acoustic_features, str):
        raw = acoustic_features.strip()
        if not raw or raw == "null":
            return np.zeros(AUDIO_EMB_DIM, dtype=np.float32)
        try:
            acoustic_features = json.loads(raw)
        except (TypeError, ValueError):
            return np.zeros(AUDIO_EMB_DIM, dtype=np.float32)

    if not isinstance(acoustic_features, Mapping):
        return np.zeros(AUDIO_EMB_DIM, dtype=np.float32)

    vec_dict = acoustic_features.get("vector")
    if not isinstance(vec_dict, Mapping):
        return np.zeros(AUDIO_EMB_DIM, dtype=np.float32)

    sig = acoustic_features.get("signal")
    sig = sig if isinstance(sig, Mapping) else {}
    med = acoustic_features.get("media")
    med = med if isinstance(med, Mapping) else {}

    base = [float(vec_dict.get(k) or 0.0) for k in _ACOUSTIC_KEYS]  # 7 features
    tempo, loudness, dynamics, brightness, bass, zcr, pulse = base

    bpm_norm = min(2.0, max(0.0, float(sig.get("bpm") or 0.0)) / 120.0)
    dbfs_norm = min(1.0, max(0.0, (float(sig.get("dbfs") or -14.0) + 40.0) / 40.0))
    peak = min(1.0, max(0.0, float(sig.get("peak") or 0.0)))
    dur_val = float(med.get("duration") or duration or 0.0)
    dur_norm = min(1.0, math.log1p(max(0.0, dur_val)) / math.log1p(600.0))
    bitrate_norm = min(1.0, max(0.0, float(med.get("bitrate") or 128000.0)) / 320000.0)

    # Акустические взаимодействия (энергия, тембральный баланс, ритмичность, плотность)
    energy = loudness * (0.5 + 0.5 * tempo)
    timbre_balance = brightness - bass
    rhythm_drive = pulse * tempo
    dynamic_punch = dynamics * (1.0 - abs(dbfs_norm - 0.7))

    raw_vec = np.array(
        [
            *base,
            bpm_norm,
            dbfs_norm,
            peak,
            dur_norm,
            bitrate_norm,
            energy,
            timbre_balance,
            rhythm_drive,
            dynamic_punch,
        ],
        dtype=np.float32,
    )
    norm = float(np.linalg.norm(raw_vec))
    if norm > 1e-6:
        raw_vec /= norm
    return raw_vec


def extract_from_exports(exports_dir: Path, out_npz: Path) -> dict[str, int]:
    """Строит ``models/audio_embeddings.npz`` по ``exports/tracks.csv``."""
    item_keys: list[str] = []
    vectors: list[np.ndarray] = []
    with_audio = 0

    with (exports_dir / "tracks.csv").open(encoding="utf-8") as f:
        for row in csv.DictReader(f):
            ikey = canonical_item_key(
                track_id=(row.get("id") or "").strip() or None,
                source=(row.get("source") or "").strip() or None,
                external_id=(row.get("external_id") or "").strip() or None,
                artist=row.get("artist"),
                title=row.get("title"),
            )
            if ikey == "unknown":
                continue
            vec = acoustic_features_to_vec16(
                row.get("acoustic_features"),
                duration=float(row.get("duration") or 0.0),
            )
            if float(np.linalg.norm(vec)) > 0.0:
                with_audio += 1
                item_keys.append(ikey)
                vectors.append(vec)

    out_npz.parent.mkdir(parents=True, exist_ok=True)
    if vectors:
        mat = np.vstack(vectors).astype(np.float32)
    else:
        mat = np.zeros((0, AUDIO_EMB_DIM), dtype=np.float32)
    np.savez_compressed(
        str(out_npz),
        item_keys=np.array(item_keys, dtype=object),
        audio_embs=mat,
    )
    return {"total_saved": len(item_keys), "with_audio": with_audio}


def extract_clap_files(audio_dir: Path, out_npz: Path, model_name: str = "laion/clap-htsat-unfused") -> dict[str, int]:
    """Прогоняет локальные аудиофайлы через открытую модель CLAP (transformers + librosa)."""
    import librosa
    import torch
    from transformers import ClapModel, ClapProcessor

    processor = ClapProcessor.from_pretrained(model_name)
    model = ClapModel.from_pretrained(model_name)
    model.eval()

    keys: list[str] = []
    raw_embs: list[np.ndarray] = []
    for path in sorted(audio_dir.rglob("*")):
        if path.suffix.lower() not in {".mp3", ".m4a", ".aac", ".flac", ".ogg", ".wav", ".opus"}:
            continue
        try:
            wav, _ = librosa.load(str(path), sr=48000, mono=True, duration=30.0)
            inputs = processor(audios=wav, sampling_rate=48000, return_tensors="pt")
            with torch.no_grad():
                emb = model.get_audio_features(**inputs)[0].cpu().numpy().astype(np.float32)
            norm = float(np.linalg.norm(emb))
            if norm > 1e-6:
                emb /= norm
            keys.append(f"local:{path.stem}")
            raw_embs.append(emb)
        except Exception:  # noqa: BLE001
            logger.warning("CLAP failed on %s", path, exc_info=True)

    if not raw_embs:
        np.savez_compressed(
            str(out_npz),
            item_keys=np.array([], dtype=object),
            audio_embs=np.zeros((0, AUDIO_EMB_DIM), dtype=np.float32),
        )
        return {"total_saved": 0, "with_audio": 0}

    mat = np.vstack(raw_embs)
    # Сжатие 512 -> 16 через SVD/PCA для компактного входа в ItemTower
    centered = mat - mat.mean(axis=0, keepdims=True)
    _, _, vt = np.linalg.svd(centered, full_matrices=False)
    proj = centered @ vt[:AUDIO_EMB_DIM].T
    norms = np.linalg.norm(proj, axis=1, keepdims=True)
    proj = np.divide(proj, np.maximum(norms, 1e-6)).astype(np.float32)

    out_npz.parent.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(
        str(out_npz),
        item_keys=np.array(keys, dtype=object),
        audio_embs=proj,
    )
    return {"total_saved": len(keys), "with_audio": len(keys)}


def extract_from_db(out_npz: Path) -> dict[str, int]:
    """Строит ``models/audio_embeddings.npz`` напрямую из Postgres (без CSV-экспорта)."""
    from app.database import SessionLocal
    from app.models import Track

    item_keys: list[str] = []
    vectors: list[np.ndarray] = []
    with_audio = 0

    with SessionLocal() as db:
        rows = db.query(
            Track.id,
            Track.source,
            Track.external_id,
            Track.artist,
            Track.title,
            Track.duration,
            Track.acoustic_features,
        ).filter(Track.acoustic_features.isnot(None)).all()

    for tid, src, ext, artist, title, dur, af in rows:
        ikey = canonical_item_key(
            track_id=str(tid) if tid else None,
            source=src,
            external_id=ext,
            artist=artist,
            title=title,
        )
        if ikey == "unknown":
            continue
        vec = acoustic_features_to_vec16(af, duration=float(dur or 0.0))
        if float(np.linalg.norm(vec)) > 0.0:
            with_audio += 1
            item_keys.append(ikey)
            vectors.append(vec)

    out_npz.parent.mkdir(parents=True, exist_ok=True)
    mat = np.vstack(vectors).astype(np.float32) if vectors else np.zeros((0, AUDIO_EMB_DIM), dtype=np.float32)
    np.savez_compressed(str(out_npz), item_keys=np.array(item_keys, dtype=object), audio_embs=mat)
    return {"total_saved": len(item_keys), "with_audio": with_audio}


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract audio embeddings for Stage 4 ItemTower")
    parser.add_argument("--backend", choices=("acoustic", "clap", "db"), default="acoustic")
    parser.add_argument("--exports-dir", type=Path, default=BACKEND_DIR.parent.parent / "exports")
    parser.add_argument("--audio-dir", type=Path, default=BACKEND_DIR / "music_files")
    parser.add_argument("--out", type=Path, default=BACKEND_DIR / "models" / "audio_embeddings.npz")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    if args.backend == "clap":
        stats = extract_clap_files(args.audio_dir, args.out)
    elif args.backend == "db":
        stats = extract_from_db(args.out)
    else:
        stats = extract_from_exports(args.exports_dir, args.out)
    print(f"Audio embeddings saved to {args.out}: {stats}")


if __name__ == "__main__":
    main()
