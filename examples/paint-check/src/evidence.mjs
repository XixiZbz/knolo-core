import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mountKnowledgeImageV5, verifyKnoloReceiptBundleV1 } from '@knolo/core';
import { ids, queries, questions } from './cards.mjs';
import { contrast } from './contrast.mjs';
import { attest, pack, readJson, receipt, root, sha256 } from './local.mjs';

export function openPack(dir = pack) {
  const pin = readJson(join(dir, 'pin.json'));
  const policy = readJson(join(dir, 'policy.json'));
  const bytes = readFileSync(join(dir, 'files.v5'));
  assert.equal(sha256(bytes), pin.sha256, 'image hash changed');
  const image = mountKnowledgeImageV5(bytes);
  assert.equal(image.stateRoot, pin.stateRoot, 'image root changed');
  assert.equal(image.objects.length, ids.length);
  const bundles = Object.fromEntries(
    ids.map((id) => [id, readJson(receipt(dir, id))])
  );
  return { bytes, image, pin, policy, bundles };
}

// A valid query on this image could still be about a different row.
// Check the role, the allowed object and the byte span before using any data.
export function readCard(context, id) {
  const { bundles, image, bytes, policy } = context;
  const bundle = bundles[id];
  assert.ok(bundle, 'missing evidence for ' + id);
  const report = verifyKnoloReceiptBundleV1(bundle, bytes);
  assert.equal(report.integrity, 'record-and-replay');
  assert.equal(report.decision, 'allow');
  assert.equal(report.redactedCaller, true);
  assert.equal(report.principal, 'box:reader');
  assert.deepEqual(bundle.policy, policy);
  const record = bundle.receipt;
  assert.equal(record.imageId, 'files');
  assert.equal(record.query, queries[id], 'wrong query for ' + id);
  assert.equal(record.match, 'all');
  const plan = record.queryResult.plan;
  assert.equal(plan.limit, 1);
  assert.equal(plan.textQuery.mode, 'all');
  assert.deepEqual(
    plan.textQuery.terms,
    queries[id].split(' ').map((text) => ({ text, phrase: false })),
    'unexpected query plan'
  );
  assert.equal(record.queryResult.hits.length, 1);
  const [hit] = record.queryResult.hits;
  assert.deepEqual(record.authorization.allowedHits, [hit]);
  const obj = image.objects.find((o) => o.id === hit.objectId);
  assert.ok(obj && obj.kind === 'chunk');
  const path = 'notes/' + id + '.md';
  assert.equal(obj.meta.path, path, 'wrong source for ' + id);
  assert.deepEqual(
    record.returned,
    [{ objectId: obj.id, start: 0, end: obj.bytes.length }],
    'need one complete card for ' + id
  );

  // Source files are for human review. Read the actual parameters from
  // the object named in the verified result, and check the two agree.
  const text = Buffer.from(obj.bytes).toString('utf8');
  const note = readFileSync(join(root, path), 'utf8');
  const locator = 'lines 1-' + note.split('\n').length;
  assert.equal(
    text,
    'source: ' + path + '\nlocator: ' + locator + '\n\n' + note.trim()
  );
  const lines = text.split('\n').filter((line) => line.startsWith('{'));
  assert.equal(lines.length, 1);
  const card = JSON.parse(lines[0]);
  assert.equal(card.id, id);
  return { card, report, objectId: obj.id };
}

export function answer(context, state) {
  assert.ok(Object.hasOwn(questions, state), 'unknown state');
  const required = questions[state];
  const cards = Object.fromEntries(
    required.map((id) => [id, readCard(context, id).card])
  );
  const row = cards[state];
  const { minimum } = cards.rule;
  const rgba = row.token ? cards[row.token]?.rgba : row.rgba;
  const { label, surface } = row;
  return {
    state,
    label,
    rgba,
    surface,
    minimum,
    required,
    ...contrast(rgba, surface, minimum),
  };
}

export function inspect(dir) {
  const context = openPack(dir);
  const evidence = {};
  for (const id of ids) {
    const { report, objectId } = readCard(context, id);
    const { verify, cite } = attest(dir, id);
    assert.deepEqual(verify, report);
    assert.equal(cite.version, 'knolo-verified-answer-v1');
    assert.deepEqual(cite.pack, context.bundles[id].pack);
    assert.equal(
      cite.bundleSha256,
      'sha256-' + sha256(readFileSync(receipt(dir, id)))
    );
    evidence[id] = { query: queries[id], objectId, verify, cite };
  }
  const answers = Object.keys(questions).map((state) => answer(context, state));
  return { pin: context.pin, evidence, answers };
}
