'use client';

import { useState } from 'react';
import { RefreshCw, AlertTriangle, Loader2 } from 'lucide-react';

export default function SyncStatusBanner({
  repositoryId,
  syncStatus,
  syncError,
  lastSyncedAt,
  onSynced,
}: {
  repositoryId: string;
  syncStatus: string;
  syncError?: string | null;
  lastSyncedAt?: string | null;
  onSynced?: () => void;
}) {
  const [syncing, setSyncing] = useState(false);

  const resync = async () => {
    setSyncing(true);
    try {
      const res = await fetch(`/api/repositories/${repositoryId}/sync`, { method: 'POST' });
      if (res.ok) onSynced?.();
    } finally {
      setSyncing(false);
    }
  };

  if (syncStatus === 'SYNCED' && !syncing) {
    return (
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>
          Synced from GitHub{lastSyncedAt ? ` · ${new Date(lastSyncedAt).toLocaleString()}` : ''}
        </span>
        <button
          onClick={resync}
          className="flex items-center gap-1.5 font-medium text-slate-500 hover:text-blue-600 transition"
        >
          <RefreshCw className="w-3 h-3" />
          Resync
        </button>
      </div>
    );
  }

  if (syncStatus === 'FAILED') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 flex items-center justify-between gap-3 text-xs">
        <span className="flex items-center gap-2 text-amber-800">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          Initial sync from GitHub failed{syncError ? `: ${syncError}` : '.'}
        </span>
        <button
          onClick={resync}
          disabled={syncing}
          className="flex items-center gap-1.5 font-medium text-amber-800 bg-white border border-amber-200 px-2.5 py-1.5 rounded-lg hover:bg-amber-50 transition shrink-0"
        >
          {syncing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
          Retry sync
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 flex items-center gap-2 text-xs text-blue-800">
      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
      Pulling commits, pull requests, and workflow runs from GitHub…
    </div>
  );
}
