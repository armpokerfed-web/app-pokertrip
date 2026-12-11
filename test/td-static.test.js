'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('TD page assets and player links retain a GitHub Pages project prefix', () => {
  for (const [page, stylesheet, script] of [
    ['index.html', 'td.css', 'td.js'],
    ['login.html', 'login.css', 'login.js'],
  ]) {
    const html = fs.readFileSync(path.join(__dirname, '..', 'td', page), 'utf8');
    const base = `https://example.github.io/project/td/${page}`;
    for (const [attribute, file] of [['href', stylesheet], ['src', script]]) {
      assert.match(html, new RegExp(`${attribute}="${file.replace('.', '\\.')}"`));
      assert.equal(new URL(file, base).pathname, `/project/td/${file}`);
      assert.ok(fs.existsSync(path.join(__dirname, '..', 'td', file)));
    }
    assert.match(html, /href="\.\.\/" data-i18n="players(?:Tab)?"/);
    assert.equal(new URL('../', base).pathname, '/project/');
  }
});
