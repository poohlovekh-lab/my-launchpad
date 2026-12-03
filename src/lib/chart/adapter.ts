import type { UTCTimestamp } from 'lightweight-charts';
import type { Address } from 'viem';
import { formatUnits } from 'viem';
import { CHAIN_ID, QUOTE_ASSET } from '@/config/chain';
import type { CandleResolution, LaunchToken } from '@/lib/types';
import { pricePerTokenRaw } from '@/lib/graduation';
import { DEMO_TOKENS } from '@/lib/fixtures/tokens';

/**
 * Chart data adapter — the ONE path demo and live data both use.
 *
 * A TradingView hosted widget cannot accept this application's own OHLCV, and
 * no chart library ships Ammora token history. So the app owns the adapter:
 *
 *   dataset key = chainId + token + quote + venue(pool|curve) + metric
 *               + denomination + resolution
 *
 * DEMO returns deterministic fictional candles. Live mode returns
 * `unavailable` until an indexed history service is configured — it never
 * silently substitutes fixture values for a failed live read.
 */

export const RESOLUTIONS: readonly { value: CandleResolution; label: string; seconds: number; tvLabel: string }[] = [
  { value: '1m', label: '1M', seconds: 60, tvLabel: '1' },
  { value: '5m', label: '5M', seconds: 300, tvLabel: '5' },
  { value: '15m', label: '15M', seconds: 900, tvLabel: '15' },
  { value: '1h', label: '1H', seconds: 3_600, tvLabel: '60' },
  { value: '4h', label: '4H', seconds: 14_400, tvLabel: '240' },
  { value: '1d', label: '1D', seconds: 86_400, tvLabel: '1D' },
];

export const RESOLUTION_SECONDS: Record<CandleResolution, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '1h': 3_600,
  '4h': 14_400,
  '1d': 86_400,
};

