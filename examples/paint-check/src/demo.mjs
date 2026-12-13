import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inspect } from './evidence.mjs';
import { pack, readJson, root } from './local.mjs';

const data = inspect(pack);
assert.deepEqual(data, readJson(join(root, 'reports', 'verification.json')));
const source = (name) => readFileSync(join(root, 'src', name), 'utf8');
const script = [source('contrast.mjs'), source('view.js')].join('\n');
const snapshot = JSON.stringify(data).replaceAll('<', '\\u003c');
const page = source('board.html')
  .replace(
    '<!-- DATA -->',
    () =>
      '<script type="application/json" id="snapshot">' + snapshot + '</script>'
  )
  .replace(
    '<!-- JS -->',
    () => '<script type="module">' + script + '</script>'
  );
const file = join(root, 'preview.html');
if (existsSync(file)) {
  assert.equal(
    readFileSync(file, 'utf8'),
    page,
    'Move the old preview.html before rebuilding'
  );
} else {
  writeFileSync(file, page, { flag: 'wx' });
}
console.log('Open preview.html in a browser. It works offline.');
