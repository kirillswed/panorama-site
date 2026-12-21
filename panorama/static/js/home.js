// Главная: фото блюда меняется по нажатию на название.
const buttons = document.querySelectorAll('.picker button');

for (const button of buttons) {
  button.addEventListener('click', () => {
    for (const b of buttons) {
      b.setAttribute('aria-pressed', b === button);
      document.getElementById(b.getAttribute('aria-controls')).hidden = b !== button;
    }
  });
}
