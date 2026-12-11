'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('shared tournament reads and writes row columns publicly while player administration remains authenticated', async () => {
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
      return { ok: true, json: async () => [{ id: 1, timer_seconds: 1200, level: 1 }] };
    },
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'shared.js'), 'utf8') + '\nglobalThis.shared = TripShared;', context);
  const shared = context.shared;
  assert.equal(shared.configured, true);
  assert.equal((await shared.read()).timer_seconds, 1200);
  assert.match(requests[0].url, /\/trip_tournament\?id=eq\.1&select=\*$/);
  assert.equal(requests[0].options.headers.Authorization, 'Bearer ' + 'public-key');
  await shared.write({ level: 2 });
  assert.equal(requests[1].options.method, 'PATCH');
  assert.equal(requests[1].options.headers.Authorization, 'Bearer ' + 'public-key');
  assert.equal(requests[1].options.body, '{"level":2}');
  await shared.signIn('password');
  await shared.register('Alice', '123');
  assert.match(requests[3].url, /\/trip_players$/);
  assert.equal(requests[3].options.headers.Authorization, 'Bearer ' + 'public-key');
  assert.equal(requests[3].options.body, '{"name":"Alice","phone":"123"}');
  await shared.players();
  assert.match(requests[4].url, /\/trip_players\?select=id,name,rebuy_count,addon_count,is_eliminated,place,points&order=created_at\.desc$/);
  assert.equal(requests[4].options.headers.Authorization, 'Bearer ' + 'public-key');
  await shared.players(true);
  assert.match(requests[5].url, /\/trip_players\?select=id,name,phone$/);
  assert.equal(requests[5].options.headers.Authorization, 'Bearer ' + 'director-token');
  await shared.deletePlayer('a&b');
  assert.match(requests[6].url, /id=eq\.a%26b$/);
  assert.equal(requests[6].options.method, 'DELETE');
  assert.equal(requests[6].options.headers.Authorization, 'Bearer ' + 'director-token');
  await shared.tournamentPlayers();
  assert.equal(requests[7].url, requests[4].url);
  assert.equal(requests[7].options.headers.Authorization, 'Bearer ' + 'public-key');
  await shared.updatePlayers({ is_eliminated: true, place: 2 }, 'a&b');
  assert.match(requests[8].url, /\/trip_players\?id=eq\.a%26b$/);
  assert.equal(requests[8].options.method, 'PATCH');
  assert.equal(requests[8].options.headers.Authorization, 'Bearer ' + 'director-token');
  assert.equal(requests[8].options.body, '{"is_eliminated":true,"place":2}');
  await shared.updatePlayers({ rebuy_count: 0 });
  assert.match(requests[9].url, /\/trip_players\?id=not\.is\.null$/);
  shared.signOut();
  await assert.rejects(shared.token(), /Sign in required/);
  await assert.rejects(shared.deletePlayer('1'), /Sign in required/);
});

test('shared configuration detects placeholders and preserves Supabase error messages', async () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'shared.js'), 'utf8') + '\nglobalThis.shared = TripShared;';
  const context = {
    window: { TRIP_SUPABASE: { url: 'YOUR_SUPABASE_URL', anonKey: 'YOUR_SUPABASE_PUBLISHABLE_KEY' } },
    fetch: async () => ({ ok: false, status: 403, text: async () => '{"message":"new row violates row-level security policy"}' }),
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  assert.equal(context.shared.configured, false);

  const configured = {
    ...context, window: { TRIP_SUPABASE: { url: 'https://example.supabase.co', anonKey: 'public-key' } },
  };
  vm.createContext(configured);
  vm.runInContext(source, configured);
  assert.equal(configured.shared.configured, true);
  await assert.rejects(configured.shared.register('Alice', '123'), /new row violates row-level security policy/);
  configured.fetch = async () => ({ ok: false, status: 502, text: async () => '' });
  await assert.rejects(configured.shared.register('Alice', '123'), /Supabase request failed \(502\)/);
});

test('TV assets work under a GitHub Pages project prefix', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'tv', 'index.html'), 'utf8');
  for (const asset of ['tv.css', 'tv.js', '../shared.js', '../supabase-config.js']) {
    assert.ok(html.includes(`"${asset}"`));
    const url = new URL(asset, 'https://example.github.io/project/tv/');
    assert.ok(url.pathname.startsWith('/project/'));
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'tv', asset)));
  }
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'tv', 'tv.css'), 'utf8'), /\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});

