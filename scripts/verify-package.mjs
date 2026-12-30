import semver from 'semver';
import { assertCordisPeer, supports } from './compatibility.mjs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { spawn, execFileSync } from 'node:child_process';
import { access, mkdir, mkdtemp, realpath, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env, root } from './run.mjs';

const manifest = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const runtimeDirectory = path.resolve(root, process.argv[3] ?? 'node_modules/@deepseek-ai/dsh');
const runtime = JSON.parse(await readFile(path.join(runtimeDirectory, 'package.json'), 'utf8'));
assert.equal(runtime.name, '@deepseek-ai/dsh');
if (process.env.DSH_EXPECT_VERSION) assert.equal(runtime.version, process.env.DSH_EXPECT_VERSION);
if (!process.argv[3]) assert.equal(runtime.version, manifest.devDependencies['@deepseek-ai/dsh']);
const cli = path.join(runtimeDirectory, runtime.bin.dsh);
let source = process.argv[2] ?? `.runtime/dist/${manifest.name}-${manifest.version}.tgz`;
const hostRequire = createRequire(await realpath(path.join(runtimeDirectory, 'package.json')));
const cordis = hostRequire('@deepseek-ai/cordis/package.json').version;
console.log('Host:', runtime.version, 'Node:', process.version, 'Cordis:', cordis, 'Source:', source);
const expected = process.env.DSH_PACKAGE_VERSION ?? manifest.version;
assert.equal(semver.valid(expected), expected);
const registry = source === manifest.name + '@' + expected;
if (!registry && !source.startsWith('github:') && !source.startsWith('https://')) {
  source = path.resolve(root, source);
  if ((await stat(source)).isDirectory()) source = path.join(source, `${manifest.name}-${manifest.version}.tgz`);
  await access(source);
}
await mkdir(path.join(root, '.runtime/package-check'), { recursive: true });
const directory = await mkdtemp(path.join(root, '.runtime/package-check/run-'));
// Prevent Node package self-references in the checkout from shadowing the installed plugin.
await writeFile(path.join(directory, 'package.json'), JSON.stringify({ name: 'space-verification', private: true }));
const environment = {
  ...env, DSH_HOME: path.join(directory, 'home'), DSH_EXPECT_VERSION: runtime.version,
  DSH_SPACE_TEST_ROOT: path.join(directory, 'fixtures'), DSH_SPACE_SERVER_LOG: path.join(directory, 'server.log'),
};
const registryUrl = process.env.DSH_FIXTURE_REGISTRY;
if (registryUrl) {
  assert.match(registryUrl, /^http:\/\/127\.0\.0\.1:\d+\/$/);
  environment.npm_config_registry = registryUrl;
  environment.npm_config_userconfig = path.join(directory, 'test.npmrc');
  await writeFile(environment.npm_config_userconfig, 'registry=' + registryUrl + '\n@deepseek-ai:registry=https://registry.npmjs.org/\nauto-install-peers=false\n');
}
const profile = 'package-check';
const redact = value => value.replace(/token=[^\s]+/g, 'token=[REDACTED]').slice(-12000);

async function run(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], { cwd: root, env: environment, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    const capture = bytes => { output = (output + bytes).slice(-65536); };
    child.stdout.on('data', capture);
    child.stderr.on('data', capture);
    const timeout = setTimeout(() => child.kill('SIGTERM'), 120000);
    child.once('error', error => { clearTimeout(timeout); reject(error); });
    child.once('close', code => {
      clearTimeout(timeout);
      if (code === 0) resolve();
      else reject(new Error(`DSH package operation failed (${code}): ${redact(output)}`));
    });
  });
}

