import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { SniperState, SniperEvent } from '@/hooks/use-sniper';

function lastSignal(events: SniperEvent[]) {
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i]?.event === 'signal') return events[i];
  }
  return null;
}

export default function Signals({ state, events }: { state: SniperState; events: SniperEvent[] }) {
  const ev = state?.last_ev;
  const z = state?.last_z;
  let tier = '-';
  if (typeof ev === 'number') {
    if (ev >= 0.12) tier = '2x';
    else if (ev >= 0.08) tier = '1x';
    else tier = '0';
  }
  const sig = lastSignal(events);
  const sigTime = sig?.ts ? String(sig.ts) : '-';
  const sigSide = sig?.side ? String(sig.side) : '-';

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Signals & Model</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Latest EV Score</span>
          <span className="font-mono">{ev !== undefined ? ev.toFixed(4) : '-'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">EV Tier</span>
          <span className="font-mono">{tier}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Z-Score</span>
          <span className="font-mono">{z !== undefined ? z.toFixed(2) : '-'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Last Signal</span>
          <span className="font-mono">{sigTime} ({sigSide})</span>
        </div>
         <div className="flex justify-between pt-2">
          <span className="text-muted-foreground">Feature Snapshot</span>
        </div>
        <div className="bg-muted/50 p-2 rounded-md font-mono text-xs">
          <p>vol_5d: -, mom_1d: -, mom_5d: -, zscore_60: {z !== undefined ? z.toFixed(2) : '-'}, volume_es: -</p>
        </div>
      </CardContent>
    </Card>
  );
}