test('all pages load the same configuration before the shared client', () => {
  for (const [page, base] of [
    ['index.html', 'https://example.github.io/project/'],
    ['td/index.html', 'https://example.github.io/project/td/'],
    ['td/login.html', 'https://example.github.io/project/td/'],
    ['tv/index.html', 'https://example.github.io/project/tv/'],
  ]) {
    const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
    const scripts = [...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map(match => match[1]);
    assert.equal(new URL(scripts[0], base).pathname, '/project/supabase-config.js');
    assert.equal(new URL(scripts[1], base).pathname, '/project/shared.js');
  }
});

test('TV polls and renders tournament facts without exposing debug columns', async () => {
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
  let remote = { id: 1, timer_seconds: 903, level: 1, status: 'running', extra: '<value>', players_left: 0 };
  const players = Array.from({ length: 10 }, (_, i) => ({ name: `Player ${i}`, is_eliminated: i >= 8, rebuy_count: 0, addon_count: 0 }));
  const context = {
    location: { search: '?lang=ru' }, URLSearchParams,
    document: {
      documentElement: {},
      querySelector: () => element(),
      querySelectorAll: () => [],
      getElementById: id => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
      createElement: element,
    },
    TripShared: { configured: true, read: async () => remote, tournamentPlayers: async () => players },
    setInterval: (callback, ms) => intervals.set(ms, callback),
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'tv', 'tv.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.get('clock').textContent, '15:03');
  assert.equal(elements.get('stage').textContent, 'Уровень 1');
  assert.equal(elements.get('blinds').textContent, '100 / 200');
  assert.equal(elements.get('players-left').textContent, '8 / 10');
  assert.equal(elements.get('total-chips').textContent.replace(/\s/g, ''), '200000');
  assert.equal(elements.get('avg-stack').textContent.replace(/\s/g, ''), '25000');
  assert.equal(elements.has('columns'), false);
  remote = { ...remote, timer_seconds: 902 };
  await intervals.get(1000)();
  assert.equal(elements.get('clock').textContent, '15:02');
  remote = { ...remote, timer_seconds: 901, level: 2 };
  players[2].is_eliminated = true;
  players[0].rebuy_count = 1;
  players[1].addon_count = 1;
  await intervals.get(1000)();
  assert.equal(elements.get('clock').textContent, '15:01');
  assert.equal(elements.get('stage').textContent, 'Уровень 2');
  assert.equal(elements.get('blinds').textContent, '200 / 400');
  assert.equal(elements.get('players-left').textContent, '7 / 10');
  assert.equal(elements.get('total-chips').textContent.replace(/\s/g, ''), '240000');
  assert.equal(elements.get('avg-stack').textContent.replace(/\s/g, ''), '34286');
  players[0].place = 1;
  players[0].points = 100;
  players[1].place = 2;
  players[1].points = 70;
  remote = { id: 1, timer_seconds: 700, level: 2, status: 'finished' };
  await intervals.get(1000)();
  assert.equal(elements.get('clock').textContent, '11:40');
  assert.equal(elements.get('stage').textContent, 'Уровень 2');
  assert.equal(elements.get('blinds').textContent, '200 / 400');
  assert.equal(elements.get('total-chips').textContent.replace(/\s/g, ''), '240000');
  assert.equal(elements.get('avg-stack').textContent.replace(/\s/g, ''), '34286');
  assert.equal(elements.get('final').hidden, false);
  assert.match(elements.get('final-places').children[0].textContent, /1\. Player 0 — 100/);
  assert.match(elements.get('final-places').children[1].textContent, /2\. Player 1 — 70/);
});

test('TV reports initial failures and retries without demo players', async () => {
  const elements = new Map();
  const intervals = new Map();
  const element = () => ({
    textContent: '', children: [], dataset: {}, setAttribute() {},
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
  });
  let fails = true;
  const context = {
    location: { search: '' }, URLSearchParams,
    document: {
      documentElement: {}, querySelector: element, querySelectorAll: () => [],
      getElementById: id => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
      createElement: element,
    },
    TripShared: { configured: true, read: async () => {
      if (fails) throw new Error('offline');
      return { id: 1, timer_seconds: 1200, level: 1 };
    }, tournamentPlayers: async () => [] },
    setInterval: (callback, ms) => intervals.set(ms, callback),
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'tv', 'tv.js'), 'utf8'), context);
  assert.equal(elements.get('connection').textContent, 'Connecting to tournament…');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.get('connection').textContent, 'Connection unavailable');
  assert.equal(elements.has('tables'), false);
  fails = false;
  await intervals.get(1000)();
  assert.equal(elements.get('connection').textContent, '');
  assert.equal(elements.get('clock').textContent, '20:00');
});

test('TV renders timer and players independently when either request fails or stalls', async () => {
  const elements = new Map();
  const intervals = new Map();
  const element = () => ({
    textContent: '', children: [], setAttribute() {},
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
  });
  let timerFails = false;
  let playersStall = true;
  const context = {
    location: { search: '' }, URLSearchParams,
    document: {
      documentElement: {}, querySelector: element,
      getElementById: id => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); },
      createElement: element,
    },
    TripShared: {
      read: async () => { if (timerFails) throw new Error('timer unavailable'); return { timer_seconds: 900, level: 1 }; },
      tournamentPlayers: () => playersStall ? new Promise(() => {}) : Promise.resolve([{ is_eliminated: false, rebuy_count: 1, addon_count: 0 }]),
    },
    setInterval: (callback, ms) => intervals.set(ms, callback),
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'tv', 'tv.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.get('clock').textContent, '15:00');
  timerFails = true;
  await intervals.get(1000)();
  assert.equal(elements.get('connection').textContent, 'Connection unavailable');

  // A fresh page demonstrates the other independent failure direction.
  playersStall = false;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'tv', 'tv.js'), 'utf8'), { ...context });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(elements.get('players-left').textContent, '1 / 1');
  assert.equal(elements.get('total-chips').textContent, '40,000');
});
