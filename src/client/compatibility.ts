import type { Context } from '@deepseek-ai/cordis';

export interface Bundle {
  name: string;
  version?: string;
  update?: string;
  installed: boolean;
  enabled: boolean;
  readOnlyReason?: string;
  error?: unknown;
}
type Reply<T> = { ok: true; value: T } | { ok: false };

export interface PluginManager {
  listBundles(options?: Record<string, never>): Promise<Reply<Bundle[]>>;
}

// The manager is optional. Losing it must leave the library usable.
export interface Navigation { openBundle(name: string): void }
export function connectPluginManager(ctx: Context, updater: { connect(manager: PluginManager): () => void; navigateWith(service: Navigation): () => void }) {
  ctx.inject(['pluginNavigation'], scope => updater.navigateWith((scope as Context & { pluginNavigation: Navigation }).pluginNavigation));
  ctx.inject(['remote', 'remote.pluginManager'], scope => {
    const { remote } = scope as Context & { remote: { pluginManager: PluginManager } };
    return updater.connect(remote.pluginManager);
  });
}

export async function listBundles(manager: PluginManager) {
  try {
    return await manager.listBundles({});
  } catch (error) {
    if (!(error instanceof Error) || !/listBundles expected 0 argument/.test(error.message)) throw error;
    return manager.listBundles();
  }
}
