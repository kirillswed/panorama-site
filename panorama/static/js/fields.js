// Сообщения об ошибках в формах.

// problem: null или [поле, текст]. Возвращает true, если ошибки нет.
export function report(form, problem) {
  form.querySelectorAll('[aria-invalid]').forEach(el => el.removeAttribute('aria-invalid'));
  const alert = form.querySelector('.alert');
  alert.hidden = !problem;
  alert.textContent = problem ? problem[1] : '';
  if (!problem) return true;
  problem[0].setAttribute('aria-invalid', 'true');
  problem[0].focus();
  return false;
}
