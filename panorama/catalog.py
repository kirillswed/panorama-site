"""Меню, скидки и промокоды: чтение из JSON, проверка и расчёт цен."""
import json
from dataclasses import dataclass, replace
from datetime import date
from pathlib import Path

PROMO_KINDS = ("percent", "amount", "delivery")


@dataclass(frozen=True)
class Dish:
    id: str
    name: str
    price: int
    weight: str
    photo: bool
    description: str = ""
    old_price: int | None = None
    """Цена без скидки; None, если скидки сейчас нет."""


@dataclass(frozen=True)
class Section:
    id: str
    name: str
    dishes: tuple[Dish, ...]


@dataclass(frozen=True)
class Discount:
    title: str
    percent: int
    sections: tuple[str, ...]
    dishes: tuple[str, ...]
    starts: date | None
    ends: date | None


@dataclass(frozen=True)
class Promo:
    code: str
    kind: str
    value: int
    min_sum: int
    starts: date | None
    ends: date | None


def load_menu(path: Path) -> list[Section]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    sections = [Section(s["id"], s["name"], tuple(Dish(**d) for d in s["dishes"])) for s in raw]
    _require_unique([d.id for s in sections for d in s.dishes], "id блюда")
    return sections


def load_offers(path: Path, menu: list[Section], today: date) -> tuple[list[Discount], list[Promo]]:
    """Скидки и промокоды, которые действуют в день today."""
    raw = json.loads(path.read_text(encoding="utf-8"))
    discounts = [
        Discount(**{**d, "sections": tuple(d["sections"]), "dishes": tuple(d["dishes"]), **_period(d)}) for d in raw["discounts"]
    ]
    promos = [Promo(**{**p, **_period(p)}) for p in raw["promos"]]
    _check_offers(discounts, promos, menu)
    return [d for d in discounts if _active(d, today)], [p for p in promos if _active(p, today)]


def apply_discounts(menu: list[Section], discounts: list[Discount]) -> list[Section]:
    """Цены со скидкой. Если на блюдо попало несколько скидок, действует одна, самая большая."""
    return [replace(s, dishes=tuple(_discounted(d, s.id, discounts) for d in s.dishes)) for s in menu]


def _discounted(dish: Dish, section_id: str, discounts: list[Discount]) -> Dish:
    percent = max((d.percent for d in discounts if dish.id in d.dishes or section_id in d.sections), default=0)
    if not percent:
        return dish
    # До десятков вниз: цена остаётся круглой, а скидка не меньше обещанной.
    price = dish.price * (100 - percent) // 1000 * 10
    return replace(dish, price=price, old_price=dish.price)


def _period(raw: dict[str, str | None]) -> dict[str, date | None]:
    return {key: date.fromisoformat(raw[key]) if raw[key] else None for key in ("starts", "ends")}


def _active(offer: Discount | Promo, today: date) -> bool:
    """Обе даты входят в срок действия."""
    return (offer.starts is None or offer.starts <= today) and (offer.ends is None or today <= offer.ends)


def _check_offers(discounts: list[Discount], promos: list[Promo], menu: list[Section]) -> None:
    dish_ids = {d.id for s in menu for d in s.dishes}
    section_ids = {s.id for s in menu}
    for discount in discounts:
        unknown = [*(set(discount.dishes) - dish_ids), *(set(discount.sections) - section_ids)]
        if unknown:
            raise ValueError(f"Скидка «{discount.title}»: в меню нет {', '.join(sorted(unknown))}")
        if not 0 < discount.percent < 100:
            raise ValueError(f"Скидка «{discount.title}»: процент должен быть от 1 до 99")
    for promo in promos:
        if promo.kind not in PROMO_KINDS:
            raise ValueError(f"Промокод {promo.code}: неизвестный вид {promo.kind}")
        if promo.kind == "percent" and not 0 < promo.value < 100:
            raise ValueError(f"Промокод {promo.code}: процент должен быть от 1 до 99")
        if promo.code != promo.code.upper():
            raise ValueError(f"Промокод {promo.code}: пишите заглавными буквами")
    _require_unique([p.code for p in promos], "промокод")


def _require_unique(values: list[str], what: str) -> None:
    repeated = {v for v in values if values.count(v) > 1}
    if repeated:
        raise ValueError(f"Повторяется {what}: {', '.join(sorted(repeated))}")
