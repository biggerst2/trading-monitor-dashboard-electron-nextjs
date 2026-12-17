"use client";

import { Power } from 'lucide-react';
import type { SniperState } from '@/hooks/use-sniper';

export default function StrategyStatus({ state }: { state: SniperState }) {
  const status = state?.status || 'idle';
  const live = status !== 'missing' && status !== 'error';
  return (
    <div className="flex items-center gap-2 text-sm">
      <Power className="h-4 w-4" />
      <span>Strategy:</span>
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className={`absolute inline-flex h-full w-full rounded-full ${live ? 'bg-green-400 opacity-75 animate-ping' : 'bg-red-400 opacity-75'}`}></span>
          <span className={`relative inline-flex rounded-full h-2 w-2 ${live ? 'bg-green-500' : 'bg-red-500'}`}></span>
        </span>
        <span className={`font-medium ${live ? 'text-green-400' : 'text-red-400'}`}>
          {status}
        </span>
      </div>
    </div>
  );
}
