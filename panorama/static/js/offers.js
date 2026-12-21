// Акции: промокод применяется к корзине прямо отсюда.
import { promoCode, setPromo } from './cart.js';

const buttons = document.querySelectorAll('[data-promo]');

function paint() {
  for (const button of buttons) {
    const on = button.dataset.promo === promoCode();
    button.textContent = on ? 'Применён' : 'Применить';
    button.setAttribute('aria-pressed', on);
  }
}

buttons.forEach(button => button.addEventListener('click', () => setPromo(button.dataset.promo === promoCode() ? '' : button.dataset.promo)));
document.addEventListener('cart', paint);
paint();
