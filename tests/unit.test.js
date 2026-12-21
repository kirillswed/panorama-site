import assert from 'node:assert/strict';
import test from 'node:test';
import { cardProblem, changeCart, changeOptions, cleanCart, countDishes, phoneProblem, quote } from '../panorama/static/js/order.js';

const DISHES = { soup: { name: 'Харчо', price: 500, old: null }, pie: { name: 'Хачапури', price: 460, old: 550 } };
const PROMOS = { TEN: { kind: 'percent', value: 10, min: 1500 }, MINUS: { kind: 'amount', value: 300, min: 0 }, FREE: { kind: 'delivery', value: 0, min: 1000 } };
const q = (cart, code = '', courier = true) => quote(cart, DISHES, PROMOS, code, courier);

test('корзина: добавить, убрать, не уйти ниже нуля', () => {
  assert.deepEqual(changeCart({}, 'soup', 1), { soup: 1 });
  assert.deepEqual(changeCart({ soup: 1 }, 'soup', -1), {});
  assert.deepEqual(changeCart({}, 'soup', -1), {});
  assert.deepEqual(changeCart({ soup: 99 }, 'soup', 1), { soup: 99 });
  assert.equal(countDishes({ soup: 2, pie: 1 }), 3);
});

test('сохранённая корзина чистится от мусора', () => {
  assert.deepEqual(cleanCart({ soup: 2, gone: 1, pie: -1, toString: 3 }, DISHES), { soup: 2 });
  assert.deepEqual(cleanCart(null, DISHES), {});
  assert.deepEqual(cleanCart({ soup: '2' }, DISHES), {});
});

test('скидка на блюдо считается в сумме и в экономии', () => {
  assert.deepEqual(q({ soup: 1, pie: 2 }), { sum: 1420, saved: 180, promoOff: 0, freeDelivery: false, pay: 1420, problem: '' });
});

test('процент снижает только блюда без скидки', () => {
  const r = q({ soup: 3, pie: 1 }, 'TEN');
  assert.equal(r.sum, 1960);
  assert.equal(r.promoOff, 150);
  assert.equal(r.pay, 1810);
});

test('сумма промокода не больше стоимости блюд', () => {
  const cheap = quote({ x: 1 }, { x: { price: 200, old: null } }, PROMOS, 'MINUS', true);
  assert.equal(cheap.promoOff, 200);
  assert.equal(cheap.pay, 0);
});

test('промокод: причины отказа', () => {
  assert.match(q({ soup: 1 }, 'NOPE').problem, /нет/);
  assert.match(q({ soup: 1 }, 'constructor').problem, /нет/);
  assert.match(q({ soup: 2 }, 'TEN').problem, /ещё на 500/);
  assert.match(q({ pie: 4 }, 'TEN').problem, /со скидкой/);
  assert.match(q({ soup: 3 }, 'FREE', false).problem, /самовывоз/);
  assert.equal(q({ soup: 2 }, 'TEN').pay, 1000);
});

test('бесплатная доставка', () => {
  assert.equal(q({ soup: 2 }, 'FREE').freeDelivery, true);
  assert.equal(q({ soup: 2 }, 'FREE').pay, 1000);
});

test('сдача: суммы больше заказа', () => {
  assert.deepEqual(changeOptions(240), [1000, 2000]);
  assert.deepEqual(changeOptions(2400), [3000, 5000]);
  assert.deepEqual(changeOptions(3000), [5000, 10000]);
  assert.deepEqual(changeOptions(5000), [10000, 15000]);
});

test('карта и телефон', () => {
  const now = new Date(2026, 11, 21), ok = { num: '0000 0000 0000 0000', exp: '12/30', cvc: '000' };
  assert.equal(cardProblem(ok, now), null);
  assert.equal(cardProblem({ ...ok, exp: '12/26' }, now), null);
  assert.equal(cardProblem({ ...ok, exp: '11/26' }, now)[0], 'exp');
  assert.equal(cardProblem({ ...ok, exp: '13/30' }, now)[0], 'exp');
  assert.equal(cardProblem({ ...ok, num: '0000' }, now)[0], 'num');
  assert.equal(cardProblem({ ...ok, cvc: '00' }, now)[0], 'cvc');
  assert.equal(phoneProblem('+7 900 000-00-00'), '');
  assert.notEqual(phoneProblem('+7 900'), '');
});
