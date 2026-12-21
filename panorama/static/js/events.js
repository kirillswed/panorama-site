// Афиша: события на неделю или на месяц.
document.getElementById('span').addEventListener('change', event => {
  document.querySelectorAll('[data-later]').forEach(li => { li.hidden = event.target.value === 'week'; });
});
// При возврате на страницу браузер может вспомнить «Месяц», а список показать недельный.
addEventListener('pageshow', () => {
  const month = document.querySelector('#span [value=month]').checked;
  document.querySelectorAll('[data-later]').forEach(li => { li.hidden = !month; });
});
