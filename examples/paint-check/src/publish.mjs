import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { ids, queries } from './cards.mjs';
import { bin, invoke, receipt, root, writeJson } from './local.mjs';

function build(tmp, out) {
  // Only the explicitly named files enter the build, even in a busy checkout.
  const notes = join(tmp, 'notes');
  const output = join(tmp, 'build');
  const config = join(tmp, 'box.json');
  mkdirSync(notes);
  for (const id of ids) {
    const name = id + '.md';
    copyFileSync(join(root, 'notes', name), join(notes, name));
  }
  writeJson(config, {
    output,
    grokHome: join(tmp, 'empty'),
    agentId: 'box',
    autoRebuild: false,
    scopes: {
      files: { roots: [notes] },
      skills: { roots: [] },
      memory: { roots: [] },
      transcripts: { roots: [] },
    },
  });
  const box = (...args) =>
    JSON.parse(invoke('box', [...args, '--config', config], tmp));
  const status = box('build');
  assert.equal(status.length, 1);
  assert.ok(
    status[0].id === 'files' && status[0].pinMatches && !status[0].stale
  );
  const exported = box(
    'export',
    '--scope',
    'files',
    '--license',
    'Apache-2.0',
    '--out',
    join(tmp, 'export')
  );
  assert.ok(exported.ok);
  assert.deepEqual(exported.findings, []);
  assert.deepEqual(exported.overrides, []);
  assert.equal(exported.images.length, 1);
  const { sha256, stateRoot, path, chunks } = exported.images[0];
  assert.equal(chunks, ids.length);
  const pin = { sha256, stateRoot };
  const image = join(out, 'files.v5');
  copyFileSync(path, image);
  writeJson(join(out, 'pin.json'), pin);
  const policy = join(out, 'policy.json');
  copyFileSync(join(output, 'policy.json'), policy);
  return { pin, image, policy };
}

export async function publish(tmp, out) {
  const { pin, image, policy } = build(tmp, out);
  const config = join(tmp, 'receiver.json');
  writeJson(config, {
    agentId: 'box',
    auditDir: join(tmp, 'audit'),
    maxExcerptBytes: 4096,
    mounts: [
      {
        id: 'files',
        path: image,
        ...pin,
        policyPath: policy,
        agents: ['box'],
        principal: 'box:reader',
      },
    ],
  });
  const client = new Client({ name: 'paint-check', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [bin('mcp'), '--config', config],
    cwd: tmp,
    stderr: 'inherit',
  });
  async function call(name, args) {
    const result = await client.callTool({ name, arguments: args });
    assert.ok(!result.isError, name + ' failed');
    return result.structuredContent;
  }
  try {
    await client.connect(transport);
    const { results } = await call('knolo_verify', { imageId: 'files' });
    assert.equal(results.length, 1);
    assert.ok(results[0].valid);
    assert.equal(results[0].stateRoot, pin.stateRoot);
    for (const id of ids) {
      const query = queries[id];
      const { hits, receipts } = await call('knolo_search', {
        query,
        imageIds: ['files'],
        limit: 1,
      });
      assert.equal(hits.length, 1, query);
      assert.equal(receipts.length, 1);
      const { imageId, objectId, stateRoot, excerpt } = hits[0];
      assert.equal(imageId, 'files');
      assert.equal(stateRoot, pin.stateRoot);
      const { content } = await call('knolo_get', {
        imageId,
        objectId,
        stateRoot,
      });
      assert.equal(excerpt, content);
      assert.ok(
        content.endsWith(
          readFileSync(join(root, 'notes', id + '.md'), 'utf8').trim()
        ),
        id
      );
      invoke(
        'cli',
        [
          'receipt',
          'export',
          receipts[0].receiptId,
          '--config',
          config,
          '--out',
          receipt(out, id),
          '--redact',
        ],
        tmp
      );
    }
  } finally {
    await client.close();
  }
  return pin;
}
