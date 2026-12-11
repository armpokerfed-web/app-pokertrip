'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('shared tournament reads publicly and writes with a director session', async () => {
  const requests = [];
  const storage = new Map();
  const context = {
    window: { TRIP_SUPABASE: { url: 'https://example.supabase.co/', anonKey: 'public-key', directorEmail: 'director@example.invalid' } },
    sessionStorage: {
      getItem: key => storage.get(key) || null,
      setItem: (key, value) => storage.set(key, value),
      removeItem: key => storage.delete(key),
    },
    fetch: async (url, options) => {
      requests.push({ url, options });
      if (url.includes('/auth/')) return { ok: true, json: async () => ({ access_token: 'director-token', refresh_token: 'refresh', expires_in: 3600 }) };
      return { ok: true, json: async () => [{ state: { stage: 0, players: [] } }] };
    },
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'shared.js'), 'utf8') + '\nglobalThis.shared = TripShared;', context);
  const shared = context.shared;
  assert.equal(shared.configured, true);
  await shared.read();
  assert.equal(requests[0].options.headers.Authorization, 'Bearer ' + 'public-key');
  await assert.rejects(shared.write({ stage: 0 }), /Sign in required/);
  await shared.signIn('password');
  await shared.write({ stage: 1 });
  assert.equal(requests[2].options.method, 'PATCH');
  assert.equal(requests[2].options.headers.Authorization, 'Bearer ' + 'director-token');
  assert.equal(requests[2].options.body, '{"state":{"stage":1}}');
  shared.signOut();
  await assert.rejects(shared.token(), /Sign in required/);
});

test('TV assets work under a GitHub Pages project prefix', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'tv', 'index.html'), 'utf8');
  for (const asset of ['tv.css', 'tv.js', '../shared.js', '../supabase-config.js']) {
    assert.ok(html.includes(`"${asset}"`));
    const url = new URL(asset, 'https://example.github.io/project/tv/');
    assert.ok(url.pathname.startsWith('/project/'));
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'tv', asset)));
  }
});

test('TV polls the shared tournament and derives the running clock and seats', async () => {
  function element() {
    return {
      textContent: '', children: [], dataset: {},
      setAttribute() {},
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
    };
  }
  const elements = new Map();
  const intervals = new Map();
  let now = 100000;
  let remote = { stage: 0, remaining: 1200, end: now + 5000, players: [
    { name: '<Alice>', table: 0, seat: 1, rebuys: 1, addons: 0, place: null },
    { name: 'Bob', table: 1, seat: 2, rebuys: 0, addons: 0, place: 2 },
  ] };
  const context = {
    location: { search: '?lang=ru' }, URLSearchParams,
    document: {
      documentElement: {},
      querySelector: () => element(),
      querySelectorAll: () => [],
      getElementById: id => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
      createElement: element,
    },
    TripShared: { configured: true, read: async () => remote },
    Date: { now: () => now },
    setInterval: (callback, ms) => intervals.set(ms, callback),
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'tv', 'tv.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.get('clock').textContent, '00:05');
  assert.equal(elements.get('players-left').textContent, '1 / 2');
  assert.equal(elements.get('average-stack').textContent, '60,000');
  const firstTable = elements.get('tables').children[0];
  assert.equal(firstTable.children[1].children[1].textContent, '<Alice>');
  now += 6000;
  intervals.get(1000)();
  assert.equal(elements.get('stage').textContent, 'Уровень 2');
  assert.equal(elements.get('clock').textContent, '19:59');
  remote = { stage: 1, remaining: 700, end: null, players: [] };
  await intervals.get(3000)();
  assert.equal(elements.get('clock').textContent, '11:40');
  assert.equal(elements.get('players-left').textContent, '0 / 0');
});
