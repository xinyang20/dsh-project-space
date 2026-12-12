import { listBundles, type PluginManager } from './compatibility.js';

export const pluginId = 'dsh-project-space';
const repository = 'xinyang20/dsh-project-space';
const releaseId = /^v(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/;
const compare = new Intl.Collator('en', { numeric: true }).compare;

interface Release {
  tag_name: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: { name: string; state: string }[];
}

export function releaseVersions(releases: Release[]) {
  const versions = new Set<string>();
  for (const release of releases) {
    if (release.draft || release.prerelease || !releaseId.test(release.tag_name)) continue;
    const version = release.tag_name.slice(1);
    if (release.assets?.some(asset => asset.name === `${pluginId}-${version}.tgz` && asset.state === 'uploaded')) {
      versions.add(version);
    }
  }
  return [...versions].sort((a, b) => compare(b, a));
}

export function installSource(version: string, previous?: string) {
  if (!releaseId.test('v' + version)) throw new Error('Invalid version');
  const tag = `github:${repository}#v${version}`;
  // Older tags contain only TypeScript source and require a build on the user's machine.
  if (previous !== tag && compare(version, '0.3.0') >= 0) return tag;
  return `https://github.com/${repository}/releases/download/v${version}/${pluginId}-${version}.tgz`;
}

type Notice = 'noReleases' | 'newRelease' | 'availableVersions' | 'restart' | 'reload' | 'verifyInstall';
type Failure = 'fetchFailed' | 'noPermission' | 'notWritable' | 'incompatible' | 'cancelled' | 'installFailed' | 'unknownResult';
interface State {
  current: string;
  selected: string;
  versions: string[];
  busy?: 'checking' | 'installing';
  message?: Notice;
  error?: Failure;
  pending?: boolean;
}

// Keep the selection and the in-flight operation across settings remounts.
export function createUpdater(current: string) {
  let manager: PluginManager | undefined;
  let state: State = { current, selected: '', versions: [] };
  const listeners = new Set<() => void>();
  function patch(changes: Partial<State>) {
    state = { ...state, ...changes };
    for (const listener of listeners) listener();
  }
  async function check() {
    if (state.busy || state.pending) return;
    patch({ busy: 'checking', error: undefined, message: undefined, versions: [], selected: '' });
    try {
      const response = await fetch(`https://api.github.com/repos/${repository}/releases?per_page=100`, {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error('Release lookup failed');
      const versions = releaseVersions(await response.json());
      const newer = versions.find(version => compare(version, current) > 0);
      const selected = newer ?? (versions.includes(current) ? current : '');
      patch({ versions, selected, message: !versions.length ? 'noReleases' : newer ? 'newRelease' : 'availableVersions' });
    } catch {
      patch({ error: 'fetchFailed' });
    } finally { patch({ busy: undefined }); }
  }

  async function install() {
    const { selected } = state;
    if (state.busy || state.pending || !state.versions.includes(selected)) return;
    const service = manager;
    if (!service) return patch({ error: 'noPermission', message: undefined });
    patch({ busy: 'installing', message: undefined, error: undefined });
    try {
      const listing = await listBundles(service);
      if (!listing.ok) return patch({ error: 'noPermission' });
      const installed = listing.value.find(bundle => bundle.name === pluginId);
      if (!installed?.installed || !installed.enabled || installed.readOnlyReason || installed.error) {
        return patch({ error: 'notWritable' });
      }
      if (installed.version !== current) return patch({ pending: true, message: 'verifyInstall' });
      const source = installSource(selected, installed.source);
      // The old component can disappear while the host applies the bundle. Never retry a write.
      const reply = await service.installBundle(source, {
        enabled: true, requestId: crypto.randomUUID(), expected: { name: pluginId, version: selected },
      }).catch(() => undefined);
      const result = reply?.ok ? reply.value : undefined;
      if (result?.error?.code === 'incompatible-version') return patch({ error: 'incompatible' });
      if (result?.application === 'cancelled') return patch({ error: 'cancelled' });
      if (result && (result.error || !['applied', 'restart-required'].includes(result.application))) {
        return patch({ error: 'installFailed' });
      }
      const after = await listBundles(service).catch(() => undefined);
      const actual = after?.ok && after.value.find(bundle => bundle.name === pluginId);
      if (!actual || !actual.installed || !actual.enabled || actual.error || actual.version !== selected ||
          (!result && selected === current)) {
        return patch({ error: 'unknownResult', pending: true });
      }
      patch({ message: result?.application === 'applied' ? 'reload' : 'restart', pending: true });
    } catch {
      patch({ error: 'noPermission' });
    } finally { patch({ busy: undefined }); }
  }
  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    connect(service: PluginManager) { manager = service; return () => { if (manager === service) manager = undefined; }; },
    select(selected: string) {
      if (!state.busy && !state.pending && state.versions.includes(selected)) patch({ selected, error: undefined, message: undefined });
    },
    check, install,
  };
}