export type ChartBar = {
  /** Lightweight Charts intraday timestamps are UTC *seconds*. */
  time: UTCTimestamp;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export type ChartDataset = {
  chainId: number;
  token: Address;
  quoteSymbol: string;
  venue: { kind: 'curve' | 'pool'; address: Address };
  metric: 'price';
  denomination: 'quote';
  resolution: CandleResolution;
};

export type BarQuery = { from?: UTCTimestamp; to?: UTCTimestamp; countBack?: number };

export type BarResult =
  | { status: 'ok'; bars: ChartBar[]; source: 'demo' | 'indexer'; freshness: string }
  | { status: 'no-data'; reason: string }
  | { status: 'unavailable'; reason: string; retryable: boolean };

export type ChartDataAdapter = {
  readonly id: string;
  readonly mode: 'demo' | 'live';
  getBars(dataset: ChartDataset, query?: BarQuery): Promise<BarResult>;
  subscribeBars(dataset: ChartDataset, onBar: (bar: ChartBar) => void): () => void;
};

export function datasetKey(dataset: ChartDataset): string {
  return [
    `chain:${dataset.chainId}`,
    `token:${dataset.token.toLowerCase()}`,
    `quote:${dataset.quoteSymbol}`,
    `venue:${dataset.venue.kind}:${dataset.venue.address.toLowerCase()}`,
    `metric:${dataset.metric}`,
    `denom:${dataset.denomination}`,
    `res:${dataset.resolution}`,
  ].join('|');
}

export function buildDataset(token: LaunchToken, resolution: CandleResolution): ChartDataset {
  return {
    chainId: CHAIN_ID,
    token: token.token,
    quoteSymbol: QUOTE_ASSET.symbol,
    venue: token.curveState.canonicalPool
      ? { kind: 'pool', address: token.curveState.canonicalPool }
      : { kind: 'curve', address: token.curve },
    metric: 'price',
    denomination: 'quote',
    resolution,
  };
}

/* ------------------------------------------------------------------ */
/* Deterministic DEMO candles                                          */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Fixed demo clock so server render and hydration always agree. */
export const DEMO_CHART_NOW = Math.floor(Date.parse('2026-12-03T19:00:00.000Z') / 1000);

function basePrice(token: LaunchToken): number {
  const raw = pricePerTokenRaw(token.curveState.quoteReserve, token.curveState.baseReserve);
  if (raw === null) return 0;
  const value = Number(formatUnits(raw, 18));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * A stable random walk ending at the token's current reserve-implied price.
 * Same token + same resolution = same series, on server and client.
 */
export function buildDemoBars(token: LaunchToken, resolution: CandleResolution, count = 160): ChartBar[] {
  const seconds = RESOLUTION_SECONDS[resolution];
  const end = Math.floor(DEMO_CHART_NOW / seconds) * seconds;
  const random = mulberry32(hashString(`${token.token}:${resolution}`));
  const target = basePrice(token);
  if (target <= 0) return [];

  const volatility = resolution === '1d' ? 0.06 : resolution === '4h' ? 0.035 : resolution === '1h' ? 0.02 : 0.009;
  const drift = 0.0008;
  const closes: number[] = [];
  let price = target * (1 - 0.18 - random() * 0.08);
  for (let index = 0; index < count; index += 1) {
    const shock = (random() - 0.5) * 2 * volatility;
    price = Math.max(target * 0.05, price * (1 + drift + shock));
    closes.push(price);
  }
  // Pin the final close to the reserve-implied price so the chart and the
  // graduation panel cannot disagree.
  const scale = target / closes[closes.length - 1]!;
  const bars: ChartBar[] = [];
  for (let index = 0; index < count; index += 1) {
    const close = closes[index]! * scale;
    const previous = index === 0 ? close * (1 - volatility / 2) : closes[index - 1]! * scale;
    const open = previous;
    const wick = Math.abs(close - open) + close * volatility * 0.6;
    const high = Math.max(open, close) + wick * random();
    const low = Math.max(0, Math.min(open, close) - wick * random());
    const time = (end - (count - 1 - index) * seconds) as UTCTimestamp;
    const volumeWeth = (2 + random() * 18) * (token.volume24hQuoteRaw > 0n ? 1 : 0.2);
    bars.push({
      time,
      open: roundPrice(open),
      high: roundPrice(Math.max(high, close, open)),
      low: roundPrice(Math.max(0, Math.min(low, close, open))),
      close: roundPrice(close),
      volume: Number(volumeWeth.toFixed(4)),
    });
  }
  return bars;
}

function roundPrice(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const magnitude = Math.floor(Math.log10(value));
  const step = Math.pow(10, magnitude - 6);
  return Math.round(value / step) * step;
}

export function validateBar(bar: ChartBar): string | null {
  const values = [bar.open, bar.high, bar.low, bar.close];
  if (!values.every((value) => Number.isFinite(value) && value >= 0)) return 'non-finite price';
  if (bar.high < Math.max(bar.open, bar.close)) return 'high below body';
  if (bar.low > Math.min(bar.open, bar.close)) return 'low above body';
  if (bar.volume < 0 || !Number.isFinite(bar.volume)) return 'negative volume';
  return null;
}

export const demoAdapter: ChartDataAdapter = {
  id: 'demo-deterministic',
  mode: 'demo',
  async getBars(dataset) {
    const token = dataset.token.toLowerCase();
    const found = DEMO_TOKENS.find((entry) => entry.token.toLowerCase() === token);
    if (!found) {
      return { status: 'no-data', reason: 'No reviewed history exists for this token identity.' };
    }
    const bars = buildDemoBars(found, dataset.resolution);
    if (bars.length === 0) {
      return { status: 'no-data', reason: 'This launch has no trades yet, so there is no candle to draw.' };
    }
    return {
      status: 'ok',
      bars,
      source: 'demo',
      freshness: 'DEMO fixture · deterministic · not an on-chain read',
    };
  },
  subscribeBars() {
    // DEMO does not stream. Returning a no-op unsubscribe keeps the lifecycle
    // identical to live so components are written against the real contract.
    return () => {};
  },
};

/** Live adapter placeholder: honest unavailability, never fixture fallback. */
export const liveAdapter: ChartDataAdapter = {
  id: 'live-indexer',
  mode: 'live',
  async getBars() {
    return {
      status: 'unavailable',
      reason:
        'No indexed OHLCV service is configured for this deployment. Set the history service in .env.local and verify readback before live mode is enabled.',
      retryable: false,
    };
  },
  subscribeBars() {
    return () => {};
  },
};

export function adapterFor(mode: 'demo' | 'live'): ChartDataAdapter {
  return mode === 'live' ? liveAdapter : demoAdapter;
}

/**
 * Advanced Charts Datafeed contract.
 *
 * The required method names are implemented below against the same adapter, so
 * switching engines later is a wiring change. The Advanced Charts *assets* are
 * not licensed or present, so the UI reports
 * SETUP_REQUIRED_ADVANCED_CHARTS_ACCESS and renders the Lightweight preview.
 * `bar.time` for Advanced Charts would be UTC milliseconds; this adapter keeps
 * seconds internally and adds 1000 at that boundary only.
 */
export type AdvancedDatafeed = {
  onReady: (callback: (config: { supported_resolutions: string[]; supports_time: boolean }) => void) => void;
  searchSymbols: (userInput: string, exchange: string, symbolType: string, onResult: (items: unknown[]) => void) => void;
  resolveSymbol: (symbolName: string, onResolve: (info: unknown) => void, onError: (reason: string) => void) => void;
  getBars: (
    symbolInfo: unknown,
    resolution: string,
    periodParams: { from: number; to: number; countBack: number },
    onResult: (bars: ChartAdvancedBar[], meta: { noData: boolean }) => void,
    onError: (reason: string) => void,
  ) => void;
  subscribeBars: (symbolInfo: unknown, resolution: string, onTick: (bar: ChartAdvancedBar) => void, subscriberUID: string) => void;
  unsubscribeBars: (subscriberUID: string) => void;
};

export type ChartAdvancedBar = {
  time: number; // UTC milliseconds for Advanced Charts
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

export function toAdvancedBar(bar: ChartBar): ChartAdvancedBar {
  return { ...bar, time: bar.time * 1000 };
}

export function createAdvancedDatafeed(
  adapter: ChartDataAdapter,
  datasetOf: (resolution: string) => ChartDataset,
): AdvancedDatafeed {
  const subscribers = new Map<string, () => void>();
  return {
    onReady(callback) {
      callback({ supported_resolutions: RESOLUTIONS.map((entry) => entry.tvLabel), supports_time: true });
    },
    searchSymbols(_userInput, _exchange, _symbolType, onResult) {
      onResult([]);
    },
    resolveSymbol(symbolName, onResolve, onError) {
      const resolution = '1m';
      const dataset = datasetOf(resolution);
      if (!dataset) {
        onError('unknown_symbol');
        return;
      }
      onResolve({
        name: symbolName,
        ticker: symbolName,
        session: '24x7',
        timezone: 'Etc/UTC',
        has_intraday: true,
        has_daily: true,
        supported_resolutions: RESOLUTIONS.map((entry) => entry.tvLabel),
      });
    },
    getBars(_symbolInfo, resolution, periodParams, onResult, onError) {
      const match = RESOLUTIONS.find((entry) => entry.tvLabel === resolution);
      if (!match) {
        onError('unsupported_resolution');
        return;
      }
      void adapter
        .getBars(datasetOf(match.value), {
          from: Math.floor(periodParams.from) as UTCTimestamp,
          to: Math.floor(periodParams.to) as UTCTimestamp,
          countBack: periodParams.countBack,
        })
        .then((result) => {
          if (result.status !== 'ok') {
            onError(result.status === 'no-data' ? 'no_data' : 'data_service_unavailable');
            return;
          }
          onResult(result.bars.map(toAdvancedBar), { noData: result.bars.length === 0 });
        })
        .catch(() => onError('data_service_unavailable'));
    },
    subscribeBars(_symbolInfo, resolution, onTick, subscriberUID) {
      subscribers.get(subscriberUID)?.();
      const match = RESOLUTIONS.find((entry) => entry.tvLabel === resolution);
      if (!match) return;
      const unsubscribe = adapter.subscribeBars(datasetOf(match.value), (bar) => onTick(toAdvancedBar(bar)));
      subscribers.set(subscriberUID, unsubscribe);
    },
    unsubscribeBars(subscriberUID) {
      subscribers.get(subscriberUID)?.();
      subscribers.delete(subscriberUID);
    },
  };
}
