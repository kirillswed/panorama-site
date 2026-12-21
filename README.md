# Сайт ресторана «Панорама»

Тестовая версия: https://kirillswed.github.io/panorama-site/

Слева сверху есть тестовый переключатель пяти палитр, выбор запоминает браузер. Когда палитра выбрана: оставить её цвета в `colors.css` под `:root`, убрать `tone.js`, блок `.tones` и скрипт с `panorama-tone` в `base.html`, папку `static/teplyy` (прежний адрес тёплого варианта).

Статический сайт: Python и Jinja2 собирают страницы из шаблонов и JSON, в браузере работает обычный JavaScript без фреймворков. Заказы и заявки пока никуда не отправляются.

## Запуск

```powershell
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python -m panorama
npm install
node tests/serve.js
```

Сайт откроется на http://127.0.0.1:8123/. После правок снова запустите `python -m panorama`.powershell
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
