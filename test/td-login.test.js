'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function login({ authResponse, sessionResponse, serverResponse, directorEmail = 'director@example.invalid' }) {
  const elements = new Map();
  const button = {};
  const get = id => {
    if (!elements.has(id)) elements.set(id, {
      value: '', textContent: '', addEventListener(name, callback) { this[name] = callback; },
      querySelector: () => button,
    });
    return elements.get(id);
  };
  const calls = [];
  const redirects = [];
  const context = {
    window: { TRIP_SUPABASE: { url: 'https://example.supabase.co', anonKey: 'public-key', directorEmail } },
    localStorage: { getItem: () => 'en', setItem() {} },
    sessionStorage: { setItem() {} },
    document: { documentElement: {}, getElementById: get, querySelectorAll: () => [] },
    location: { assign: url => redirects.push(url) },
    fetch: async url => {
      calls.push(url);
      if (url.includes('/auth/')) {
        if (authResponse instanceof Error) throw authResponse;
        return authResponse;
      }
      return url === 'session' ? sessionResponse : serverResponse;
    },
  };
  vm.createContext(context);
  for (const file of ['shared.js', 'td/login.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);
  }
  get('password').value = 'test-password';
  await get('login-form').submit({ preventDefault() {}, currentTarget: get('login-form') });
  assert.equal(button.disabled, false);
  return { error: get('error').textContent, calls, redirects };
}

test('TD distinguishes invalid Supabase credentials from connection and configuration errors', async () => {
  const invalid = await login({ authResponse: { ok: false, status: 400, text: async () => '{"error_code":"invalid_credentials","msg":"Invalid login credentials"}' } });
  assert.equal(invalid.error, 'Wrong password.');
  assert.equal(invalid.calls.length, 1);
  const legacyInvalid = await login({ authResponse: { ok: false, status: 400, text: async () => '{"msg":"Invalid login credentials"}' } });
  assert.equal(legacyInvalid.error, 'Wrong password.');
  const offline = await login({ authResponse: new Error('offline') });
  assert.equal(offline.error, 'Unable to connect. Please try again.');
  const serverError = await login({ authResponse: { ok: false, status: 503, text: async () => '' } });
  assert.equal(serverError.error, 'Unable to connect. Please try again.');
  const unconfigured = await login({ directorEmail: '' });
  assert.equal(unconfigured.error, 'Director authentication is not configured.');
  assert.equal(unconfigured.calls.length, 0);
});

test('TD supports static hosting and keeps the optional server login gate', async () => {
  const authResponse = { ok: true, json: async () => ({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 }) };
  const staticSite = await login({ authResponse, sessionResponse: { ok: false, status: 404 } });
  assert.deepEqual(staticSite.redirects, ['./']);
  const rejected = await login({ authResponse, sessionResponse: { ok: true }, serverResponse: { ok: false, status: 401 } });
  assert.equal(rejected.error, 'Wrong password.');
  assert.deepEqual(rejected.redirects, []);
  const unavailable = await login({ authResponse, sessionResponse: { ok: true }, serverResponse: { ok: false, status: 503 } });
  assert.equal(unavailable.error, 'Unable to connect. Please try again.');
  const success = await login({ authResponse, sessionResponse: { ok: true }, serverResponse: { ok: true } });
  assert.deepEqual(success.redirects, ['./']);
});
