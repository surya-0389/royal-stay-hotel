# 👑 Royal Stay Hotel

Hotel booking website with luxury rooms, marriage halls, online payment, and a full admin management panel.

## 🔗 Links

| What | URL |
|------|-----|
| GitHub Repo | https://github.com/surya-0389/royal-stay-hotel |
| Local Site | http://localhost:3000 |
| Admin Login | http://localhost:3000/admin/login.html |

## 🚀 Deploy Permanently (Render — Free, One Click)

1. Open **https://render.com/deploy?repo=https://github.com/surya-0389/royal-stay-hotel**
2. Sign in with GitHub (if asked).
3. Render reads `render.yaml` automatically — optionally enter a custom `ADMIN_PASSWORD`.
4. Click **Deploy Blueprint** and wait ~2 minutes.
5. Your permanent site: `https://royal-stay-hotel-surya0389.onrender.com`

> Note: On Render's free tier the disk is ephemeral — redeploys reset data files.
> For production, connect a persistent database or attach a paid disk.

## 🛠 Run Locally

```bash
npm install
npm start
# open http://localhost:3000
```

## 🌐 Share Online Instantly (one click)

Double-click **`start-public.bat`** — it will:
1. Start the hotel server if it isn't running
2. Open two public tunnels (Cloudflare + Serveo for backup)
3. Print the live Website and Admin links and save them to `SHARE-LINKS.txt`

> These links are temporary — they stay up while your PC is on and connected.
> If a tunnel URL expires, just run `start-public.bat` again for fresh links.

**Admin panel:** `http://localhost:3000/admin/login.html`  
**Default password:** `admin123` (set `ADMIN_PASSWORD` env var to change)

## ✨ Features

- Rooms & suites with real photos, prices, capacity and size
- Marriage & banquet halls with pricing per event
- Live booking summary — auto price calculation (nights × rate)
- Secure payment simulation (Credit/Debit/UPI/NetBanking)
- Admin dashboard: revenue chart, bookings search, confirm/cancel controls
- Admin website editor: edit hotel info, rooms, halls, prices, amenities
- Animations: glassmorphism, 3D tilt cards, scroll progress, cursor glow, counters, gallery
- Enhanced admin login: show/hide password, caps-lock warning, remember me, shake on error
- Fully responsive design

## 📁 Structure

```
hotel-website/
├── server.js              # Express API + static server
├── index.html             # Home
├── rooms.html             # Rooms & suites
├── marriage-hall.html     # Marriage halls
├── booking.html           # Booking form + live summary
├── payment.html           # Secure checkout
├── admin/login.html       # Management login
├── admin/dashboard.html   # Admin panel
├── css/style.css          # Styles & animations
├── js/main.js             # Frontend logic
├── js/admin.js            # Admin logic
├── assets/images/         # Hotel photos
├── data/                  # JSON data (bookings, payments, hotel info)
├── render.yaml            # Render Blueprint config
└── Procfile               # Heroku / Railway
```
