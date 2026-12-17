import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react';

export default function ConfigPanel() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configuration (Read-Only)
        </CardTitle>
      </CardHeader>
      <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
        <div className="space-y-1">
            <p className="text-muted-foreground">Contract ID</p>
            <p className="font-mono">CON.F.US.EU6.H26</p>
        </div>
        <div className="space-y-1">
            <p className="text-muted-foreground">Symbol</p>
            <p className="font-mono">6E.FUT</p>
        </div>
        <div className="space-y-1">
            <p className="text-muted-foreground">Schema</p>
            <p className="font-mono">mbp-1 + trades</p>
        </div>
        <div className="space-y-1">
            <p className="text-muted-foreground">Model Path</p>
            <p className="font-mono">models/november_ev_expert.pkl</p>
        </div>
        <div className="space-y-1">
            <p className="text-muted-foreground">Tiers</p>
            <p className="font-mono">0.12→2x, 0.08→1x</p>
        </div>
        <div className="space-y-1">
            <p className="text-muted-foreground">Window</p>
            <p className="font-mono">07:00–16:00 UTC</p>
        </div>
         <div className="space-y-1">
            <p className="text-muted-foreground">Stop/Target</p>
            <p className="font-mono">0.05% / 0.15%</p>
        </div>
      </CardContent>
    </Card>
  );
}
