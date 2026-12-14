// Общие функции клиента: токен, запросы к API, вспомогательные утилиты
const TOKEN_KEY = 'token';
const USER_KEY = 'user';

const getToken = () => localStorage.getItem(TOKEN_KEY);
const getUser = () => { try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch (e) { return null; } };

function setAuth(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  location.href = '/login.html';
}

function requireAuth() {
  if (!getToken()) { location.href = '/login.html'; return false; }
  return true;
}

// Обёртка над fetch: добавляет токен, разбирает JSON, превращает ошибки в исключения
async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (getToken()) headers.Authorization = 'Bearer ' + getToken();

  let res;
  try {
    res = await fetch('/api' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch (e) {
    throw new Error('Нет связи с сервером');
  }
  const data = await res.json().catch(() => ({}));

  // Токен просрочен или неверный: выходим (кроме страницы входа)
  if (res.status === 401 && getToken() && !path.startsWith('/auth/login')) logout();

  if (!res.ok) {
    const err = new Error(data.error || 'Ошибка запроса');
    err.status = res.status;
    err.errors = data.errors || [];
    throw err;
  }
  return data;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fmtDate(d) {
  return d ? new Date(d).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) : '—';
}

function showMsg(el, text, type = 'error') {
  el.textContent = text || '';
  el.className = 'msg ' + type;
  el.hidden = !text;
}

// Подсветка ошибок под полями формы: map = { fieldName: 'текст' }
function setErrors(form, map = {}) {
  form.querySelectorAll('.err').forEach(e => { e.textContent = ''; });
  form.querySelectorAll('input').forEach(i => i.classList.remove('invalid'));
  Object.entries(map).forEach(([name, text]) => {
    const input = form.querySelector(`[name="${name}"]`);
    const err = form.querySelector(`.err[data-for="${name}"]`);
    if (input) input.classList.add('invalid');
    if (err) err.textContent = text;
  });
}

function serverErrorsToMap(err) {
  const map = {};
  (err.errors || []).forEach(e => { if (!map[e.field]) map[e.field] = e.message; });
  return map;
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const t = document.createElement('textarea');
    t.value = text; document.body.appendChild(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); return ok;
  }
}

function renderNav() {
  const u = getUser();
  document.getElementById('nav').innerHTML = `
    <div class="nav-inner">
      <a class="brand" href="/links.html">🔗 Shortener</a>
      <div class="nav-right">
        <span>${esc(u && u.name)} ${u && u.role === 'admin' ? '<span class="badge admin">admin</span>' : ''}</span>
        <button class="btn small ghost" id="logoutBtn">Выйти</button>
      </div>
    </div>`;
  document.getElementById('logoutBtn').addEventListener('click', logout);
}

const STATUS_LABEL = { active: 'Активна', expired: 'Истекла', disabled: 'Отключена' };
