import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync,
  cpSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { verifyKnoloReceiptBundleV1 } from '@knolo/core';
import { ids } from '../src/cards.mjs';
import { openPack, answer, readCard } from '../src/evidence.mjs';
import { pack, readJson, root } from '../src/local.mjs';

test('all distributed receipts replay and cite the expected cards', () => {
  const ctx = openPack();
  const saved = readJson(join(root, 'reports', 'verification.json'));
  for (const id of ids) {
    const { card, report, objectId } = readCard(ctx, id);
    assert.equal(card.id, id);
    assert.deepEqual(report, saved.evidence[id].verify);
    assert.equal(objectId, saved.evidence[id].objectId);
  }
  assert.equal(
    new Set(Object.values(saved.evidence).map((row) => row.objectId)).size,
    ids.length
  );
});

test('answers use exactly the evidence needed for this state', () => {
  const ctx = openPack();
  assert.deepEqual(answer(ctx, 'selected').required, [
    'rule',
    'ink',
    'selected',
  ]);
  assert.equal(answer(ctx, 'default').meetsTarget, true);
  assert.equal(answer(ctx, 'selected').meetsTarget, false);
  delete ctx.bundles.ink;
  assert.throws(() => answer(ctx, 'selected'), /missing evidence for ink/);
  assert.equal(answer(ctx, 'edge').meetsTarget, false);
  delete ctx.bundles.rule;
  assert.throws(() => answer(ctx, 'edge'), /missing evidence for rule/);
  assert.throws(() => answer(ctx, 'hover'), /unknown state/);
});

test('a genuine receipt for the other state is insufficient', () => {
  const ctx = openPack();
  ctx.bundles.selected = ctx.bundles.default;
  assert.equal(
    verifyKnoloReceiptBundleV1(ctx.bundles.selected, ctx.bytes).ok,
    true
  );
  assert.throws(() => answer(ctx, 'selected'), /wrong query for selected/);
});

test('the host requires the whole card instead of a partial excerpt', () => {
  const ctx = openPack();
  ctx.bundles.selected.receipt.returned[0].end = 16;
  assert.throws(() => answer(ctx, 'selected'), /need one complete card/);
});

test('a mismatched receipt pin stops evaluation', () => {
  const ctx = openPack();
  ctx.bundles.rule.pack.byteSha256 = '0'.repeat(64);
  assert.throws(() => answer(ctx, 'edge'), /mismatch|sha256/i);
});

test('check image bytes against the pin before reading evidence', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'paint-copy-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync(pack, dir, { recursive: true });
  const path = join(dir, 'files.v5');
  const bytes = readFileSync(path);
  bytes[bytes.length - 1] ^= 1;
  writeFileSync(path, bytes);
  assert.throws(() => openPack(dir), /image hash changed/);
});
