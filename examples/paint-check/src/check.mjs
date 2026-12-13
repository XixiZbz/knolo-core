import assert from 'node:assert/strict';
import { join } from 'node:path';
import { inspect } from './evidence.mjs';
import { pack, root, readJson } from './local.mjs';

const report = inspect(pack);
const expected = readJson(join(root, 'reports', 'verification.json'));
assert.deepEqual(report, expected, 'saved proof or answer changed');
console.log(
  'Verified all receipts, citations and source cards against',
  report.pin.sha256
);
for (const { state, effective, ratio, meetsTarget } of report.answers) {
  console.log(
    state,
    effective,
    ratio,
    meetsTarget ? 'meets target' : 'below target'
  );
}
