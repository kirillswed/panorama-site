// Расчёт заказа без обращения к странице: корзина, промокоды, сдача, проверка полей.
// Корзина: { id блюда: количество }. Блюдо: { name, price, old }, old есть только у блюд со скидкой.

export const money = n => n.toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₽';

const digits = s => s.replace(/\D/g, '');

// Сохранённая корзина может быть старой: блюдо убрали из меню или запись испорчена.
export function cleanCart(raw, dishes) {
  if (typeof raw !== 'object' || raw === null) return {};
  return Object.fromEntries(Object.entries(raw).filter(([id, n]) => Object.hasOwn(dishes, id) && Number.isInteger(n) && n > 0));
}

export function changeCart(cart, id, delta) {
  const { [id]: now = 0, ...rest } = cart;
  const next = Math.min(99, now + delta);
  return next > 0 ? { ...cart, [id]: next } : rest;
}

export const countDishes = cart => Object.values(cart).reduce((a, n) => a + n, 0);

// Промокод снижает цену только у блюд без скидки: скидки не складываются.
export function quote(cart, dishes, promos, code, courier) {
  const lines = Object.entries(cart).map(([id, n]) => ({ sum: dishes[id].price * n, before: (dishes[id].old ?? dishes[id].price) * n, reduced: Boolean(dishes[id].old) }));
  const sum = lines.reduce((a, l) => a + l.sum, 0);
  const saved = lines.reduce((a, l) => a + l.before - l.sum, 0);
  const none = { sum, saved, promoOff: 0, freeDelivery: false, pay: sum, problem: '' };
  if (!code) return none;
  const fail = problem => ({ ...none, problem });
  if (!Object.hasOwn(promos, code)) return fail('Такого промокода нет или его срок закончился.');
  const promo = promos[code];
  if (promo.kind === 'delivery' && !courier) return fail('Этот промокод даёт бесплатную доставку, для самовывоза он не нужен.');
  if (sum < promo.min) return fail(`Промокод действует от ${money(promo.min)}. Добавьте блюд ещё на ${money(promo.min - sum)}.`);
  if (promo.kind === 'delivery') return { ...none, freeDelivery: true };
  const base = lines.filter(l => !l.reduced).reduce((a, l) => a + l.sum, 0);
  if (!base) return fail('Промокод не действует на блюда со скидкой. Добавьте блюдо без скидки.');
  const promoOff = promo.kind === 'percent' ? Math.floor(base * promo.value / 100) : Math.min(promo.value, base);
  return { ...none, promoOff, pay: sum - promoOff };
}

// С каких сумм предложить сдачу: две ближайшие купюры или круглые суммы больше заказа.
export function changeOptions(sum) {
  const bills = [1000, 2000, 3000, 5000].filter(b => b > sum);
  if (bills.length > 1) return bills.slice(0, 2);
  const top = Math.ceil((sum + 1) / 5000) * 5000;
  return [top, top + 5000];
}

export const phoneProblem = tel => digits(tel).length < 10 ? 'Укажите телефон полностью, чтобы мы могли перезвонить.' : '';

// Возвращает [имя поля, текст] или null, если карта заполнена верно.
export function cardProblem({ num, exp, cvc }, now) {
  const [n, e] = [digits(num), digits(exp)];
  if (n.length < 16) return ['num', 'Проверьте номер карты: в нём не хватает цифр.'];
  const month = +e.slice(0, 2);
  if (e.length !== 4 || month < 1 || month > 12) return ['exp', 'Укажите срок карты: месяц и год.'];
  // Карта действует до конца указанного месяца.
  if (new Date(2000 + +e.slice(2), month, 1) <= now) return ['exp', 'Срок карты закончился. Возьмите другую карту.'];
  return digits(cvc).length === 3 ? null : ['cvc', 'Введите три цифры с обратной стороны карты.'];
}
