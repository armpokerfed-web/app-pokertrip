'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'admin-employees.html'), 'utf8');
const script = fs.readFileSync(path.join(root, 'admin-employees.js'), 'utf8');

test('employee admin page exposes all four Armenian management sections', () => {
  for (const text of ['Աշխատակիցներ', 'Աշխատանքային գրաֆիկ', 'Աշխատակիցների հայտեր', 'Աշխատավարձ']) {
    assert.ok(html.includes(text), `missing page section: ${text}`);
  }
  for (const [attribute, asset] of [['href', 'admin-employees.css'], ['src', 'supabase-config.js'], ['src', 'admin-employees.js']]) {
    assert.match(html, new RegExp(`${attribute}="${asset.replace('.', '\\.')}"`));
    assert.ok(fs.existsSync(path.join(root, asset)));
  }
  assert.equal((html.match(/src="admin-employees\.js"/g) || []).length, 1);
  assert.match(html, /lang="hy"/);
});

test('employee admin uses the supplied tables and request statuses without touching tournament data', () => {
  for (const table of ['employees', 'shifts', 'requests', 'salary']) assert.ok(script.includes(`'${table}'`));
  for (const status of ['Pending', 'Approved', 'Rejected']) assert.ok(script.includes(status));
  for (const period of ['day', 'week', 'month']) assert.ok(html.includes(`data-period="${period}"`));
  assert.match(script, /hourly_rate/);
  assert.match(script, /total = Math\.round/);
  assert.doesNotMatch(script, /trip_tournament|innerHTML/);
});
