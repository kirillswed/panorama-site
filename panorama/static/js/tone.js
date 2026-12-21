// Тестовый переключатель палитр. Перед запуском убрать вместе с блоком .tones в base.html.
const KEY = 'panorama-tone';
const box = document.querySelector('.tones');
const html = document.documentElement;

function show(tone) {
  html.dataset.tone = tone;
  box.querySelector(`[value="${tone}"]`).checked = true;
  box.querySelector('summary b').textContent = tone;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(html).getPropertyValue('--dark').trim();
}

function saved() {
  try {
    const tone = localStorage.getItem(KEY);
    return /^[1-5]$/.test(tone) ? tone : '1';
  } catch {
    // Хранилище закрыто настройками браузера: палитра действует до перехода на другую страницу.
    return html.dataset.tone ?? '1';
  }
}

box.addEventListener('change', event => {
  show(event.target.value);
  try {
    localStorage.setItem(KEY, event.target.value);
  } catch (error) {
    console.warn('Палитра не сохранена', error);
  }
});
document.addEventListener('click', event => { if (!box.contains(event.target)) box.open = false; });
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !box.open) return;
  box.open = false;
  box.querySelector('summary').focus();
});
// После кнопки «Назад» браузер показывает страницу с прежней палитрой.
addEventListener('pageshow', () => show(saved()));
show(saved());
