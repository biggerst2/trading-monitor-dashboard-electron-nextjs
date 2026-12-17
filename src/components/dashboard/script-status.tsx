import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Power } from 'lucide-react';

export default function ScriptStatus() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <CardTitle className="text-sm font-medium">Script Status</CardTitle>
        <Power className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-accent"></span>
            </span>
            <p className="text-lg font-bold font-headline text-accent">Running</p>
        </div>
        <p className="text-xs text-muted-foreground pt-1">
            Trading script is active.
        </p>
      </CardContent>
    </Card>
  );
}
