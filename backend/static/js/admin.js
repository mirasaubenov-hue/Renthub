async function loadTab(tabName) {
  const container = document.getElementById('admin-content');
  if (!container) return;

  container.innerHTML = '<p>Жүктелуде...</p>';

  try {
    if (tabName === 'analytics') {
      const res = await fetch('/api/admin/analytics');
      const data = await res.json();

      const suspiciousRows = (data.suspicious_activity || [])
        .map(
          (u) => `
          <tr style="background:#fef2f2; color:#991b1b;">
            <td>#${u.id} — ${u.name} (${u.email})</td>
            <td>Хабарлама (1 сағ): <strong>${u.recent_messages}</strong></td>
            <td>Шағымдар: <strong>${u.report_count}</strong></td>
          </tr>
        `
        )
        .join('');

      container.innerHTML = `
        <h2>📊 Dashboard & Analytics</h2>
        <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:16px; margin:20px 0;">
          <div style="background:#fff; padding:18px; border-radius:8px; border:1px solid #e2e8f0;">
            <div>Қолданушылар</div>
            <strong style="font-size:24px;">${data.total_users ?? 0}</strong>
          </div>
          <div style="background:#fff; padding:18px; border-radius:8px; border:1px solid #e2e8f0;">
            <div>Модерациядағы пәтерлер</div>
            <strong style="font-size:24px;">${data.pending_properties ?? 0}</strong>
          </div>
          <div style="background:#fff; padding:18px; border-radius:8px; border:1px solid #e2e8f0;">
            <div>Түскен төлемдер</div>
            <strong style="font-size:24px;">${Number(data.total_revenue || 0).toLocaleString()} ₸</strong>
          </div>
          <div style="background:#fff; padding:18px; border-radius:8px; border:1px solid #e2e8f0;">
            <div>Ашық шағымдар</div>
            <strong style="font-size:24px;">${data.open_reports ?? 0}</strong>
          </div>
        </div>

        <h3 style="margin-top:24px;">⚠️ Suspicious Activity (Күдікті белсенділік)</h3>
        ${
          suspiciousRows
            ? `<table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; background:#fff;">
                 <tbody>${suspiciousRows}</tbody>
               </table>`
            : `<div style="background:#fffbeb; border:1px solid #f59e0b; color:#92400e; padding:12px; border-radius:6px;">
                 Қазір күдікті белсенділік тіркелген жоқ.
               </div>`
        }
      `;
      return;
    }

    if (tabName === 'users') {
      const res = await fetch('/api/admin/users');
      const users = await res.json();
      container.innerHTML = `
        <h2>👥 Users</h2>
        <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; background:#fff;">
          <thead>
            <tr><th>ID</th><th>Аты</th><th>Email</th><th>Рөлі</th><th>Статусы</th><th>Әрекет</th></tr>
          </thead>
          <tbody>
            ${users
              .map(
                (u) => `
              <tr>
                <td>${u.id}</td>
                <td>${u.name}</td>
                <td>${u.email}</td>
                <td>${u.role}</td>
                <td>${u.is_blocked ? '🚫 Бұғатталған' : '✅ Белсенді'}</td>
                <td>
                  <button onclick="toggleBlock(${u.id})">
                    ${u.is_blocked ? 'Бұғаттан шығару' : 'Бұғаттау'}
                  </button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `;
      return;
    }

    if (tabName === 'properties') {
      const res = await fetch('/api/admin/properties');
      const props = await res.json();
      container.innerHTML = `
        <h2>🏠 Properties (Moderation)</h2>
        <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; background:#fff;">
          <thead>
            <tr><th>ID</th><th>Атауы</th><th>Қала</th><th>Бағасы</th><th>Модерация</th><th>Әрекет</th></tr>
          </thead>
          <tbody>
            ${props
              .map(
                (p) => `
              <tr>
                <td>${p.id}</td>
                <td>${p.title}</td>
                <td>${p.city}</td>
                <td>${Number(p.price).toLocaleString()} ₸</td>
                <td><strong>${p.moderation_status}</strong></td>
                <td>
                  <button onclick="moderateProp(${p.id}, 'approved')">Approve</button>
                  <button onclick="moderateProp(${p.id}, 'rejected')">Reject</button>
                </td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `;
      return;
    }

    if (tabName === 'applications') {
      const res = await fetch('/api/applications');
      const apps = await res.json();
      container.innerHTML = `
        <h2>📄 Applications</h2>
        <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; background:#fff;">
          <thead>
            <tr><th>ID</th><th>Пәтер</th><th>Жұмысы</th><th>Табысы</th><th>Статусы</th></tr>
          </thead>
          <tbody>
            ${apps
              .map(
                (a) => `
              <tr>
                <td>${a.id}</td>
                <td>${a.property_title || a.property_id}</td>
                <td>${a.employment}</td>
                <td>${Number(a.income).toLocaleString()} ₸</td>
                <td>${a.status}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `;
      return;
    }

    if (tabName === 'reports') {
      const res = await fetch('/api/admin/reports');
      const reports = await res.json();
      container.innerHTML = `
        <h2>🚩 Reports</h2>
        <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; background:#fff;">
          <thead>
            <tr><th>ID</th><th>Пәтер</th><th>Шағымданушы</th><th>Себебі</th><th>Статусы</th></tr>
          </thead>
          <tbody>
            ${
              reports.length
                ? reports
                    .map(
                      (r) => `
                <tr>
                  <td>${r.id}</td>
                  <td>${r.property_title || r.property_id}</td>
                  <td>${r.reporter_name || r.reporter_id}</td>
                  <td>${r.reason}</td>
                  <td>${r.status}</td>
                </tr>
              `
                    )
                    .join('')
                : '<tr><td colspan="5">Шағымдар жоқ</td></tr>'
            }
          </tbody>
        </table>
      `;
      return;
    }

    if (tabName === 'payments') {
      const res = await fetch('/api/payments/history');
      const txList = await res.json();
      container.innerHTML = `
        <h2>💳 Payments</h2>
        <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; background:#fff;">
          <thead>
            <tr><th>Код</th><th>Сомасы</th><th>Түрі</th><th>Статусы</th><th>Күні</th></tr>
          </thead>
          <tbody>
            ${txList
              .map(
                (t) => `
              <tr>
                <td>${t.code}</td>
                <td>${t.amount}</td>
                <td>${t.type}</td>
                <td>${t.status}</td>
                <td>${t.date}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
      `;
      return;
    }

    // reviews және messages бөлімдері үшін дайын күй
    container.innerHTML = `
      <h2>${tabName === 'reviews' ? '⭐ Reviews' : '💬 Messages'}</h2>
      <p>Бұл бөлім бойынша деректер кестесі дайын (қажет болса арнайы API қосуға болады).</p>
    `;
  } catch (err) {
    console.error(err);
    container.innerHTML = `<p style="color:red;">Деректерді жүктеу кезінде қате шықты.</p>`;
  }
}

async function toggleBlock(userId) {
  await fetch(`/api/admin/users/${userId}/toggle-block`, { method: 'POST' });
  loadTab('users');
}

async function moderateProp(propId, action) {
  let reason = '';
  if (action === 'rejected') {
    reason = prompt('Қабылдамау себебін жазыңыз:') || 'Талаптарға сай емес';
  }
  await fetch(`/api/admin/properties/${propId}/moderate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, reason }),
  });
  loadTab('properties');
}

// Бет ашылғанда бірінші Dashboard жүктеу
document.addEventListener('DOMContentLoaded', () => {
  loadTab('analytics');
});