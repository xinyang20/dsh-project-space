import React, { useSyncExternalStore } from 'react';
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots';
import type { createUpdater } from './updates.js';

type Props = PropsLocale<'dsh-space'> & { close?: () => void; updater: ReturnType<typeof createUpdater> };
export function UpdatePanel({ updater, t, close }: Props) {
  const { current, source, canOpen } = useSyncExternalStore(updater.subscribe, updater.getSnapshot);
  return <section className="dsp-settings" aria-label={t('updates')} data-update-source={source}>
    <h2>{t('panel')}</h2>
    <div className="dsp-update-row">
      <div><strong>{t('updates')}</strong><p>{t('running')} v{current}</p></div>
      {canOpen && <button onClick={() => updater.open(close)}>{t('manage')}</button>}
    </div>
    <p role="status">{t(source)}{!canOpen && t('openManually')}</p>
    <p><a href="https://github.com/xinyang20/dsh-project-space/releases" target="_blank" rel="noopener noreferrer">{t('releases')}</a> · <a href="https://github.com/xinyang20/dsh-project-space#安装" target="_blank" rel="noopener noreferrer">{t('migration')}</a></p>
  </section>;
}
