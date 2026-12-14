const authed = requireAuth();
renderNav();

const id = new URLSearchParams(location.search).get('id');
const form = document.getElementById('linkForm');
const msg = document.getElementById('msg');
const isEdit = Boolean(id);

// "2026-12-31T10:00:00Z" -> значение для datetime-local в местном времени
function toLocalInput(d) {
  const dt = new Date(d);
  return new Date(dt - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

async function init() {
  if (!isEdit) return;
  document.getElementById('formTitle').textContent = 'Редактирование ссылки';
  document.getElementById('submitBtn').textContent = 'Сохранить';
  document.getElementById('aliasField').hidden = true;      // код менять нельзя
  document.getElementById('activeField').hidden = false;
  try {
    const l = await api('/links/' + encodeURIComponent(id));
    form.elements['originalUrl'].value = l.originalUrl;
    form.elements['title'].value = l.title || '';
    form.elements['expiresAt'].value = l.expiresAt ? toLocalInput(l.expiresAt) : '';
    form.elements['isActive'].checked = l.isActive;
  } catch (err) {
    showMsg(msg, err.message);
    form.querySelectorAll('input,button').forEach(el => { el.disabled = true; });
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  showMsg(msg, '');

  const originalUrl = form.elements['originalUrl'].value.trim();
  const alias = form.elements['alias'].value.trim();
  const title = form.elements['title'].value.trim();
  const expires = form.elements['expiresAt'].value;

  // Проверка на клиенте
  const errs = {};
  try {
    const u = new URL(originalUrl);
    if (!['http:', 'https:'].includes(u.protocol)) throw new Error();
  } catch (e2) { errs.originalUrl = 'Введите корректный адрес, начиная с http:// или https://'; }
  if (!isEdit && alias && !/^[A-Za-z0-9_-]{3,30}$/.test(alias)) errs.alias = 'Только латиница, цифры, - и _ (3–30 символов)';
  if (title.length > 100) errs.title = 'Не длиннее 100 символов';
  if (expires && new Date(expires) <= new Date()) errs.expiresAt = 'Дата должна быть в будущем';
  setErrors(form, errs);
  if (Object.keys(errs).length) return;

  const body = { originalUrl, title, expiresAt: expires ? new Date(expires).toISOString() : '' };
  if (isEdit) body.isActive = form.elements['isActive'].checked;
  else if (alias) body.alias = alias;

  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  try {
    if (isEdit) {
      await api('/links/' + encodeURIComponent(id), { method: 'PUT', body });
      location.href = '/link.html?id=' + id;
    } else {
      const created = await api('/links', { method: 'POST', body });
      location.href = '/link.html?id=' + created.id;
    }
  } catch (err) {
    setErrors(form, serverErrorsToMap(err));
    showMsg(msg, err.message);
    btn.disabled = false;
  }
});

if (authed) init();
