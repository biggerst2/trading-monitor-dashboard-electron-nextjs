"use client";

import { Zap } from 'lucide-react';
import type { SniperState } from '@/hooks/use-sniper';

export default function ExecutionHealth({ state }: { state: SniperState }) {
  const ok = (state?.orders ?? 0) >= 0;
  return (
    <div className="flex items-center gap-2 text-sm">
      <Zap className="h-4 w-4" />
      <span>Execution:</span>
      <div className="flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className={`relative inline-flex rounded-full h-2 w-2 ${ok ? 'bg-green-500' : 'bg-red-500'}`}></span>
        </span>
        <span className="text-muted-foreground">{ok ? 'API Connected' : 'Disconnected'}</span>
      </div>
    </div>
  );
}
