import { expect, test } from '@playwright/test';

const PAGES = ['', 'menu/', 'dostavka/', 'bankety/', 'afisha/', 'o-nas/', 'kontakty/', 'akcii/', 'zakaz/', 'politika/', 'usloviya/', '404.html'];
const phone = info => ['iphone', 'android'].includes(info.project.name);
// Ждём загрузки фото: если уйти раньше, Firefox пишет в консоль об оборванной картинке.
async function add(page, id) {
  await page.locator(`.dish[data-id="${id}"] .buy > .btn`).click();
  await page.waitForLoadState('networkidle');
}
const total = page => page.locator('.order-pay [data-cart-pay]');
const text = s => new RegExp(s.replace(/ /g, '\\s'));

test.beforeEach(async ({ page }) => {
  page.problems = [];
  page.on('pageerror', e => page.problems.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') page.problems.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) page.problems.push(`${r.status()} ${r.url()}`); });
});
test.afterEach(async ({ page }) => { expect(page.problems).toEqual([]); });

for (const path of PAGES) {
  test(`страница /${path}: вёрстка`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    const found = await page.evaluate(async () => {
      const bad = [], w = document.documentElement.clientWidth;
      if (document.documentElement.scrollWidth > w) bad.push(`горизонтальная прокрутка ${document.documentElement.scrollWidth} > ${w}`);
      for (const img of document.images) { img.loading = 'eager'; if (img.src && img.getClientRects().length) { await img.decode().catch(() => bad.push('нет фото ' + img.src)); } }
      for (const el of document.querySelectorAll('.btn, button, .field input, .nav a, .cats a, .tel')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.height < 26) bad.push(`мелко: ${el.textContent.trim() || el.ariaLabel} ${Math.round(r.height)}`);
        if (r.width && el.matches('.btn, button') && el.scrollWidth > el.clientWidth + 1) bad.push(`текст не влез: ${el.textContent.trim()}`);
        if (r.width && el.matches('.btn')) {
          const range = document.createRange();
          range.selectNodeContents(el);
          const inner = range.getBoundingClientRect();
          if (inner.left - r.left < 7 || r.right - inner.right < 7) bad.push(`текст прижат к краю: ${el.textContent.trim()}`);
        }
        if (r.width && !el.closest('.cats') && (r.right > w + 1 || r.left < -1)) bad.push(`за краем: ${el.textContent.trim() || el.id}`);
      }
      return bad;
    });
    expect(found).toEqual([]);
  });
}

async function fillOrder(page) {
  await page.locator('#adr').fill('Тестовая, 1');
  await page.locator('#tel').fill('+7 900 000-00-00');
  await page.locator('[name=agree]').check();
}

test('корзина: счётчик, переход, сохранение, пустой заказ', async ({ page }, info) => {
  await page.goto('menu/');
  await add(page, 'harcho');
  const dish = page.locator('.dish[data-id=harcho]');
  await expect(dish.locator('output')).toHaveText('1');
  await dish.getByRole('button', { name: 'Добавить ещё порцию' }).click();
  await expect(page.locator(phone(info) ? '.bar [data-cart-pay]' : '.cart [data-cart-pay]')).toHaveText(text('980 ₽'));
  await page.goto('');
  if (!phone(info)) expect((await page.locator('#nav').boundingBox()).height).toBeLessThan(60);
  await page.locator(phone(info) ? '.bar .cart-link' : '.head .cart-link').click();
  await expect(total(page)).toHaveText(text('980 ₽'));
  const minus = page.locator('.item').getByRole('button', { name: 'Убрать одну порцию' });
  await minus.click();
  await minus.click();
  await expect(page.getByText('В заказе пока пусто.')).toBeVisible();
  await page.goBack();
  await expect(page.locator(phone(info) ? '.bar .cart-link' : '.head .cart-link')).toBeHidden();
});

test('карточка блюда открывается и добавляет в заказ', async ({ page }) => {
  await page.goto('menu/');
  await page.getByRole('button', { name: 'Харчо', exact: true }).click();
  const card = page.getByRole('dialog');
  await expect(card).toContainText('Говядина, рис');
  await card.getByRole('button', { name: 'В корзину' }).click();
  await expect(card.locator('.dish-buy output')).toHaveText('1');
  await card.getByRole('button', { name: 'Закрыть' }).click();
  await expect(card).toBeHidden();
  await expect(page.locator('.dish[data-id=harcho] output')).toHaveText('1');
});

