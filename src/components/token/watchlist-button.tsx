'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Star, StarOff } from 'lucide-react';
import { CHAIN_ID } from '@/config/chain';
import { DEMO_TOKENS } from '@/lib/fixtures/tokens';
import { formatWeth, shortenAddress } from '@/lib/amounts';
import { describeGraduation } from '@/lib/graduation';
import { TokenMark } from '@/components/ui/kit';

/** Watchlist: browser-local by default. No account sync is implied. */
type WatchEntry = { chainId: number; token: string; addedAt: string };

const KEY = 'my-launchpad:watchlist';
const EVENT = 'my-launchpad:watchlist-changed';

function read(): WatchEntry[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is WatchEntry =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as WatchEntry).token === 'string' &&
        typeof (entry as WatchEntry).chainId === 'number',
    );
  } catch {
    return [];
  }
}

export function useWatchlist() {
  const [entries, setEntries] = useState<WatchEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => {
      setEntries(read());
      setHydrated(true);
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const has = useCallback((token: string) => entries.some((entry) => entry.chainId === CHAIN_ID && entry.token.toLowerCase() === token.toLowerCase()), [entries]);

  const toggle = useCallback((token: string) => {
    const current = read();
    const exists = current.some((entry) => entry.chainId === CHAIN_ID && entry.token.toLowerCase() === token.toLowerCase());
    const next = exists
      ? current.filter((entry) => !(entry.chainId === CHAIN_ID && entry.token.toLowerCase() === token.toLowerCase()))
      : [...current, { chainId: CHAIN_ID, token, addedAt: new Date().toISOString() }];
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage disabled — the toggle still reflects in-memory state below
    }
    setEntries(next);
    setHydrated(true);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const clear = useCallback(() => {
    try {
      window.localStorage.setItem(KEY, '[]');
    } catch {
      // ignore
    }
    setEntries([]);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { entries, hydrated, has, toggle, clear };
}

export function WatchlistButton({ token, compact = false }: { token: string; compact?: boolean }) {
  const { has, toggle, hydrated } = useWatchlist();
  const saved = hydrated && has(token);
  return (
    <button
      type="button"
      className={compact ? 'btn btn--ghost btn--sm' : 'btn btn--secondary btn--sm'}
      aria-pressed={saved}
      onClick={() => toggle(token)}
      title={saved ? 'Remove from watchlist (this browser)' : 'Save to watchlist (this browser)'}
    >
      {saved ? <Star aria-hidden className="h-3.5 w-3.5 fill-amber-400 text-amber-500" /> : <StarOff aria-hidden className="h-3.5 w-3.5" />}
      <span className={compact ? 'sr-only' : ''}>{saved ? 'Saved' : 'Save'}</span>
    </button>
  );
}

export function WatchlistView() {
  const { entries, hydrated, clear } = useWatchlist();
  const rows = useMemo(
    () =>
      entries
        .map((entry) => {
          const token = DEMO_TOKENS.find((candidate) => candidate.chainId === entry.chainId && candidate.token.toLowerCase() === entry.token.toLowerCase());
          return token ? { token, addedAt: entry.addedAt } : { token: null, tokenAddress: entry.token, addedAt: entry.addedAt };
        })
        .sort((a, b) => (a.addedAt < b.addedAt ? 1 : -1)),
    [entries],
  );

  if (!hydrated) {
    return (
      <div className="space-y-2" aria-live="polite">
        <div className="skeleton h-14 w-full" />
        <div className="skeleton h-14 w-full" />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/60 px-6 py-10 text-center">
        <p className="text-sm font-medium">Your watchlist is empty</p>
        <p className="max-w-md text-[12.5px] text-zinc-600">
          Save a token from a card or its detail page. Entries persist in this browser only — account sync needs an authenticated backend, which is not configured.
        </p>
        <Link href="/launches" className="btn btn--primary btn--sm mt-1">
          Browse launches
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-[11.5px] text-zinc-500">
          {rows.length} saved · browser-local · {CHAIN_ID === 91342 ? 'GIWA Sepolia' : 'unknown chain'}
        </p>
        <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
          Clear all
        </button>
      </div>
      <ul className="divide-y divide-zinc-100">
        {rows.map((row) =>
          row.token ? (
            <li key={row.token.token} className="flex items-center gap-3 py-3">
              <TokenMark hue={row.token.image.hue} mark={row.token.image.mark} size={34} />
              <div className="min-w-0 flex-1">
                <Link href={`/launch/${row.token.chainId}/${row.token.token}`} className="block truncate text-[13.5px] font-medium hover:underline">
                  {row.token.name} <span className="text-zinc-500">({row.token.symbol})</span>
                </Link>
                <p className="truncate text-[11.5px] text-zinc-500">
                  {describeGraduation(row.token.curveState, (raw) => formatWeth(raw)).targetLabel} · saved {new Date(row.addedAt).toISOString().slice(0, 10)}
                </p>
              </div>
              <WatchlistButton token={row.token.token} compact />
            </li>
          ) : (
            <li key={row.tokenAddress} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <p className="truncate font-mono text-[12.5px]">{shortenAddress(row.tokenAddress)}</p>
                <p className="text-[11.5px] text-amber-700">Not in the reviewed DEMO feed — details are unavailable, not zero.</p>
              </div>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => toggleSafe(row.tokenAddress)}>
                Remove
              </button>
            </li>
          ),
        )}
      </ul>
      <p className="mt-3 text-[11px] text-zinc-500">
        Removing an entry only changes this browser. It does not affect the token, the chain or any other device.
      </p>
    </div>
  );
}

function toggleSafe(token: string) {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: WatchEntry[] = raw ? (JSON.parse(raw) as WatchEntry[]) : [];
    window.localStorage.setItem(KEY, JSON.stringify(parsed.filter((entry) => entry.token.toLowerCase() !== token.toLowerCase())));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // ignore
  }
}
