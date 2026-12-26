# Royal Stay Hotel

Hotel booking website with rooms, marriage halls, online payment, and admin management panel.

## Quick Deploy (Render - Free)

1. Push this folder to a GitHub repository.
2. Go to [render.com](https://render.com) and sign up.
3. Click **New +** → **Web Service** → connect your GitHub repo.
4. Render will auto-detect `render.yaml`. Click **Create Web Service**.
5. Your site will be live at something like `https://royal-stay-hotel.onrender.com`.

## Alternative: Railway

1. Push to GitHub.
2. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
3. Select your repo. Railway detects Node.js and deploys automatically.

## Alternative: Heroku

1. Push to GitHub.
2. Go to [heroku.com](https://heroku.com) → **New** → **Create new app**.
3. Connect GitHub repo under **Deployment** → **Automatic deploys**.
4. Enable **Deploy**.

## Admin Login

- URL: `https://your-site.com/admin/login.html`
- Default password: `admin123` (change it in `server.js` before deploying)

## Environment Variables (optional)

| Variable | Default | Purpose |
|----------|---------|---------|
| PORT | 3000 | Server port |
| NODE_ENV | development | Production mode |

## Local Development

```bash
npm install
npm start
# open http://localhost:3000
```
