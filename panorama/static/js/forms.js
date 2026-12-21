// Заявки на бронь и банкет. Отправки пока нет: форма проверяет поля и показывает ответ.
import { report } from './fields.js';
import { phoneProblem } from './order.js';

const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

for (const form of document.querySelectorAll('[data-request]')) {
  const tel = form.querySelector('[type=tel]');
  const date = form.querySelector('[type=date]');
  date.min = today;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const wrongTel = phoneProblem(tel.value);
    const problem = wrongTel ? [tel, wrongTel]
      : date.value && date.value < today ? [date, 'Эта дата уже прошла. Выберите другую.']
      : !form.agree.checked ? [form.agree, 'Отметьте согласие на обработку данных.'] : null;
    const ok = report(form, problem);
    form.querySelector('[data-sent]').hidden = !ok;
    form.querySelector('button').hidden = ok;
  });
}
