// Проверка адреса. Карта ещё не подключена, поэтому ответ показан как пример.
import { report } from './fields.js';

const form = document.getElementById('zone');
form.addEventListener('submit', event => {
  event.preventDefault();
  const ok = report(form, form.adr.value.trim() ? null : [form.adr, 'Введите улицу и дом, и мы проверим адрес.']);
  form.querySelector('[data-ok]').hidden = !ok;
});
