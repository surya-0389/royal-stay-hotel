const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname)));

// Data directory
const DATA_DIR = path.join(__dirname, 'data');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const HOTEL_INFO_FILE = path.join(DATA_DIR, 'hotel-info.json');
const PAYMENTS_FILE = path.join(DATA_DIR, 'payments.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// Default hotel data
const DEFAULT_HOTEL_INFO = {
  hotelName: 'Royal Stay Hotel',
  tagline: 'Luxury Comfort. Unforgettable Moments.',
  address: '123 Grand Avenue, Luxury District, Mumbai, Maharashtra 400001',
  phone: '+91 98765 43210',
  email: 'bookings@royalstayhotel.com',
  checkIn: '2:00 PM',
  checkOut: '11:00 AM',
  roomTypes: [
    { name: 'Deluxe Room', price: 4500, capacity: '2 Guests', size: '350 sq ft', image: 'assets/images/deluxe-room.jpg', description: 'Cozy elegance with premium bedding, smart TV and city view.' },
    { name: 'Executive Suite', price: 7500, capacity: '4 Guests', size: '550 sq ft', image: 'assets/images/executive-suite.jpg', description: 'Spacious suite with living area, workspace and luxury bath.' },
    { name: 'Presidential Suite', price: 15000, capacity: '6 Guests', size: '850 sq ft', image: 'assets/images/presidential-suite.jpg', description: 'The ultimate luxury with panoramic views, dining area and butler service.' }
  ],
  marriageHalls: [
    { name: 'Grand Ballroom', price: 120000, capacity: '500 Guests', size: '6000 sq ft', image: 'assets/images/grand-ballroom.jpg', description: 'Majestic chandeliers, grand stage and royal seating for big celebrations.' },
    { name: 'Royal Garden Hall', price: 85000, capacity: '300 Guests', size: '4000 sq ft', image: 'assets/images/royal-garden-hall.jpg', description: 'Open-air garden bliss with fairy lights and floral arches.' },
    { name: 'Crystal Banquet', price: 60000, capacity: '200 Guests', size: '2500 sq ft', image: 'assets/images/crystal-banquet.jpg', description: 'Contemporary banquet with ambient lighting and polished dance floor.' }
  ],
  amenities: ['Free Wi-Fi', 'Swimming Pool', 'Spa & Wellness', '24/7 Room Service', 'Free Parking', 'Conference Rooms']
};

// Initialize files if missing
const initFile = (file, defaultData) => {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(defaultData, null, 2));
  }
};
initFile(BOOKINGS_FILE, []);
initFile(PAYMENTS_FILE, []);
initFile(HOTEL_INFO_FILE, DEFAULT_HOTEL_INFO);

// Read/Write helpers
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

// Simple admin token store (in-memory)
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
let adminTokens = {};

const authenticateAdmin = (req, res, next) => {
  const token = req.headers['authorization'];
  if (!token || !adminTokens[token]) {
    return res.status(401).json({ error: 'Unauthorized. Admin login required.' });
  }
  next();
};

// ---------- Public API ----------

// Get hotel info
app.get('/api/hotel-info', (req, res) => {
  res.json(readJson(HOTEL_INFO_FILE));
});

// Create a booking
app.post('/api/bookings', (req, res) => {
  const bookings = readJson(BOOKINGS_FILE);
  const booking = {
    id: uuidv4(),
    ...req.body,
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  bookings.push(booking);
  writeJson(BOOKINGS_FILE, bookings);
  res.status(201).json({ success: true, booking });
});

// Get all bookings (admin)
app.get('/api/bookings', authenticateAdmin, (req, res) => {
  const bookings = readJson(BOOKINGS_FILE).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(bookings);
});

// Update booking status (admin)
app.put('/api/bookings/:id/status', authenticateAdmin, (req, res) => {
  const { status } = req.body;
  const allowed = ['pending', 'confirmed', 'cancelled'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'Invalid status' });

  const bookings = readJson(BOOKINGS_FILE);
  const idx = bookings.findIndex(b => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Booking not found' });

  bookings[idx].status = status;
  writeJson(BOOKINGS_FILE, bookings);
  res.json({ success: true, booking: bookings[idx] });
});

// Process payment (simulated)
app.post('/api/payment', (req, res) => {
  const { bookingId, amount, method, customerName } = req.body;
  const payments = readJson(PAYMENTS_FILE);
  const payment = {
    id: uuidv4(),
    bookingId,
    amount,
    method,
    customerName,
    status: 'success',
    transactionId: 'TXN' + Math.floor(100000 + Math.random() * 900000),
    paidAt: new Date().toISOString()
  };
  payments.push(payment);
  writeJson(PAYMENTS_FILE, payments);

  // Mark booking confirmed
  const bookings = readJson(BOOKINGS_FILE);
  const bIdx = bookings.findIndex(b => b.id === bookingId);
  if (bIdx !== -1) {
    bookings[bIdx].status = 'confirmed';
    bookings[bIdx].paymentId = payment.id;
    writeJson(BOOKINGS_FILE, bookings);
  }

  res.json({ success: true, payment });
});

// Get payments (admin)
app.get('/api/payments', authenticateAdmin, (req, res) => {
  const payments = readJson(PAYMENTS_FILE).sort((a, b) => new Date(b.paidAt) - new Date(a.paidAt));
  res.json(payments);
});

// ---------- Admin API ----------

// Admin login
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    const token = 'admin_' + uuidv4();
    adminTokens[token] = true;
    return res.json({ success: true, token });
  }
  res.status(401).json({ error: 'Invalid admin password.' });
});

// Update hotel info (admin only)
app.put('/api/hotel-info', authenticateAdmin, (req, res) => {
  writeJson(HOTEL_INFO_FILE, req.body);
  res.json({ success: true, message: 'Hotel information updated.' });
});

// Logout
app.post('/api/admin/logout', authenticateAdmin, (req, res) => {
  const token = req.headers['authorization'];
  delete adminTokens[token];
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`Royal Stay Hotel server running at http://localhost:${PORT}`);
});
