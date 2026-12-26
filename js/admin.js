/* ==========================================================================
   ROYAL STAY HOTEL - Admin Panel Logic v2
   Dashboard • Charts • Booking Controls • Full Website Editor
   ========================================================================== */

const API = '/api';
let token = sessionStorage.getItem('adminToken') || localStorage.getItem('adminToken');
let hotelInfo = null;
let chartInstance = null;

const LOGIN_URL = '/admin/login.html';
const DASHBOARD_URL = '/admin/dashboard.html';

const authHeaders = () => ({ 'Content-Type': 'application/json', Authorization: token });

/* ---------- Toast ---------- */
function toast(msg, type = 'success') {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  el.classList.toggle('success', type === 'success');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('show'), 3200);
}

/* ---------- Login page ---------- */
const adminLoginForm = document.getElementById('admin-login-form');
if (adminLoginForm) {
  const passInput = document.getElementById('admin-password');
  const toggleBtn = document.getElementById('toggle-password');
  const capsWarn = document.getElementById('caps-warning');
  const rememberBox = document.getElementById('remember-me');
  const card = document.getElementById('login-card');
  const submitBtn = document.getElementById('login-submit');
  const submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;

  // Show / hide password
  if (toggleBtn && passInput) {
    toggleBtn.addEventListener('click', () => {
      const showing = passInput.type === 'text';
      passInput.type = showing ? 'password' : 'text';
      toggleBtn.textContent = showing ? '👁️' : '🙈';
      toggleBtn.title = showing ? 'Show password' : 'Hide password';
      passInput.focus();
    });
  }

  // Caps Lock detection
  if (passInput && capsWarn) {
    const checkCaps = (e) => {
      if (typeof e.getModifierState === 'function') {
        capsWarn.classList.toggle('show', e.getModifierState('CapsLock'));
      }
    };
    passInput.addEventListener('keydown', checkCaps);
    passInput.addEventListener('keyup', checkCaps);
    passInput.addEventListener('blur', () => capsWarn.classList.remove('show'));
  }

  // Click demo password to auto-fill
  const demoCode = document.querySelector('.demo-hint code');
  if (demoCode && passInput) {
    demoCode.style.cursor = 'pointer';
    demoCode.title = 'Click to fill';
    demoCode.addEventListener('click', () => {
      passInput.value = demoCode.textContent.trim();
      passInput.focus();
      toast('Password filled — click Sign In.');
    });
  }

  adminLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = submitBtn || adminLoginForm.querySelector('button[type="submit"]');

    // Clear previous error
    const prevErr = document.getElementById('login-error');
    if (prevErr) prevErr.style.display = 'none';

    btn.disabled = true;
    btn.classList.add('loading');
    if (submitLabel) submitLabel.textContent = 'Verifying...';

    const password = passInput.value;

    try {
      const res = await fetch(`${API}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await res.json();
      if (data.success) {
        token = data.token;
        if (rememberBox && rememberBox.checked) {
          localStorage.setItem('adminToken', token);
        } else {
          sessionStorage.setItem('adminToken', token);
        }
        if (submitLabel) submitLabel.textContent = 'Welcome back!';
        window.location.href = DASHBOARD_URL;
        return;
      }
      showLoginError(data.error || 'Invalid password');
    } catch (err) {
      showLoginError('Server not reachable. Start the backend first.');
    } finally {
      btn.disabled = false;
      btn.classList.remove('loading');
      if (submitLabel) submitLabel.textContent = 'Sign In';
    }
  });

  function showLoginError(msg) {
    let el = document.getElementById('login-error');
    if (!el) {
      el = document.createElement('div');
      el.id = 'login-error';
      el.className = 'alert alert-error';
      adminLoginForm.parentNode.insertBefore(el, adminLoginForm);
    }
    el.textContent = msg;
    el.style.display = 'block';
    if (card) {
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
    }
    toast(msg, 'error');
  }
}

/* ---------- Dashboard ---------- */
const dashboardRoot = document.getElementById('admin-dashboard');
let allBookings = [];
let allPayments = [];

if (dashboardRoot) {
  if (!token) {
    window.location.href = LOGIN_URL;
  } else {
    initDashboard();
  }
}

async function initDashboard() {
  // Logout
  const logoutBtn = document.getElementById('admin-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try { await fetch(`${API}/admin/logout`, { method: 'POST', headers: authHeaders() }); } catch (e) {}
      sessionStorage.removeItem('adminToken');
      localStorage.removeItem('adminToken');
      token = null;
      window.location.href = LOGIN_URL;
    });
  }

  // Tabs
  document.querySelectorAll('.admin-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.admin-pane').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      const pane = document.getElementById('pane-' + tab.dataset.tab);
      if (pane) pane.classList.add('active');
      if (tab.dataset.tab === 'overview' && chartInstance) chartInstance.resize();
    });
  });

  // Search bookings
  const searchInput = document.getElementById('booking-search');
  if (searchInput) {
    searchInput.addEventListener('input', () => renderBookings(searchInput.value.trim().toLowerCase()));
  }

  await Promise.all([loadData(), loadInfo()]);
  initEditors();
  bindInfoForm();
}

/* ---------- Load bookings + payments ---------- */
async function loadData() {
  try {
    const [bRes, pRes] = await Promise.all([
      fetch(`${API}/bookings`, { headers: authHeaders() }),
      fetch(`${API}/payments`, { headers: authHeaders() })
    ]);
    if (bRes.status === 401 || pRes.status === 401) throw new Error('unauthorized');

    allBookings = await bRes.json();
    allPayments = await pRes.json();

    renderStats();
    renderRecent();
    renderBookings();
    renderPayments();
    renderChart();
  } catch (err) {
    sessionStorage.removeItem('adminToken');
    window.location.href = LOGIN_URL;
  }
}

function renderStats() {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set('stat-total', allBookings.length);
  set('stat-confirmed', allBookings.filter(b => b.status === 'confirmed').length);
  set('stat-pending', allBookings.filter(b => b.status === 'pending').length);
  const revenue = allPayments.reduce((s, p) => s + Number(p.amount || 0), 0);
  set('stat-revenue', '₹' + revenue.toLocaleString('en-IN'));
}

function renderRecent() {
  const tbody = document.getElementById('admin-recent-table');
  if (!tbody) return;
  const recent = allBookings.slice(0, 5);
  if (!recent.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5">No bookings yet. New bookings will appear here.</td></tr>`;
    return;
  }
  tbody.innerHTML = recent.map(b => `
    <tr>
      <td>#${String(b.id).slice(-6).toUpperCase()}</td>
      <td><strong style="color:var(--text)">${b.name || '—'}</strong></td>
      <td>${b.type || '—'}</td>
      <td>₹${Number(b.price || 0).toLocaleString('en-IN')}</td>
      <td><span class="status-badge status-${b.status}">${b.status}</span></td>
    </tr>`).join('');
}

function renderBookings(query = '') {
  const tbody = document.getElementById('admin-bookings-table');
  if (!tbody) return;

  const list = query
    ? allBookings.filter(b =>
        (b.name || '').toLowerCase().includes(query) ||
        (b.email || '').toLowerCase().includes(query) ||
        (b.type || '').toLowerCase().includes(query) ||
        (b.phone || '').toLowerCase().includes(query))
    : allBookings;

  if (!list.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="8">No bookings found.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(b => {
    const actions = b.status === 'pending'
      ? `<button class="btn btn-gold btn-sm js-confirm" data-id="${b.id}">Confirm</button>
         <button class="btn btn-outline btn-sm js-cancel" data-id="${b.id}">Cancel</button>`
      : b.status === 'confirmed'
        ? `<button class="btn btn-outline btn-sm js-cancel" data-id="${b.id}">Cancel</button>`
        : `<button class="btn btn-outline btn-sm js-confirm" data-id="${b.id}">Restore</button>`;
    return `
      <tr>
        <td>#${String(b.id).slice(-6).toUpperCase()}</td>
        <td><strong style="color:var(--text)">${b.name || '—'}</strong><br><small>${b.phone || ''}${b.email ? ' • ' + b.email : ''}</small></td>
        <td>${b.type || '—'}${b.kind === 'room' && b.nights ? ` × ${b.nights}n` : ''}</td>
        <td>${b.checkIn || '—'} → ${b.checkOut || '—'}</td>
        <td>₹${Number(b.price || 0).toLocaleString('en-IN')}</td>
        <td><span class="status-badge status-${b.status}">${b.status}</span></td>
        <td>${new Date(b.createdAt).toLocaleDateString('en-IN')}</td>
        <td>${actions}</td>
      </tr>`;
  }).join('');

  tbody.querySelectorAll('.js-confirm').forEach(btn =>
    btn.addEventListener('click', () => updateBookingStatus(btn.dataset.id, 'confirmed')));
  tbody.querySelectorAll('.js-cancel').forEach(btn =>
    btn.addEventListener('click', () => updateBookingStatus(btn.dataset.id, 'cancelled')));
}

async function updateBookingStatus(id, status) {
  try {
    const res = await fetch(`${API}/bookings/${id}/status`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ status })
    });
    if (!res.ok) throw new Error();
    toast(`Booking marked as ${status}.`);
    await loadData();
  } catch (err) {
    toast('Could not update booking.', 'error');
  }
}

