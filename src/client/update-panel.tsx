import React, { useSyncExternalStore } from 'react';
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots';
import type { createUpdater } from './updates.js';

type Props = PropsLocale<'dsh-space'> & { updater: ReturnType<typeof createUpdater> };
export function UpdatePanel({ updater, t }: Props) {
  const state = useSyncExternalStore(updater.subscribe, updater.getSnapshot);
  const { current, selected, versions, busy, error, message, pending } = state;
  const locked = Boolean(busy || pending);
  const notice = busy ?? error ?? message;
  return <section className="dsp-settings" aria-label={t('updates')}>
    <h2>{t('panel')}</h2>
    <div className="dsp-update-row">
      <div><strong>{t('updates')}</strong><p>{t('running')} v{current}</p></div>
      <button disabled={locked} onClick={updater.check}>{t('checkUpdates')}</button>
    </div>
    {versions.length > 0 && <div className="dsp-update-row">
      <select aria-label={t('selectVersion')} value={selected} disabled={locked} onChange={event => updater.select(event.target.value)}>
        {!selected && <option value="" disabled>{t('selectVersion')}</option>}
        {versions.map(version => <option key={version} value={version}>v{version}{version === current ? ' · ' + t('running') : ''}</option>)}
      </select>
      <button className="dsp-install" disabled={locked || !selected} onClick={updater.install}>{t(selected === current ? 'reinstall' : 'installVersion')}</button>
    </div>}
    {busy && <progress aria-label={t(busy)} />}
    {notice && <p role={error ? 'alert' : 'status'}>{t(notice)} {['newRelease', 'installing', 'restart', 'reload'].includes(notice) && 'v' + selected}</p>}
    {selected && selected !== current && !locked && <p>{t('switchHint')}</p>}
  </section>;
}
