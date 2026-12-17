import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { SniperState } from '@/hooks/use-sniper';

const START_BALANCE = 150000;
const DAILY_LIMIT = 750;

export default function AccountSummary({ state }: { state: SniperState }) {
  const total = state?.total_pnl ?? 0;
  const daily = state?.daily_pnl ?? 0;
  const enabled = state?.enabled ?? true;
  const balance = START_BALANCE + total;
  const dailyPct = Math.min(100, Math.max(0, (Math.abs(daily) / DAILY_LIMIT) * 100));
  const dailyColor = daily <= 0 ? 'bg-red-500' : 'bg-green-500';

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Account</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Balance / Equity</span>
          <span className="font-semibold font-mono">${balance.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Open PnL</span>
          <span className="font-semibold font-mono text-muted-foreground">$0.00</span>
        </div>
         <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Realized PnL</span>
          <span className={`font-semibold font-mono ${total >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {total >= 0 ? '+' : ''}{total.toFixed(2)}
          </span>
        </div>
        <div>
            <span className="text-xs text-muted-foreground">Daily Loss Limit</span>
            <div className="flex items-center gap-2 pt-1">
                 <div className="w-full bg-muted rounded-full h-2">
                    <div className={`${dailyColor} h-2 rounded-full`} style={{ width: `${dailyPct}%` }}></div>
                </div>
                <span className="text-xs font-semibold font-mono">{dailyPct.toFixed(0)}%</span>
            </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Max Drawdown</span>
          <span className="font-semibold font-mono">{daily.toFixed(2)}</span>
        </div>
        <div className="flex items-center justify-between pt-2">
          <span className="text-muted-foreground">Trading</span>
          <Button
            variant={enabled ? "destructive" : "secondary"}
            size="sm"
            onClick={async () => {
              await fetch("/api/control", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ enabled: !enabled }),
              });
            }}
          >
            {enabled ? "Stop" : "Start"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
