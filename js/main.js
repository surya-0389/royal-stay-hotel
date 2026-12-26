/* ==========================================================================
   ROYAL STAY HOTEL - Frontend Logic v2
   Booking • Payment • Animations • 3D Tilt • Counters
   ========================================================================== */

const API = '/api';
let hotelInfoCache = null;

/* ---------- Helpers ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

function toast(msg, type = 'success') {
  let el = $('.toast');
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

/* ---------- Preloader ---------- */
window.addEventListener('load', () => {
  setTimeout(() => {
    const pre = $('.preloader');
    if (pre) pre.classList.add('hidden');
  }, 450);
});
// Fallback in case load already fired
setTimeout(() => { const pre = $('.preloader'); if (pre) pre.classList.add('hidden'); }, 2500);

/* ---------- Scroll progress + navbar + back-to-top ---------- */
const navbar = $('.navbar');
const progressBar = $('.scroll-progress');
const backTop = $('.back-to-top');

function onScroll() {
  const y = window.scrollY;
  if (navbar) navbar.classList.toggle('scrolled', y > 60);
  if (progressBar) {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
  }
  if (backTop) backTop.classList.toggle('show', y > 500);
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

if (backTop) backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ---------- Cursor glow ---------- */
const glow = $('.cursor-glow');
if (glow) {
  window.addEventListener('mousemove', (e) => {
    glow.style.left = e.clientX + 'px';
    glow.style.top = e.clientY + 'px';
  }, { passive: true });
}

/* ---------- Mobile nav ---------- */
const navToggle = $('.nav-toggle');
const navLinks = $('.nav-links');
if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => navLinks.classList.toggle('open'));
  $$('a', navLinks).forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));
}

