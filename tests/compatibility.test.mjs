import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { proposeRange, supports, targetVersions } from '../scripts/compatibility.mjs';

const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
const range = manifest.engines.dsh;

test('host bounds match the tested generations, DSH peers and fixed baseline', () => {
  for (const version of ['0.2.3-alpha.2', '0.2.3-alpha.4', '0.3.0-rc.1', '0.3.0', '0.4.0-alpha.1', '0.4.0']) assert.ok(supports(range, version));
  for (const version of ['0.2.0-rc.2', '0.2.3-alpha.1', '0.3.0-alpha.1', '0.3.0-rc.0', '0.4.0-alpha.0']) assert.ok(!supports(range, version));
  const last = range.split(' || ').at(-1).split('<').at(-1);
  assert.ok(!supports(range, last));
  assert.ok(!supports(range, last.replace('-0', '-alpha.1')));
  for (const [key, value] of Object.entries(manifest.peerDependencies)) {
    if (key.startsWith('@deepseek-ai/dsh-')) assert.equal(value, range);
  }
  assert.equal(manifest.devDependencies['@deepseek-ai/dsh'], '0.2.3-alpha.2');
});

test('discovery selects numeric maxima by minor and a single new line', () => {
  const policy = '>=0.2.3-alpha.2 <0.3.0-0 || >=0.3.0-rc.1 <0.4.0-0';
  const candidates = ['0.1.0', '0.2.3-alpha.10', '0.2.3-alpha.4', '0.3.0', '0.3.0-rc.1', '0.4.0-beta.1', '0.5.0', '0.4.0-next.2', 'invalid'];
  assert.deepEqual(targetVersions(candidates, policy), ['0.2.3-alpha.10', '0.3.0', '0.4.0-beta.1']);
  assert.throws(() => targetVersions(['0.1.0'], policy));
});

test('proposals preserve exclusions, development pins and non-DSH peers', () => {
  const candidate = structuredClone(manifest);
  assert.throws(() => proposeRange(candidate, '0.3.0-alpha.1'));
  assert.throws(() => proposeRange(candidate, '../other'));
  assert.equal(proposeRange(candidate, '0.3.0-rc.1'), false);
  assert.equal(proposeRange(candidate, '1.0.0-rc.1'), true);
  assert.equal(proposeRange(candidate, '1.0.0-rc.1'), false);
  assert.ok(!supports(candidate.engines.dsh, '1.1.0-alpha.1'));
  assert.deepEqual(candidate.devDependencies, manifest.devDependencies);
  assert.equal(candidate.peerDependencies['@deepseek-ai/cordis'], manifest.peerDependencies['@deepseek-ai/cordis']);
  assert.equal(candidate.peerDependencies['@deepseek-ai/dsh-tools'], candidate.engines.dsh);
});
