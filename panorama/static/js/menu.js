// Меню: карточка блюда и подсветка текущего раздела.
import { syncBuy } from './cart.js';

const dialog = document.getElementById('dish');
const photo = dialog.querySelector(':scope > img');

function open(card) {
  const source = card.querySelector('img');
  photo.hidden = !source;
  if (source) photo.src = source.src;
  dialog.querySelector('h2').textContent = card.querySelector('h3').textContent;
  dialog.querySelector('[data-info]').textContent = card.querySelector('.dish-text p').textContent;
  dialog.querySelector('[data-price]').replaceChildren(card.querySelector('.price').cloneNode(true));
  dialog.querySelector('.dish-buy .buy').dataset.dish = card.dataset.id;
  syncBuy(dialog);
  dialog.showModal();
  dialog.scrollTop = 0;
}

document.addEventListener('click', event => {
  const opener = event.target.closest('[data-open]');
  if (opener) open(opener.closest('.dish'));
});
dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
// Нажатие мимо карточки приходит на сам dialog.
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

const strip = document.querySelector('.cats .wrap');
const links = new Map([...strip.querySelectorAll('a')].map(a => [a.hash.slice(1), a]));
const sections = [...document.querySelectorAll('.sections > section')];

function mark() {
  const edge = strip.getBoundingClientRect().bottom + 60;
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  const current = atEnd ? sections.at(-1) : sections.findLast(s => s.getBoundingClientRect().top <= edge) ?? sections[0];
  const link = links.get(current.id);
  if (link.hasAttribute('aria-current')) return;
  links.forEach(a => a.removeAttribute('aria-current'));
  link.setAttribute('aria-current', 'true');
  strip.scrollTo({ left: link.offsetLeft - 16 });
}

let waiting = false;
addEventListener('scroll', () => {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => { waiting = false; mark(); });
}, { passive: true });
mark();
