import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { ids } from './cards.mjs';
import { inspect } from './evidence.mjs';
import { root, readJson, writeJson } from './local.mjs';
import { publish } from './publish.mjs';

const args = process.argv.slice(2);
assert.ok(
  args.length === 0 || (args.length === 2 && args[0] === '--out' && args[1]),
  'Usage: npm run replay -- [--out NEW_DIRECTORY]'
);
const tmp = mkdtempSync(join(tmpdir(), 'paint-check-'));
try {
  const out = args.length ? resolve(args[1]) : join(tmp, 'fresh');
  mkdirSync(out);
  await publish(tmp, out);
  const fresh = inspect(out);
  const reference = readJson(join(root, 'reports', 'verification.json'));
  assert.deepEqual(fresh.pin, reference.pin);
  assert.deepEqual(fresh.answers, reference.answers);
  for (const id of ids) {
    // Receipt IDs, timestamps, durations and bundle hashes can change.
    assert.equal(fresh.evidence[id].objectId, reference.evidence[id].objectId);
  }
  if (args.length) writeJson(join(out, 'verification.json'), fresh);
  console.log('Rebuilt the same V5 image and reproduced all answers via MCP.');
  console.log(fresh.pin);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