test('наличные: ошибки полей, сдача, подтверждение', async ({ page }) => {
  await page.goto('menu/');
  await add(page, 'harcho');
  await page.goto('zakaz/');
  const send = page.getByRole('button', { name: 'Подтвердить заказ' }), alert = page.getByRole('alert');
  await send.click();
  await expect(alert).toHaveText(text('Введите улицу и дом'));
  await expect(page.locator('#adr')).toBeFocused();
  await page.locator('#adr').fill('Тестовая, 1');
  await send.click();
  await expect(alert).toHaveText(text('Укажите телефон полностью'));
  await page.locator('#tel').fill('+7 900 000-00-00');
  await send.click();
  await expect(alert).toHaveText(text('Отметьте согласие'));
  await page.locator('[name=agree]').check();
  await page.getByRole('radio', { name: text('С 1 000 ₽') }).check();
  await send.click();
  await expect(page.locator('#done')).toContainText(text('сдачу с 1 000 ₽'));
  await expect(page.locator('#done')).toContainText('Заказ принят');
  await page.reload();
  await expect(page.getByText('В заказе пока пусто.')).toBeVisible();
});

test('карта на сайте: проверка полей и оплата', async ({ page }) => {
  await page.goto('menu/');
  await add(page, 'harcho');
  await page.goto('zakaz/');
  await fillOrder(page);
  await page.getByRole('radio', { name: 'Картой на сайте' }).check();
  const pay = page.getByRole('button', { name: 'Оплатить картой' });
  await pay.click();
  await expect(page.getByRole('alert')).toHaveText(text('Проверьте номер карты'));
  await page.locator('#num').pressSequentially('0000000000000000');
  await expect(page.locator('#num')).toHaveValue('0000 0000 0000 0000');
  await page.locator('#exp').pressSequentially('1230');
  await expect(page.locator('#exp')).toHaveValue('12/30');
  await page.locator('#cvc').fill('000');
  await pay.click();
  await expect(page.locator('#done')).toContainText('Оплата прошла');
});

test('самовывоз: подписи про ресторан, адрес не нужен', async ({ page }) => {
  await page.goto('menu/');
  await add(page, 'harcho');
  await page.goto('zakaz/');
  await page.getByRole('radio', { name: 'Заберу сам' }).check();
  await expect(page.locator('#adr')).toBeHidden();
  await expect(page.locator('.ways')).not.toContainText('Курьер', { useInnerText: true });
  await page.getByRole('radio', { name: text('Картой в ресторане') }).check();
  await page.locator('#tel').fill('+7 900 000-00-00');
  await page.locator('[name=agree]').check();
  await page.getByRole('button', { name: 'Подтвердить заказ' }).click();
  await expect(page.locator('#done')).toContainText('Оплатите картой, когда приедете');
  await expect(page.locator('#done')).not.toContainText('Привезём', { useInnerText: true });
});

test('скидка и промокоды в оформлении', async ({ page }) => {
  await page.goto('menu/');
  await add(page, 'hachapuri-po-adzharski');
  await page.goto('zakaz/');
  await expect(total(page)).toHaveText(text('460 ₽'));
  await expect(page.locator('.order-pay [data-row=saved]')).toContainText(text('−90 ₽'));
  const code = page.locator('#promo'), apply = page.locator('#promo-apply'), said = page.locator('#promo-said');
  await code.fill('ошибка');
  await apply.click();
  await expect(said).toHaveText(text('Такого промокода нет'));
  await apply.click();
  await code.fill('panorama10');
  await code.press('Enter');
  await expect(said).toHaveText(text('Добавьте блюд ещё на 1 040 ₽'));
  await page.goto('menu/');
  await add(page, 'steyk-ribay');
  await page.goto('zakaz/');
  await expect(said).toHaveText(text('Промокод PANORAMA10 применён: −180 ₽'));
  await expect(total(page)).toHaveText(text('2 080 ₽'));
  await apply.click();
  await code.fill('DOSTAVKA');
  await apply.click();
  await expect(page.locator('[data-free]')).toBeVisible();
  await page.getByRole('radio', { name: 'Заберу сам' }).check();
  await expect(said).toHaveText(text('для самовывоза он не нужен'));
});

