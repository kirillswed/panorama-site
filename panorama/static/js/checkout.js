// Оформление заказа. Отправки пока нет: форма проверяет поля и показывает итог.
import { bill, clearCart, count, promoCode, setCourier, setPromo } from './cart.js';
import { report } from './fields.js';
import { cardProblem, changeOptions, money, phoneProblem } from './order.js';

const form = document.getElementById('order');
const done = document.getElementById('done');
const promo = document.getElementById('promo');
const change = document.getElementById('change');

const courier = () => form.dataset.how === 'courier';
const field = name => form.elements[name];

// Выбранную сдачу держим, пока она больше суммы заказа.
function paintChange(pay) {
  const chosen = Number(form.elements.change?.value ?? 0);
  const options = [0, ...changeOptions(pay)];
  if (change.dataset.options === options.join()) return;
  change.dataset.options = options.join();
  change.replaceChildren(...options.map(sum => {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'change', value: sum, checked: sum === (options.includes(chosen) ? chosen : 0) });
    const text = document.createElement('span');
    text.textContent = sum ? 'С ' + money(sum) : 'Без сдачи';
    label.append(input, text);
    return label;
  }));
}

function paint() {
  if (!done.hidden) return;
  const filled = count() > 0;
  form.hidden = !filled;
  document.getElementById('empty').hidden = filled;
  const { sum, saved, promoOff, freeDelivery, pay, problem } = bill();
  form.querySelector('[data-before]').textContent = money(sum + saved);
  form.querySelector('[data-paid]').hidden = freeDelivery;
  form.querySelector('[data-free]').hidden = !freeDelivery;
  paintChange(pay);
  const code = promoCode();
  const said = document.getElementById('promo-said');
  said.hidden = !code;
  said.classList.toggle('bad', Boolean(problem));
  said.textContent = problem || (freeDelivery ? `Промокод ${code} применён: доставка бесплатно.` : `Промокод ${code} применён: −${money(promoOff)}.`);
  document.getElementById('promo-apply').textContent = code ? 'Убрать' : 'Применить';
  promo.readOnly = Boolean(code);
  if (code) promo.value = code;
}

function readChoice() {
  form.dataset.how = field('how').value;
  form.dataset.pay = field('pay').value;
  document.getElementById('submit').textContent = form.dataset.pay === 'site' ? 'Оплатить картой' : 'Подтвердить заказ';
  report(form, null);
  setCourier(courier());
}

function findProblem() {
  if (courier() && !field('adr').value.trim()) return [field('adr'), 'Введите улицу и дом для доставки.'];
  const wrongTel = phoneProblem(field('tel').value);
  if (wrongTel) return [field('tel'), wrongTel];
  if (form.dataset.pay === 'site') {
    const card = cardProblem({ num: field('num').value, exp: field('exp').value, cvc: field('cvc').value }, new Date());
    if (card) return [field(card[0]), card[1]];
  }
  return field('agree').checked ? null : [field('agree'), 'Отметьте согласие на обработку данных.'];
}

function payLine() {
  if (form.dataset.pay === 'site') return 'Чек пришлём по СМС.';
  if (form.dataset.pay === 'door') return courier() ? 'Курьер привезёт терминал.' : 'Оплатите картой, когда приедете.';
  const sum = Number(form.elements.change.value);
  if (!sum) return `Приготовьте ${money(bill().pay)}${courier() ? ' и оплату доставки' : ''} без сдачи.`;
  return `${courier() ? 'Курьер возьмёт с собой' : 'Подготовим'} сдачу с ${money(sum)}.`;
}

function finish() {
  done.querySelector('[data-title]').textContent = form.dataset.pay === 'site' ? 'Оплата прошла' : 'Заказ принят';
  done.querySelector('[data-pay-line]').textContent = payLine();
  done.dataset.how = form.dataset.how;
  done.hidden = false;
  form.hidden = true;
  form.reset();
  clearCart();
  done.focus();
  scrollTo(0, 0);
}

form.addEventListener('change', event => { if (['how', 'pay'].includes(event.target.name)) readChoice(); });
form.addEventListener('submit', event => {
  event.preventDefault();
  if (report(form, findProblem())) finish();
});
document.getElementById('promo-apply').addEventListener('click', () => {
  if (promoCode()) {
    promo.value = '';
    setPromo('');
  } else {
    setPromo(promo.value);
  }
});
promo.addEventListener('keydown', event => {
  // Enter в поле промокода применяет код, а не отправляет заказ.
  if (event.key !== 'Enter') return;
  event.preventDefault();
  if (!promoCode()) setPromo(promo.value);
});
// Цифры карты разбиваются на группы, срок получает косую черту.
field('num').addEventListener('input', event => { event.target.value = event.target.value.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 '); });
field('exp').addEventListener('input', event => {
  const d = event.target.value.replace(/\D/g, '').slice(0, 4);
  event.target.value = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
});
document.addEventListener('cart', paint);
// Браузер может вернуть прежний выбор после обновления страницы, поэтому читаем его из полей.
addEventListener('pageshow', readChoice);
readChoice();
