'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { TextEncoder } = require('node:util');

async function login(saved, value, fails = false) {
  const elements = new Map();
  const get = id => {
    if (!elements.has(id)) elements.set(id, {
      value: '', textContent: '', addEventListener(name, callback) { this[name] = callback; },
    });
    return elements.get(id);
  };
  const storage = new Map(saved === null ? [] : [['trip-td-password', saved]]);
  const session = new Map();
  const redirects = [];
  const calls = [];
  const welcome = {};
  const context = {
    window: { TRIP_SUPABASE: { url: 'https://example.supabase.co', anonKey: 'public-key' } },
    crypto: webcrypto, TextEncoder,
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    sessionStorage: { setItem: (key, value) => session.set(key, value) },
    document: { documentElement: {}, getElementById: get, querySelector: () => welcome, querySelectorAll: () => [] },
    location: { assign: url => redirects.push(url) },
    fetch: async url => {
      calls.push(url);
      if (fails) throw new Error('offline');
      return { ok: true, json: async () => [{ id: 1, timer_seconds: 1200, level: 1 }] };
    },
  };
  vm.createContext(context);
  for (const file of ['shared.js', 'td/login.js']) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);
  }
  await new Promise(resolve => setImmediate(resolve));
  const title = welcome.textContent;
  get('password').value = value;
  const button = {};
  await get('login-form').submit({ preventDefault() {}, currentTarget: { querySelector: () => button } });
  return { error: get('error').textContent, connection: get('connection').textContent, calls, redirects, storage, session, title };
}

test('TD provisions a password locally and unlocks without authentication requests', async () => {
  const setup = await login(null, 'first-password');
  assert.equal(setup.title, 'Set TD password');
  assert.equal(setup.connection, 'Connected');
  const verifier = setup.storage.get('trip-td-password');
  assert.ok(verifier);
  assert.ok(!verifier.includes('first-password'));
  assert.equal(setup.session.get('trip-td-unlocked'), '1');
  assert.deepEqual(setup.redirects, ['./']);
  assert.match(setup.calls[0], /trip_tournament\?id=eq\.1&select=\*$/);
  assert.equal(setup.calls.length, 1);
  const next = await login(verifier, 'first-password');
  assert.deepEqual(next.redirects, ['./']);
});

test('wrong passwords and select failures have independent messages', async () => {
  const setup = await login(null, 'first-password');
  const verifier = setup.storage.get('trip-td-password');
  const wrong = await login(verifier, 'wrong');
  assert.equal(wrong.error, 'Wrong password.');
  assert.equal(wrong.connection, 'Connected');
  assert.deepEqual(wrong.redirects, []);
  const offline = await login(verifier, 'wrong', true);
  assert.equal(offline.error, 'Wrong password.');
  assert.equal(offline.connection, 'Connection unavailable');
});
