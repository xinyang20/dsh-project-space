import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { supports, targetVersions } from '../scripts/compatibility.mjs';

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
