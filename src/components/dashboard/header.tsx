import { Rocket, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import Clock from './core-status/clock';
import MarketStatus from './core-status/market-status';
import StrategyStatus from './core-status/strategy-status';
import DataFeedHealth from './core-status/data-feed-health';
import ExecutionHealth from './core-status/execution-health';
import type { SniperState } from '@/hooks/use-sniper';
import { Separator } from '@/components/ui/separator';

export default function Header({ state }: { state: SniperState }) {
  return (
    <header className="sticky top-0 z-30 flex flex-col h-auto border-b bg-background/95 px-4 backdrop-blur sm:px-6">
      <div className="flex h-16 items-center gap-4">
        <div className="flex items-center gap-2">
          <Rocket className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-semibold font-headline">AlgoView</h1>
        </div>
        <div className="ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-full">
                <UserCircle className="h-6 w-6" />
                <span className="sr-only">Toggle user menu</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Settings</DropdownMenuItem>
              <DropdownMenuItem>Support</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Logout</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="flex items-center gap-4 sm:gap-6 pb-2 -mt-2 flex-wrap">
          <Clock />
          <Separator orientation="vertical" className="h-4" />
          <MarketStatus />
          <Separator orientation="vertical" className="h-4" />
          <StrategyStatus state={state} />
          <Separator orientation="vertical" className="h-4" />
          <DataFeedHealth state={state} />
          <Separator orientation="vertical" className="h-4" />
          <ExecutionHealth state={state} />
      </div>
    </header>
  );
}
