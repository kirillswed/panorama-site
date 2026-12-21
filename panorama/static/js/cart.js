// Корзина и промокод: хранение в браузере и всё, что от них зависит на любой странице.
import { DISHES, PROMOS } from './data.js';
import { changeCart, cleanCart, countDishes, money, quote } from './order.js';

const KEY = 'panorama-cart';

const state = { cart: {}, code: '', courier: true };

function load() {
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(KEY));
  } catch (error) {
    // Запись испорчена или хранилище закрыто настройками: начинаем с пустой корзины.
    console.warn('Корзина не прочитана', error);
  }
  state.cart = cleanCart(saved?.cart, DISHES);
  state.code = typeof saved?.code === 'string' ? saved.code : '';
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ cart: state.cart, code: state.code }));
  } catch (error) {
    // Без хранилища корзина живёт, пока открыта страница.
    console.warn('Корзина не сохранена', error);
  }
}

export const bill = () => quote(state.cart, DISHES, PROMOS, state.code, state.courier);
export const count = () => countDishes(state.cart);
export const promoCode = () => state.code;

export function setPromo(code) {
  state.code = code.trim().toUpperCase();
  update();
}

export function setCourier(courier) {
  state.courier = courier;
  render();
}

export function clearCart() {
  state.cart = {};
  state.code = '';
  update();
}

function update() {
  save();
  render();
}

export function syncBuy(root = document) {
  for (const box of root.querySelectorAll('.buy[data-dish]')) {
    const n = state.cart[box.dataset.dish] ?? 0;
    const add = box.querySelector(':scope > .btn');
    if (add) add.hidden = n > 0;
    box.querySelector('.stepper').hidden = n === 0;
    box.querySelector('output').textContent = n;
  }
}

function renderLines(list) {
  const template = document.getElementById('line');
  const old = new Map([...list.children].map(li => [li.dataset.id, li]));
  // Строки не пересоздаём, чтобы кнопка под пальцем и фокус оставались на месте.
  for (const [id, li] of old) if (!state.cart[id]) li.remove();
  for (const [id, n] of Object.entries(state.cart)) {
    let li = old.get(id);
    if (!li) {
      li = template.content.firstElementChild.cloneNode(true);
      li.dataset.id = id;
      li.querySelector('.item-name').textContent = DISHES[id].name;
      li.querySelector('.buy').dataset.dish = id;
      list.append(li);
    }
    li.querySelector('.price').textContent = money(DISHES[id].price * n);
  }
}

function row(name, value) {
  for (const el of document.querySelectorAll(`[data-row=${name}]`)) {
    el.hidden = !value;
    el.querySelector('[data-value]').textContent = value ? '−' + money(value) : '';
  }
}

function render() {
  const { pay, saved, promoOff } = bill();
  const filled = count() > 0;
  document.querySelectorAll('.lines').forEach(renderLines);
  syncBuy();
  document.querySelectorAll('[data-cart-pay]').forEach(el => { el.textContent = money(pay); });
  document.querySelectorAll('.cart-link, [data-filled]').forEach(el => { el.hidden = !filled; });
  document.querySelectorAll('[data-empty]').forEach(el => { el.hidden = filled; });
  document.querySelector('.bar')?.classList.toggle('has-cart', filled);
  document.querySelectorAll('[data-code]').forEach(el => { el.textContent = state.code; });
  row('saved', saved);
  row('promo', promoOff);
  document.dispatchEvent(new CustomEvent('cart'));
}

export function startCart() {
  load();
  render();
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-step]');
    const box = button?.closest('.buy');
    if (!box) return;
    const id = box.dataset.dish;
    state.cart = changeCart(state.cart, id, Number(button.dataset.step));
    update();
    const n = state.cart[id] ?? 0;
    document.getElementById('said').textContent = n ? `${DISHES[id].name}: в заказе ${n}` : `${DISHES[id].name}: убрано из заказа`;
    // Нажатая кнопка могла скрыться: переводим фокус на соседнюю.
    if (box.isConnected && !button.getClientRects().length) [...box.querySelectorAll('button')].find(b => b.getClientRects().length)?.focus({ preventScroll: true });
  });
  // Корзину могли изменить в другой вкладке или на странице, с которой вернулись кнопкой «Назад».
  const reload = () => { load(); render(); };
  addEventListener('storage', event => { if (event.key === KEY) reload(); });
  addEventListener('pageshow', event => { if (event.persisted) reload(); });
}
