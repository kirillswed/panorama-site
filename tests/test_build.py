"""Проверки сборки: данные, сроки скидок, ссылки. Запуск: python -m unittest"""
import re
import tempfile
import unittest
from datetime import date
from html.parser import HTMLParser
from pathlib import Path

from panorama.build import build, rub
from panorama.catalog import Discount, Dish, Promo, Section, _active, _check_offers, apply_discounts

DISH = Dish("a", "А", 550, "300 г", False)
MENU = [Section("s", "С", (DISH, Dish("b", "Б", 120, "100 г", False)))]


def discount(percent: int, sections: tuple[str, ...] = (), dishes: tuple[str, ...] = ()) -> Discount:
    return Discount("Т", percent, sections, dishes, None, None)


class Offers(unittest.TestCase):
    def test_price_is_rounded_down_to_tens(self) -> None:
        dish = apply_discounts(MENU, [discount(15, dishes=("a",))])[0].dishes[0]
        self.assertEqual((dish.price, dish.old_price), (460, 550))

    def test_biggest_discount_wins(self) -> None:
        dishes = apply_discounts(MENU, [discount(10, sections=("s",)), discount(20, dishes=("a",))])[0].dishes
        self.assertEqual([d.price for d in dishes], [440, 100])

    def test_period_includes_both_dates(self) -> None:
        promo = Promo("X", "percent", 10, 0, date(2027, 1, 1), date(2027, 1, 31))
        days = [date(2026, 12, 31), date(2027, 1, 1), date(2027, 1, 31), date(2027, 2, 1)]
        self.assertEqual([_active(promo, d) for d in days], [False, True, True, False])

    def test_unknown_dish_and_kind_stop_the_build(self) -> None:
        with self.assertRaises(ValueError):
            _check_offers([discount(10, dishes=("нет",))], [], MENU)
        with self.assertRaises(ValueError):
            _check_offers([], [Promo("X", "gift", 1, 0, None, None)], MENU)

    def test_rub(self) -> None:
        self.assertEqual(rub(1360), "1\u00a0360\u00a0₽")


class Links(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.links: list[str] = []
        self.ids: set[str] = set()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        self.links += [v for k in ("href", "src") if (v := values.get(k))]
        if values.get("id"):
            self.ids.add(values["id"])


class Site(unittest.TestCase):
    def test_links_titles_and_leftovers(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder) / "site"
            build(out, "https://example.test/", date(2027, 1, 1))
            pages = {}
            for path in out.rglob("*.html"):
                parser = Links()
                parser.feed(path.read_text(encoding="utf-8"))
                pages[path.resolve()] = parser
            self.assertEqual(len(pages), 12)
            titles = [re.search(r"<title>(.+?)</title>", p.read_text(encoding="utf-8"))[1] for p in pages]
            self.assertEqual(len(set(titles)), 12)
            for path, parser in pages.items():
                self.assertNotIn("{{", path.read_text(encoding="utf-8"))
                for link in parser.links:
                    link = link.replace("https://example.test/", f"{out.as_posix()}/") if path.name == "404.html" else link
                    if link.startswith(("tel:", "https://")):
                        continue
                    file, _, anchor = link.partition("#")
                    target = (path.parent / file).resolve() if file else path
                    target = target / "index.html" if target.is_dir() else target
                    self.assertTrue(target.exists(), f"{path.name}: {link}")
                    if anchor:
                        self.assertIn(anchor, pages[target].ids, link)


if __name__ == "__main__":
    unittest.main()
