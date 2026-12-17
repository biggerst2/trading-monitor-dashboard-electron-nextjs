"use client";

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Briefcase } from 'lucide-react';

export default function MarketStatus() {
  const [status, setStatus] = useState({ open: false, remaining: '' });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const utcHour = now.getUTCHours();
      const utcDay = now.getUTCDay(); // 0 Sun ... 6 Sat
      const isWeekday = utcDay >= 1 && utcDay <= 5;
      const open = isWeekday && utcHour >= 7 && utcHour < 16;
      let remaining = '';
      if (open) {
        const close = new Date(now);
        close.setUTCHours(16, 0, 0, 0);
        const diff = Math.max(0, close.getTime() - now.getTime());
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        remaining = `Closes in ${h}h ${m}m`;
      } else {
        remaining = 'Outside window';
      }
      setStatus({ open, remaining });
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex items-center gap-2 text-sm">
      <Briefcase className="h-4 w-4" />
      <span>Market:</span>
      <Badge
        variant="secondary"
        className={status.open ? "bg-green-500/20 text-green-400 border-none" : "bg-red-500/20 text-red-400 border-none"}
      >
        {status.open ? "Open" : "Closed"}
      </Badge>
      <span className="text-muted-foreground">{status.remaining}</span>
    </div>
  );
}
