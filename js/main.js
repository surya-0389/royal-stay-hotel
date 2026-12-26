/* ==========================================================================
   ROYAL STAY HOTEL - Frontend Logic
   Booking • Payment • Animations
   ========================================================================== */

const API = 'http://localhost:3000/api';

// ---------- Navbar scroll effect ----------
const navbar = document.querySelector('.navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 60) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

// ---------- Reveal on scroll ----------
const revealEls = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('active');
  });
}, { threshold: 0.1 });
revealEls.forEach(el => observer.observe(el));

// ---------- Fetch hotel info & populate ----------
async function loadHotelInfo() {
  try {
    const res = await fetch(`${API}/hotel-info`);
    const info = await res.json();

    // Footer contact
    const footerPhone = document.getElementById('footer-phone');
    const footerEmail = document.getElementById('footer-email');
    const footerAddress = document.getElementById('footer-address');
    if (footerPhone) footerPhone.textContent = info.phone;
    if (footerEmail) footerEmail.textContent = info.email;
    if (footerAddress) footerAddress.textContent = info.address;

    // Check-in / check-out on contact page
    const ci = document.getElementById('ci-value');
    const co = document.getElementById('co-value');
    if (ci) ci.textContent = info.checkIn;
    if (co) co.textContent = info.checkOut;

    // Rooms
    const roomsGrid = document.getElementById('rooms-grid');
    if (roomsGrid && info.roomTypes) {
      roomsGrid.innerHTML = info.roomTypes.map(r => roomCard(r, 'room')).join('');
    }

    // Marriage halls
    const hallsGrid = document.getElementById('halls-grid');
    if (hallsGrid && info.marriageHalls) {
      hallsGrid.innerHTML = info.marriageHalls.map(r => roomCard(r, 'hall')).join('');
    }
  } catch (err) {
    console.error('Failed to load hotel info', err);
  }
}

function roomCard(item, type) {
  return `
    <div class="card reveal">
      <div class="card-img float-img">
        ${type === 'room' ? '🛏️' : '🏛️'}
      </div>
      <div class="card-badge">Best Seller</div>
      <div class="card-content">
        <h3>${item.name}</h3>
        <p>${item.capacity} • ${item.size}</p>
        <div class="card-meta">
          <span>₹${item.price.toLocaleString()}</span>
          <span>/night</span>
        </div>
      </div>
      <div class="cta-strip">
        <span class="card-price">₹${item.price.toLocaleString()}<span>per ${type === 'room' ? 'night' : 'event'}</span></span>
        <a href="booking.html?type=${encodeURIComponent(item.name)}&price=${item.price}" class="btn btn-primary btn-block">Book Now</a>
      </div>
    </div>
  `;
}

// ---------- Booking form ----------
const bookingForm = document.getElementById('booking-form');
if (bookingForm) {
  // Pre-fill type & price from URL query
  const params = new URLSearchParams(window.location.search);
  const typeSel = document.getElementById('booking-type');
  const priceInput = document.getElementById('booking-price');

  if (params.get('type') && typeSel) typeSel.value = params.get('type');
  if (params.get('price') && priceInput) priceInput.value = params.get('price');

  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = bookingForm.querySelector('button[type="submit"]');
    const original = btn.textContent;
    btn.textContent = 'Processing...';
    btn.disabled = true;

    const formData = {
      type: document.getElementById('booking-type').value,
      name: document.getElementById('guest-name').value,
      email: document.getElementById('guest-email').value,
      phone: document.getElementById('guest-phone').value,
      checkIn: document.getElementById('check-in-date').value,
      checkOut: document.getElementById('check-out-date').value,
      guests: document.getElementById('guest-count').value,
      specialRequests: document.getElementById('special-requests').value,
      price: parseInt(document.getElementById('booking-price').value || '0')
    };

    try {
      const res = await fetch(`${API}/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        // Store booking id to payment page
        sessionStorage.setItem('pendingBookingId', data.booking.id);
        sessionStorage.setItem('pendingAmount', data.booking.price);
        window.location.href = 'payment.html';
      } else {
        alert('Booking failed. Please try again.');
      }
    } catch (err) {
      alert('Server error. Make sure the backend is running.');
    } finally {
      btn.textContent = original;
      btn.disabled = false;
    }
  });
}

// ---------- Payment page ----------
const paymentForm = document.getElementById('payment-form');
if (paymentForm) {
  const bookingId = sessionStorage.getItem('pendingBookingId');
  const amount = sessionStorage.getItem('pendingAmount');
  const amountDisplay = document.getElementById('pay-amount');
  if (amountDisplay) amountDisplay.textContent = '₹' + parseInt(amount).toLocaleString();

  // Order summary
  const summary = document.getElementById('order-summary');
  if (summary && amount) {
    summary.innerHTML = `
      <div class="payment-item"><span>Booking Total</span><span>₹${parseInt(amount).toLocaleString()}</span></div>
      <div class="payment-item total"><span>Amount to Pay</span><span>₹${parseInt(amount).toLocaleString()}</span></div>
    `;
  }

  paymentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = paymentForm.querySelector('button[type="submit"]');
    const original = btn.textContent;
    btn.textContent = 'Processing Payment...';
    btn.disabled = true;

    const payload = {
      bookingId,
      amount: parseInt(amount),
      method: document.getElementById('pay-method').value,
      customerName: document.getElementById('pay-name').value
    };

    try {
      const res = await fetch(`${API}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (data.success) {
        sessionStorage.removeItem('pendingBookingId');
        sessionStorage.removeItem('pendingAmount');
        document.getElementById('payment-success').style.display = 'block';
        paymentForm.style.display = 'none';
        document.getElementById('txn-id').textContent = data.payment.transactionId;
      } else {
        alert('Payment failed. Please try again.');
      }
    } catch (err) {
      alert('Server error.');
    } finally {
      btn.textContent = original;
      btn.disabled = false;
    }
  });
}

// ---------- Contact form ----------
const contactForm = document.getElementById('contact-form');
if (contactForm) {
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Thank you! Your message has been sent. We will get back to you soon.');
    contactForm.reset();
  });
}

// Load on DOM ready
document.addEventListener('DOMContentLoaded', loadHotelInfo);
