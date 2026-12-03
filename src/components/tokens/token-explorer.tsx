'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ArrowUpRight, LayoutGrid, List, Search, SlidersHorizontal } from 'lucide-react';
import { DEMO_TOKENS } from '@/lib/fixtures/tokens';
import { formatCompact, formatWeth, relativeTime } from '@/lib/amounts';
import { describeGraduation, phaseFromStatus, pricePerTokenRaw } from '@/lib/graduation';
import { formatAmount } from '@/lib/amounts';
import type { LaunchPhase, LaunchToken } from '@/lib/types';
import { useDemoScenario } from '@/components/providers/demo-scenario';
import { WatchlistButton } from '@/components/token/watchlist-button';
import { Badge, EmptyState, TokenMark } from '@/components/ui/kit';

type Tab = 'all' | 'new' | 'trending' | 'near' | 'graduated';
type SortKey = 'newest' | 'progress' | 'volume' | 'holders' | 'name';

const TABS: { id: Tab; label: string; hint: string }[] = [
  { id: 'all', label: 'All', hint: 'Every reviewed launch' },
  { id: 'new', label: 'New', hint: 'Created in the last 7 days of the demo clock' },
  { id: 'trending', label: 'Trending', hint: 'Highest 24h quote volume in the demo feed' },
  { id: 'near', label: 'Near graduation', hint: 'At least 75% of this curve\u2019s own target' },
  { id: 'graduated', label: 'Graduated', hint: 'Canonical pool recorded (DEMO)' },
];

const PAGE_SIZE = 8;
const DEMO_NOW = Date.parse('2026-12-03T20:00:00.000Z');

function matchesTab(token: LaunchToken, tab: Tab): boolean {
  const phase = phaseFromStatus(token.curveState.status);
  switch (tab) {
    case 'new':
      return DEMO_NOW - Date.parse(token.createdAt) <= 7 * 86_400_000;
    case 'trending':
      return token.tags.includes('trending');
    case 'near':
      return phase !== 'graduated' && token.curveState.migrationQuoteThreshold > 0n && (token.curveState.quoteReserve * 100n) / token.curveState.migrationQuoteThreshold >= 75n;
    case 'graduated':
      return phase === 'graduated';
    default:
      return true;
  }
}

function phaseBadge(token: LaunchToken) {
  const phase = phaseFromStatus(token.curveState.status);
  if (phase === 'graduated') return <Badge tone="ok">Graduated</Badge>;
  if (phase === 'migration-ready') return <Badge tone="warn">Ready to migrate</Badge>;
  if (phase === 'unknown') return <Badge tone="danger">Unknown status</Badge>;
  return <Badge tone="neutral">On curve</Badge>;
}

