import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const langDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'lang');

function collectShape(value, prefix = '') {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return [{ path: prefix, type: Array.isArray(value) ? 'array' : typeof value }];
  }
  const entries = [];
  for (const key of Object.keys(value).sort()) {
    const path = prefix ? `${prefix}.${key}` : key;
    entries.push(...collectShape(value[key], path));
  }
  return entries;
}

function loadJson(name) {
  return JSON.parse(readFileSync(join(langDir, name), 'utf8'));
}

describe('language files', () => {
  it('includes matching English and German catalogs', () => {
    const files = readdirSync(langDir).filter((name) => name.endsWith('.json')).sort();
    assert.ok(files.includes('en.json'));
    assert.ok(files.includes('de.json'));
  });

  it('gives every lang/*.json file the exact same key structure as en.json', () => {
    const files = readdirSync(langDir).filter((name) => name.endsWith('.json'));
    const english = collectShape(loadJson('en.json'));
    assert.ok(english.length > 20);

    for (const file of files) {
      const shape = collectShape(loadJson(file));
      assert.deepEqual(
        shape,
        english,
        `${file} key structure must match en.json`,
      );
    }
  });

  it('uses non-empty strings for every leaf value', () => {
    const files = readdirSync(langDir).filter((name) => name.endsWith('.json'));
    for (const file of files) {
      const data = loadJson(file);
      for (const { path, type } of collectShape(data)) {
        assert.equal(type, 'string', `${file} ${path} should be a string`);
        const value = path.split('.').reduce((acc, key) => acc[key], data);
        assert.ok(value.trim().length > 0, `${file} ${path} should not be empty`);
      }
    }
  });

  it('covers the four playground modules, shortcuts, and language toggle', () => {
    const en = loadJson('en.json');
    for (const key of [
      'app',
      'tokenizer',
      'nextToken',
      'sampling',
      'attention',
      'shortcuts',
    ]) {
      assert.equal(typeof en[key], 'object', `en.json missing ${key}`);
    }
    assert.equal(typeof en.app.languageToggle, 'string');
    assert.equal(typeof en.app.languageName, 'string');
  });
});
