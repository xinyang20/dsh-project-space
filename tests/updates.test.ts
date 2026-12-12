import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { createUpdater, installSource, pluginId, releaseVersions } from '../src/client/updates.js';
import { listBundles, type PluginManager } from '../src/client/compatibility.js';

function release(version: string) {
  return { tag_name: 'v' + version, assets: [{ name: pluginId + '-' + version + '.tgz', state: 'uploaded' }] };
}
async function setup(t: TestContext) {
  const updater = createUpdater('0.3.0');
  t.mock.method(globalThis, 'fetch', async () => Response.json([release('0.3.1'), release('0.3.0'), release('0.2.0')]));
  await updater.check();
  return updater;
}
const bundle = { name: pluginId, installed: true, enabled: true, version: '0.3.0' };
const listCurrent = async () => ({ ok: true as const, value: [bundle] });

test('stable GitHub releases require an exact uploaded asset, sort numerically and deduplicate', () => {
  assert.deepEqual(releaseVersions([release('0.3.2'), release('0.3.10'), release('0.3.2'), release('0.3.4-beta.2'),
    { ...release('0.3.3'), draft: true }, { ...release('0.4.0'), prerelease: true }, { ...release('0.4.1'), assets: [] },
    { ...release('0.5.0'), assets: [{ name: 'dsh-project-space-0.5.0.tgz', state: 'pending' }] }]), ['0.3.10', '0.3.2']);
  assert.throws(() => installSource('0.3.0#other'));
  const source = installSource('0.3.0');
  assert.equal(source, 'github:xinyang20/dsh-project-space#v0.3.0');
  assert.match(installSource('0.3.0', source), /v0.3.0\/dsh-project-space-0.3.0.tgz$/);
  assert.match(installSource('0.2.0'), /v0.2.0\/dsh-project-space-0.2.0.tgz$/);
});

test('only explicit arity errors trigger a second read', async () => {
  const service: PluginManager = {
    async listBundles(...args) {
      if (args.length) throw new Error('pluginManager/listBundles expected 0 argument(s), got 1');
      return listCurrent();
    },
    installBundle: async () => ({ ok: false }),
  };
  assert.deepEqual(await listBundles(service), await listCurrent());
  let attempts = 0;
  await assert.rejects(listBundles({ ...service, listBundles: async () => { attempts++; throw new Error('denied'); } }), /denied/);
  assert.equal(attempts, 1);
});

test('permission failures, disconnects and read-only profiles block writes', async t => {
  const updater = await setup(t);
  await updater.install();
  assert.equal(updater.getSnapshot().error, 'noPermission');
  const dispose = updater.connect({
    listBundles: async () => ({ ok: true, value: [{ ...bundle, readOnlyReason: 'locked' }] }),
    installBundle: async () => assert.fail('unexpected update'),
  });
  await updater.install();
  assert.equal(updater.getSnapshot().error, 'notWritable');
  dispose();
  await updater.install();
  assert.equal(updater.getSnapshot().error, 'noPermission');
});

test('only the selected release can be installed once, with an expected package and request ID', async t => {
  const updater = await setup(t);
  updater.select('9.9.9');
  assert.equal(updater.getSnapshot().selected, '0.3.1');
  let calls = 0;
  updater.connect({
    listBundles: async () => ({ ok: true, value: [{ ...bundle, version: calls ? '0.3.1' : bundle.version }] }),
    async installBundle(spec, options) {
      calls++;
      assert.equal(spec, 'github:xinyang20/dsh-project-space#v0.3.1');
      assert.deepEqual(options.expected, { name: pluginId, version: '0.3.1' });
      assert.ok(options.requestId);
      return { ok: true, value: { application: 'restart-required' } };
    },
  });
  await Promise.all([updater.install(), updater.install()]);
  assert.equal(updater.getSnapshot().message, 'restart');
  await updater.install();
  assert.equal(calls, 1);
});

test('an incompatible version leaves other choices available', async t => {
  const updater = await setup(t);
  updater.connect({
    listBundles: listCurrent,
    installBundle: async () => ({ ok: true, value: { application: 'failed', error: { code: 'incompatible-version' } } }),
  });
  updater.select('0.2.0');
  await updater.install();
  assert.equal(updater.getSnapshot().error, 'incompatible');
  updater.select('0.3.0');
  assert.equal(updater.getSnapshot().selected, '0.3.0');
});

test('an interrupted write is reconciled against the profile and never replayed', async t => {
  const updater = await setup(t);
  let reads = 0;
  let writes = 0;
  updater.connect({
    listBundles: async () => { reads++; return listCurrent(); },
    installBundle: async () => { writes++; throw new Error('lost connection'); },
  });
  await updater.install();
  assert.equal(updater.getSnapshot().error, 'unknownResult');
  await updater.install();
  assert.equal(writes, 1);
  assert.equal(reads, 2);
});
