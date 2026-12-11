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
      tournamentPlayers: async () => [{ name: 'Alice', rating: 15 }],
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
  assert.equal(get('registration-status').textContent, 'offline');
  assert.deepEqual(calls[0], ['Alice', '123']);
  fails = false;
  await form.events.submit({ preventDefault() {}, target: form });
  assert.equal(form.resetCalled, true);
  assert.equal(get('registration-status').textContent, 'Registration successful.');
});

test('unconfigured registration is visible and translated when the language changes', async () => {
  const elements = new Map();
  const languages = ['en', 'ru', 'hy'].map(lang => ({
    dataset: { lang }, addEventListener(name, callback) { this.click = callback; }, setAttribute() {},
  }));
  function element() {
    return {
      textContent: '', value: '', dataset: {}, events: {},
      append() {}, replaceChildren() {},
      addEventListener(name, callback) { this.events[name] = callback; },
    };
  }
  const get = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const context = {
    document: {
      documentElement: {}, getElementById: get, createElement: element,
      querySelectorAll: selector => selector === '[data-lang]' ? languages : [],
    },
    localStorage: { getItem: () => null, setItem() {} },
    TripShared: { configured: false },
    setInterval() {},
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), context);
  assert.equal(get('connection').textContent, 'Registration is not configured yet.');
  get('player-name').value = 'Svetlana';
  get('player-phone').value = '095799584';
  const form = get('player-form');
  await form.events.submit({ preventDefault() {}, target: form });
  assert.equal(get('registration-status').textContent, 'Registration is not configured yet.');
  languages[1].click();
  assert.equal(get('registration-status').textContent, 'Регистрация ещё не настроена.');
  languages[2].click();
  assert.equal(get('registration-status').textContent, 'Գրանցումը դեռ կարգավորված չէ։');
});

test('registration shows a new player even when tournament loading fails', async () => {
  const elements = new Map();
  function element() {
    return {
      textContent: '', value: '', children: [], events: {}, dataset: {},
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      addEventListener(name, callback) { this.events[name] = callback; },
      querySelector() { return this.button || (this.button = element()); },
      reset() {},
    };
  }
  const get = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  const players = Array.from({ length: 10 }, (_, i) => ({ name: `Player ${i}` }));
  const context = {
    document: { documentElement: {}, getElementById: get, querySelectorAll: () => [], createElement: element },
    localStorage: { getItem: () => null, setItem() {} },
    TripShared: {
      configured: true,
      players: async () => players.slice(),
      tournamentPlayers: async () => { throw new Error('tournament unavailable'); },
      register: async (name, phone) => { players.push({ name, phone }); },
    },
    setInterval() {},
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  get('player-name').value = 'Svetlana';
  get('player-phone').value = '095799584';
  const form = get('player-form');
  await form.events.submit({ preventDefault() {}, target: form });
  assert.equal(get('registration-status').textContent, 'Registration successful.');
  assert.equal(get('player-count').textContent, 11);
  assert.equal(get('player-list').children[0].children[1].children[0].textContent, 'Svetlana');
  assert.equal(JSON.stringify(get('player-list')).includes('095799584'), false);
  assert.equal(get('connection').textContent, 'Unable to connect to the shared data. Please try again.');
});

test('registration reloads names after insert and ignores stale polling responses', async () => {
  const elements = new Map();
  function element() {
    return {
      textContent: '', value: '', children: [], events: {}, dataset: {},
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      addEventListener(name, callback) { this.events[name] = callback; },
      querySelector() { return this.button || (this.button = element()); },
      reset() {},
    };
  }
  const get = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  let players = [{ name: 'Bob' }, { name: 'Alice' }];
  let poll;
  let resolveStale;
  let holdNext = false;
  const context = {
    document: { documentElement: {}, getElementById: get, querySelectorAll: () => [], createElement: element },
    localStorage: { getItem: () => null, setItem() {} },
    TripShared: {
      configured: true,
      players: () => {
        const snapshot = players.slice();
        if (holdNext) {
          holdNext = false;
          return new Promise(resolve => { resolveStale = () => resolve(snapshot); });
        }
        return Promise.resolve(snapshot);
      },
      tournamentPlayers: async () => [],
      register: async name => { players.unshift({ name }); },
    },
    setInterval: callback => { poll = callback; },
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), context);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(get('player-count').textContent, 2);
  assert.deepEqual(get('player-list').children.map(row => row.children[1].children[0].textContent), ['Bob', 'Alice']);

  holdNext = true;
  const stalePoll = poll();
  get('player-name').value = 'Carol';
  get('player-phone').value = 'private';
  const form = get('player-form');
  await form.events.submit({ preventDefault() {}, target: form });
  assert.equal(get('player-count').textContent, 3);
  assert.equal(get('player-list').children[0].children[1].children[0].textContent, 'Carol');
  assert.equal(JSON.stringify(get('player-list')).includes('private'), false);
  resolveStale();
  await stalePoll;
  assert.equal(get('player-count').textContent, 3);

  players.unshift({ name: 'Dana' });
  await poll();
  assert.equal(get('player-count').textContent, 4);
  assert.equal(get('player-list').children[0].children[1].children[0].textContent, 'Dana');
});
