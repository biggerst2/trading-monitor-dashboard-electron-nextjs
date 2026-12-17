# Trading monitor dashboard (Electron + Next.js)

## What it is

A local desktop dashboard I built to watch a futures trading process while it runs. The process writes its state to a JSON file and its events to a JSON-lines file; the dashboard polls those files once a second and shows account summary, position and data age, the latest signal, recent events, closed paper trades, health indicators and the read-only configuration. An Electron shell wraps the Next.js server in a desktop window with a tray menu; `package.json` also holds an electron-builder configuration for a Windows NSIS installer.

The `scorer/` folder holds the rule-based order-flow scoring logic that the monitored strategy was built around: a confluence score from volume delta, cumulative-delta divergence, absorption and RSI context.

## Architecture

Dashboard (TypeScript):

- Next.js 15.1.6 App Router, React 19.0.0, Tailwind CSS, Radix-based UI primitives (`src/components/ui`, generated shadcn/ui components, only the ones the dashboard uses).
- `src/hooks/use-sniper.tsx`: polls `/api/state` and `/api/events` every 1000 ms.
- `src/app/api/state/route.ts`: returns `sniper_state.json` from the log folder.
- `src/app/api/events/route.ts`: returns the last 200 parsed lines of `sniper_events.jsonl`.
- `src/app/api/control/route.ts`: writes `{ "enabled": true|false }` to `sniper_control.json`, which is how the dashboard tells the runner to pause.
- `src/components/dashboard/*`: own panels (account summary, position, signals, data display, historic trades, config panel, header with clock, market status, strategy status, data-feed and execution health).
- `electron/main.js`: starts `next start -p 3000`, opens a 1200x800 window, keeps running in the tray, and can start an external runner process.

The log folder comes from the `SNIPER_LOG_DIR` environment variable and falls back to `./mock`, which holds a small synthetic state and event file so the UI renders without any trading process.

Scorer (Python, `scorer/orderflow_confluence_scorer.py`):

- `OrderFlowFeatures`: from the last 100 one-minute bars computes delta and delta share, cumulative volume delta changes, price and delta z-scores over 5 and 20 bars, bullish and bearish divergence flags, ATR(14), small-range absorption flags, delta percentile extremes, RSI(14) bands and a large-trade imbalance.
- `ConfluenceScorer`: adds integer points per condition into a bull score and a bear score.
- `SixEOrderFlowTrader`: long only, enters at the next bar's open when the bull score is at least 10 and above the bear score, 10 pip stop, 20 pip target, 60 bar timeout, at least 30 bars between trades, with daily and monthly loss limits in `RiskManager`.
- `main()` runs a demo on randomly simulated bars. There is no broker or data-feed code in this repository.

No machine learning is involved in either part.

## What I ran and what happened

I ran the dashboard locally from a production Next.js build next to a runner that, as far as my notes show, traded on paper or in shadow mode. The runner itself is not included.

The scoring strategy is unvalidated. Its original docstring quoted in-sample and out-of-sample profit factors from development, but I have no result file or audit that supports those numbers, so I removed them and make no performance claim. What the runner traded is not documented.

## Repository layout

```
src/app/                 page, layout, API routes (state, events, control)
src/components/dashboard own dashboard panels
src/components/ui        generated UI primitives used by the panels
src/hooks/use-sniper.tsx polling hook and state types
electron/main.js         desktop shell with tray menu
mock/                    synthetic state and events for running without a runner
scorer/                  rule-based order-flow confluence scorer (Python)
config.example.env.txt   placeholder configuration
```

## How to run

Dashboard: Node.js 20 or newer.

```
npm install
npm run dev              # browser at http://localhost:3000
npm run electron:dev     # desktop window
```

Set `SNIPER_LOG_DIR` to a folder with `sniper_state.json` and `sniper_events.jsonl` to watch a real process; see `config.example.env.txt`. Without it the dashboard reads `mock/`.

Scorer: Python 3.10 or newer with `pip install -r scorer/requirements.txt`, then `python scorer/orderflow_confluence_scorer.py` for the simulated demo. Real use needs one-minute bars with buy and sell volume from a market data vendor; no data is included.

## Limitations

- `next.config.js` ignores TypeScript and ESLint errors during build, as in the original project.
- Some panels show static placeholder values (the configuration panel and the account menu).
- The control route only writes a flag file; it depends on the runner reading it.
- The scorer's thresholds and stop/target values were chosen by hand and are untested in this repository.
