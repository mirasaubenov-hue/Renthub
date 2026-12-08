function getActiveUserId() {
  const params = new URLSearchParams(window.location.search);
  const qUid = params.get('user_id');
  if (qUid && !Number.isNaN(Number(qUid))) {
    const uid = Number(qUid);
    localStorage.setItem('activeUserId', String(uid));
    return uid;
  }
  const savedUid = localStorage.getItem('activeUserId');
  if (savedUid && !Number.isNaN(Number(savedUid))) {
    return Number(savedUid);
  }
  return 1;
}

function setActiveUserId(uid) {
  localStorage.setItem('activeUserId', String(uid));
  const select = document.getElementById('notif-user-select');
  if (select) select.value = String(uid);
  fetchNotifications();
}

function ensureNavbarBell() {
  if (document.getElementById('notif-btn')) return;

  const isMessenger = window.location.pathname.includes('messages');
  const topPx = isMessenger ? 64 : 16;
  const currentUid = getActiveUserId();

  const wrapper = document.createElement('div');
  wrapper.className = 'notif-wrapper';
  wrapper.style.cssText = `position: fixed; top: ${topPx}px; right: 28px; z-index: 1000; display: flex; align-items: center; gap: 6px;`;

  wrapper.innerHTML = `
    <select id="notif-user-select" onchange="setActiveUserId(this.value)" title="Қолданушыны ауыстыру" style="
      padding: 6px 8px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    ">
      <option value="1" ${currentUid === 1 ? 'selected' : ''}>User 1</option>
      <option value="2" ${currentUid === 2 ? 'selected' : ''}>User 2</option>
    </select>

    <div style="position: relative;">
      <button id="notif-btn" onclick="toggleNotifDropdown()" style="
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 12px;
        cursor: pointer;
        border-radius: 10px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 14px;
        font-weight: 600;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
        line-height: 1;
      ">
        <span style="font-size: 15px; line-height: 1;">🔔</span>
        <span id="notif-badge" style="
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 18px;
          height: 18px;
          padding: 0 5px;
          border-radius: 999px;
          background: #64748b;
          color: #ffffff;
          font-size: 11px;
          font-weight: 700;
          line-height: 1;
          position: static;
        ">0</span>
      </button>

      <div id="notif-dropdown" style="
        display: none;
        position: absolute;
        right: 0;
        top: 44px;
        width: 320px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        box-shadow: 0 10px 25px rgba(15, 23, 42, 0.14);
        z-index: 1001;
        overflow: hidden;
      ">
        <div style="
          padding: 10px 14px;
          border-bottom: 1px solid #e2e8f0;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          background: #f8fafc;
        ">
          <strong style="font-size: 13px; color: #0f172a;">Хабарландырулар</strong>
          <a href="#" onclick="markAllRead(event)" style="
            font-size: 12px;
            color: #2563eb;
            text-decoration: none;
            white-space: nowrap;
          ">Оқылды деп белгілеу</a>
        </div>
        <div id="notif-list" style="max-height: 300px; overflow-y: auto; padding: 8px;"></div>
      </div>
    </div>
  `;

  document.body.appendChild(wrapper);
}

function toggleNotifDropdown() {
  const dd = document.getElementById('notif-dropdown');
  if (!dd) return;
  const isHidden = dd.style.display === 'none' || !dd.style.display;
  dd.style.display = isHidden ? 'block' : 'none';
  if (isHidden) {
    fetchNotifications();
  }
}

async function fetchNotifications() {
  try {
    let uid = getActiveUserId();
    let res = await fetch(`/api/notifications?user_id=${uid}&_=${Date.now()}`, {
      cache: 'no-store'
    });
    if (!res.ok) return;
    let list = await res.json();
    let unreadCount = list.filter((n) => !n.is_read).length;

    // Егер ағымдағы user_id-де оқылмаған хабарландыру 0 болса, екінші қолданушыда (1 немесе 2) бар-жоғын тексеру
    if (unreadCount === 0) {
      const otherUid = uid === 2 ? 1 : 2;
      const otherRes = await fetch(`/api/notifications?user_id=${otherUid}&_=${Date.now()}`, {
        cache: 'no-store'
      });
      if (otherRes.ok) {
        const otherList = await otherRes.json();
        const otherUnread = otherList.filter((n) => !n.is_read).length;
        if (otherUnread > 0) {
          uid = otherUid;
          list = otherList;
          unreadCount = otherUnread;
          localStorage.setItem('activeUserId', String(uid));
          const select = document.getElementById('notif-user-select');
          if (select) select.value = String(uid);
        }
      }
    }

    const badge = document.getElementById('notif-badge');
    if (badge) {
      badge.textContent = unreadCount;
      badge.style.background = unreadCount > 0 ? '#dc2626' : '#64748b';
    }

    const container = document.getElementById('notif-list');
    if (!container) return;

    if (!list.length) {
      container.innerHTML = '<div style="padding: 12px; color: #64748b; font-size: 13px; text-align: center;">Хабарландыру жоқ</div>';
      return;
    }

    container.innerHTML = list
      .map(
        (n) => `
        <div style="
          padding: 9px 10px;
          margin-bottom: 6px;
          border-radius: 8px;
          border: 1px solid #f1f5f9;
          background: ${n.is_read ? '#ffffff' : '#eff6ff'};
        ">
          <div style="font-weight: 600; font-size: 13px; color: #0f172a; margin-bottom: 2px;">${n.title}</div>
          <div style="font-size: 12px; color: #334155;">${n.message}</div>
          ${n.link ? `<a href="${n.link}" style="display: inline-block; margin-top: 4px; font-size: 12px; color: #2563eb;">Ашу →</a>` : ''}
        </div>
      `
      )
      .join('');
  } catch (e) {
    console.error('Notification fetch failed:', e);
  }
}

async function markAllRead(e) {
  if (e) e.preventDefault();
  const uid = getActiveUserId();
  await fetch(`/api/notifications/read-all?user_id=${uid}`, { method: 'POST' });
  fetchNotifications();
}

(function hookMessageSend() {
  if (window.__notifFetchHooked) return;
  window.__notifFetchHooked = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    const res = await origFetch(...args);
    const url = typeof args[0] === 'string' ? args[0] : (args[0] && args[0].url) || '';
    const method = ((args[1] && args[1].method) || (args[0] && args[0].method) || 'GET').toUpperCase();
    if (url.includes('/api/messages') && method === 'POST' && res.ok) {
      setTimeout(fetchNotifications, 150);
    }
    return res;
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  ensureNavbarBell();
  fetchNotifications();
  setInterval(fetchNotifications, 3000);
});