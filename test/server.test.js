'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { createServer, createRateLimiter } = require('../server');

async function setup(t, password = 'test-password') {
  const server = createServer({ root: path.join(__dirname, 'fixtures'), password });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (url, options = {}) => fetch(base + url, { redirect: 'manual', ...options });
  const login = (value, options = {}) => request('/td/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    body: JSON.stringify({ password: value }),
  });
  return { server, base, request, login };
}

test('public site and TD files are available for the browser-local login', async t => {
  const { request } = await setup(t);
  assert.equal((await request('/')).status, 200);
  for (const url of ['/td/login.html', '/td/login.js', '/td/login.css']) {
    assert.equal((await request(url)).status, 200);
  }
  for (const url of ['/td/', '/td/index.html', '/td/td.js', '/td/td.css']) {
    assert.equal((await request(url)).status, 200);
  }
  assert.deepEqual(await (await request('/td/session')).json(), { authenticated: false });
});

test('employee administration page and its assets are served', async t => {
  const server = createServer({ root: path.join(__dirname, '..') });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const [url, type] of [
    ['/admin-employees.html', 'text/html'],
    ['/admin-employees.js', 'text/javascript'],
    ['/admin-employees.css', 'text/css'],
  ]) {
    const response = await fetch(base + url);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), new RegExp(type));
  }
});

test('login creates a protected session and logout invalidates it', async t => {
  const { request, login } = await setup(t);
  assert.equal((await login('wrong')).status, 401);
  const response = await login('test-password');
  assert.equal(response.status, 200);
  const cookie = response.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Strict/);
  assert.match(cookie, /Max-Age=28800/);
  const headers = { Cookie: cookie.split(';')[0] };
  assert.deepEqual(await (await request('/td/session', { headers })).json(), { authenticated: true });
  for (const url of ['/td/', '/td/index.html', '/td/td.js', '/td/td.css']) {
    assert.equal((await request(url, { headers })).status, 200);
  }
  assert.equal((await request('/td/private.txt', { headers })).status, 404);
  assert.equal((await request('/td/login.html', { headers })).status, 200);
  const logout = await request('/td/logout', { method: 'POST', headers });
  assert.equal(logout.status, 200);
  assert.match(logout.headers.get('set-cookie'), /Max-Age=0/);
  assert.deepEqual(await (await request('/td/session', { headers })).json(), { authenticated: false });
});

test('accepts a configured Unicode password without accepting an incorrect one', async t => {
  const { login } = await setup(t, 'գաղտնաբառ🔒');
  assert.equal((await login('գաղտնաբառ')).status, 401);
  assert.equal((await login('գաղտնաբառ🔒')).status, 200);
});

test('rejects cross-origin mutations and non-JSON login', async t => {
  const { request, login, base } = await setup(t);
  assert.equal((await login('test-password', { headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await request('/td/logout', { method: 'POST', headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await request('/td/login', { method: 'POST', body: '******' })).status, 415);
  assert.equal((await login('test-password', { headers: { Origin: base } })).status, 200);
});

test('rejects oversized JSON and sets Secure cookies for non-local hosts', async t => {
  const { server, request, login } = await setup(t);
  assert.equal((await login('x'.repeat(2000))).status, 413);
  const cookies = await new Promise((resolve, reject) => {
    const req = http.request({
      host: '127.0.0.1', port: server.address().port, path: '/td/login', method: 'POST',
      headers: { Host: 'poker.example', 'Content-Type': 'application/json' },
    }, response => {
      response.resume();
      resolve(response.headers['set-cookie']);
    });
    req.on('error', reject);
    req.end(JSON.stringify({ password: 'test-password' }));
  });
  assert.match(cookies[0], /; Secure/);
  const head = await request('/', { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
});

test('limits login attempts and fails closed without a password', async t => {
  const { login } = await setup(t);
  for (let i = 0; i < 5; i++) assert.equal((await login('wrong')).status, 401);
  assert.equal((await login('test-password')).status, 429);
  const unconfigured = await setup(t, '');
  assert.equal((await unconfigured.login('anything')).status, 503);
  assert.equal((await unconfigured.request('/td/td.js')).status, 200);
});

test('global rate limit refills after a distributed burst without a long lockout', () => {
  const limit = createRateLimiter();
  const now = Date.now();
  for (let address = 0; address < 10; address++) assert.equal(limit(String(address), now), 0);
  assert.equal(limit('10', now), 10);
  assert.equal(limit('10', now + 10000), 0);
  assert.equal(limit('11', now + 10000), 10);
  for (let i = 2; i <= 90; i++) assert.equal(limit(`new-${i}`, now + i * 10000), 0);
  assert.equal(limit('extra', now + 900000), 10);
});

test('blocks traversal, double slash aliases, hidden files and server files', async t => {
  const { server, request } = await setup(t);
  for (const url of ['/.git/config', '/server.js', '/package.json', '/test/fixtures/td/td.js', '//td/td.js', '/td/%2e%2e/index.html']) {
    // Use http.request so the client does not normalize traversal segments.
    const status = await new Promise((resolve, reject) => {
      http.get({ host: '127.0.0.1', port: server.address().port, path: url }, response => {
        response.resume();
        resolve(response.statusCode);
      }).on('error', reject);
    });
    assert.ok(status === 400 || status === 404, `${url}: ${status}`);
  }
  assert.equal((await request('/td/session', { method: 'POST' })).status, 405);
});
