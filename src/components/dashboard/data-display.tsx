import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { SniperEvent } from '@/hooks/use-sniper';

export default function DataDisplay({ events }: { events: SniperEvent[] }) {
  const last = events.slice(-20).reverse();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Live Event Stream</CardTitle>
        <CardDescription>Last 20 events from the runner.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="min-h-[300px] w-full rounded-lg border border-dashed p-3 font-mono text-xs text-muted-foreground">
          {last.length === 0 ? (
            <div className="text-center">No events yet.</div>
          ) : (
            last.map((e, idx) => (
              <div key={idx} className="truncate">
                {JSON.stringify(e)}
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
