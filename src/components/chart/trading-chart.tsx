'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CandlestickChart,
  Expand,
  Loader2,
  RotateCcw,
  Scan,
} from 'lucide-react';
import type {
  CandlestickData,
  HistogramData,
  IChartApi,
  ISeriesApi,
  LineData,
  MouseEventParams,
  Time,
} from 'lightweight-charts';
import { siteConfig } from '@/config/site';
import { pricePerTokenRaw } from '@/lib/graduation';
import { RESOLUTIONS, buildDataset, buildDemoBars, datasetKey, type ChartBar } from '@/lib/chart/adapter';
import type { CandleResolution } from '@/lib/types';
import { findToken, DEMO_TOTAL_SUPPLY_RAW } from '@/lib/fixtures/tokens';

type ChartType = 'candles' | 'line';
type Denomination = 'quote' | 'market-cap';

type HoverReadout = {
  time: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
};

const EMPTY_READOUT: HoverReadout = { time: null, open: null, high: null, low: null, close: null, volume: null };

const SUPPLY_TOKENS = Number(DEMO_TOTAL_SUPPLY_RAW / 10n ** 18n);

function formatPrice(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  if (value === 0) return '0';
  const decimals = Math.abs(value) < 0.000001 ? 12 : Math.abs(value) < 0.01 ? 9 : 4;
  return value.toFixed(decimals).replace(/0+$/, '').replace(/\.$/, '');
}

function formatTime(time: number | null): string {
  if (time === null) return '—';
  return `${new Date(time * 1000).toISOString().replace('T', ' ').slice(0, 16)} UTC`;
}

