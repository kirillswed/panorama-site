// Общее для всех страниц: корзина и меню сайта на телефоне.
import { startCart } from './cart.js';

startCart();

const burger = document.querySelector('.burger');
const nav = document.getElementById('nav');

function toggle(open) {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
}

burger.addEventListener('click', () => toggle(!nav.classList.contains('open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggle(false);
    burger.focus();
  }
});
