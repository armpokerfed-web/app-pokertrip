'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function dashboard(initial, write = async () => {}, players = [], action = async () => {}) {
  const elements = new Map();
  const intervals = new Map();
  const element = () => ({
    textContent: '', children: [], dataset: {}, disabled: false,
    addEventListener(name, callback) { this[name] = callback; },
    replaceChildren(...children) { this.children = children; },
    append(...children) { this.children.push(...children); },
    setAttribute() {},
  });
  const get = id => { if (!elements.has(id)) elements.set(id, element()); return elements.get(id); };
  let now = 100000;
  const context = {
    localStorage: { getItem: key => key === 'trip-td-password' ? 'set' : null, setItem() {} },
    sessionStorage: { getItem: () => '1', removeItem() {} },
    location: { assign() {} },
    document: { documentElement: {}, getElementById: get, createElement: element, querySelectorAll: () => [] },
    TripShared: { read: async () => initial, write, tournamentPlayers: async () => players, updatePlayers: action },
    Date: { now: () => now },
    setInterval: (callback, ms) => intervals.set(ms, callback),
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'td', 'td.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  return { get, intervals, advance: ms => { now += ms; } };
}

test('TD persists start and pause without displaying debug columns', async () => {
  const writes = [];
  const page = await dashboard({ id: 1, timer_seconds: 1200, level: 1, other: '<value>', status: 'paused' }, async values => writes.push({ ...values }));
  assert.equal(page.get('clock').textContent, '20:00');
  assert.equal(page.get('stage-label').textContent, 'Level 1');
  await page.get('next').click();
  await page.get('plus').click();
  assert.deepEqual(writes, [{ level: 2 }, { timer_seconds: 1260 }]);
  await page.get('start').click();
  page.advance(3000);
  await page.intervals.get(1000)();
  assert.deepEqual(writes[2], { status: 'running' });
  assert.deepEqual(writes[3], { timer_seconds: 1257 });
  assert.equal(page.get('clock').textContent, '20:57');
  page.advance(2000);
  await page.get('pause').click();
  assert.deepEqual(writes[4], { status: 'paused', timer_seconds: 1255 });
  page.advance(5000);
  await page.intervals.get(1000)();
  assert.equal(writes.length, 5);
  assert.equal(page.get('clock').textContent, '20:55');
});

test('TD manages registered players and requires confirmation before finishing', async () => {
  const calls = [];
  const players = [
    { id: 'a', name: '<Alice>', is_eliminated: false, rebuy_count: 0, addon_count: 0, place: null, points: 0 },
    { id: 'b', name: 'Bob', is_eliminated: false, rebuy_count: 0, addon_count: 0, place: null, points: 0 },
  ];
  const row = { timer_seconds: 1200, level: 1, status: 'paused', is_break: false };
  const page = await dashboard(row, async values => { calls.push(['timer', { ...values }]); Object.assign(row, values); }, players, async (values, id) => {
    calls.push([id || 'all', { ...values }]);
    for (const player of players) if (!id || player.id === id) Object.assign(player, values);
  });
  let list = page.get('players-list').children;
  assert.equal(list.length, 2);
  assert.equal(list[0].children[0].textContent, '<Alice>');
  assert.match(list[0].children[1].textContent, /20,000/);
  await list[0].children[2].children[0].click();
  list = page.get('players-list').children;
  assert.match(list[0].children[1].textContent, /40,000/);
  await list[0].children[2].children[1].click();
  await page.get('finish').click();
  await page.get('finish-no').click();
  assert.equal(page.get('finish-confirm').hidden, true);
  assert.equal(calls.length, 2);
  list = page.get('players-list').children;
  await list[0].children[2].children[2].click();
  await page.get('finish').click();
  await page.get('finish-yes').click();
  assert.equal(page.get('new-tournament').hidden, false);
  await page.get('new-tournament').click();
  assert.deepEqual(calls, [
    ['a', { rebuy_count: 1 }], ['a', { addon_count: 1 }], ['a', { is_eliminated: true, place: 2 }],
    ['a', { place: 2, points: 70 }], ['b', { place: 1, points: 100 }], ['timer', { status: 'finished' }],
    ['all', { rebuy_count: 0, addon_count: 0, is_eliminated: false, place: null }],
    ['timer', { timer_seconds: 1200, level: 1, status: 'paused', is_break: false }],
  ]);
  assert.equal(players[0].points, 70);
  assert.equal(players[1].points, 100);
});