export function TokenExplorer({ initialTab = 'all', dense = false }: { initialTab?: Tab; dense?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { isDataFailure, scenario } = useDemoScenario();

  const query = params.get('q') ?? '';
  const tab = (params.get('tab') as Tab) ?? initialTab;
  const sort = (params.get('sort') as SortKey) ?? 'newest';
  const view = params.get('view') === 'grid' ? 'grid' : 'table';
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);

  // The URL is the source of truth, but a controlled input bound straight to it
  // drops characters when router.replace lags behind typing, so the field keeps
  // its own draft and the URL follows after a short pause.
  const [queryDraft, setQueryDraft] = useState(query);

  useEffect(() => {
    setQueryDraft(query);
  }, [query]);

  const update = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === '') next.delete(key);
        else next.set(key, value);
      }
      router.replace(`${pathname}${next.toString() ? `?${next.toString()}` : ''}`, { scroll: false });
    },
    [params, pathname, router],
  );

  useEffect(() => {
    if (queryDraft === query) return;
    const timer = window.setTimeout(() => update({ q: queryDraft, page: null }), 250);
    return () => window.clearTimeout(timer);
  }, [queryDraft, query, update]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = DEMO_TOKENS.filter((token) => matchesTab(token, TABS.some((entry) => entry.id === tab) ? tab : 'all')).filter((token) => {
      if (!needle) return true;
      return (
        token.name.toLowerCase().includes(needle) ||
        token.symbol.toLowerCase().includes(needle) ||
        token.token.toLowerCase().includes(needle) ||
        token.creator.toLowerCase().includes(needle)
      );
    });

    const sorted = [...rows].sort((a, b) => {
      switch (sort) {
        case 'progress': {
          const pa = a.curveState.migrationQuoteThreshold > 0n ? (a.curveState.quoteReserve * 10000n) / a.curveState.migrationQuoteThreshold : 0n;
          const pb = b.curveState.migrationQuoteThreshold > 0n ? (b.curveState.quoteReserve * 10000n) / b.curveState.migrationQuoteThreshold : 0n;
          return pb > pa ? 1 : pb < pa ? -1 : 0;
        }
        case 'volume':
          return b.volume24hQuoteRaw > a.volume24hQuoteRaw ? 1 : b.volume24hQuoteRaw < a.volume24hQuoteRaw ? -1 : 0;
        case 'holders':
          return b.holders - a.holders;
        case 'name':
          return a.name.localeCompare(b.name);
        default:
          return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      }
    });
    return sorted;
  }, [query, tab, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <label htmlFor="explorer-search" className="sr-only">
            Search by token name, symbol, address or creator
          </label>
          <input
            id="explorer-search"
            className="input pl-9"
            value={queryDraft}
            placeholder="Search name, symbol, 0x token or creator address"
            onChange={(event) => setQueryDraft(event.target.value)}
            autoComplete="off"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <label htmlFor="explorer-sort" className="text-[11.5px] text-zinc-500">
            Sort
          </label>
          <select id="explorer-sort" className="select h-9 shrink-0 text-[12.5px]" style={{ width: 150 }} value={sort} onChange={(event) => update({ sort: event.target.value, page: null })}>
            <option value="newest">Newest</option>
            <option value="progress">Graduation progress</option>
            <option value="volume">24h volume</option>
            <option value="holders">Holders</option>
            <option value="name">Name (A–Z)</option>
          </select>
          <div className="flex shrink-0 rounded-lg border border-zinc-200 p-0.5" role="group" aria-label="View">
            <button type="button" className={`chip ${view === 'table' ? 'chip--active' : ''}`} aria-pressed={view === 'table'} onClick={() => update({ view: null })} aria-label="Table view">
              <List aria-hidden className="h-3.5 w-3.5" />
            </button>
            <button type="button" className={`chip ${view === 'grid' ? 'chip--active' : ''}`} aria-pressed={view === 'grid'} onClick={() => update({ view: 'grid' })} aria-label="Grid view">
              <LayoutGrid aria-hidden className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Launch filters">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            title={entry.hint}
            className={`chip ${tab === entry.id ? 'chip--active' : ''}`}
            onClick={() => update({ tab: entry.id === 'all' ? null : entry.id, page: null })}
          >
            {entry.label}
          </button>
        ))}
        <span className="ml-1 inline-flex items-center gap-1 text-[11px] text-zinc-500">
          <SlidersHorizontal aria-hidden className="h-3 w-3" /> quote: WETH only · units: WETH · freshness: DEMO fixture
        </span>
      </div>

      {isDataFailure && (
        <div className="state-card state-card--warn" role="status">
          <div>
            <p className="font-medium">Data failure scenario</p>
            <p className="text-[12.5px]">
              The indexer is treated as unavailable. Metrics are shown as “Unavailable”, not as zero — a missing read is never replaced with a mock value.
            </p>
          </div>
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          title={query ? 'No launch matches that search' : 'No launches in this tab yet'}
          description={
            query
              ? `Nothing in the reviewed DEMO feed matches “${query}”. Search resolves duplicate tickers by contract address, so try the 0x address.`
              : 'This tab is genuinely empty. It is not a loading failure and it is not a zero metric.'
          }
          action={
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => update({ q: null, tab: null, page: null })}>
              Reset filters
            </button>
          }
        />
      ) : view === 'table' ? (
        <div className="card overflow-hidden">
          <div className="scroll-x">
            <table className="data-table" style={{ minWidth: 860 }}>
              <caption className="sr-only">Launch feed for {scenario.label} scenario. All values are DEMO fixtures.</caption>
              <thead>
                <tr>
                  <th scope="col">Token</th>
                  <th scope="col">Price (WETH)</th>
                  <th scope="col">Graduation</th>
                  <th scope="col">Age</th>
                  <th scope="col">24h volume</th>
                  <th scope="col">Holders</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((token) => {
                  const graduation = describeGraduation(token.curveState, (raw) => formatWeth(raw));
                  const price = pricePerTokenRaw(token.curveState.quoteReserve, token.curveState.baseReserve);
                  const percent = graduation.progress === null ? null : graduation.progress / 100;
                  return (
                    <tr key={token.token}>
                      <td>
                        <Link href={`/launch/${token.chainId}/${token.token}`} className="flex items-center gap-2.5">
                          <TokenMark hue={token.image.hue} mark={token.image.mark} size={30} />
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-medium">{token.name}</span>
                            <span className="block text-[11.5px] text-zinc-500">{token.symbol}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="num text-[12.5px]">{isDataFailure || price === null ? 'Unavailable' : formatAmount(price, 18, 12)}</td>
                      <td>
                        <div className="min-w-[140px]">
                          <p className="text-[11.5px] text-zinc-600">{isDataFailure ? 'Unavailable' : graduation.targetLabel}</p>
                          {percent !== null && !isDataFailure ? (
                            <div className="progress mt-1" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} aria-label={`Graduation progress for ${token.symbol}`}>
                              <span style={{ width: `${Math.min(100, percent)}%` }} />
                            </div>
                          ) : (
                            <p className="mt-1 text-[11px] text-zinc-500">No quote target on this curve</p>
                          )}
                        </div>
                      </td>
                      <td className="text-[12px] text-zinc-600">{relativeTime(token.createdAt)}</td>
                      <td className="num text-[12.5px]">{isDataFailure ? 'Unavailable' : formatWeth(token.volume24hQuoteRaw, 1)}</td>
                      <td className="num text-[12.5px]">{isDataFailure ? 'Unavailable' : formatCompact(token.holders)}</td>
                      <td>{phaseBadge(token)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <WatchlistButton token={token.token} compact />
                          <Link href={`/launch/${token.chainId}/${token.token}`} className="btn btn--secondary btn--sm" aria-label={`Open ${token.name}`}>
                            <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((token) => {
            const graduation = describeGraduation(token.curveState, (raw) => formatWeth(raw));
            const percent = graduation.progress === null ? null : graduation.progress / 100;
            return (
              <li key={token.token} className="card flex flex-col gap-2 p-3.5">
                <div className="flex items-start gap-2.5">
                  <TokenMark hue={token.image.hue} mark={token.image.mark} size={36} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/launch/${token.chainId}/${token.token}`} className="block truncate text-[13.5px] font-semibold hover:underline">
                      {token.name}
                    </Link>
                    <p className="text-[11.5px] text-zinc-500">
                      {token.symbol} · {relativeTime(token.createdAt)}
                    </p>
                  </div>
                  {phaseBadge(token)}
                </div>
                <p className="line-clamp-2 text-[12px] leading-snug text-zinc-600">{token.description}</p>
                <div>
                  <div className="flex items-baseline justify-between text-[11.5px]">
                    <span className="text-zinc-500">Graduation</span>
                    <span className="font-mono text-zinc-700">{isDataFailure ? 'Unavailable' : graduation.targetLabel}</span>
                  </div>
                  {percent !== null && !isDataFailure ? (
                    <div className="progress mt-1">
                      <span style={{ width: `${Math.min(100, percent)}%` }} />
                    </div>
                  ) : null}
                </div>
                <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-2">
                  <span className="text-[11px] text-zinc-500">{isDataFailure ? 'Data unavailable' : `${formatCompact(token.holders)} holders`}</span>
                  <div className="flex items-center gap-1">
                    <WatchlistButton token={token.token} compact />
                    <Link href={`/launch/${token.chainId}/${token.token}`} className="btn btn--secondary btn--sm">
                      Trade
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-zinc-600">
        <p>
          {filtered.length} launch{filtered.length === 1 ? '' : 'es'} · page {currentPage} of {pageCount} · cursor-style paging, URL state preserved
        </p>
        <div className="flex gap-1">
          <button type="button" className="btn btn--secondary btn--sm" disabled={currentPage <= 1} onClick={() => update({ page: String(currentPage - 1) })}>
            Previous
          </button>
          <button type="button" className="btn btn--secondary btn--sm" disabled={currentPage >= pageCount} onClick={() => update({ page: String(currentPage + 1) })}>
            Next
          </button>
        </div>
      </div>
      {dense && <p className="text-[11px] text-zinc-500">Compact mode: {PAGE_SIZE} rows per page.</p>}
    </div>
  );
}
