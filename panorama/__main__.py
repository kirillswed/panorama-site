"""Точка входа: python -m panorama --out dist --url https://example.ru/"""
import argparse
import logging
from datetime import datetime, timedelta, timezone
from pathlib import Path

from panorama.build import build

MOSCOW = timezone(timedelta(hours=3))


def main() -> None:
    parser = argparse.ArgumentParser(prog="panorama", description="Собрать сайт ресторана «Панорама»")
    parser.add_argument("--out", type=Path, default=Path(__file__).parent.parent / "dist", help="папка для готового сайта")
    parser.add_argument("--url", default="http://127.0.0.1:8123/", help="полный адрес сайта со слешем в конце")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    # Сроки скидок считаются по московской дате, где бы ни шла сборка.
    build(args.out, args.url, datetime.now(MOSCOW).date())


if __name__ == "__main__":
    main()
