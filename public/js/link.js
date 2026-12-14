const authed = requireAuth();
renderNav();

const id = new URLSearchParams(location.search).get('id');
const msg = document.getElementById('msg');

function bars(elId, rows) {
  const el = document.getElementById(elId);
  if (!rows.length) { el.innerHTML = '<span style="color:var(--muted)">Нет данных</span>'; return; }
  const sum = rows.reduce((s, r) => s + r.count, 0);
  el.innerHTML = rows.map(r => {
    const pct = Math.round(r.count * 100 / sum);
    return `<div class="bar-row">
      <div class="bar-top"><span>${esc(r.name)}</span><span>${r.count} (${pct}%)</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div></div>`;
  }).join('');
}

async function load() {
  if (!id) { showMsg(msg, 'Не указан id ссылки'); return; }
  try {
    const s = await api('/links/' + encodeURIComponent(id) + '/stats');
    const l = s.link;
    document.getElementById('content').hidden = false;
    document.getElementById('title').textContent = l.title || l.shortCode;
    const a = document.getElementById('shortUrl');
    a.href = l.shortUrl; a.textContent = l.shortUrl;
    document.getElementById('origUrl').textContent = l.originalUrl;
    document.getElementById('editBtn').href = '/form.html?id=' + l.id;
    document.getElementById('meta').innerHTML = `
      <span class="badge ${l.status}">${STATUS_LABEL[l.status]}</span>
      <span>Создана: ${fmtDate(l.createdAt)}</span>
      <span>Действует до: ${l.expiresAt ? fmtDate(l.expiresAt) : 'без ограничения'}</span>`;
    document.getElementById('copyBtn').addEventListener('click', async (e) => {
      await copyText(l.shortUrl);
      e.target.textContent = 'Скопировано ✓';
      setTimeout(() => { e.target.textContent = 'Копировать'; }, 1500);
    });

    document.getElementById('total').textContent = s.total;
    document.getElementById('last7').textContent = s.byDay.slice(-7).reduce((n, d) => n + d.count, 0);
    document.getElementById('today').textContent = s.byDay[s.byDay.length - 1].count;

    const max = Math.max(1, ...s.byDay.map(d => d.count));
    document.getElementById('chart').innerHTML = s.byDay.map(d =>
      `<div class="col ${d.count ? '' : 'zero'}" style="height:${Math.max(2, d.count * 100 / max)}%" title="${d.date}: ${d.count}"></div>`).join('');
    document.getElementById('axisFrom').textContent = s.byDay[0].date;
    document.getElementById('axisTo').textContent = s.byDay[s.byDay.length - 1].date;

    bars('byDevice', s.byDevice);
    bars('byBrowser', s.byBrowser);
    bars('byReferrer', s.byReferrer);

    document.getElementById('recent').innerHTML = s.recent.length
      ? s.recent.map(c => `<tr><td>${fmtDate(c.createdAt)}</td><td>${esc(c.device)}</td><td>${esc(c.browser)}</td><td>${esc(c.referer || '—')}</td><td>${esc(c.ip)}</td></tr>`).join('')
      : '<tr><td colspan="5" style="color:var(--muted)">Переходов пока не было</td></tr>';
  } catch (err) {
    showMsg(msg, err.message);
  }
}
if (authed) load();
