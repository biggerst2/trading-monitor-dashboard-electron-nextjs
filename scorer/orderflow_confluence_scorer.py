#!/usr/bin/env python3
"""
6E Order Flow Live Trader
=========================

Rule-based confluence scoring on order flow.

Status: unvalidated. An earlier version of this docstring quoted walk-forward
profit factors from development runs; no result file or audit supports them,
so they are not reported here. Treat the parameters below as untested.

Strategy:
- Confluence scoring based on order flow (delta, CVD divergence, absorption)
- LONG only signals (better edge)
- Score threshold >= 10 for entry
- 10 pip stop, 20 pip target (2:1 R:R)
- Minimum 30 bars between trades

Usage:
    python orderflow_confluence_scorer.py               # demo on simulated bars
    python orderflow_confluence_scorer.py --contracts 2
"""

import sys
import time
import logging
import numpy as np
import pandas as pd
from datetime import datetime, timezone, timedelta
from dataclasses import dataclass
from typing import Optional, Dict, List
from collections import deque

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s | %(levelname)s | %(message)s',
    datefmt='%H:%M:%S'
)
logger = logging.getLogger("6ETrader")


@dataclass
class TradeState:
    """Active trade tracking."""
    entry_price: float
    direction: int  # 1 = long, -1 = short
    stop_price: float
    target_price: float
    entry_time: datetime
    score: int
    bars_held: int = 0


@dataclass
class RiskManager:
    """Daily and monthly risk management."""
    daily_pnl: float = 0.0
    monthly_pnl: float = 0.0
    trades_today: int = 0
    max_daily_loss: float = -1500.0
    max_monthly_loss: float = -4500.0
    max_trades_per_day: int = 20

    def can_trade(self) -> tuple:
        if self.daily_pnl <= self.max_daily_loss:
            return False, f"Daily loss limit: ${self.daily_pnl:.0f}"
        if self.monthly_pnl <= self.max_monthly_loss:
            return False, f"Monthly loss limit: ${self.monthly_pnl:.0f}"
        if self.trades_today >= self.max_trades_per_day:
            return False, f"Max trades: {self.trades_today}"
        return True, "OK"

    def record_trade(self, pnl: float):
        self.daily_pnl += pnl
        self.monthly_pnl += pnl
        self.trades_today += 1

    def reset_daily(self):
        self.daily_pnl = 0.0
        self.trades_today = 0

    def reset_monthly(self):
        self.monthly_pnl = 0.0


