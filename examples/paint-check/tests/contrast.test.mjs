import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrast } from '../src/contrast.mjs';

test('endpoint ratios and equality at the threshold', () => {
  assert.equal(contrast('#000000ff', '#ffffff', 21).ratio, 21);
  assert.equal(contrast('#FFFFFFFF', '#000000', 21).meetsTarget, true);
  assert.deepEqual(contrast('#abc12300', '#0123ab', 4.5), {
    effective: '#0123ab',
    ratio: 1,
    meetsTarget: false,
  });
});

test('both branches of the sRGB transfer at adjacent 8-bit values', () => {
  const low = contrast('#0a0a0aff', '#000000', 4.5);
  const high = contrast('#0b0b0bff', '#000000', 4.5);
  assert.ok(Math.abs(low.ratio - 1.0607053967097675) < 1e-12);
  assert.ok(Math.abs(high.ratio - 1.0669307152779832) < 1e-12);
});

test('composite the shared token before testing both surfaces', () => {
  const ink = '#1b2d48aa';
  const plain = contrast(ink, '#ffffff', 4.5);
  const tint = contrast(ink, '#d2dee4', 4.5);
  assert.equal(plain.effective, '#677385');
  assert.equal(tint.effective, '#58687c');
  assert.equal(plain.meetsTarget, true);
  assert.equal(tint.meetsTarget, false);
  assert.equal(contrast('#1b2d48ff', '#d2dee4', 4.5).meetsTarget, true);
});

test('two decimals would give the wrong decision', () => {
  const edge = contrast('#317abfff', '#ffffff', 4.5);
  assert.equal(edge.ratio.toFixed(2), '4.50');
  assert.ok(edge.ratio > 4.49994 && edge.ratio < 4.5);
  assert.equal(edge.meetsTarget, false);
});

test('reject implicit alpha, translucent surfaces and invalid targets', () => {
  for (const color of [
    '#fff',
    '#004400',
    '#000000xx',
    '#abc123fff',
    '00000000',
  ]) {
    assert.throws(() => contrast(color, '#ffffff', 4.5), TypeError);
  }
  assert.throws(() => contrast('#11223344', '#ffffff80', 4.5), TypeError);
  for (const limit of [0, 22, NaN, '4.5']) {
    assert.throws(() => contrast('#11223344', '#ffffff', limit), RangeError);
  }
});
