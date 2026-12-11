'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('registration uses shared data, hides phones, and retains input on failure', async () => {
  const elements = new Map();
  function element() {
    return {
      textContent: '', value: '', children: [], events: {}, dataset: {},
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      addEventListener(name, callback) { this.events[name] = callback; },
      querySelector() { return this.button || (this.button = element()); },
      reset() { this.resetCalled = true; },
    };
  }
  const get = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const calls = [];
  let fails = true;
  const context = {
    document: { documentElement: {}, getElementById: get, querySelectorAll: () => [], createElement: element },
    localStorage: { getItem: () => null, setItem() {} },
    TripShared: {
      configured: true,
      players: async () => [{ id: '1', name: 'Alice', phone: 'private' }],
      read: async () => ({ players: [{ name: 'Alice', points: 15 }] }),
      register: async (...args) => { calls.push(args); if (fails) throw new Error('offline'); },
    },
    alert: message => calls.push(message),
    setInterval() {},
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(get('player-list').children[0].children[1].children[0].textContent, 'Alice');
  assert.equal(JSON.stringify(get('player-list')).includes('private'), false);
  assert.equal(get('rating-list').children[0].children[2].textContent, 15);
  get('player-name').value = ' Alice ';
  get('player-phone').value = ' 123 ';
  const form = get('player-form');
  await form.events.submit({ preventDefault() {}, target: form });
  assert.equal(form.resetCalled, undefined);
  assert.deepEqual(calls[0], ['Alice', '123']);
  fails = false;
  await form.events.submit({ preventDefault() {}, target: form });
  assert.equal(form.resetCalled, true);
});