class OrderFlowFeatures:
    """Calculate order flow features from bar data."""

    def __init__(self, lookback: int = 100):
        self.lookback = lookback

    def compute(self, bars: List[Dict]) -> Optional[Dict]:
        """Compute all features from bar history."""
        if len(bars) < self.lookback:
            return None

        df = pd.DataFrame(bars[-self.lookback:])

        # Basic OHLCV
        close = df['close'].values
        open_ = df['open'].values
        high = df['high'].values
        low = df['low'].values
        volume = df['volume'].values
        buy_vol = df.get('buy_volume', df['volume'] * 0.5).values
        sell_vol = df.get('sell_volume', df['volume'] * 0.5).values

        # Delta features
        delta = buy_vol - sell_vol
        delta_pct = delta / (volume + 1)
        delta_ma_20 = pd.Series(delta).rolling(20, min_periods=5).mean().values

        # CVD (Cumulative Volume Delta)
        cvd = np.cumsum(delta)
        cvd_change_5 = cvd[-1] - cvd[-6] if len(cvd) >= 6 else 0
        cvd_change_20 = cvd[-1] - cvd[-21] if len(cvd) >= 21 else 0

        # Price changes
        price_change_5 = close[-1] - close[-6] if len(close) >= 6 else 0
        price_change_20 = close[-1] - close[-21] if len(close) >= 21 else 0

        # Z-scores
        price_std = np.std(close) + 1e-8
        price_zscore_5 = price_change_5 / price_std
        price_zscore_20 = price_change_20 / price_std

        delta_sum_5 = np.sum(delta[-5:]) if len(delta) >= 5 else 0
        delta_sum_20 = np.sum(delta[-20:]) if len(delta) >= 20 else 0
        delta_std = np.std(delta) + 0.1
        delta_zscore_5 = delta_sum_5 / delta_std
        delta_zscore_20 = delta_sum_20 / delta_std

        # Divergence signals (CORE of strategy)
        bullish_divergence_5 = 1 if (price_zscore_5 < -0.5 and delta_zscore_5 > 0.3) else 0
        bullish_divergence_20 = 1 if (price_zscore_20 < -0.5 and delta_zscore_20 > 0.3) else 0

        bearish_divergence_5 = 1 if (price_zscore_5 > 0.5 and delta_zscore_5 < -0.3) else 0
        bearish_divergence_20 = 1 if (price_zscore_20 > 0.5 and delta_zscore_20 < -0.3) else 0

        # ATR
        tr = np.maximum(high[1:] - low[1:],
                       np.maximum(np.abs(high[1:] - close[:-1]),
                                 np.abs(low[1:] - close[:-1])))
        atr = np.mean(tr[-14:]) if len(tr) >= 14 else tr[-1]

        # Small range detection
        range_current = high[-1] - low[-1]
        small_range = 1 if range_current < atr * 0.3 else 0

        # Delta quantiles
        delta_q80 = np.percentile(delta[-50:], 80) if len(delta) >= 50 else 0
        delta_q20 = np.percentile(delta[-50:], 20) if len(delta) >= 50 else 0
        big_positive_delta = 1 if delta[-1] > delta_q80 else 0
        big_negative_delta = 1 if delta[-1] < delta_q20 else 0

        # Absorption
        bullish_absorption = 1 if (small_range and big_negative_delta) else 0
        bearish_absorption = 1 if (small_range and big_positive_delta) else 0

        # RSI
        deltas = np.diff(close)
        gains = np.where(deltas > 0, deltas, 0)
        losses = np.where(deltas < 0, -deltas, 0)
        avg_gain = np.mean(gains[-14:]) if len(gains) >= 14 else 0
        avg_loss = np.mean(losses[-14:]) if len(losses) >= 14 else 0.001
        rsi = 100 - (100 / (1 + avg_gain / avg_loss))

        rsi_oversold = 1 if rsi < 30 else 0
        rsi_extreme_oversold = 1 if rsi < 20 else 0
        rsi_overbought = 1 if rsi > 70 else 0
        rsi_extreme_overbought = 1 if rsi > 80 else 0

        # Large trade imbalance (if available)
        large_buy = df.get('large_buy_count', pd.Series([0] * len(df))).values
        large_sell = df.get('large_sell_count', pd.Series([0] * len(df))).values
        large_imbalance = large_buy[-1] - large_sell[-1]

        return {
            'close': close[-1],
            'atr': atr,
            'delta_pct': delta_pct[-1],
            'large_imbalance': large_imbalance,
            'bullish_divergence_5': bullish_divergence_5,
            'bullish_divergence_20': bullish_divergence_20,
            'bearish_divergence_5': bearish_divergence_5,
            'bearish_divergence_20': bearish_divergence_20,
            'bullish_absorption': bullish_absorption,
            'bearish_absorption': bearish_absorption,
            'rsi_oversold': rsi_oversold,
            'rsi_extreme_oversold': rsi_extreme_oversold,
            'rsi_overbought': rsi_overbought,
            'rsi_extreme_overbought': rsi_extreme_overbought,
            'delta_extreme_sell': 1 if delta[-1] < np.percentile(delta, 5) else 0,
            'delta_extreme_buy': 1 if delta[-1] > np.percentile(delta, 95) else 0,
        }


class ConfluenceScorer:
    """Calculate bull/bear confluence scores."""

    def calculate_bull_score(self, features: Dict) -> int:
        """Calculate bullish confluence score (max ~25 points)."""
        score = 0

        # Order flow signals (max 15 points)
        if features.get('delta_pct', 0) > 0.15:
            score += 1
        if features.get('delta_pct', 0) > 0.25:
            score += 1
        if features.get('large_imbalance', 0) >= 2:
            score += 2
        if features.get('large_imbalance', 0) >= 4:
            score += 1
        if features.get('bullish_divergence_5', 0) == 1:
            score += 2
        if features.get('bullish_divergence_20', 0) == 1:
            score += 3
        if features.get('bullish_absorption', 0) == 1:
            score += 3
        if features.get('delta_extreme_sell', 0) == 1:
            score += 2

        # Context signals (max 4 points)
        if features.get('rsi_oversold', 0) == 1:
            score += 2
        if features.get('rsi_extreme_oversold', 0) == 1:
            score += 1

        return score

    def calculate_bear_score(self, features: Dict) -> int:
        """Calculate bearish confluence score (max ~25 points)."""
        score = 0

        # Order flow signals
        if features.get('delta_pct', 0) < -0.15:
            score += 1
        if features.get('delta_pct', 0) < -0.25:
            score += 1
        if features.get('large_imbalance', 0) <= -2:
            score += 2
        if features.get('large_imbalance', 0) <= -4:
            score += 1
        if features.get('bearish_divergence_5', 0) == 1:
            score += 2
        if features.get('bearish_divergence_20', 0) == 1:
            score += 3
        if features.get('bearish_absorption', 0) == 1:
            score += 3
        if features.get('delta_extreme_buy', 0) == 1:
            score += 2

        # Context signals
        if features.get('rsi_overbought', 0) == 1:
            score += 2
        if features.get('rsi_extreme_overbought', 0) == 1:
            score += 1

        return score