function renderPayments() {
  const tbody = document.getElementById('admin-payments-table');
  if (!tbody) return;
  if (!allPayments.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No payments yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = allPayments.map(p => `
    <tr>
      <td><strong style="color:var(--gold-light)">${p.transactionId}</strong></td>
      <td>${p.customerName || '—'}</td>
      <td>#${String(p.bookingId || '').slice(-6).toUpperCase()}</td>
      <td>₹${Number(p.amount || 0).toLocaleString('en-IN')}</td>
      <td>${p.method || '—'}</td>
      <td><span class="status-badge status-confirmed">${p.status || 'success'}</span></td>
      <td>${new Date(p.paidAt).toLocaleDateString('en-IN')}</td>
    </tr>`).join('');
}

function renderChart() {
  const canvas = document.getElementById('revenue-chart');
  if (!canvas || !window.Chart) return;

  if (chartInstance) chartInstance.destroy();

  // Group revenue by last 7 days
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push({
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      key: d.toISOString().split('T')[0],
      total: 0
    });
  }
  allPayments.forEach(p => {
    const k = (p.paidAt || '').split('T')[0];
    const day = days.find(d => d.key === k);
    if (day) day.total += Number(p.amount || 0);
  });

  chartInstance = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: days.map(d => d.label),
      datasets: [{
        label: 'Revenue (₹)',
        data: days.map(d => d.total),
        backgroundColor: 'rgba(233, 69, 96, 0.65)',
        hoverBackgroundColor: 'rgba(212, 175, 55, 0.9)',
        borderRadius: 10,
        borderSkipped: false,
        maxBarThickness: 46
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: (ctx) => ' ₹' + Number(ctx.raw).toLocaleString('en-IN') }
        }
      },
      scales: {
        x: { grid: { display: false }, ticks: { color: '#b9b9c9' } },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(255,255,255,0.06)' },
          ticks: { color: '#b9b9c9', callback: (v) => '₹' + Number(v).toLocaleString('en-IN') }
        }
      }
    }
  });
}

