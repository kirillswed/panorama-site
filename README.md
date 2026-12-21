# Сайт ресторана «Панорама»

Тестовая версия, два варианта цветов:

- красно-чёрный: https://kirillswed.github.io/panorama-site/
- тёплый: https://kirillswed.github.io/panorama-site/teplyy/

Статический сайт: Python и Jinja2 собирают страницы из шаблонов и JSON, в браузере работает обычный JavaScript без фреймворков. Заказы и заявки пока никуда не отправляются.

## Запуск

```powershell
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python -m panorama
npm install
node tests/serve.js
```

Сайт откроется на http://127.0.0.1:8123/. После правок снова запустите `python -m panorama`.

Тёплый вариант собирается второй командой, строго после первой, потому что та очищает `dist`:

```powershell
.venv\Scripts\python -m panorama --theme warm --out dist/teplyy --url http://127.0.0.1:8123/teplyy/
```

## Где что менять

| Что | Файл |
| --- | --- |
| Блюда, цены, вес, состав | `panorama/content/menu.json` |
| Скидки и промокоды | `panorama/content/offers.json` |
| Фото блюд, WebP 800×600, имя файла равно `id` блюда | `panorama/static/img/menu/` |
| Тексты страниц | `panorama/templates/` |
| Стили | `panorama/static/css/site.css` |
| Цвета тёплого варианта | `panorama/static/css/theme-warm.css` |

Жёлтым на сайте отмечены данные, которых ещё нет от ресторана (в шаблонах это `gap(...)`).

## Скидки и промокоды

Скидка на блюда (`discounts`): процент, список блюд (`dishes`) или целых разделов (`sections`). Цена округляется вниз до десятков. Если на блюдо попало несколько скидок, действует самая большая.

Промокод (`promos`), поле `kind`:

- `percent`: процент с блюд без скидки;
- `amount`: сумма в рублях с блюд без скидки;
- `delivery`: бесплатная доставка, для самовывоза не действует.

`min_sum`: минимальная сумма блюд после скидок. На заказ действует один промокод. `starts` и `ends`: даты вида `2027-01-31` включительно или `null`. Сроки проверяются при сборке, сайт пересобирается каждую ночь.

Пока нет сервера, коды лежат в открытом `js/data.js`. Когда появится приём заказов, цену, скидку и промокод обязан пересчитывать сервер.

## Проверки

```powershell
.venv\Scripts\python -m unittest tests/test_build.py
npm run test:unit
npx playwright install chromium firefox webkit
npm run test:browser
```

Браузерные тесты идут в Chrome, Firefox, Safari (WebKit), а также с размерами iPhone и Android. Опубликованный сайт: `$env:SITE_URL = "https://kirillswed.github.io/panorama-site/"; npm run test:browser`.

## Публикация

Ветка `main` публикуется на GitHub Pages сама. Работа идёт в ветках от `dev`, `main` обновляется только из `dev`.

## Перед запуском на своём домене

- Убрать `noindex` и полосу «Тестовая версия» в `base.html`, добавить `sitemap.xml` и `robots.txt`.
- Подключить приём заказов и заявок, оплату через банк, Яндекс Карты.
- Заменить временные фото (источники в `CREDITS.md`), вписать реквизиты и документы.