class SixEOrderFlowTrader:
    """
    6E Order Flow Confluence Trader.

    Unvalidated: no backtest result is included or claimed.
    """

    # Strategy parameters (as chosen during development; not validated)
    BULL_THRESHOLD = 10
    BEAR_THRESHOLD = 10  # Not used - LONG only
    STOP_PIPS = 10
    TARGET_PIPS = 20
    MAX_BARS = 60
    MIN_BARS_BETWEEN = 30
    LONG_ONLY = True

    # 6E contract specs
    PIP_SIZE = 0.0001
    PIP_VALUE = 12.50
    TICK_SIZE = 0.00005
    TICK_VALUE = 6.25
    COST_PER_CONTRACT = 30.0  # Commission + slippage

    def __init__(self, paper_mode: bool = True, contracts: int = 1):
        self.paper_mode = paper_mode
        self.contracts = contracts
        self.risk = RiskManager()
        self.features = OrderFlowFeatures(lookback=100)
        self.scorer = ConfluenceScorer()
        self.active_trade: Optional[TradeState] = None
        self.bars = deque(maxlen=200)
        self.last_date = None
        self.last_month = None
        self.last_exit_bar = -self.MIN_BARS_BETWEEN
        self.bar_count = 0
        self.pending_signal: Optional[Dict] = None

        logger.info("=" * 60)
        logger.info("6E ORDER FLOW CONFLUENCE TRADER")
        logger.info("=" * 60)
        logger.info(f"Mode: {'PAPER' if paper_mode else 'LIVE'}")
        logger.info(f"Contracts: {contracts}")
        logger.info(f"Score threshold: {self.BULL_THRESHOLD}")
        logger.info(f"R:R Ratio: {self.TARGET_PIPS}:{self.STOP_PIPS}")
        logger.info(f"Long only: {self.LONG_ONLY}")
        logger.info(f"Min bars between trades: {self.MIN_BARS_BETWEEN}")
        logger.info("=" * 60)

    def add_bar(self, timestamp, open_, high, low, close, volume=0,
                buy_volume=None, sell_volume=None,
                large_buy_count=0, large_sell_count=0):
        """Add a new bar and check for signals."""
        bar = {
            'timestamp': timestamp,
            'open': open_,
            'high': high,
            'low': low,
            'close': close,
            'volume': volume,
            'buy_volume': buy_volume if buy_volume is not None else volume * 0.5,
            'sell_volume': sell_volume if sell_volume is not None else volume * 0.5,
            'large_buy_count': large_buy_count,
            'large_sell_count': large_sell_count
        }
        self.bars.append(bar)
        self.bar_count += 1

        # Daily/monthly reset
        if self.last_date and timestamp.date() != self.last_date:
            self.risk.reset_daily()
            logger.info("Daily reset")
        self.last_date = timestamp.date()

        current_month = (timestamp.year, timestamp.month)
        if self.last_month and current_month != self.last_month:
            self.risk.reset_monthly()
            logger.info("Monthly reset")
        self.last_month = current_month

        # Process bar
        self._process_bar(bar)

    def _process_bar(self, bar):
        """Process new bar for entry/exit."""
        timestamp = bar['timestamp']

        # Check exit first if in trade
        if self.active_trade:
            self._check_exit(bar)
            return

        # Check for pending signal from previous bar
        if self.pending_signal:
            self._enter_trade_from_pending(bar)
            self.pending_signal = None
            return

        # Check if we can trade
        can_trade, reason = self.risk.can_trade()
        if not can_trade:
            return

        # Check minimum bars between trades
        if self.bar_count - self.last_exit_bar < self.MIN_BARS_BETWEEN:
            return

        # Calculate features
        features = self.features.compute(list(self.bars))
        if not features:
            return

        # Calculate scores
        bull_score = self.scorer.calculate_bull_score(features)
        bear_score = self.scorer.calculate_bear_score(features)

        # Check for signal (will execute at NEXT bar open)
        if bull_score >= self.BULL_THRESHOLD and bull_score > bear_score:
            self.pending_signal = {
                'direction': 1,
                'score': bull_score,
                'atr': features['atr']
            }
            logger.info(f"SIGNAL: LONG pending (score={bull_score})")

        elif not self.LONG_ONLY and bear_score >= self.BEAR_THRESHOLD and bear_score > bull_score:
            self.pending_signal = {
                'direction': -1,
                'score': bear_score,
                'atr': features['atr']
            }
            logger.info(f"SIGNAL: SHORT pending (score={bear_score})")

    def _enter_trade_from_pending(self, bar):
        """Enter trade at current bar open (signal was from previous bar)."""
        sig = self.pending_signal
        entry_price = bar['open']
        atr = sig['atr']

        if sig['direction'] == 1:  # Long
            stop_price = entry_price - self.STOP_PIPS * self.PIP_SIZE
            target_price = entry_price + self.TARGET_PIPS * self.PIP_SIZE
        else:  # Short
            stop_price = entry_price + self.STOP_PIPS * self.PIP_SIZE
            target_price = entry_price - self.TARGET_PIPS * self.PIP_SIZE

        self.active_trade = TradeState(
            entry_price=entry_price,
            direction=sig['direction'],
            stop_price=stop_price,
            target_price=target_price,
            entry_time=bar['timestamp'],
            score=sig['score']
        )

        dir_str = "LONG" if sig['direction'] == 1 else "SHORT"
        logger.info(f"ENTRY {dir_str} @ {entry_price:.5f} | Stop: {stop_price:.5f} | Target: {target_price:.5f} | Score: {sig['score']}")

    def _check_exit(self, bar):
        """Check if active trade should exit."""
        trade = self.active_trade
        trade.bars_held += 1

        high = bar['high']
        low = bar['low']
        close = bar['close']

        exit_price = None
        exit_reason = None

        if trade.direction == 1:  # Long
            if low <= trade.stop_price:
                exit_price = trade.stop_price
                exit_reason = "STOP"
            elif high >= trade.target_price:
                exit_price = trade.target_price
                exit_reason = "TARGET"
        else:  # Short
            if high >= trade.stop_price:
                exit_price = trade.stop_price
                exit_reason = "STOP"
            elif low <= trade.target_price:
                exit_price = trade.target_price
                exit_reason = "TARGET"

        # Timeout
        if trade.bars_held >= self.MAX_BARS:
            exit_price = close
            exit_reason = "TIMEOUT"

        if exit_price:
            self._exit_trade(exit_price, exit_reason)

    def _exit_trade(self, exit_price, reason):
        """Exit the active trade."""
        trade = self.active_trade

        if trade.direction == 1:
            pnl_pips = (exit_price - trade.entry_price) / self.PIP_SIZE
        else:
            pnl_pips = (trade.entry_price - exit_price) / self.PIP_SIZE

        gross_pnl = pnl_pips * self.PIP_VALUE * self.contracts
        costs = self.COST_PER_CONTRACT * self.contracts
        net_pnl = gross_pnl - costs

        self.risk.record_trade(net_pnl)
        self.last_exit_bar = self.bar_count

        status = "WIN" if net_pnl > 0 else "LOSS"
        dir_str = "LONG" if trade.direction == 1 else "SHORT"
        logger.info(f"EXIT {dir_str} {reason} @ {exit_price:.5f} | PnL: ${net_pnl:.0f} ({status}) | Daily: ${self.risk.daily_pnl:.0f}")

        self.active_trade = None

    def get_status(self) -> Dict:
        """Get current status."""
        return {
            'mode': 'PAPER' if self.paper_mode else 'LIVE',
            'contracts': self.contracts,
            'in_trade': self.active_trade is not None,
            'daily_pnl': self.risk.daily_pnl,
            'monthly_pnl': self.risk.monthly_pnl,
            'trades_today': self.risk.trades_today,
            'bars_loaded': len(self.bars),
            'pending_signal': self.pending_signal is not None
        }