/* ---------- Website content editor ---------- */
async function loadInfo() {
  try {
    const res = await fetch(`${API}/hotel-info`);
    hotelInfo = await res.json();
  } catch (e) {
    hotelInfo = null;
  }
  if (hotelInfo) fillInfoForm();
}

function fillInfoForm() {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
  set('info-name', hotelInfo.hotelName);
  set('info-tagline', hotelInfo.tagline);
  set('info-address', hotelInfo.address);
  set('info-phone', hotelInfo.phone);
  set('info-email', hotelInfo.email);
  set('info-checkin', hotelInfo.checkIn);
  set('info-checkout', hotelInfo.checkOut);
  set('info-amenities', (hotelInfo.amenities || []).join(', '));
  renderEditors();
}

function editorItemHtml(data = {}, kind = 'room') {
  return `
    <div class="editor-item">
      <button type="button" class="remove-item" title="Remove">✕</button>
      <div class="grid-4">
        <div class="form-group"><label>Name</label><input type="text" data-field="name" value="${(data.name || '').replace(/"/g, '&quot;')}" required></div>
        <div class="form-group"><label>Price (₹)</label><input type="number" data-field="price" min="0" value="${data.price ?? 0}" required></div>
        <div class="form-group"><label>Capacity</label><input type="text" data-field="capacity" value="${(data.capacity || '').replace(/"/g, '&quot;')}"></div>
        <div class="form-group"><label>Size</label><input type="text" data-field="size" value="${(data.size || '').replace(/"/g, '&quot;')}"></div>
      </div>
      <div class="grid-2">
        <div class="form-group"><label>Image Path</label><input type="text" data-field="image" value="${(data.image || '').replace(/"/g, '&quot;')}"></div>
        <div class="form-group"><label>Description</label><input type="text" data-field="description" value="${(data.description || '').replace(/"/g, '&quot;')}"></div>
      </div>
    </div>`;
}