test('акции: промокод применяется со страницы', async ({ page }) => {
  await page.goto('akcii/');
  const button = page.locator('[data-promo=PANORAMA10]');
  await button.click();
  await expect(button).toHaveText('Применён');
  await page.locator('.card .buy > .btn').first().click();
  await page.goto('zakaz/');
  await expect(page.locator('#promo')).toHaveValue('PANORAMA10');
});

test('бронь, банкет, адрес, афиша, выбор блюда', async ({ page }) => {
  await page.goto('kontakty/');
  await page.getByRole('button', { name: 'Забронировать стол' }).click();
  await expect(page.getByRole('alert')).toHaveText(text('Укажите телефон'));
  await page.locator('#k-tel').fill('+7 900 000-00-00');
  await page.locator('[name=agree]').check();
  await page.getByRole('button', { name: 'Забронировать стол' }).click();
  await expect(page.getByText('Заявка принята.')).toBeVisible();
  await page.goto('bankety/');
  await page.getByRole('button', { name: 'Рассчитать банкет' }).click();
  await expect(page.getByRole('alert')).toHaveText(text('Укажите телефон'));
  await page.goto('dostavka/');
  await page.getByRole('button', { name: 'Проверить адрес' }).click();
  await expect(page.getByRole('alert')).toHaveText(text('Введите улицу и дом'));
  await page.locator('#adr').fill('Тестовая, 1');
  await page.getByRole('button', { name: 'Проверить адрес' }).click();
  await expect(page.getByText('Адрес в зоне доставки.')).toBeVisible();
  await page.goto('afisha/');
  await expect(page.locator('.shows li:visible')).toHaveCount(3);
  await page.getByRole('radio', { name: 'Месяц' }).check();
  await expect(page.locator('.shows li:visible')).toHaveCount(6);
  await page.goto('');
  await page.locator('.picker button').nth(1).click();
  await expect(page.locator('#first-hinkali')).toBeVisible();
  await expect(page.locator('#first-harcho')).toBeHidden();
});

test('меню сайта на телефоне', async ({ page }, info) => {
  test.skip(!phone(info), 'кнопка меню есть только на телефоне');
  await page.goto('');
  await page.getByRole('button', { name: 'Меню сайта' }).click();
  await page.locator('#nav').getByRole('link', { name: 'Афиша' }).click();
  await expect(page.locator('h1')).toContainText('Афиша');
});

test('раздел меню открывается под закреплённой строкой', async ({ page }) => {
  await page.goto('menu/');
  await page.locator('.cats').getByRole('link', { name: 'Пицца' }).click();
  const heading = page.locator('#pitstsa h2');
  await expect(page.locator('.cats [aria-current]')).toHaveText('Пицца');
  await expect(heading).toBeInViewport();
  const [h, bar] = [await heading.boundingBox(), await page.locator('.cats').boundingBox()];
  expect(h.y).toBeGreaterThanOrEqual(bar.y + bar.height);
});

test('палитра: пять вариантов, запоминается, прежний адрес работает', async ({ page }) => {
  await page.goto('');
  const paper = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const seen = new Set();
  await page.locator('.tones summary').click();
  for (const tone of ['1', '2', '3', '4', '5']) {
    await page.locator(`.tones [value="${tone}"]`).check();
    seen.add(await paper());
  }
  expect(seen.size).toBe(5);
  await expect(page.locator('.tones summary')).toHaveText(/5\sиз\s5/);
  await page.keyboard.press('Escape');
  await expect(page.locator('.tones fieldset')).toBeHidden();
  await page.goto('menu/');
  expect(await paper()).toBe('rgb(235, 210, 168)');
  await page.goto('teplyy/');
  await expect(page.locator('h1')).toBeVisible();
  expect(new URL(page.url()).pathname).not.toContain('teplyy');
  expect(await paper()).toBe('rgb(250, 243, 232)');
});