def main():
    import argparse

    parser = argparse.ArgumentParser(description='6E Order Flow Trader')
    parser.add_argument('--live', action='store_true', help='Live mode')
    parser.add_argument('--contracts', type=int, default=1, help='Number of contracts')
    args = parser.parse_args()

    trader = SixEOrderFlowTrader(paper_mode=not args.live, contracts=args.contracts)

    # Demo mode with simulated data
    logger.info("\nRunning demo with simulated data...")

    import random
    random.seed(42)

    price = 1.0850  # Typical EUR/USD
    for i in range(300):
        # Simulate 1-minute bar
        change = random.gauss(0, 0.0002)  # ~2 pips std
        price += change

        timestamp = datetime.now(timezone.utc) - timedelta(minutes=300-i)
        open_ = price - random.uniform(-0.0001, 0.0001)
        high = max(open_, price) + random.uniform(0, 0.0002)
        low = min(open_, price) - random.uniform(0, 0.0002)
        volume = random.randint(100, 500)

        # Simulate order flow
        buy_vol = volume * random.uniform(0.3, 0.7)
        sell_vol = volume - buy_vol

        trader.add_bar(timestamp, open_, high, low, price, volume,
                      buy_volume=buy_vol, sell_volume=sell_vol)

    status = trader.get_status()
    logger.info(f"\nFinal Status:")
    logger.info(f"  Daily PnL: ${status['daily_pnl']:.0f}")
    logger.info(f"  Trades: {status['trades_today']}")


if __name__ == "__main__":
    main()
