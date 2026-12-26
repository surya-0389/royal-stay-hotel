/* ==========================================================================
   ROYAL STAY HOTEL - Admin Panel Logic
   ========================================================================== */

const API = 'http://localhost:3000/api';
let token = sessionStorage.getItem('adminToken');

// ---------- Guard admin pages ----------
function requireAdmin() {
  if (!token) {
    window.location.href = 'admin/login.html';
  }
}
requireAdmin();

// ---------- Logout ----------
const logoutBtn = document.getElementById('admin-logout');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    await fetch(`${API}/admin/logout`, {
      method: 'POST',
      headers: { Authorization: token }
    });
    sessionStorage.removeItem('adminToken');
    token = null;
    window.location.href = 'admin/login.html';
  });
}

const authHeaders = () => ({ 'Content-Type': 'application/json', Authorization: token });

// ---------- Dashboard ----------
const bookingsTable = document.getElementById('admin-bookings-table');
const paymentsTable = document.getElementById('admin-payments-table');
const statTotal = document.getElementById('stat-total');
const statConfirmed = document.getElementById('stat-confirmed');
const statPending = document.getElementById('stat-pending');
const statRevenue = document.getElementById('stat-revenue');

async function loadAdminData() {
  try {
    const [bRes, pRes] = await Promise.all([
      fetch(`${API}/bookings`, { headers: authHeaders() }),
      fetch(`${API}/payments`, { headers: authHeaders() })
    ]);
    const bookings = await bRes.json();
    const payments = await pRes.json();

    // Stats
    if (statTotal) statTotal.textContent = bookings.length;
    if (statConfirmed) statConfirmed.textContent = bookings.filter(b => b.status === 'confirmed').length;
    if (statPending) statPending.textContent = bookings.filter(b => b.status === 'pending').length;
    const revenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    if (statRevenue) statRevenue.textContent = '₹' + revenue.toLocaleString();

    // Bookings table
    if (bookingsTable) {
      bookingsTable.innerHTML = bookings.map(b => `
        <tr>
          <td>#${b.id.slice(-6)}</td>
          <td>${b.name}</td>
          <td>${b.type}</td>
          <td>${b.checkIn} → ${b.checkOut}</td>
          <td>₹${(b.price || 0).toLocaleString()}</td>
          <td><span class="status-badge status-${b.status}">${b.status}</span></td>
          <td>${new Date(b.createdAt).toLocaleDateString()}</td>
        </tr>
      `).join('');
    }

    // Payments table
    if (paymentsTable) {
      paymentsTable.innerHTML = payments.map(p => `
        <tr>
          <td>${p.transactionId}</td>
          <td>${p.customerName}</td>
          <td>#${p.bookingId.slice(-6)}</td>
          <td>₹${p.amount.toLocaleString()}</td>
          <td>${p.method}</td>
          <td><span class="status-badge status-confirmed">Success</span></td>
          <td>${new Date(p.paidAt).toLocaleDateString()}</td>
        </tr>
      `).join('');
    }
  } catch (err) {
    console.error('Admin load error', err);
    alert('Failed to load admin data. Please login again.');
    sessionStorage.removeItem('adminToken');
    window.location.href = 'admin/login.html';
  }
}

// ---------- Hotel info editor ----------
const hotelInfoForm = document.getElementById('admin-hotel-info');
if (hotelInfoForm) {
  async function loadInfo() {
    try {
      const res = await fetch(`${API}/hotel-info`);
      const info = await res.json();
      document.getElementById('info-name').value = info.hotelName;
      document.getElementById('info-tagline').value = info.tagline;
      document.getElementById('info-address').value = info.address;
      document.getElementById('info-phone').value = info.phone;
      document.getElementById('info-email').value = info.email;
      document.getElementById('info-checkin').value = info.checkIn;
      document.getElementById('info-checkout').value = info.checkOut;
    } catch (err) {
      console.error(err);
    }
  }
  loadInfo();

  hotelInfoForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = hotelInfoForm.querySelector('button[type="submit"]');
    const original = btn.textContent;
    btn.textContent = 'Saving...';
    btn.disabled = true;

    const payload = {
      hotelName: document.getElementById('info-name').value,
      tagline: document.getElementById('info-tagline').value,
      address: document.getElementById('info-address').value,
      phone: document.getElementById('info-phone').value,
      email: document.getElementById('info-email').value,
      checkIn: document.getElementById('info-checkin').value,
      checkOut: document.getElementById('info-checkout').value
    };

    try {
      const res = await fetch(`${API}/hotel-info`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showAlert('Hotel information updated successfully!', 'success');
      } else {
        showAlert('Failed to update information.', 'error');
      }
    } catch (err) {
      showAlert('Server error.', 'error');
    } finally {
      btn.textContent = original;
      btn.disabled = false;
    }
  });
}

function showAlert(msg, type) {
  const el = document.getElementById('admin-alert');
  if (!el) return;
  el.className = `alert alert-${type}`;
  el.textContent = msg;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 4000);
}

// ---------- Admin login ----------
const adminLoginForm = document.getElementById('admin-login-form');
if (adminLoginForm) {
  adminLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = adminLoginForm.querySelector('button[type="submit"]');
    const original = btn.textContent;
    btn.textContent = 'Signing in...';
    btn.disabled = true;

    const password = document.getElementById('admin-password').value;

    try {
      const res = await fetch(`${API}/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      const data = await res.json();
      if (data.success) {
        token = data.token;
        sessionStorage.setItem('adminToken', token);
        window.location.href = 'admin/dashboard.html';
      } else {
        showLoginError(data.error || 'Invalid password');
      }
    } catch (err) {
      showLoginError('Server not reachable. Start the backend.');
    } finally {
      btn.textContent = original;
      btn.disabled = false;
    }
  });

  function showLoginError(msg) {
    let el = document.getElementById('login-error');
    if (!el) {
      el = document.createElement('div');
      el.id = 'login-error';
      el.className = 'alert alert-error';
      el.style.display = 'block';
      adminLoginForm.prepend(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
  }
}

// Run dashboard load if on dashboard page
if (bookingsTable || paymentsTable) {
  loadAdminData();
}