export function TradingChart({ tokenAddress }: { tokenAddress: string }) {
  const token = useMemo(() => findToken(tokenAddress), [tokenAddress]);
  const [resolution, setResolution] = useState<CandleResolution>('15m');
  const [chartType, setChartType] = useState<ChartType>('candles');
  const [denomination, setDenomination] = useState<Denomination>('quote');
  const [readout, setReadout] = useState<HoverReadout>(EMPTY_READOUT);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement | null>(null);

  const bars: ChartBar[] = useMemo(() => (token ? buildDemoBars(token, resolution) : []), [token, resolution]);
  const lastBar = bars.length > 0 ? bars[bars.length - 1]! : null;
  const currentReadout: HoverReadout =
    readout.time === null && lastBar
      ? { time: lastBar.time, open: lastBar.open, high: lastBar.high, low: lastBar.low, close: lastBar.close, volume: lastBar.volume }
      : readout;

  useEffect(() => {
    if (!token) return;
    const element = containerRef.current;
    if (!element) return;

    let cancelled = false;
    const cleanupFns: (() => void)[] = [];
    setPhase('loading');
    setErrorMessage(null);

    void (async () => {
      try {
        const mod = await import('lightweight-charts');
        if (cancelled || !containerRef.current) return;
        const { createChart, ColorType, CrosshairMode } = mod;

        if (bars.length === 0) {
          setPhase('empty');
          return;
        }

        const chart = createChart(containerRef.current, {
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight || 360,
          layout: {
            background: { type: ColorType.Solid, color: siteConfig.theme.surface },
            textColor: siteConfig.theme.graphite,
            fontFamily: 'ui-sans-serif, system-ui, sans-serif',
          },
          grid: { vertLines: { color: '#F1F1F3' }, horzLines: { color: '#F1F1F3' } },
          localization: { locale: 'en-US' },
          rightPriceScale: { borderColor: siteConfig.theme.border },
          timeScale: { borderColor: siteConfig.theme.border, timeVisible: true, secondsVisible: false },
          crosshair: { mode: CrosshairMode.Normal },
          handleScroll: { mouseWheel: true, pressedMouseMove: true },
          handleScale: { mouseWheel: true, pinch: true },
        });
        chartRef.current = chart;
        if (cancelled) {
          chart.remove();
          return;
        }

        const priceFormat =
          denomination === 'market-cap'
            ? { type: 'price' as const, precision: 0, minMove: 1 }
            : { type: 'price' as const, precision: 12, minMove: 0.000000000001 };
        const scale = (value: number) => (denomination === 'quote' ? value : value * SUPPLY_TOKENS);

        let priceSeries: ISeriesApi<'Candlestick'> | ISeriesApi<'Line'>;
        if (chartType === 'candles') {
          const series = chart.addCandlestickSeries({
            upColor: siteConfig.theme.positive,
            downColor: siteConfig.theme.negative,
            borderUpColor: siteConfig.theme.positive,
            borderDownColor: siteConfig.theme.negative,
            wickUpColor: siteConfig.theme.positive,
            wickDownColor: siteConfig.theme.negative,
            priceFormat,
          });
          series.setData(
            bars.map<CandlestickData<Time>>((bar) => ({
              time: bar.time,
              open: scale(bar.open),
              high: scale(bar.high),
              low: scale(bar.low),
              close: scale(bar.close),
            })),
          );
          priceSeries = series;
        } else {
          const series = chart.addLineSeries({ color: siteConfig.theme.violet, lineWidth: 2, priceFormat });
          series.setData(bars.map<LineData<Time>>((bar) => ({ time: bar.time, value: scale(bar.close) })));
          priceSeries = series;
        }

        const volumeSeries = chart.addHistogramSeries({
          priceFormat: { type: 'volume' },
          priceScaleId: 'volume',
          color: '#DDD6FE',
        });
        volumeSeries.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
        volumeSeries.setData(bars.map<HistogramData<Time>>((bar) => ({ time: bar.time, value: bar.volume, color: '#DDD6FE' })));

        chart.timeScale().fitContent();

        const handleCrosshair = (param: MouseEventParams) => {
          if (!param.time || !param.point) {
            setReadout(EMPTY_READOUT);
            return;
          }
          const pricePoint = param.seriesData.get(priceSeries) as
            | { open?: number; high?: number; low?: number; close?: number; value?: number }
            | undefined;
          const volumePoint = param.seriesData.get(volumeSeries) as { value?: number } | undefined;
          setReadout({
            time: Number(param.time),
            open: pricePoint?.open ?? pricePoint?.value ?? null,
            high: pricePoint?.high ?? pricePoint?.value ?? null,
            low: pricePoint?.low ?? pricePoint?.value ?? null,
            close: pricePoint?.close ?? pricePoint?.value ?? null,
            volume: volumePoint?.value ?? null,
          });
        };
        chart.subscribeCrosshairMove(handleCrosshair);
        setPhase('ready');

        const resizeObserver = new ResizeObserver(() => {
          const target = containerRef.current;
          if (target && chartRef.current) {
            chartRef.current.applyOptions({ width: target.clientWidth, height: target.clientHeight });
          }
        });
        resizeObserver.observe(containerRef.current);

        cleanupFns.push(() => {
          resizeObserver.disconnect();
          chart.unsubscribeCrosshairMove(handleCrosshair);
          chart.remove();
          chartRef.current = null;
        });
      } catch (error) {
        if (cancelled) return;
        setErrorMessage(error instanceof Error ? error.message : 'The chart engine failed to start.');
        setPhase('error');
      }
    })();

    return () => {
      cancelled = true;
      for (const fn of cleanupFns) fn();
    };
  }, [token, resolution, chartType, denomination, bars, retryKey]);

  useEffect(() => {
    const handleFullscreen = () => {
      if (!document.fullscreenElement) fullscreenButtonRef.current?.focus();
    };
    document.addEventListener('fullscreenchange', handleFullscreen);
    return () => document.removeEventListener('fullscreenchange', handleFullscreen);
  }, []);

  const handleFit = useCallback(() => chartRef.current?.timeScale().fitContent(), []);
  const handleReset = useCallback(() => {
    chartRef.current?.timeScale().fitContent();
  }, []);
  const handleFullscreen = useCallback(() => {
    const element = wrapperRef.current;
    if (!element) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    void element.requestFullscreen?.().catch(() => {
      setErrorMessage('Fullscreen was refused by the browser. The chart still works inline.');
    });
  }, []);

  if (!token) {
    return (
      <div className="state-card state-card--error" role="alert">
        <AlertTriangle aria-hidden className="h-5 w-5" />
        <div>
          <p className="font-medium">Unknown token identity</p>
          <p className="text-sm text-zinc-600">
            This address is not in the reviewed DEMO feed. Charts are keyed by contract address and quote asset, not by ticker.
          </p>
        </div>
      </div>
    );
  }

  const dataset = buildDataset(token, resolution);
  const price = pricePerTokenRaw(token.curveState.quoteReserve, token.curveState.baseReserve);

  return (
    <section aria-labelledby="chart-heading" className="card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 p-4">
        <div>
          <h2 id="chart-heading" className="flex items-center gap-2 text-sm font-semibold">
            <BarChart3 aria-hidden className="h-4 w-4 text-violet-700" />
            Price chart — {token.symbol}/{dataset.quoteSymbol}
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            {price === null
              ? 'Price unavailable'
              : `${formatPrice(Number(price) / 1e18)} ${dataset.quoteSymbol} per ${token.symbol}`}{' '}
            · venue: {dataset.venue.kind} · units: {denomination === 'quote' ? dataset.quoteSymbol : 'WETH market cap (total-supply basis)'} · timezone: UTC
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="badge badge--warn" title="TradingView Advanced Charts assets are not licensed in this project.">
            SETUP_REQUIRED_ADVANCED_CHARTS_ACCESS
          </span>
          <span className="text-[11px] text-zinc-500">Lightweight Charts preview · not an Advanced Charts qualification</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 bg-zinc-50/70 px-3 py-2">
        <div role="group" aria-label="Chart interval" className="flex flex-wrap gap-1">
          {RESOLUTIONS.map((entry) => (
            <button
              key={entry.value}
              type="button"
              className={`chip ${resolution === entry.value ? 'chip--active' : ''}`}
              aria-pressed={resolution === entry.value}
              onClick={() => setResolution(entry.value)}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <div className="mx-1 h-5 w-px bg-zinc-200" aria-hidden />
        <div role="group" aria-label="Chart style" className="flex gap-1">
          <button
            type="button"
            className={`chip ${chartType === 'candles' ? 'chip--active' : ''}`}
            aria-pressed={chartType === 'candles'}
            onClick={() => setChartType('candles')}
          >
            <CandlestickChart aria-hidden className="h-3.5 w-3.5" /> Candles
          </button>
          <button type="button" className={`chip ${chartType === 'line' ? 'chip--active' : ''}`} aria-pressed={chartType === 'line'} onClick={() => setChartType('line')}>
            Line
          </button>
        </div>
        <div className="mx-1 h-5 w-px bg-zinc-200" aria-hidden />
        <div role="group" aria-label="Denomination" className="flex gap-1">
          <button
            type="button"
            className={`chip ${denomination === 'quote' ? 'chip--active' : ''}`}
            aria-pressed={denomination === 'quote'}
            onClick={() => setDenomination('quote')}
          >
            {dataset.quoteSymbol}
          </button>
          <button
            type="button"
            className={`chip ${denomination === 'market-cap' ? 'chip--active' : ''}`}
            aria-pressed={denomination === 'market-cap'}
            onClick={() => setDenomination('market-cap')}
          >
            Market cap
          </button>
          <span className="chip chip--disabled" aria-disabled="true" title="No sourced historical USD rate is configured, so a USD axis would be invented.">
            USD unavailable
          </span>
        </div>
        <div className="ml-auto flex gap-1">
          <button type="button" className="chip" onClick={handleFit} aria-label="Fit chart to data">
            <Scan aria-hidden className="h-3.5 w-3.5" /> Fit
          </button>
          <button type="button" className="chip" onClick={handleReset} aria-label="Reset chart view">
            <RotateCcw aria-hidden className="h-3.5 w-3.5" /> Reset
          </button>
          <button ref={fullscreenButtonRef} type="button" className="chip" onClick={handleFullscreen} aria-label="Toggle fullscreen chart">
            <Expand aria-hidden className="h-3.5 w-3.5" /> Fullscreen
          </button>
        </div>
      </div>

      <div ref={wrapperRef} className="relative bg-white">
        {/* The container stays mounted so the chart is always created with a real width. */}
        <div ref={containerRef} className="h-[320px] w-full md:h-[420px]" data-testid="chart-container" />
        {phase === 'loading' && (
          <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-white text-sm text-zinc-500" aria-live="polite">
            <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> Loading candles…
          </div>
        )}
        {phase === 'error' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-white p-6 text-center" role="alert">
            <AlertTriangle aria-hidden className="h-6 w-6 text-amber-600" />
            <p className="text-sm font-medium">The chart could not start</p>
            <p className="max-w-md text-xs text-zinc-600">{errorMessage ?? 'Unknown engine error.'}</p>
            <button type="button" className="btn btn--secondary mt-2" onClick={() => setRetryKey((value) => value + 1)}>
              Retry
            </button>
          </div>
        )}
        {phase === 'empty' && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1 bg-white p-6 text-center">
            <p className="text-sm font-medium">No history yet</p>
            <p className="max-w-md text-xs text-zinc-600">
              No trades have been indexed for this token, so there is no candle to draw. Nothing is fabricated to fill the space.
            </p>
          </div>
        )}
      </div>

      <div className="grid gap-3 border-t border-zinc-200 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <Readout label="Time" value={formatTime(currentReadout.time)} />
        <Readout label="Open / Close" value={`${formatPrice(currentReadout.open)} / ${formatPrice(currentReadout.close)}`} />
        <Readout label="High / Low" value={`${formatPrice(currentReadout.high)} / ${formatPrice(currentReadout.low)}`} />
        <Readout label="Volume" value={currentReadout.volume === null ? '—' : `${currentReadout.volume.toFixed(2)} WETH`} />
      </div>

      <details className="border-t border-zinc-200 px-4 py-3 text-xs text-zinc-600">
        <summary className="cursor-pointer font-medium text-zinc-700">Accessible OHLC summary (last 8 buckets)</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left">
            <caption className="sr-only">Candlestick values for {token.symbol} in WETH, UTC time</caption>
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500">
                <th scope="col" className="py-1 pr-3 font-medium">Time (UTC)</th>
                <th scope="col" className="py-1 pr-3 font-medium">Open</th>
                <th scope="col" className="py-1 pr-3 font-medium">High</th>
                <th scope="col" className="py-1 pr-3 font-medium">Low</th>
                <th scope="col" className="py-1 pr-3 font-medium">Close</th>
                <th scope="col" className="py-1 font-medium">Volume</th>
              </tr>
            </thead>
            <tbody>
              {bars
                .slice(-8)
                .reverse()
                .map((bar) => (
                  <tr key={bar.time} className="border-b border-zinc-100">
                    <td className="py-1 pr-3 font-mono">{formatTime(bar.time)}</td>
                    <td className="py-1 pr-3 font-mono">{formatPrice(bar.open)}</td>
                    <td className="py-1 pr-3 font-mono">{formatPrice(bar.high)}</td>
                    <td className="py-1 pr-3 font-mono">{formatPrice(bar.low)}</td>
                    <td className="py-1 pr-3 font-mono">{formatPrice(bar.close)}</td>
                    <td className="py-1 font-mono">{bar.volume.toFixed(2)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 break-all font-mono text-[11px] text-zinc-400">dataset: {datasetKey(dataset)}</p>
        <p className="mt-2">
          Bars ending 2026-12-03 19:00 UTC · deterministic DEMO fixture · last close pinned to the reserve-implied price.
        </p>
      </details>

      <p className="border-t border-zinc-200 px-4 py-2 text-[11px] text-zinc-500">
        Charts by{' '}
        <a className="underline underline-offset-2" href={siteConfig.externalLinks.tradingViewLightweight} target="_blank" rel="noreferrer noopener">
          TradingView Lightweight Charts
        </a>
        . Advanced Charts needs owner-authorized assets; the Lightweight preview is a separate product and is not evidence that Advanced Charts passed.
      </p>
    </section>
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-sm">{value}</p>
    </div>
  );
}
