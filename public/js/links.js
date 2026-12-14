const authed = requireAuth();
renderNav();

const user = getUser();
const state = { page: 1, limit: 8, q: '', all: false };
const listEl = document.getElementById('list');
const msg = document.getElementById('msg');

async function load() {
  showMsg(msg, '');
  try {
    const params = new URLSearchParams({ page: state.page, limit: state.limit });
    if (state.q) params.set('q', state.q);
    if (state.all) params.set('scope', 'all');
    const data = await api('/links?' + params);
    render(data);
  } catch (err) {
    showMsg(msg, err.message);
  }
}

function render(data) {
  if (!data.items.length) {
    listEl.innerHTML = '<div class="empty">Ссылок пока нет. Нажмите «Новая ссылка», чтобы создать первую.</div>';
  } else {
    listEl.innerHTML = data.items.map(l => `
      <article class="item">
        <div class="item-main">
          <div class="short">
            <a href="${esc(l.shortUrl)}" target="_blank" rel="noopener">${esc(l.shortUrl)}</a>
            <button class="btn small ghost" data-copy="${esc(l.shortUrl)}">Копировать</button>
          </div>
          <div class="orig" title="${esc(l.originalUrl)}">${l.title ? '<b>' + esc(l.title) + '</b> — ' : ''}${esc(l.originalUrl)}</div>
          <div class="meta">
            <span class="badge ${l.status}">${STATUS_LABEL[l.status]}</span>
            <span>Переходов: <b>${l.clicks}</b></span>
            <span>Создана: ${fmtDate(l.createdAt)}</span>
            ${l.User ? `<span>Автор: ${esc(l.User.name)}</span>` : ''}
          </div>
        </div>
        <div class="item-actions">
          <a class="btn small" href="/link.html?id=${l.id}">Статистика</a>
          <a class="btn small ghost" href="/form.html?id=${l.id}">Изменить</a>
          <button class="btn small danger" data-del="${l.id}">Удалить</button>
        </div>
      </article>`).join('');
  }
  const pages = Math.max(1, Math.ceil(data.total / data.limit));
  document.getElementById('pager').hidden = pages <= 1;
  document.getElementById('pageInfo').textContent = `Страница ${data.page} из ${pages} (всего ${data.total})`;
  document.getElementById('prev').disabled = data.page <= 1;
  document.getElementById('next').disabled = data.page >= pages;
}

// Копирование и удаление (делегирование событий)
listEl.addEventListener('click', async (e) => {
  const copyBtn = e.target.closest('[data-copy]');
  if (copyBtn) {
    const ok = await copyText(copyBtn.dataset.copy);
    const old = copyBtn.textContent;
    copyBtn.textContent = ok ? 'Скопировано ✓' : 'Ошибка';
    setTimeout(() => { copyBtn.textContent = old; }, 1500);
    return;
  }
  const delBtn = e.target.closest('[data-del]');
  if (delBtn) {
    if (!confirm('Удалить ссылку вместе со всей статистикой?')) return;
    try {
      await api('/links/' + delBtn.dataset.del, { method: 'DELETE' });
      load();
    } catch (err) { showMsg(msg, err.message); }
  }
});

document.getElementById('prev').addEventListener('click', () => { state.page--; load(); });
document.getElementById('next').addEventListener('click', () => { state.page++; load(); });

let timer;
document.getElementById('search').addEventListener('input', (e) => {
  clearTimeout(timer);
  timer = setTimeout(() => { state.q = e.target.value.trim(); state.page = 1; load(); }, 300);
});

// Возможности администратора
if (user && user.role === 'admin') {
  document.getElementById('allWrap').hidden = false;
  document.getElementById('allChk').addEventListener('change', (e) => {
    state.all = e.target.checked;
    state.page = 1;
    document.getElementById('pageTitle').textContent = state.all ? 'Все ссылки' : 'Мои ссылки';
    load();
  });
  loadAdminPanel();
}

async function loadAdminPanel() {
  try {
    const [stats, users] = await Promise.all([api('/admin/stats'), api('/admin/users')]);
    document.getElementById('adminPanel').hidden = false;
    document.getElementById('sysStats').innerHTML = `
      <div class="stat"><b>${stats.users}</b>пользователей</div>
      <div class="stat"><b>${stats.links}</b>ссылок</div>
      <div class="stat"><b>${stats.clicks}</b>переходов</div>`;
    document.getElementById('usersBody').innerHTML = users.map(u => `
      <tr><td>${u.id}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.role}</td><td>${u.links}</td><td>${fmtDate(u.createdAt)}</td></tr>`).join('');
  } catch (err) { showMsg(msg, err.message); }
}

if (authed) load();
