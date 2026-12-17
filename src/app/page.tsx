"use client";

import Header from '@/components/dashboard/header';
import HistoricTrades from '@/components/dashboard/historic-trades';
import ConfigPanel from '@/components/dashboard/config-panel';
import DataDisplay from '@/components/dashboard/data-display';
import AccountSummary from '@/components/dashboard/account-summary';
import Position from '@/components/dashboard/position';
import Signals from '@/components/dashboard/signals';
import { useSniper } from '@/hooks/use-sniper';

export default function Home() {
  const { state, events } = useSniper();

  return (
    <div className="flex flex-col min-h-screen w-full bg-background">
      <Header state={state} />
      <main className="flex-1 p-4 sm:p-6 md:p-8">
        <div className="grid gap-4 sm:gap-6 md:gap-8 grid-cols-1 lg:grid-cols-4">
          <div className="lg:col-span-1">
             <AccountSummary state={state} />
          </div>
          <div className="lg:col-span-3">
            <Position state={state} />
          </div>
          <div className="lg:col-span-1">
            <Signals state={state} events={events} />
          </div>
           <div className="lg:col-span-3">
            <DataDisplay events={events} />
          </div>
          <div className="lg:col-span-4">
            <HistoricTrades events={events} />
          </div>
           <div className="lg:col-span-4">
            <ConfigPanel />
          </div>
        </div>
      </main>
    </div>
  );
}
