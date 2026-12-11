'use strict';

const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');

const SESSION_TIME = 8 * 60 * 60 * 1000;
const RATE_WINDOW = 15 * 60 * 1000;
const GLOBAL_BURST = 10;
const GLOBAL_REFILL_MS = 10 * 1000;
const PUBLIC_TD = new Set(['/td/login.html', '/td/login.js', '/td/login.css']);
const scrypt = promisify(crypto.scrypt);
const SCRYPT_OPTIONS = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function createRateLimiter() {
  const attempts = new Map();
  let globalTokens = GLOBAL_BURST;
  let lastRefill = Date.now();

  return function rateLimited(ip, now = Date.now()) {
    for (const [ip, timestamps] of attempts) {
      if (timestamps[timestamps.length - 1] <= now - RATE_WINDOW) attempts.delete(ip);
    }
    const recent = (attempts.get(ip) || []).filter(time => time > now - RATE_WINDOW);
    if (recent.length >= 5) return Math.max(1, Math.ceil((recent[0] + RATE_WINDOW - now) / 1000));
    if (!attempts.has(ip) && attempts.size >= 1000) return RATE_WINDOW / 1000;
    globalTokens = Math.min(GLOBAL_BURST, globalTokens + Math.max(0, now - lastRefill) / GLOBAL_REFILL_MS);
    lastRefill = now;
    if (globalTokens < 1) return Math.ceil((1 - globalTokens) * GLOBAL_REFILL_MS / 1000);
    globalTokens--;
    recent.push(now);
    attempts.set(ip, recent);
    return 0;
  };
}

