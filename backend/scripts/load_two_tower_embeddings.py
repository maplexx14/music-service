"""Заливка векторов всего каталога из models/two_tower_items.npz в pgvector (track_embeddings).

Запуск:
    python -m scripts.load_two_tower_embeddings [--npz models/two_tower_items.npz] [--batch-size 1000]
"""
from __future__ import annotations

import argparse
import logging
from pathlib import Path

from app.database import SessionLocal
from app.two_tower import sync_npz_to_pgvector


def main() -> None:
    parser = argparse.ArgumentParser(description="Load Two-Tower catalog embeddings into pgvector")
    parser.add_argument(
        "--npz",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "models" / "two_tower_items.npz",
    )
    parser.add_argument("--batch-size", type=int, default=1000)
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    with SessionLocal() as db:
        count = sync_npz_to_pgvector(db, args.npz, batch_size=args.batch_size)
    print(f"Loaded {count} vectors into track_embeddings from {args.npz}")


if __name__ == "__main__":
    main()
