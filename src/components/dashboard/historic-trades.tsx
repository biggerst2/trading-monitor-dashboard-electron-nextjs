import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { SniperEvent } from '@/hooks/use-sniper';

type ExitRow = {
  ts: string;
  reason: string;
  pnl: number;
};

function extractExits(events: SniperEvent[]): ExitRow[] {
  return events
    .filter((e: any) => e?.event === 'paper_exit')
    .map((e: any) => ({
      ts: String(e.ts || ''),
      reason: String(e.reason || ''),
      pnl: Number(e.pnl || 0),
    }))
    .slice(-50)
    .reverse();
}

export default function HistoricTrades({ events }: { events: SniperEvent[] }) {
  const trades = extractExits(events);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Historic Trades</CardTitle>
        <CardDescription>Last 50 exits (paper).</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[220px]">Time</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead className="text-right">P/L ($)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trades.length > 0 ? (
              trades.map((trade, index) => (
                <TableRow key={index}>
                  <TableCell className="font-mono">{trade.ts}</TableCell>
                  <TableCell className="font-mono">{trade.reason}</TableCell>
                  <TableCell className={`text-right font-mono ${trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {trade.pnl.toFixed(2)}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={3} className="h-48 text-center">
                  No historic trades to display.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