function createServer({ root = __dirname, password = process.env.TD_PASSWORD } = {}) {
  const sessions = new Map();
  const rateLimited = createRateLimiter();
  let pendingHashes = 0;
  const salt = crypto.randomBytes(16);
  const passwordHash = password ? crypto.scryptSync(password, salt, 32, SCRYPT_OPTIONS) : null;

  function reply(res, status, body, headers = {}) {
    res.writeHead(status, {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    });
    res.end(body);
  }

  function json(res, status, value, headers) {
    reply(res, status, JSON.stringify(value), { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  }

  function cookie(req, value, maxAge) {
    const host = (req.headers.host || '').toLowerCase();
    const local = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host);
    const secure = req.socket.encrypted || !local || process.env.NODE_ENV === 'production';
    return `td_session=${value}; Path=/td; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
  }

  function sessionToken(req) {
    const match = /(?:^|;\s*)td_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '');
    return match && match[1];
  }

  function authenticated(req) {
    const token = sessionToken(req);
    const expires = token && sessions.get(token);
    if (!expires) return false;
    if (expires <= Date.now()) {
      sessions.delete(token);
      return false;
    }
    return true;
  }

  function validOrigin(req) {
    const origin = req.headers.origin;
    if (!origin) return true;
    const host = req.headers.host;
    return !!host && (origin === `https://${host}` || origin === `http://${host}`);
  }

  async function serve(req, res, pathname) {
    try {
      const base = await fs.realpath(root);
      const files = new Map([
        ['/', path.join(base, 'index.html')],
        ['/index.html', path.join(base, 'index.html')],
        ['/app.js', path.join(base, 'app.js')],
        ['/style.css', path.join(base, 'style.css')],
        ['/supabase-config.js', path.join(base, 'supabase-config.js')],
        ['/shared.js', path.join(base, 'shared.js')],
        ['/tv/', path.join(base, 'tv', 'index.html')],
        ['/tv/index.html', path.join(base, 'tv', 'index.html')],
        ['/tv/tv.js', path.join(base, 'tv', 'tv.js')],
        ['/tv/tv.css', path.join(base, 'tv', 'tv.css')],
        ['/td/', path.join(base, 'td', 'index.html')],
        ['/td/index.html', path.join(base, 'td', 'index.html')],
        ['/td/td.js', path.join(base, 'td', 'td.js')],
        ['/td/td.css', path.join(base, 'td', 'td.css')],
        ['/td/login.html', path.join(base, 'td', 'login.html')],
        ['/td/login.js', path.join(base, 'td', 'login.js')],
        ['/td/login.css', path.join(base, 'td', 'login.css')],
      ]);
      const requested = files.get(pathname);
      if (!requested) return reply(res, 404, 'Not found');
      const file = await fs.realpath(requested);
      if (file !== requested) return reply(res, 404, 'Not found');
      if (!file.startsWith(base + path.sep)) return reply(res, 404, 'Not found');
      const stat = await fs.stat(file);
      if (!stat.isFile()) return reply(res, 404, 'Not found');
      const data = await fs.readFile(file);
      reply(res, 200, req.method === 'HEAD' ? undefined : data, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Content-Length': data.length,
      });
    } catch {
      reply(res, 404, 'Not found');
    }
  }

  return http.createServer(async (req, res) => {
    try {
      const rawPath = (req.url || '').split('?')[0];
      let pathname;
      try {
        pathname = decodeURIComponent(rawPath);
      } catch {
        return reply(res, 400, 'Bad request');
      }
      if (!pathname.startsWith('/') || pathname.includes('//') || pathname.includes('\\') || pathname.includes('\0') ||
          pathname.split('/').some(part => part === '.' || part === '..')) {
        return reply(res, 400, 'Bad request');
      }
      if (pathname === '/td/session') {
        if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' }, { Allow: 'GET' });
        return json(res, 200, { authenticated: authenticated(req) });
      }
      if (pathname === '/td/login' || pathname === '/td/logout') {
        if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' }, { Allow: 'POST' });
        if (!validOrigin(req)) return json(res, 403, { error: 'Invalid origin' });
        if (pathname === '/td/logout') {
          if (sessionToken(req)) sessions.delete(sessionToken(req));
          return json(res, 200, { authenticated: false }, { 'Set-Cookie': cookie(req, '', 0) });
        }
        if (!passwordHash) return json(res, 503, { error: 'TD authentication is not configured' });
        if (!/^application\/json(?:\s*;\s*charset\s*=\s*utf-8)?$/i.test(req.headers['content-type'] || '')) {
          return json(res, 415, { error: 'Expected JSON' });
        }
        const retryAfter = rateLimited(req.socket.remoteAddress || 'unknown');
        if (retryAfter) return json(res, 429, { error: 'Too many attempts' }, { 'Retry-After': String(retryAfter) });
        const chunks = [];
        let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 1024) return json(res, 413, { error: 'Request too large' });
          chunks.push(chunk);
        }
        let input;
        try {
          input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } catch {
          return json(res, 400, { error: 'Invalid JSON' });
        }
        if (!input || typeof input.password !== 'string') {
          return json(res, 401, { authenticated: false });
        }
        if (pendingHashes >= 4) return json(res, 429, { error: 'Too many attempts' }, { 'Retry-After': '1' });
        let candidate;
        pendingHashes++;
        try {
          candidate = await scrypt(input.password, salt, 32, SCRYPT_OPTIONS);
        } finally {
          pendingHashes--;
        }
        if (!crypto.timingSafeEqual(passwordHash, candidate)) return json(res, 401, { authenticated: false });
        if (sessionToken(req)) sessions.delete(sessionToken(req));
        const now = Date.now();
        for (const [token, expires] of sessions) if (expires <= now) sessions.delete(token);
        if (sessions.size >= 10000) return json(res, 503, { error: 'Session capacity reached' });
        const token = crypto.randomBytes(32).toString('hex');
        sessions.set(token, now + SESSION_TIME);
        return json(res, 200, { authenticated: true }, { 'Set-Cookie': cookie(req, token, SESSION_TIME / 1000) });
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return reply(res, 405, 'Method not allowed', { Allow: 'GET, HEAD' });
      if (pathname === '/td') return reply(res, 302, '', { Location: '/td/' });
      if (pathname === '/tv') return reply(res, 302, '', { Location: '/tv/' });
      if (pathname === '/td/login.html' && authenticated(req)) return reply(res, 302, '', { Location: '/td/' });
      if (pathname.startsWith('/td/') && !PUBLIC_TD.has(pathname) && !authenticated(req)) {
        if (pathname.endsWith('/') || pathname.endsWith('.html')) return reply(res, 302, '', { Location: '/td/login.html' });
        return reply(res, 401, 'Authentication required');
      }
      return await serve(req, res, pathname);
    } catch {
      if (!res.headersSent) reply(res, 500, 'Internal server error');
      else res.destroy();
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, () => console.log(`Server listening on port ${port}`));
}

module.exports = { createServer, createRateLimiter };