/* ---------- Reveal on scroll ---------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('active');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.08 });

function observeReveals(root = document) {
  $$('.reveal', root).forEach(el => {
    if (!el.classList.contains('active')) revealObserver.observe(el);
  });
}
observeReveals();

/* ---------- 3D tilt effect ---------- */
function initTilt(root = document) {
  $$('.card', root).forEach(card => {
    if (card._tiltBound) return;
    card._tiltBound = true;
    card.addEventListener('mousemove', (e) => {
      if (window.matchMedia('(hover: none)').matches) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(1000px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-6px)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

/* ---------- Animated counters ---------- */
const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || '';
    const dur = 1600;
    const start = performance.now();
    const prefix = el.dataset.prefix || '';
    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.floor(target * eased).toLocaleString('en-IN') + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    counterObserver.unobserve(el);
  });
}, { threshold: 0.4 });

function initCounters() { $$('[data-count]').forEach(el => counterObserver.observe(el)); }
initCounters();

/* ---------- Load hotel info & render ---------- */
async function loadHotelInfo() {
  try {
    const res = await fetch(`${API}/hotel-info`);
    const info = await res.json();
    hotelInfoCache = info;

    // Footer contact
    const fp = $('#footer-phone'), fe = $('#footer-email'), fa = $('#footer-address');
    if (fp) fp.textContent = info.phone;
    if (fe) fe.textContent = info.email;
    if (fa) fa.textContent = info.address;

    // Brand name
    $$('.js-hotel-name').forEach(el => { el.textContent = info.hotelName; });
    $$('.js-tagline').forEach(el => { el.textContent = info.tagline; });

    // Check-in / check-out
    const ci = $('#ci-value'), co = $('#co-value');
    if (ci) ci.textContent = info.checkIn;
    if (co) co.textContent = info.checkOut;

    // Rooms grid
    const roomsGrid = $('#rooms-grid');
    if (roomsGrid && info.roomTypes) {
     roomsGrid.innerHTML = info.roomTypes.map((r, i) => itemCard(r, 'room', i)).join('');
      initTilt(roomsGrid);
      observeReveals(roomsGrid);
    }

    // Halls grid
    const hallsGrid = $('#halls-grid');
    if (hallsGrid && info.marriageHalls) {
      hallsGrid.innerHTML = info.marriageHalls.map((r, i) => itemCard(r, 'hall', i)).join('');
      initTilt(hallsGrid);
      observeReveals(hallsGrid);
    }

    // Amenities
    const amenGrid = $('#amenities-grid');
    if (amenGrid && info.amenities) {
      amenGrid.innerHTML = info.amenities.map(a => `<div class="amenity reveal"><span class="dot"></span>${a}</div>`).join('');
      observeReveals(amenGrid);
    }

    // Gallery (built from room/hall images)
    const gallery = $('#gallery-grid');
    if (gallery) {
      const items = [
        { img: info.roomTypes[0]?.image, title: info.roomTypes[0]?.name, sub: 'Rooms', cls: 'tall' },
        { img: info.marriageHalls[0]?.image, title: info.marriageHalls[0]?.name, sub: 'Marriage Hall', cls: 'wide' },
        { img: info.roomTypes[1]?.image, title: info.roomTypes[1]?.name, sub: 'Rooms', cls: '' },
        { img: info.roomTypes[2]?.image, title: info.roomTypes[2]?.name, sub: 'Rooms', cls: '' },
        { img: info.marriageHalls[1]?.image, title: info.marriageHalls[1]?.name, sub: 'Marriage Hall', cls: '' },
        { img: info.marriageHalls[2]?.image, title: info.marriageHalls[2]?.name, sub: 'Banquet', cls: 'wide' }
      ].filter(x => x.img);
      gallery.innerHTML = items.map(it => `
        <div class="gallery-item ${it.cls} reveal">
          <img src="${it.img}" alt="${it.title}" loading="lazy">
          <div class="gallery-caption"><p>${it.sub}</p><h4>${it.title}</h4></div>
        </div>`).join('');
      observeReveals(gallery);
    }

    // Populate booking type select if present
    const typeSel = $('#booking-type');
    if (typeSel && typeSel.tagName === 'SELECT') {
      typeSel.innerHTML = `
        <optgroup label="🛏️ Rooms">
          ${info.roomTypes.map(r => `<option value="${r.name}" data-price="${r.price}" data-kind="room">${r.name} — ${money(r.price)}/night</option>`).join('')}
        </optgroup>
        <optgroup label="🏛️ Marriage Halls">
          ${info.marriageHalls.map(h => `<option value="${h.name}" data-price="${h.price}" data-kind="hall">${h.name} — ${money(h.price)}/event</option>`).join('')}
        </optgroup>`;
      // Pre-select from URL query (?type=Deluxe%20Room)
      const params = new URLSearchParams(location.search);
      const t = params.get('type');
      if (t) Array.from(typeSel.options).forEach(o => { if (o.value === t) typeSel.value = t; });
      updateBookingSummary();
    }
  } catch (err) {
    console.error('Failed to load hotel info', err);
  }
}

function itemCard(item, type, idx) {
  const per = type === 'room' ? 'night' : 'event';
  const badge = type === 'room' ? (idx === 0 ? 'Best Seller' : 'Luxury') : 'Grand Venue';
  const badgeCls = type === 'hall' ? 'hall' : '';
  return `
    <div class="card reveal reveal-delay-${(idx % 3) + 1}">
      <div class="card-img">
        <span class="card-badge ${badgeCls}">${badge}</span>
        <img src="${item.image || ''}" alt="${item.name}" loading="lazy" onerror="this.style.display='none'">
      </div>
      <div class="card-content">
        <h3>${item.name}</h3>
        <p class="card-desc">${item.description || ''}</p>
        <div class="card-meta">
          <span class="chip">👥 ${item.capacity}</span>
          <span class="chip">📐 ${item.size}</span>
        </div>
        <div class="card-footer">
          <div class="card-price">${money(item.price)}<span>per ${per}</span></div>
          <a href="booking.html?type=${encodeURIComponent(item.name)}" class="btn btn-primary btn-sm">Book Now →</a>
        </div>
      </div>
    </div>`;
}

/* ---------- Home search widget ---------- */
const searchBtn = $('#search-btn');
if (searchBtn) {
  searchBtn.addEventListener('click', () => {
    const ci = $('#search-checkin')?.value;
    const co = $('#search-checkout')?.value;
    const g = $('#search-guests')?.value;
    sessionStorage.setItem('prefill', JSON.stringify({ checkIn: ci, checkOut: co, guests: g }));
    window.location.href = 'rooms.html';
  });
}

/* ---------- Booking page ---------- */
const bookingForm = $('#booking-form');

function getSelectedOption() {
  const sel = $('#booking-type');
  if (!sel || sel.selectedIndex < 0) return null;
  const opt = sel.options[sel.selectedIndex];
  return { name: sel.value, price: parseInt(opt.dataset.price || '0'), kind: opt.dataset.kind || 'room' };
}

function calcNights() {
  const a = $('#check-in-date')?.value, b = $('#check-out-date')?.value;
  if (!a || !b) return 0;
  const diff = (new Date(b) - new Date(a)) / (1000 * 60 * 60 * 24);
  return diff > 0 ? Math.round(diff) : 0;
}

function updateBookingSummary() {
  const sel = getSelectedOption();
  const summary = $('#booking-summary');
  if (!sel || !summary) return;

  const nights = sel.kind === 'room' ? calcNights() : 1;
  const units = sel.kind === 'room' ? Math.max(nights, 0) : 1;
  const total = sel.price * units;
  const unitLabel = sel.kind === 'room' ? `${nights} night${nights === 1 ? '' : 's'}` : '1 event';

  // min date = today
  const today = new Date().toISOString().split('T')[0];
  const ciEl = $('#check-in-date'), coEl = $('#check-out-date');
  if (ciEl && ciEl.min !== today) { ciEl.min = today; if (!ciEl.value) ciEl.value = today; }
  if (coEl && coEl.min !== today) {
    coEl.min = today;
    if (!coEl.value) {
      const t = new Date(); t.setDate(t.getDate() + 1);
      coEl.value = t.toISOString().split('T')[0];
    }
  }

  summary.innerHTML = `
    <div class="summary-row"><span>Selected</span><strong>${sel.name}</strong></div>
    <div class="summary-row"><span>Type</span><strong>${sel.kind === 'room' ? 'Room Stay' : 'Marriage / Event Hall'}</strong></div>
    <div class="summary-row"><span>Rate</span><strong>${money(sel.price)} / ${sel.kind === 'room' ? 'night' : 'event'}</strong></div>
    <div class="summary-row"><span>${sel.kind === 'room' ? 'Nights' : 'Duration'}</span><strong>${sel.kind === 'room' ? nights : '1 Event'}</strong></div>
    <div class="summary-row total"><span>Estimated Total</span><strong>${money(total)}</strong></div>
    <p class="summary-note">✓ Free cancellation up to 24 hours before check-in<br>✓ Check-in ${hotelInfoCache?.checkIn || '2:00 PM'} • Check-out ${hotelInfoCache?.checkOut || '11:00 AM'}</p>`;

  return { sel, nights, total, units };
}

if (bookingForm) {
  // Apply search prefill
  try {
    const pf = JSON.parse(sessionStorage.getItem('prefill') || 'null');
    if (pf) {
      if (pf.checkIn && $('#check-in-date')) $('#check-in-date').value = pf.checkIn;
      if (pf.checkOut && $('#check-out-date')) $('#check-out-date').value = pf.checkOut;
      if (pf.guests && $('#guest-count')) $('#guest-count').value = pf.guests.replace(/\D/g, '') || '2';
      sessionStorage.removeItem('prefill');
    }
  } catch (e) {}

  const typeSel = $('#booking-type');
  if (typeSel) typeSel.addEventListener('change', updateBookingSummary);
  ['#check-in-date', '#check-out-date'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('change', updateBookingSummary);
  });
  if (hotelInfoCache) updateBookingSummary();

  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const info = updateBookingSummary();
    if (!info || !info.sel) return toast('Please select a room or hall', 'error');
    if (!info.nights && info.sel.kind === 'room') return toast('Check-out must be after check-in', 'error');

    const btn = $('button[type="submit"]', bookingForm);
    const original = btn.textContent;
    btn.textContent = 'Processing...';
    btn.disabled = true;

    const formData = {
      type: info.sel.name,
      kind: info.sel.kind,
      name: $('#guest-name').value.trim(),
      email: $('#guest-email').value.trim(),
      phone: $('#guest-phone').value.trim(),
      checkIn: $('#check-in-date').value,
      checkOut: $('#check-out-date').value,
      guests: $('#guest-count').value,
      nights: info.sel.kind === 'room' ? info.nights : 1,
      specialRequests: $('#special-requests').value.trim(),
      price: info.total
    };

    try {
      const res = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        sessionStorage.setItem('pendingBooking', JSON.stringify(data.booking));
        window.location.href = 'payment.html';
      } else {
        toast(data.error || 'Booking failed. Please try again.', 'error');
      }
    } catch (err) {
      toast('Server error. Make sure the backend is running.', 'error');
    } finally {
      btn.textContent = original;
      btn.disabled = false;
    }
  });
}

