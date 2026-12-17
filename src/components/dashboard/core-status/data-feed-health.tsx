"use client";

import { Rss } from 'lucide-react';
import type { SniperState } from '@/hooks/use-sniper';

export default function DataFeedHealth({ state }: { state: SniperState }) {
  const last = state?.last_bar_time ? new Date(state.last_bar_time) : null;
  const ageMs = last ? Date.now() - last.getTime() : null;
  const ok = ageMs !== null && ageMs < 30000;
  const label = ageMs !== null ? `${Math.round(ageMs / 1000)}s ago` : 'no data';

  return (
    <div className="flex items-center gap-2 text-sm">
      <Rss className="h-4 w-4" />
      <span>Data:</span>
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className={`relative inline-flex rounded-full h-2 w-2 ${ok ? 'bg-green-500' : 'bg-red-500'}`}></span>
        </span>
        <span className="text-muted-foreground">{ok ? `OK (${label})` : `Stale (${label})`}</span>
      </div>
    </div>
  );
}
