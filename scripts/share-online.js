#!/usr/bin/env node
/* ==========================================================================
   Royal Stay Hotel — Share Online
   Starts the local server (if needed) + public tunnels, prints share links.
   Usage: double-click start-public.bat  (or: node scripts/share-online.js)
   ========================================================================== */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const ROOT = path.resolve(__dirname, '..');
const TOOLS = path.join(ROOT, 'tools');
if (!fs.existsSync(TOOLS)) fs.mkdirSync(TOOLS, { recursive: true });

function checkLocal() {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:3000/api/hotel-info', { timeout: 2000 }, (res) => {
      res.resume();
      resolve(res.statusCode === 200);
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

async function ensureServer() {
  if (await checkLocal()) {
    console.log('✓ Server already running at http://localhost:3000');
    return;
  }
  console.log('• Starting hotel server...');
  const out = fs.openSync(path.join(TOOLS, 'server.log'), 'a');
  const child = spawn(process.execPath, ['server.js'], {
    cwd: ROOT, detached: true, stdio: ['ignore', out, out], windowsHide: true
  });
  child.unref();
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 500));
    if (await checkLocal()) {
      console.log('✓ Server started at http://localhost:3000');
      return;
    }
  }
  console.log('⚠ Could not start server — run "npm install" then "npm start" manually.');
}

function spawnTunnel(name, cmd, args, logName, regex, timeoutMs = 30000) {
  return new Promise((resolve) => {
    const log = path.join(TOOLS, logName);
    try { fs.unlinkSync(log); } catch (e) {}
    const fd = fs.openSync(log, 'a');
    let child;
    try {
      child = spawn(cmd, args, { detached: true, stdio: ['ignore', fd, fd], windowsHide: true });
    } catch (e) {
      console.log(`⚠ ${name}: ${e.message}`);
      return resolve(null);
    }
    child.unref();

    const start = Date.now();
    const timer = setInterval(() => {
      try {
        const txt = fs.readFileSync(log, 'utf8').replace(/\x1b\[[0-9;?]*[a-zA-Z]/g, '');
        const m = txt.match(regex);
        if (m) {
          clearInterval(timer);
          console.log(`✓ ${name} tunnel ready`);
          resolve(m[0]);
          return;
        }
      } catch (e) {}
      if (Date.now() - start > timeoutMs) {
        clearInterval(timer);
        console.log(`⚠ ${name}: no URL received (provider may be blocked on this network)`);
        resolve(null);
      }
    }, 500);
  });
}

(async () => {
  console.log('\n👑 Royal Stay Hotel — going online...\n');
  await ensureServer();

  const cfExe = path.join(TOOLS, 'cloudflared.exe');
  const sshExe = path.join(process.env.WINDIR || 'C:\\Windows', 'System32', 'OpenSSH', 'ssh.exe');

  const jobs = [];
  if (fs.existsSync(cfExe)) {
    jobs.push(spawnTunnel(
      'Cloudflare', cfExe,
      ['tunnel', '--url', 'http://localhost:3000', '--no-autoupdate'],
      'cloudflared.log',
      /https:\/\/[a-z0-9-]+\.trycloudflare\.com/,
      40000
    ));
  }
  if (fs.existsSync(sshExe)) {
    jobs.push(spawnTunnel(
      'Serveo', sshExe,
      ['-o', 'StrictHostKeyChecking=accept-new', '-o', 'ServerAliveInterval=30', '-o', 'ExitOnForwardFailure=yes', '-R', '80:localhost:3000', 'serveo.net'],
      'serveo.log',
      /https:\/\/[a-zA-Z0-9.-]+\.(?:serveousercontent\.com|serveo\.net)/,
      30000
    ));
  }

  const urls = (await Promise.all(jobs)).filter(Boolean);

  console.log('\n────────────────────────────────────────────────────');
  console.log('  PUBLIC LINKS (share these):');
  if (urls.length === 0) {
    console.log('  ✗ No tunnel URL received — check your internet connection.');
  }
  urls.forEach(u => {
    console.log(`  🌐 Website : ${u}`);
    console.log(`  🔐 Admin   : ${u}/admin/login.html`);
    console.log('');
  });
  console.log('  💻 Local   : http://localhost:3000');
  console.log('────────────────────────────────────────────────────');
  console.log('\n⚠ These links work while this PC stays on and connected.');
  console.log('  For a permanent link, deploy to Render (see README.md).\n');

  if (urls.length) {
    const text = 'Royal Stay Hotel - Live Links\nUpdated: ' + new Date().toLocaleString() + '\n\n' +
      urls.map(u => `Website: ${u}\nAdmin:   ${u}/admin/login.html`).join('\n\n') +
      '\n\nLocal: http://localhost:3000\n';
    fs.writeFileSync(path.join(ROOT, 'SHARE-LINKS.txt'), text, 'utf8');
    console.log('Links saved to SHARE-LINKS.txt\n');
  }
  process.exit(0);
})();
