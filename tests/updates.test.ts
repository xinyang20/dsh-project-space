import assert from 'node:assert/strict';
import test from 'node:test';
import { createUpdater, updateSource } from '../src/client/updates.js';
import { listBundles } from '../src/client/compatibility.js';
test('only legacy arity errors retry listBundles', async () => {
  assert.equal(await listBundles({ async listBundles(...args: unknown[]) {
    if (args.length) throw new Error('client api: pluginManager/listBundles expected 0 argument(s), got 1');
    return { ok: true, value: [] };
  } }).then(r => r.ok), true);
  await assert.rejects(listBundles({ listBundles() { throw new Error('denied'); } }), /denied/);
});

const bundle = { name: 'dsh-project-space', installed: true, enabled: true, update: 'registry' };
test('only the host decides which source is updatable', () => {
  assert.equal(updateSource(bundle), 'registry');
  assert.equal(updateSource({ ...bundle, update: 'git' }), 'git');
  assert.equal(updateSource({ ...bundle, update: undefined }), 'manual');
  for (const change of [{ installed: false }, { enabled: false }, { error: 'failed' }, { readOnlyReason: 'protected' }]) {
    assert.equal(updateSource({ ...bundle, ...change }), 'restricted');
  }
});

test('navigation is optional and closes settings before opening the native detail page', () => {
  const updater = createUpdater('0.3.2');
  const calls: string[] = [];
  const open = () => updater.open(() => calls.push('close'));
  open();
  const dispose = updater.navigateWith({ openBundle: name => calls.push(name) });
  open();
  dispose();
  open();
  assert.deepEqual(calls, ['close', bundle.name]);
  assert.equal(updater.getSnapshot().canOpen, false);
});

test('a disconnected manager cannot overwrite new inventory and never writes', async () => {
  const updater = createUpdater('0.3.2');
  let resolveOld!: (result: { ok: false }) => void;
  const deferred = new Promise<{ ok: false }>(resolve => { resolveOld = resolve; });
  const unsubscribe = updater.subscribe(() => {});
  const disconnect = updater.connect({ listBundles: () => deferred });
  disconnect();
  const flush = () => new Promise(resolve => setImmediate(resolve));
  updater.connect({ listBundles: async () => ({ ok: true, value: [bundle] }) });
  await flush();
  resolveOld({ ok: false });
  await flush();
  assert.equal(updater.getSnapshot().source, 'registry');
  for (const listBundles of [async () => ({ ok: false as const }), () => { throw new Error('network'); }]) {
    updater.connect({ listBundles });
    await flush();
    assert.equal(updater.getSnapshot().source, 'unavailable');
  }
  unsubscribe();
});
