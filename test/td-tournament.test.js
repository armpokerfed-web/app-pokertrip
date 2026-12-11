'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function dashboard(initial, write = async () => {}) {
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
    TripShared: { read: async () => initial, write },
    Date: { now: () => now },
    setInterval: (callback, ms) => intervals.set(ms, callback),
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'td', 'td.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  return { get, intervals, advance: ms => { now += ms; } };
}

test('TD displays runtime columns and updates only the selected existing fields', async () => {
  const writes = [];
  const page = await dashboard({ id: 1, timer_seconds: 1200, level: 1, other: '<value>' }, async values => writes.push({ ...values }));
  assert.equal(page.get('clock').textContent, '20:00');
  assert.equal(page.get('stage-label').textContent, 'Level 1');
  assert.equal(page.get('columns').children[3].textContent, 'other: <value>');
  await page.get('next').click();
  await page.get('plus').click();
  assert.deepEqual(writes, [{ level: 2 }, { timer_seconds: 1260 }]);
  page.get('start').click();
  page.advance(3000);
  await page.intervals.get(1000)();
  assert.deepEqual(writes[2], { timer_seconds: 1257 });
  assert.equal(page.get('clock').textContent, '20:57');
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