function renderEditors() {
  const rooms = document.getElementById('rooms-editor');
  const halls = document.getElementById('halls-editor');
  if (rooms) rooms.innerHTML = (hotelInfo.roomTypes || []).map(r => editorItemHtml(r, 'room')).join('');
  if (halls) halls.innerHTML = (hotelInfo.marriageHalls || []).map(h => editorItemHtml(h, 'hall')).join('');
  bindRemoveButtons();
}

function bindRemoveButtons() {
  document.querySelectorAll('.editor-item .remove-item').forEach(btn => {
    if (btn._bound) return;
    btn._bound = true;
    btn.addEventListener('click', () => {
      const item = btn.closest('.editor-item');
      if (item) item.remove();
    });
  });
}

function initEditors() {
  const addRoom = document.getElementById('add-room');
  const addHall = document.getElementById('add-hall');
  if (addRoom) addRoom.addEventListener('click', () => {
    document.getElementById('rooms-editor').insertAdjacentHTML('beforeend', editorItemHtml({ name: 'New Room', price: 5000, capacity: '2 Guests', size: '300 sq ft', image: '', description: '' }, 'room'));
    bindRemoveButtons();
  });
  if (addHall) addHall.addEventListener('click', () => {
    document.getElementById('halls-editor').insertAdjacentHTML('beforeend', editorItemHtml({ name: 'New Hall', price: 50000, capacity: '200 Guests', size: '2000 sq ft', image: '', description: '' }, 'hall'));
    bindRemoveButtons();
  });
  bindRemoveButtons();
}

function readEditor(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return [];
  return Array.from(container.querySelectorAll('.editor-item')).map(item => ({
    name: item.querySelector('[data-field="name"]').value.trim(),
    price: parseInt(item.querySelector('[data-field="price"]').value || '0'),
    capacity: item.querySelector('[data-field="capacity"]').value.trim(),
    size: item.querySelector('[data-field="size"]').value.trim(),
    image: item.querySelector('[data-field="image"]').value.trim(),
    description: item.querySelector('[data-field="description"]').value.trim()
  })).filter(x => x.name);
}

function bindInfoForm() {
  const form = document.getElementById('admin-hotel-info');
  if (!form) return;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]');
    const original = btn.textContent;
    btn.textContent = 'Saving...';
    btn.disabled = true;

    const payload = {
      ...(hotelInfo || {}),
      hotelName: document.getElementById('info-name').value.trim(),
      tagline: document.getElementById('info-tagline').value.trim(),
      address: document.getElementById('info-address').value.trim(),
      phone: document.getElementById('info-phone').value.trim(),
      email: document.getElementById('info-email').value.trim(),
      checkIn: document.getElementById('info-checkin').value.trim(),
      checkOut: document.getElementById('info-checkout').value.trim(),
      roomTypes: readEditor('rooms-editor'),
      marriageHalls: readEditor('halls-editor'),
      amenities: document.getElementById('info-amenities').value.split(',').map(s => s.trim()).filter(Boolean)
    };

    try {
      const res = await fetch(`${API}/hotel-info`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        hotelInfo = payload;
        toast('Website information updated successfully!');
      } else if (res.status === 401) {
        sessionStorage.removeItem('adminToken');
        window.location.href = LOGIN_URL;
      } else {
        toast('Failed to update information.', 'error');
      }
    } catch (err) {
      toast('Server error.', 'error');
    } finally {
      btn.textContent = original;
      btn.disabled = false;
    }
  });
}