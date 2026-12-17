import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { SniperState } from '@/hooks/use-sniper';

export default function Position({ state }: { state: SniperState }) {
  const lastPrice = state?.last_price ?? null;
  const lastBar = state?.last_bar_time ? new Date(state.last_bar_time) : null;
  const ageSec = lastBar ? Math.max(0, Math.round((Date.now() - lastBar.getTime()) / 1000)) : null;
  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Current Position</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-4 text-center">
            <div>
                <p className="text-sm text-muted-foreground">Position</p>
                <p className="text-xl font-bold">
                  <Badge variant="secondary" className="bg-muted text-muted-foreground border-none text-base">Flat</Badge>
                </p>
            </div>
            <div>
                <p className="text-sm text-muted-foreground">Entry Price</p>
                <p className="text-xl font-bold font-mono">-</p>
            </div>
            <div>
                <p className="text-sm text-muted-foreground">Size</p>
                <p className="text-xl font-bold font-mono">0</p>
            </div>
            <div>
                <p className="text-sm text-muted-foreground">Unrealized PnL</p>
                <p className="text-xl font-bold text-muted-foreground font-mono">$0.00</p>
            </div>
            <div>
                <p className="text-sm text-muted-foreground">Last Price</p>
                <p className="text-xl font-bold font-mono">{lastPrice ?? '-'}</p>
            </div>
            <div>
                <p className="text-sm text-muted-foreground">Last Bar Age</p>
                <p className="text-xl font-bold font-mono">{ageSec !== null ? `${ageSec}s` : '-'}</p>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