/* ---------- Payment page ---------- */
const paymentForm = $('#payment-form');
let selectedMethod = 'Credit Card';

if (paymentForm) {
  let booking = null;
  try { booking = JSON.parse(sessionStorage.getItem('pendingBooking') || 'null'); } catch (e) {}
  const amount = booking?.price || 0;

  // Order summary
  const summary = $('#order-summary');
  if (summary) {
    if (booking) {
      const start = booking.checkIn ? new Date(booking.checkIn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';
      const end = booking.checkOut ? new Date(booking.checkOut).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
      summary.innerHTML = `
        <div class="payment-item"><span>Guest</span><span>${booking.name}</span></div>
        <div class="payment-item"><span>Booking</span><span>${booking.type}${booking.kind === 'room' ? ` × ${booking.nights} night(s)` : ' (Event)'}</span></div>
        <div class="payment-item"><span>${booking.kind === 'room' ? 'Stay' : 'Event Date'}</span><span>${start}${end ? ' → ' + end : ''}</span></div>
        <div class="payment-item"><span>Guests</span><span>${booking.guests}</span></div>
        <div class="payment-item total"><span>Amount Payable</span><span>${money(amount)}</span></div>`;
      if ($('#pay-name')) $('#pay-name').value = booking.name || '';
    } else {
      summary.innerHTML = `<div class="payment-item"><span>No booking found</span><span>—</span></div>`;
    }
  }
  const payAmt = $('#pay-amount');
  if (payAmt) payAmt.textContent = Number(amount).toLocaleString('en-IN');

  // Payment method chips
  $$('.pay-method').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.pay-method').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedMethod = btn.dataset.method;
    });
  });

  // Card input formatting
  const cardEl = $('#pay-card');
  if (cardEl) cardEl.addEventListener('input', () => {
    let v = cardEl.value.replace(/\D/g, '').slice(0, 16);
    cardEl.value = v.replace(/(.{4})/g, '$1 ').trim();
  });
  const expEl = $('#pay-expiry');
  if (expEl) expEl.addEventListener('input', () => {
    let v = expEl.value.replace(/\D/g, '').slice(0, 4);
    if (v.length > 2) v = v.slice(0, 2) + '/' + v.slice(2);
    expEl.value = v;
  });

  paymentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!booking) return toast('No pending booking found. Please book first.', 'error');

    const btn = $('button[type="submit"]', paymentForm);
    const original = btn.textContent;
    btn.textContent = 'Processing Payment...';
    btn.disabled = true;

    try {
      const res = await fetch(`${API}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: booking.id, amount, method: selectedMethod, customerName: booking.name })
      });
      const data = await res.json();
      if (data.success) {
        sessionStorage.removeItem('pendingBooking');
        paymentForm.style.display = 'none';
        const ok = $('#payment-success');
        ok.style.display = 'block';
        if ($('#txn-id')) $('#txn-id').textContent = data.payment.transactionId;
        if ($('.payment-order')) $('.payment-order').style.display = 'none';
        toast('Payment successful! Booking confirmed.');
      } else {
        toast('Payment failed. Please try again.', 'error');
      }
    } catch (err) {
      toast('Server error.', 'error');
    } finally {
      btn.textContent = original;
      btn.disabled = false;
    }
  });
}

/* ---------- Contact form ---------- */
const contactForm = $('#contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    toast('Thank you! Your message has been sent. We will get back to you soon.');
    contactForm.reset();
  });
}

/* ---------- Init ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  await loadHotelInfo();
  initTilt();
  observeReveals();
  initCounters();
  if (bookingForm) updateBookingSummary();
});