"""Сборка статического сайта из шаблонов и JSON."""
import json
import logging
import re
import shutil
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

from panorama.catalog import Promo, Section, apply_discounts, load_menu, load_offers

logger = logging.getLogger(__name__)

PACKAGE = Path(__file__).parent
PHONE = "+7 952 363-11-08"
NAV = (("menu/", "Меню"), ("dostavka/", "Доставка"), ("bankety/", "Банкеты"), ("afisha/", "Афиша"), ("o-nas/", "О нас"), ("kontakty/", "Контакты"))
# Короткое слово и следующее держатся на одной строке; содержимое script и style не трогаем.
TEXT = re.compile(r"(<(script|style)\b.*?</\2>)|>[^<>]+<", re.S)
SHORT_WORD = re.compile(r"(?<![\w-])(в|и|к|с|у|о|а|на|до|от|по|из|за|не|для|под) (?=\S)", re.I)


@dataclass(frozen=True)
class Page:
    template: str
    path: str
    """Адрес относительно корня сайта: пустая строка для главной."""
    title: str
    description: str


@dataclass(frozen=True)
class Theme:
    color: str
    """Цвет строки браузера на телефоне, совпадает с шапкой."""
    css: str = ""
    """Файл с цветами поверх site.css; пусто для основного варианта."""


THEMES = {"red": Theme("#000000"), "warm": Theme("#3A140C", "theme-warm.css")}

PAGES = (
    Page("home.html", "", "Панорама: ресторан грузинской кухни в Сертолово", f"Хинкали, хачапури и шашлык на углях в Сертолово. Бронь стола, доставка и банкеты. Телефон {PHONE}."),
    Page("menu.html", "menu/", "Меню ресторана «Панорама» в Сертолово: блюда и цены", "Блюда с ценами и весом: супы, хачапури, хинкали, шашлык, пицца. Закажите доставку или самовывоз."),
    Page("delivery.html", "dostavka/", "Доставка грузинской кухни в Сертолово | «Панорама»", "Проверьте адрес и узнайте стоимость доставки. Оплата наличными, картой при встрече или картой на сайте."),
    Page("banquets.html", "bankety/", "Банкетный зал в Сертолово для свадьбы и юбилея", "Банкеты в ресторане «Панорама»: сцена, звук, грузинское меню. Рассчитаем цену по числу гостей."),
    Page("events.html", "afisha/", "Афиша «Панорамы»: футбол, кино и стендап в Сертолово", "Матчи и фильмы на большом экране, стендап. Забронируйте стол заранее."),
    Page("about.html", "o-nas/", "О ресторане «Панорама» в Сертолово", "Зал, кухня и команда ресторана грузинской кухни «Панорама» в Сертолово."),
    Page("contacts.html", "kontakty/", "Контакты и бронь стола | ресторан «Панорама»", f"Адрес, часы работы, парковка и маршрут. Забронируйте стол на сайте или по телефону {PHONE}."),
    Page("offers.html", "akcii/", "Акции и промокоды ресторана «Панорама»", "Скидки на блюда и промокоды на заказ в ресторане «Панорама» в Сертолово."),
    Page("order.html", "zakaz/", "Оформление заказа | «Панорама»", "Оформите доставку или самовывоз из ресторана «Панорама»."),
    Page("privacy.html", "politika/", "Политика обработки персональных данных | «Панорама»", "Как ресторан «Панорама» обрабатывает персональные данные."),
    Page("terms.html", "usloviya/", "Условия доставки и оплаты | «Панорама»", "Как ресторан «Панорама» доставляет заказы и принимает оплату."),
)
NOT_FOUND = Page("404.html", "404.html", "Страница не найдена | «Панорама»", "Такой страницы нет.")


def build(out: Path, site_url: str, today: date, theme: Theme) -> None:
    """Собрать сайт в папку out; прежнее содержимое папки заменяется."""
    full_menu = load_menu(PACKAGE / "content" / "menu.json")
    discounts, promos = load_offers(PACKAGE / "content" / "offers.json", full_menu, today)
    menu = apply_discounts(full_menu, discounts)

    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(PACKAGE / "static", out)
    (out / "js" / "data.js").write_text(_data_js(menu, promos), encoding="utf-8")

    env = Environment(loader=FileSystemLoader(PACKAGE / "templates"), autoescape=True, undefined=StrictUndefined, trim_blocks=True, lstrip_blocks=True)
    env.filters["rub"] = rub
    env.globals.update(
        phone=PHONE, nav=NAV, menu=menu, discounts=discounts, promos=promos, site_url=site_url, theme=theme,
        dishes={d.id: d for s in menu for d in s.dishes}, schema=_menu_schema(menu),
    )
    for page in PAGES:
        target = out / page.path / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        _render(env, page, "../" * page.path.count("/") or "./", target)
    # GitHub Pages отдаёт 404.html по любому адресу, поэтому ссылки на ней полные.
    _render(env, NOT_FOUND, site_url, out / NOT_FOUND.path)
    logger.info("Собрано страниц: %d, блюд: %d, папка: %s", len(PAGES) + 1, sum(len(s.dishes) for s in menu), out)


def rub(value: int) -> str:
    return f"{value:,}".replace(",", "\u00a0") + "\u00a0₽"


def _render(env: Environment, page: Page, root: str, target: Path) -> None:
    html = env.get_template(page.template).render(page=page, root=root)
    target.write_text(TEXT.sub(lambda m: m[0] if m[1] else SHORT_WORD.sub("\\1\u00a0", m[0]), html), encoding="utf-8")


def _data_js(menu: list[Section], promos: list[Promo]) -> str:
    dishes = {
        d.id: {"name": d.name, "price": d.price, "old": d.old_price, "photo": d.photo}
        for s in menu for d in s.dishes
    }
    codes = {p.code: {"kind": p.kind, "value": p.value, "min": p.min_sum} for p in promos}
    return f"export const DISHES = {json.dumps(dishes, ensure_ascii=False)};\nexport const PROMOS = {json.dumps(codes, ensure_ascii=False)};\n"


def _menu_schema(menu: list[Section]) -> dict[str, object]:
    """Разметка меню schema.org для поисковиков."""
    return {
        "@context": "https://schema.org", "@type": "Menu", "name": "Меню ресторана «Панорама»", "inLanguage": "ru",
        "hasMenuSection": [
            {"@type": "MenuSection", "name": s.name, "hasMenuItem": [
                {"@type": "MenuItem", "name": d.name, "description": d.description or d.weight,
                 "offers": {"@type": "Offer", "price": d.price, "priceCurrency": "RUB"}} for d in s.dishes]}
            for s in menu
        ],
    }
