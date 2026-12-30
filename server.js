const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.PORT || 3000);
const root = __dirname;
const routes = {
  'POST /api/registrations': require('./api/registrations'),
  'GET /api/pooja-registrations': require('./api/pooja-registrations'),
  'POST /api/pooja-registrations': require('./api/pooja-registrations'),
  'GET /api/pooja-coupon': require('./api/pooja-coupon'),
  'POST /api/pooja-public-status': require('./api/pooja-public-status'),
  'GET /api/pooja-public-status': require('./api/pooja-public-status'),
  'GET /api/registration-summary': require('./api/registration-summary'),
  'POST /api/admin/login': require('./api/admin/login'),
  'POST /api/admin/logout': require('./api/admin/logout'),
  'POST /api/admin/pooja-expenses': require('./api/admin/pooja-expenses'),
  'DELETE /api/admin/pooja-expenses': require('./api/admin/pooja-expenses'),
  'GET /api/admin/pooja-registrations': require('./api/admin/pooja-registrations'),
  'PATCH /api/admin/pooja-registrations': require('./api/admin/pooja-registrations'),
  'DELETE /api/admin/pooja-registrations': require('./api/admin/pooja-registrations'),
  'GET /api/admin/registrations': require('./api/admin/registrations'),
  'POST /api/admin/registrations': require('./api/admin/registrations'),
  'DELETE /api/admin/registrations': require('./api/admin/registrations'),
  'PATCH /api/admin/registrations': require('./api/admin/registrations'),
  'GET /api/admin/draw': require('./api/admin/draw'),
  'POST /api/admin/draw': require('./api/admin/draw'),
  'PATCH /api/admin/draw': require('./api/admin/draw'),
  'DELETE /api/admin/draw': require('./api/admin/draw'),
  'GET /api/draw': require('./api/draw')
};
const publicFiles = new Set(['pooja-venue.css', 'pooja-venue.js', 'pooja-estate.bundle.js', 'pooja-aarti.css', 'pooja-aarti.js', 'pooja-thali.bundle.js', 'index.html', 'pooja-register.html', 'pooja-donate.html', 'pooja-admin.html', 'pooja-coupon.html', 'admin.html', 'santa.html', 'pooja.css', 'pooja-temple.css', 'pooja-temple.js', 'pooja.js', 'pooja-qr.js', 'pooja-jsqr.js', 'pooja-scanner.js', 'pooja-home.js', 'pooja-3d.js', 'pooja-public-status.js', 'pooja-admin.css', 'pooja-admin.js', 'pooja-coupon.css', 'pooja-coupon.js', 'site-ui-guard.css', 'site-ui-guard.js', 'site-music.js', 'site-3d.css', 'site-3d.js', 'admin.css', 'santa.css', 'santa-animations.css', 'admin.js', 'santa.js', 'satyanarayan-pooja-hero.svg', 'pooja-satyanarayan-hero-3d.svg', 'pooja-kalash.svg', 'pooja-diya.svg', 'pooja-marigold-garland.svg', 'godrej-nest-venue-3d.png', 'pooja-venue-marker-3d.png', 'pooja-namaste-character-3d.png', 'family-pooja-3d.png', 'pooja-offerings-3d.png', 'pooja-registration-kalash-3d.png', 'pooja-coupon-thali-3d.png', 'pooja-thali-3d.png', 'pooja-toran-corners-3d.png', 'pooja-calendar-tile-3d.png', 'pooja-prasadam-bowl-3d.png', 'pooja-lotus-badge-3d.png', 'pooja-register-button-3d.png', 'satyanarayan-pooja-payment-qr.jpeg', 'satyanarayan-pooja-background-raga.mp3', 'secret-santa-jingle-bells.mp3']);
for (const asset of ['satyanarayan-mandir', 'temple-doors', 'temple-bell', 'pink-lotus', 'brass-diya', 'invitation', 'om-envelope']) {
  publicFiles.add('pooja-renders/' + asset + '.webp');
}
const mime = { '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 10000) reject(new Error('Request too large'));
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); } catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const handler = routes[`${req.method} ${url.pathname}`];
  if (handler) {
    try {
      req.query = Object.fromEntries(url.searchParams);
      req.body = ['POST', 'PATCH', 'DELETE'].includes(req.method) ? await readJson(req) : undefined;
      res.status = status => { res.statusCode = status; return res; };
      res.json = data => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.end(JSON.stringify(data));
        return res;
      };
      await handler(req, res);
    } catch (error) {
      console.error(error.message);
      if (!res.writableEnded) res.status(400).json({ error: 'The request could not be processed.' });
    }
    return;
  }
  const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
  if (!publicFiles.has(requested)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff' });
    return res.end('Not found');
  }
  const file = path.join(root, requested);
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(file).pipe(res);
});

server.listen(port, () => console.log(`Godrej Nest registration site: http://localhost:${port}`));
