import { listBundles, type Bundle, type PluginManager, type Navigation } from './compatibility.js';
export const pluginId = 'dsh-project-space';

export function updateSource(bundle?: Bundle) {
  if (!bundle?.installed || !bundle.enabled || bundle.readOnlyReason || bundle.error) return 'restricted';
  if (bundle.update === 'registry' || bundle.update === 'git') return bundle.update;
  return 'manual';
}

// Only read inventory while settings are visible. All writes belong to DSH.
export function createUpdater(current: string) {
  let manager: PluginManager | undefined, navigation: Navigation | undefined;
  let generation = 0;
  type State = { current: string; source: ReturnType<typeof updateSource> | 'unavailable'; canOpen: boolean };
  let state: State = { current, source: 'unavailable', canOpen: false };
  const listeners = new Set<() => void>();
  function patch(values: Partial<State>) {
    state = { ...state, ...values };
    for (const listener of listeners) listener();
  }
  async function refresh() {
    const ticket = ++generation;
    if (!manager || !listeners.size) return;
    try {
      const reply = await listBundles(manager);
      if (ticket !== generation) return;
      const bundle = reply.ok ? reply.value.find(item => item.name === pluginId) : undefined;
      patch({ source: reply.ok ? updateSource(bundle) : 'unavailable' });
    } catch {
      if (ticket === generation) patch({ source: 'unavailable' });
    }
  }
  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1) void refresh();
      return () => { listeners.delete(listener); if (!listeners.size) generation++; };
    },
    connect(service: PluginManager) {
      manager = service;
      void refresh();
      return () => {
        if (manager !== service) return;
        manager = undefined;
        generation++;
        patch({ source: 'unavailable' });
      };
    },
    navigateWith(service: Navigation) {
      navigation = service;
      patch({ canOpen: typeof service?.openBundle === 'function' });
      return () => {
        if (navigation !== service) return;
        navigation = undefined;
        patch({ canOpen: false });
      };
    },
    open(close?: () => void) {
      if (!navigation || !state.canOpen) return;
      try {
        close?.();
        navigation.openBundle(pluginId);
      } catch { patch({ canOpen: false }); }
    },
  };
}
