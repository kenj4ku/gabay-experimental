import React from 'react';
import { useGabay } from '../context/GabayContext';

export function SyncStatus() {
  const { connectionStatus, isSaving, syncFeedback, lastSyncedAt, refreshSharedState } = useGabay();
  const stale = lastSyncedAt !== null && Date.now() - Date.parse(lastSyncedAt) > 20_000;
  const offline = connectionStatus === 'offline' || stale;
  const time = lastSyncedAt ? new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(new Date(lastSyncedAt)) : null;
  return (
    <div role="status" className={'rounded-lg border px-3 py-2 text-xs leading-relaxed ' + (offline || syncFeedback?.ok === false ? 'border-orange-200 bg-orange-50 text-orange-900' : 'border-blue-100 bg-blue-50 text-blue-900')}>
      {isSaving ? 'Saving to shared records...' : offline ? 'Connection unavailable. Shared records may be stale.' : connectionStatus === 'loading' ? 'Connecting to shared records...' : syncFeedback?.message ?? 'Shared records connected.'}
      {!isSaving && offline && <span> {syncFeedback?.message} {time ? 'Last synced ' + time + ' Asia/Manila.' : 'No shared data has been loaded.'} <button type="button" className="font-semibold underline" onClick={() => void refreshSharedState()}>Retry connection</button></span>}
    </div>
  );
}
