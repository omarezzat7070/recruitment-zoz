// ---------- Auth storage ----------
const Auth = {
  getToken() { return localStorage.getItem('token'); },
  getUser() {
    try { return JSON.parse(localStorage.getItem('user') || 'null'); }
    catch { return null; }
  },
  save(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },
  logout() {
    Auth.clear();
    window.location.href = '/login.html';
  }
};

// Redirects to login if not authenticated, or to login if role doesn't match.
function guardRole(expectedRole) {
  const user = Auth.getUser();
  const token = Auth.getToken();
  if (!token || !user) {
    window.location.href = '/login.html';
    return null;
  }
  if (expectedRole && user.role !== expectedRole) {
    window.location.href = '/login.html';
    return null;
  }
  return user;
}

// ---------- API helper ----------
// If body is a FormData instance, Content-Type is left for the browser to set (multipart boundary).
async function apiFetch(path, { method = 'GET', body = null, isForm = false } = {}) {
  const headers = {};
  const token = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isForm && body) headers['Content-Type'] = 'application/json';

  const res = await fetch(path, {
    method,
    headers,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined
  });

  let data = {};
  try { data = await res.json(); } catch { /* no body */ }

  if (!res.ok) {
    if (res.status === 401) {
      Auth.clear();
      window.location.href = '/login.html';
    }
    throw new Error(data.message || 'Something went wrong.');
  }
  return data;
}

// ---------- Notification bell ----------
// Call once per page: initNotifBell() - expects #notifBellBtn, #notifCount, #notifPanel in the DOM
async function initNotifBell() {
  const btn = document.getElementById('notifBellBtn');
  const countEl = document.getElementById('notifCount');
  const panel = document.getElementById('notifPanel');
  if (!btn || !countEl || !panel) return;

  btn.addEventListener('click', () => panel.classList.toggle('open'));
  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && !btn.contains(e.target)) panel.classList.remove('open');
  });

  async function refresh() {
    try {
      const data = await apiFetch('/api/notifications');
      countEl.textContent = data.count;
      countEl.style.display = data.count > 0 ? 'flex' : 'none';

      if (!data.notifications.length) {
        panel.innerHTML = '<div class="notif-empty">No interviews in the next 24 hours.</div>';
        return;
      }

      panel.innerHTML = data.notifications.map((n) => `
        <div class="notif-item">
          <div class="type">${n.type}</div>
          <div><strong>${escapeHtml(n.candidateName)}</strong></div>
          <div>${new Date(n.time).toLocaleString()}</div>
        </div>
      `).join('');
    } catch {
      // Fail silently - notifications are non-critical
    }
  }

  refresh();
  setInterval(refresh, 60000);
}

// ---------- Small utilities ----------
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toDatetimeLocal(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function statusBadge(status) {
  return `<span class="badge ${status}">${status}</span>`;
}

function showAlert(container, message, type = 'error') {
  container.innerHTML = `<div class="alert ${type}">${escapeHtml(message)}</div>`;
}

// Mobile sidebar nav toggle: expects a button with class `nav-toggle` inside the `.sidebar`
document.addEventListener('DOMContentLoaded', () => {
  const sidebar = document.querySelector('.sidebar');
  const toggle = document.querySelector('.nav-toggle');
  if (!sidebar || !toggle) return;

  // Toggle open/close
  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    sidebar.classList.toggle('nav-open');
  });

  // Close when clicking outside
  document.addEventListener('click', (e) => {
    if (!sidebar.contains(e.target) && sidebar.classList.contains('nav-open')) {
      sidebar.classList.remove('nav-open');
    }
  });
});
