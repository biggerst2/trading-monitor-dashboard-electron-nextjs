"use client";

import { useEffect, useState } from "react";

export type SniperState = {
  status?: string;
  daily_pnl?: number;
  total_pnl?: number;
  signals?: number;
  orders?: number;
  paper_wins?: number;
  paper_losses?: number;
  last_time?: string;
  last_ev?: number;
  last_z?: number;
  last_bar_time?: string | null;
  last_price?: number | null;
};

export type SniperEvent = Record<string, unknown>;

export function useSniper() {
  const [state, setState] = useState<SniperState>({});
  const [events, setEvents] = useState<SniperEvent[]>([]);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const s = await fetch("/api/state", { cache: "no-store" });
        const sjson = await s.json();
        if (alive) setState(sjson || {});
      } catch {}
      try {
        const e = await fetch("/api/events", { cache: "no-store" });
        const ejson = await e.json();
        if (alive) setEvents(ejson?.events || []);
      } catch {}
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return { state, events };
}