await run(['--profile', profile, '--from-default-profile', 'web', '--dump-config']);
await run(['plugin', '--profile', profile, 'add', source, '--ignore-scripts', ...(registryUrl ? ['--registry=' + registryUrl] : [])]);
const profileDirectory = path.join(environment.DSH_HOME, 'profiles', profile);
const installedDirectory = path.join(profileDirectory, 'node_modules', manifest.name);
const installed = JSON.parse(await readFile(path.join(installedDirectory, 'package.json'), 'utf8'));
assert.equal(installed.name, manifest.name);
assert.equal(installed.version, expected);
assert.ok(supports(installed.engines.dsh, runtime.version));
assertCordisPeer(installed.peerDependencies?.['@deepseek-ai/cordis'], cordis);
const profileManifest = JSON.parse(await readFile(path.join(profileDirectory, 'package.json'), 'utf8'));
assert.equal(profileManifest.dsh.profile.bundles.filter(name => name === manifest.name).length, 1);
if (registry) assert.ok(semver.satisfies(expected, profileManifest.dependencies[manifest.name]));
for (const entry of [installed.main, installed.exports['./client']]) {
  await access(path.join(installedDirectory, entry));
  if (source.startsWith(root + path.sep) && expected === manifest.version) assert.deepEqual(await readFile(path.join(installedDirectory, entry)), await readFile(path.join(root, entry)));
}
assert.equal(await access(path.join(profileDirectory, 'compatibility.json')).then(() => true, () => false), false);
const documents = path.join(directory, 'documents');
await mkdir(documents, { recursive: true });
const patch = path.join(directory, 'runtime.patch.yml');
const fixture = path.join(directory, 'fixture.mjs');
await build({ entryPoints: ['tests/fixture.ts'], outfile: fixture, bundle: true, platform: 'node', format: 'esm', packages: 'external' });
await writeFile(patch, `- target: workspace-controller
  config:
    documentsDirectory: ${JSON.stringify(documents)}
- insert:
    - id: dsh-space-test-fixture
      name: ${JSON.stringify(fixture)}
`);

if (registryUrl) {
  const config = await readFile(patch, 'utf8');
  await writeFile(patch, config + '- id: plugin-manager\n  config:\n    registry: ' + registryUrl + '\n    fallbackRegistries: []\n');
}

const child = spawn(process.execPath, [cli, '--profile', profile, '--patch', patch, '--host', '127.0.0.1', '--port', '0', '--no-open'], {
  cwd: profileDirectory, env: environment, stdio: ['ignore', 'pipe', 'pipe'],
});
const closed = new Promise(resolve => child.once('close', resolve));
let output = '';
try {
  const url = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`DSH startup timed out: ${redact(output)}`)), 45000);
    const capture = bytes => {
      output = (output + bytes).slice(-65536);
      const match = output.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[^\s]+/);
      if (match) { clearTimeout(timeout); resolve(match[0]); }
    };
    child.stdout.on('data', capture);
    child.stderr.on('data', capture);
    child.once('error', error => { clearTimeout(timeout); reject(error); });
    child.once('close', code => { clearTimeout(timeout); reject(new Error(`DSH exited (${code}): ${redact(output)}`)); });
  });
  const authentication = await fetch(url, { redirect: 'manual' });
  assert.equal(authentication.status, 303);
  const cookie = authentication.headers.get('set-cookie')?.split(';')[0];
  assert.ok(cookie);
  const origin = new URL(url).origin;
  const index = await fetch(origin, { headers: { cookie } });
  assert.equal(index.status, 200);
  assert.match(await index.text(), /dsh-project-space/);
  await writeFile(environment.DSH_SPACE_SERVER_LOG, url, { mode: 0o600 });
  execFileSync(process.execPath, ['--import', 'tsx', '--test', 'tests/host.test.ts'], {
    cwd: root, env: environment, stdio: 'inherit', timeout: 60000,
  });
  const projects = JSON.parse(await readFile(path.join(environment.DSH_SPACE_TEST_ROOT, 'manifest.json'), 'utf8'));
  if (process.env.DSH_CHECK_BROWSER === '1') {
    const { checkBrowser } = await import('./browser-compatibility.mjs');
    await checkBrowser(origin, cookie, projects, expected, registry);
    if (registryUrl) {
      const active = JSON.parse(await readFile(path.join(installedDirectory, 'package.json'), 'utf8'));
      assert.equal(active.version, process.env.DSH_FIXTURE_TARGET);
    }
  }
  console.log(JSON.stringify({ runtime: runtime.version, package: installed.version, updatedTo: process.env.DSH_FIXTURE_TARGET, registry, installed: true, exemption: false, clientDiscovered: true, hostTestsPassed: true }));
} finally {
  child.kill('SIGTERM');
  const timeout = setTimeout(() => child.kill('SIGKILL'), 5000);
  await closed;
  clearTimeout(timeout);
}
