'use client';

import { useState, useEffect } from 'react';
import { ClockIcon } from 'lucide-react';

export default function Clock() {
  const [time, setTime] = useState({ local: '', utc: '' });

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setTime({
        local: now.toLocaleTimeString(),
        utc: now.toUTCString().match(/(\d{2}:\d{2}:\d{2})/)![0],
      });
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-2 text-sm">
      <ClockIcon className="h-4 w-4" />
      <span>{time.utc} UTC</span>
      <span className="text-muted-foreground">|</span>
      <span>{time.local}</span>
    </div>
  );
}
