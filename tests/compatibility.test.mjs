import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { assertCordisPeer, supports, targetVersions } from '../scripts/compatibility.mjs';

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const range = manifest.engines.dsh;

test('host bounds match the tested generations, DSH peers and fixed baseline', () => {
  for (const version of ['0.2.3-alpha.2', '0.2.3-alpha.4', '0.3.0-rc.1', '0.3.0', '0.4.0-alpha.1', '0.4.0', '0.5.0-alpha.1', '0.5.0', '1.0.0']) assert.ok(supports(range, version));
  for (const version of ['0.2.0-rc.2', '0.2.3-alpha.1', '0.3.0-alpha.1', '0.3.0-rc.0', '0.4.0-alpha.0']) assert.ok(!supports(range, version));
  for (const [key, value] of Object.entries(manifest.peerDependencies)) {
    if (key.startsWith('@deepseek-ai/dsh-')) assert.equal(value, range);
  }
  assert.equal(manifest.devDependencies['@deepseek-ai/dsh'], '0.2.3-alpha.2');
});

test('Cordis accepts patch prereleases inside the installed peer range', () => {
  const peer = manifest.peerDependencies['@deepseek-ai/cordis'];
  for (const version of ['4.3.0', '4.3.1-alpha.1', '4.3.1-beta.1', '4.3.1-rc.1', '4.3.1']) {
    assertCordisPeer('~4.3.0', version);
    assertCordisPeer(peer, version);
  }
  assertCordisPeer(peer, '4.2.0-alpha.1');
});

test('Cordis keeps the lower bounds and rejects the next minor including prereleases', () => {
  const peer = manifest.peerDependencies['@deepseek-ai/cordis'];
  for (const version of ['4.2.0-alpha.0', '4.3.0-alpha.1', '4.4.0-alpha.1', '4.4.0']) {
    assert.throws(() => assertCordisPeer(peer, version), /Cordis peer mismatch/);
  }
  assert.throws(() => assertCordisPeer('~4.3.0', '4.4.0-alpha.1'),
    /Cordis peer mismatch: host=4\.4\.0-alpha\.1, peer=~4\.3\.0/);
});

test('Cordis requires both a valid host version and a declared range', () => {
  for (const value of [undefined, null, '', ' ', 42]) {
    assert.throws(() => assertCordisPeer(value, '4.3.1-alpha.1'), /peer=missing/);
    assert.throws(() => assertCordisPeer('~4.3.0', value), /host=missing/);
  }
  assert.throws(() => assertCordisPeer('invalid', '4.3.0'), /peer=invalid/);
  assert.throws(() => assertCordisPeer('~4.3.0', 'invalid'), /host=invalid/);
});

test('discovery keeps minimum, tags, stable and newest per line, skipping excluded versions', () => {
  const versions = ['0.4.0-alpha.2', '0.3.3', '0.3.2', '0.2.3', '0.2.1-rc.2', '0.5.0-alpha.10', '0.5.0-alpha.2',
    '0.5.0', '0.5.1-beta.1', '0.5.1-rc.1', '1.0.0', '0.3.4', '0.2.0', 'invalid'];
  const tags = { latest: '0.3.2', alpha: '0.5.0-alpha.2', next: '0.5.1-beta.1' };
  const original = [...versions];
  assert.deepEqual(targetVersions(versions, '>=0.2.1-rc.2 <0.3.4-0 || >=0.4.0-rc.1', tags),
    ['0.2.1-rc.2', '0.2.3', '0.3.2', '0.3.3', '0.5.0-alpha.2', '0.5.0', '0.5.1-beta.1', '0.5.1-rc.1', '1.0.0']);
  assert.deepEqual(versions, original);
  assert.throws(() => targetVersions([], '*'));
});
