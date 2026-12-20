"""Онлайн-отчёт по A/B-тесту рекомендательной системы v2 (treatment vs control).

Запуск в контейнере бэкенда:
    python -m scripts.ab_report --days 7
"""
from __future__ import annotations

import argparse
from sqlalchemy import text
from app.database import SessionLocal


def main() -> None:
    parser = argparse.ArgumentParser(description="Online A/B report for rec_v2")
    parser.add_argument("--days", type=int, default=7, help="Lookback window in days")
    args = parser.parse_args()

    sql = text(
        """
        WITH imp AS (
            SELECT
                ri.id,
                ri.user_id,
                ri.request_id,
                coalesce(ri.track_id::text, ri.source || ':' || ri.external_id) AS item_key,
                ri.shown_at,
                coalesce(ri.features->>'rec_v2_bucket', ri.features->>'rec_v2_mode', 'legacy') AS bucket,
                split_part(coalesce(ri.features->>'track_key', ''), '|', 1) AS artist_key,
                (coalesce(ri.features->>'novel', 'false') = 'true') AS is_novel,
                o.target AS outcome_target
            FROM recommendation_impressions ri
            LEFT JOIN recommendation_impression_outcomes o ON o.impression_id = ri.id
            WHERE ri.shown_at >= now() - make_interval(days => :days)
        ),
        ev AS (
            SELECT
                re.user_id,
                re.request_id,
                coalesce(re.track_id::text, re.source || ':' || re.external_id) AS item_key,
                bool_or(re.event_type IN ('play', 'listen', 'skip', 'dislike', 'like')) AS has_event,
                bool_or(re.event_type = 'listen' AND coalesce(re.value, 0) >= 0.7) AS is_complete,
                bool_or(re.event_type IN ('skip', 'dislike')) AS is_skip,
                bool_or(re.event_type = 'skip' AND coalesce(re.value, 0) < 0.15) AS is_fast_skip,
                bool_or(re.event_type = 'like') AS is_like
            FROM recommendation_events re
            WHERE re.occurred_at >= now() - make_interval(days => :days)
              AND re.request_id IS NOT NULL
            GROUP BY 1, 2, 3
        )
        SELECT
            imp.bucket,
            count(DISTINCT imp.user_id) AS users,
            count(*) AS impressions,
            count(*) FILTER (WHERE ev.has_event) AS interacted,
            round(100.0 * count(*) FILTER (WHERE ev.is_complete) / NULLIF(count(*) FILTER (WHERE ev.has_event), 0), 2) AS complete_pct,
            round(100.0 * count(*) FILTER (WHERE ev.is_skip) / NULLIF(count(*) FILTER (WHERE ev.has_event), 0), 2) AS skip_pct,
            round(100.0 * count(*) FILTER (WHERE ev.is_fast_skip) / NULLIF(count(*) FILTER (WHERE ev.has_event), 0), 2) AS fast_skip_pct,
            round(100.0 * count(*) FILTER (WHERE ev.is_like) / NULLIF(count(*) FILTER (WHERE ev.has_event), 0), 2) AS like_pct,
            round(100.0 * count(*) FILTER (WHERE imp.is_novel) / NULLIF(count(*), 0), 2) AS novel_pct,
            count(DISTINCT imp.artist_key) AS uniq_artists
        FROM imp
        LEFT JOIN ev
          ON ev.user_id = imp.user_id
         AND ev.request_id = imp.request_id
         AND ev.item_key = imp.item_key
        GROUP BY imp.bucket
        ORDER BY imp.bucket;
        """
    )

    with SessionLocal() as db:
        rows = db.execute(sql, {"days": max(1, int(args.days))}).all()

    print(f"=== THUNDER (THUN thun-v3 + DER der-v1) A/B REPORT (last {args.days} days) ===")
    header = (
        f"{'bucket':14} {'users':>5} {'impr':>7} {'inter':>6} "
        f"{'compl%':>7} {'skip%':>7} {'fskip%':>7} {'like%':>7} {'novel%':>7} {'artists':>7}"
    )
    print(header)
    print("-" * len(header))
    for r in rows:
        print(
            f"{str(r.bucket):14} {int(r.users or 0):5d} {int(r.impressions or 0):7d} "
            f"{int(r.interacted or 0):6d} {str(r.complete_pct or '-'):>7} "
            f"{str(r.skip_pct or '-'):>7} {str(r.fast_skip_pct or '-'):>7} "
            f"{str(r.like_pct or '-'):>7} {str(r.novel_pct or '-'):>7} {int(r.uniq_artists or 0):7d}"
        )


if __name__ == "__main__":
    main()