test('TD shows the real player update error', async () => {
  const page = await dashboard({ timer_seconds: 1200, level: 1, status: 'paused' }, async () => {},
    [{ id: 'a', name: 'Alice', is_eliminated: false }], async () => { throw new Error('row-level security denied'); });
  await page.get('players-list').children[0].children[2].children[0].click();
  assert.equal(page.get('players-status').textContent, 'row-level security denied');
  await page.intervals.get(3000)();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(page.get('players-status').textContent, 'row-level security denied');
});

test('finishing assigns all five awards after confirmation', async () => {
  const players = Array.from({ length: 5 }, (_, i) => ({
    id: String(i), name: `Player ${i}`, is_eliminated: i > 0, place: i > 0 ? i + 1 : null,
  }));
  const row = { timer_seconds: 900, level: 2, status: 'running' };
  const page = await dashboard(row, async values => Object.assign(row, values), players, async (values, id) => {
    Object.assign(players.find(player => player.id === id), values);
  });
  await page.get('finish').click();
  assert.equal(players[0].points, undefined);
  await page.get('finish-yes').click();
  assert.deepEqual(players.map(player => player.points), [100, 70, 50, 40, 30]);
  assert.equal(row.status, 'finished');
  assert.equal(page.get('start').disabled, true);
});

test('TD advances through the fourth level, break and fifth level', async () => {
  const writes = [];
  const page = await dashboard({ level: 4, is_break: false, timer_seconds: 1, status: 'running' }, async values => writes.push({ ...values }));
  page.advance(1000);
  await page.intervals.get(1000)();
  assert.deepEqual(writes[0], { is_break: true, timer_seconds: 900 });
  assert.equal(page.get('stage-label').textContent, 'BREAK');
  page.advance(900000);
  await page.intervals.get(1000)();
  assert.deepEqual(writes[1], { level: 5, is_break: false, timer_seconds: 1200 });
  assert.equal(page.get('stage-label').textContent, 'Level 5');
});

test('unchanged refreshes do not delay the running clock', async () => {
  const writes = [];
  const page = await dashboard({ level: 1, timer_seconds: 30, status: 'running' }, async values => writes.push({ ...values }));
  page.advance(700);
  await page.intervals.get(3000)();
  page.advance(300);
  await page.intervals.get(1000)();
  assert.deepEqual(writes, [{ timer_seconds: 29 }]);
});

test('TD disables controls for absent columns and reports update errors separately', async () => {
  const missing = await dashboard({ id: 1, extra: true });
  assert.equal(missing.get('clock').textContent, '--:--');
  assert.equal(missing.get('next').disabled, true);
  assert.equal(missing.get('start').disabled, true);
  const failed = await dashboard({ id: 1, timer_seconds: 1200, level: 1 }, async () => { throw new Error('denied'); });
  await failed.get('next').click();
  assert.equal(failed.get('connection').textContent, 'Update failed.');
  assert.equal(failed.get('stage-label').textContent, 'Level 1');
});

test('TD follows a remotely paused timer and does not start after a failed write', async () => {
  const remote = { id: 1, timer_seconds: 30, level: 1, status: 'running' };
  const writes = [];
  const page = await dashboard(remote, async values => {
    writes.push({ ...values });
    if (values.status === 'running') throw new Error('denied');
  });
  remote.status = 'paused';
  remote.timer_seconds = 22;
  await page.intervals.get(3000)();
  page.advance(5000);
  await page.intervals.get(1000)();
  assert.equal(page.get('clock').textContent, '00:22');
  assert.deepEqual(writes, []);
  await page.get('start').click();
  page.advance(5000);
  await page.intervals.get(1000)();
  assert.deepEqual(writes, [{ status: 'running' }]);
  assert.equal(page.get('clock').textContent, '00:22');
  assert.equal(page.get('connection').textContent, 'Update failed.');
});
