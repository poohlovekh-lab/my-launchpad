'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Pause, Play, RefreshCw } from 'lucide-react';
import { CHAIN_ID } from '@/config/chain';
import { formatWeth, relativeTime } from '@/lib/amounts';
import { describeGraduation, phaseFromStatus } from '@/lib/graduation';
import { DEMO_TOKENS } from '@/lib/fixtures/tokens';
import { useDemoScenario } from '@/components/providers/demo-scenario';
import { Badge, EmptyState, TokenMark } from '@/components/ui/kit';

const DEMO_NOW = Date.parse('2026-12-03T20:00:00.000Z');
const PAGE = 4;

type ColumnId = 'new' | 'near' | 'graduated';

const COLUMNS: { id: ColumnId; title: string; description: string }[] = [
  { id: 'new', title: 'New', description: 'Created in the last 7 days' },
  { id: 'near', title: 'Near graduation', description: '≥75% of the curve’s own quote target' },
  { id: 'graduated', title: 'Graduated', description: 'Status 3 with a recorded pool' },
];

function inColumn(id: ColumnId, symbol: string): boolean {
  const token = DEMO_TOKENS.find((entry) => entry.symbol === symbol)!;
  const phase = phaseFromStatus(token.curveState.status);
  if (id === 'graduated') return phase === 'graduated';
  if (id === 'new') return DEMO_NOW - Date.parse(token.createdAt) <= 7 * 86_400_000;
  return phase !== 'graduated' && token.curveState.migrationQuoteThreshold > 0n && (token.curveState.quoteReserve * 100n) / token.curveState.migrationQuoteThreshold >= 75n;
}

export function TerminalBoard() {
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);
  const [expanded, setExpanded] = useState<Record<ColumnId, number>>({ new: PAGE, near: PAGE, graduated: PAGE });
  const { isDataFailure } = useDemoScenario();

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setTick((value) => value + 1), 30_000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const columns = useMemo(
    () =>
      COLUMNS.map((column) => ({
        ...column,
        tokens: DEMO_TOKENS.filter((token) => inColumn(column.id, token.symbol)).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
      })),
    [],
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-zinc-500">
          Bounded refresh · 30s · {paused ? 'paused' : `refreshed ${tick === 0 ? 'on load' : `${tick}×`}`} · same verified identities as Explore
        </p>
        <div className="flex gap-1">
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => setTick((value) => value + 1)}>
            <RefreshCw aria-hidden className="h-3.5 w-3.5" /> Refresh now
          </button>
          <button type="button" className="btn btn--secondary btn--sm" aria-pressed={paused} onClick={() => setPaused((value) => !value)}>
            {paused ? <Play aria-hidden className="h-3.5 w-3.5" /> : <Pause aria-hidden className="h-3.5 w-3.5" />} {paused ? 'Resume' : 'Pause'}
          </button>
        </div>
      </div>

      {isDataFailure && (
        <div className="state-card state-card--warn" role="status">
          <p className="text-[12.5px]">Indexer unavailable in the data-failure scenario. Columns show “Unavailable” instead of stale or invented lifecycle states.</p>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-3">
        {columns.map((column) => (
          <section key={column.id} className="card overflow-hidden" aria-labelledby={`column-${column.id}`}>
            <div className="flex items-baseline justify-between border-b border-zinc-200 px-3 py-2">
              <h2 id={`column-${column.id}`} className="text-[12.5px] font-semibold">
                {column.title}
              </h2>
              <span className="text-[11px] text-zinc-500">{isDataFailure ? '—' : `${column.tokens.length}`}</span>
            </div>
            <p className="px-3 pt-1.5 text-[10.5px] text-zinc-500">{column.description}</p>
            <ul className="divide-y divide-zinc-100 p-1.5">
              {isDataFailure ? (
                <li className="p-3 text-[11.5px] text-zinc-500">Unavailable — the feed did not answer.</li>
              ) : column.tokens.length === 0 ? (
                <li className="p-3">
                  <EmptyState title="Empty column" description="No launch currently meets this condition." />
                </li>
              ) : (
                column.tokens.slice(0, expanded[column.id]).map((token) => {
                  const graduation = describeGraduation(token.curveState, (raw) => formatWeth(raw));
                  return (
                    <li key={token.token}>
                      <Link href={`/launch/${CHAIN_ID}/${token.token}`} className="flex items-start gap-2 rounded-lg p-2 hover:bg-zinc-50">
                        <TokenMark hue={token.image.hue} mark={token.image.mark} size={26} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            <span className="truncate text-[12.5px] font-medium">{token.symbol}</span>
                            {phaseFromStatus(token.curveState.status) === 'migration-ready' && <Badge tone="warn">ready</Badge>}
                          </span>
                          <span className="block truncate text-[10.5px] text-zinc-500">
                            {graduation.followsStandardTarget ? graduation.targetLabel : `own target · ${graduation.targetLabel}`}
                          </span>
                          <span className="block text-[10px] text-zinc-400">
                            {graduation.progress === null ? 'no quote target' : `${(graduation.progress / 100).toFixed(1)}%`} · {relativeTime(token.createdAt)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })
              )}
            </ul>
            {!isDataFailure && column.tokens.length > expanded[column.id] && (
              <div className="border-t border-zinc-100 p-1.5">
                <button type="button" className="btn btn--ghost btn--sm btn--block" onClick={() => setExpanded((current) => ({ ...current, [column.id]: current[column.id] + PAGE }))}>
                  Show more ({column.tokens.length - expanded[column.id]})
                </button>
              </div>
            )}
          </section>
        ))}
      </div>
      <p className="text-[11px] text-zinc-500">
        A token appears in exactly one lifecycle column: status 2 (ready to migrate) is not counted as graduated, and a completed pool requires status 3 plus a recorded canonical pool.
      </p>
    </div>
  );
}
