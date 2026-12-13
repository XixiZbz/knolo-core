import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const root = resolve(import.meta.dirname, '..');
export const pack = join(root, 'pack');
export const sha256 = (bytes) =>
  createHash('sha256').update(bytes).digest('hex');
export const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const writeJson = (path, value) =>
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });

export function bin(pkg) {
  const name = pkg === 'cli' ? 'knolo' : 'knolo-' + pkg;
  return join(root, 'node_modules', '@knolo', pkg, 'bin', name + '.mjs');
}

export function invoke(pkg, args, cwd) {
  return execFileSync(process.execPath, [bin(pkg), ...args], {
    cwd,
    encoding: 'utf8',
    timeout: 30_000,
    windowsHide: true,
  });
}

export function receipt(dir, id) {
  return join(dir, id + '.receipt.json');
}

export function attest(dir, id) {
  const args = [receipt(dir, id), '--pack', join(dir, 'files.v5')];
  const run = (verb) =>
    JSON.parse(invoke('cli', ['receipt', verb, ...args], dir));
  return { verify: run('verify'), cite: run('cite') };
}
