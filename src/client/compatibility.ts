import type { Context } from '@deepseek-ai/cordis';

interface Bundle {
  name: string;
  version?: string;
  source?: string;
  installed: boolean;
  enabled: boolean;
  readOnlyReason?: string;
  error?: unknown;
}
type Reply<T> = { ok: true; value: T } | { ok: false };
interface InstallResult { application: string; error?: { code: string } }

export interface PluginManager {
  listBundles(options?: Record<string, never>): Promise<Reply<Bundle[]>>;
  installBundle(source: string, options: {
    expected: { name: string; version: string };
    requestId: string;
    enabled: boolean;
  }): Promise<Reply<InstallResult>>;
}

// The manager is optional. Losing it must leave the library usable.
export function connectPluginManager(ctx: Context, connect: (manager: PluginManager) => () => void) {
  ctx.inject(['remote', 'remote.pluginManager'], scope => {
    const { remote } = scope as Context & { remote: { pluginManager: PluginManager } };
    return connect(remote.pluginManager);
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
