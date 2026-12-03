'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ExternalLink as ExternalIcon, Info } from 'lucide-react';
import { CHAIN_ID, EXPLORER, GIWA_SEPOLIA } from '@/config/chain';
import { GRADUATION_PROFILE } from '@/config/graduation';
import { formatAmount, formatBps, formatCompact, formatWeth, relativeTime, shortenAddress } from '@/lib/amounts';
import { describeGraduation, phaseFromStatus, pricePerTokenRaw } from '@/lib/graduation';
import { buildDemoBars } from '@/lib/chart/adapter';
import type { LaunchToken } from '@/lib/types';
import { DEMO_HOLDERS, DEMO_VESTING_LOCKS } from '@/lib/fixtures/account';
import { findToken } from '@/lib/fixtures/tokens';
import { useDemoScenario } from '@/components/providers/demo-scenario';
import { TradingChart } from '@/components/chart/trading-chart';
import { TradePanel } from '@/components/token/trade-panel';
import { WatchlistButton } from '@/components/token/watchlist-button';
import { CopyButton, ReportButton, ShareButton } from '@/components/ui/actions';
import { Badge, EmptyState, KeyValue, Notice, Progress, TokenMark } from '@/components/ui/kit';

type Tab = 'chart' | 'trades' | 'holders' | 'about' | 'releases';

const TABS: { id: Tab; label: string }[] = [
  { id: 'chart', label: 'Chart' },
  { id: 'trades', label: 'Trades' },
  { id: 'holders', label: 'Holders' },
  { id: 'about', label: 'About & allocation' },
  { id: 'releases', label: 'Releases' },
];

function demoHash(seed: string, index: number): string {
  let state = 2166136261;
  for (let cursor = 0; cursor < seed.length; cursor += 1) {
    state ^= seed.charCodeAt(cursor);
    state = Math.imul(state, 16777619);
  }
  state = (state ^ index) >>> 0;
  let out = '';
  for (let cursor = 0; cursor < 64; cursor += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    out += (state & 0xf).toString(16);
  }
  return `0x${out}`;
}

function demoWallet(seed: string, index: number): string {
  return demoHash(seed, index + 7).slice(0, 42);
}

export function TokenDetail({ tokenAddress }: { tokenAddress: string }) {
  const token = useMemo(() => findToken(tokenAddress), [tokenAddress]);
  const [tab, setTab] = useState<Tab>('chart');
  const { isDataFailure, scenario } = useDemoScenario();

  if (!token) {
    return (
      <EmptyState
        title="This token is not in the reviewed DEMO feed"
        description="The address is well-formed but no reviewed launch record exists for it. Nothing is invented to fill the page."
        action={
          <Link href="/launches" className="btn btn--primary btn--sm">
            Back to explore
          </Link>
        }
      />
    );
  }

  const graduation = describeGraduation(token.curveState, (raw) => formatWeth(raw));
  const price = pricePerTokenRaw(token.curveState.quoteReserve, token.curveState.baseReserve);
  const percent = graduation.progress === null ? null : graduation.progress / 100;
  const stageBadge =
    graduation.migrated ? (
      <Badge tone="ok">Graduated</Badge>
    ) : graduation.readyToMigrate ? (
      <Badge tone="warn">Ready to migrate</Badge>
    ) : (
      <Badge tone="brand">On curve</Badge>
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-3">
        <TokenMark hue={token.image.hue} mark={token.image.mark} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px] font-semibold tracking-tight">{token.name}</h1>
            <span className="text-[14px] text-zinc-500">{token.symbol}</span>
            {stageBadge}
            <Badge tone="demo">DEMO</Badge>
          </div>
          <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-zinc-600">{token.description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-zinc-500">
            <span className="font-mono">{shortenAddress(token.token)}</span>
            <CopyButton value={token.token} label="Copy address" />
            <ShareButton path={`/launch/${CHAIN_ID}/${token.token}`} title={`${token.name} (${token.symbol})`} />
            <WatchlistButton token={token.token} />
            <ReportButton subject={`${token.name} · ${token.token}`} kind="token" />
            <Link href={`/profile/${CHAIN_ID}/${token.creator}`} className="text-violet-700 underline underline-offset-2">
              Creator {shortenAddress(token.creator)}
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap gap-1 border-b border-zinc-200 pb-1.5" role="tablist" aria-label="Token sections">
            {TABS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                id={`tab-${entry.id}`}
                aria-selected={tab === entry.id}
                aria-controls={`panel-${entry.id}`}
                className={`chip ${tab === entry.id ? 'chip--active' : ''}`}
                onClick={() => setTab(entry.id)}
              >
                {entry.label}
              </button>
            ))}
          </div>

          <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === 'chart' && <TradingChart tokenAddress={token.token} />}
            {tab === 'trades' && <TradesTable token={token} isDataFailure={isDataFailure} />}
            {tab === 'holders' && <HoldersTable token={token} isDataFailure={isDataFailure} />}
            {tab === 'about' && <AboutPanel token={token} />}
            {tab === 'releases' && <ReleasesPanel token={token} />}
          </div>
        </div>

        <aside className="space-y-4">
          <section className="card p-3.5" aria-labelledby="graduation-heading">
            <div className="flex items-center justify-between">
              <h2 id="graduation-heading" className="section-title">
                Graduation
              </h2>
              {graduation.followsStandardTarget ? <Badge tone="brand">Standard target</Badge> : <Badge tone="neutral">Own target</Badge>}
            </div>
            <p className="mt-2 font-mono text-[15px] font-semibold">{isDataFailure ? 'Unavailable' : graduation.targetLabel}</p>
            {percent !== null && !isDataFailure && (
              <div className="mt-2">
                <Progress value={percent} ok={graduation.migrated} label={`Graduation progress ${Math.round(percent)} percent`} />
                <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
                  <span>{formatBps(graduation.progress ?? 0)}</span>
                  <span>{graduation.remainingLabel}</span>
                </div>
              </div>
            )}
            <p className="mt-2 text-[11.5px] leading-relaxed text-zinc-600">{graduation.note}</p>
            <dl className="mt-2 border-t border-zinc-100 pt-2 text-[11.5px]">
              <div className="flex justify-between py-0.5">
                <dt className="text-zinc-500">Metric</dt>
                <dd className="text-right">net quote reserve on the curve</dd>
              </div>
              <div className="flex justify-between py-0.5">
                <dt className="text-zinc-500">Quote asset</dt>
                <dd className="text-right font-mono">WETH · 18 decimals</dd>
              </div>
              <div className="flex justify-between py-0.5">
                <dt className="text-zinc-500">Curve status</dt>
                <dd className="text-right font-mono">{token.curveState.status} ({phaseFromStatus(token.curveState.status)})</dd>
              </div>
              <div className="flex justify-between py-0.5">
                <dt className="text-zinc-500">Pool</dt>
                <dd className="text-right font-mono">{token.curveState.canonicalPool ? shortenAddress(token.curveState.canonicalPool) : 'not discovered'}</dd>
              </div>
            </dl>
            {graduation.migrated && token.curveState.canonicalPool && (
              <p className="mt-2 text-[11px] text-zinc-500">
                The same URL stays after graduation. Chart history before and after migration is not silently spliced; provenance is disclosed in the chart data key.
              </p>
            )}
          </section>

          <TradePanel tokenAddress={token.token} />

          {scenario.id === 'recovery' && (
            <Notice tone="warn" title="Recovery scenario">
              A migration is pending for this launch. The app shows pending states and never infers a new send from an unknown outcome. Open the receipt to reconcile.
            </Notice>
          )}
        </aside>
      </div>

      <div className="card p-3.5">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-zinc-500">24h volume</p>
            <p className="font-mono text-[15px]">{isDataFailure ? 'Unavailable' : formatWeth(token.volume24hQuoteRaw, 1)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-zinc-500">Holders</p>
            <p className="font-mono text-[15px]">{isDataFailure ? 'Unavailable' : formatCompact(token.holders)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-zinc-500">Curve price</p>
            <p className="font-mono text-[15px]">{isDataFailure || price === null ? 'Unavailable' : `${formatAmount(price, 18, 12)} WETH`}</p>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">
          Units: WETH and token counts. Freshness: DEMO fixture ({relativeTime(token.createdAt)} created). A missing read is shown as Unavailable, never as zero.
        </p>
      </div>
    </div>
  );
}

function TradesTable({ token, isDataFailure }: { token: LaunchToken; isDataFailure: boolean }) {
  const rows = useMemo(() => {
    const bars = buildDemoBars(token, '15m', 24).slice(-12).reverse();
    return bars.map((bar, index) => {
      const quote = BigInt(Math.round(bar.volume * 1e6)) * 10n ** 12n;
      const base = bar.close > 0 ? (quote * 10n ** 18n) / BigInt(Math.round(bar.close * 1e12) || 1) : 0n;
      return {
        hash: demoHash(token.token, index),
        wallet: demoWallet(token.token, index),
        kind: index % 3 === 0 ? ('sell' as const) : ('buy' as const),
        quote,
        base,
        at: new Date(bar.time * 1000).toISOString(),
      };
    });
  }, [token]);

  if (isDataFailure) {
    return <Notice tone="warn" title="Trade history unavailable">The indexer did not answer. No trades are fabricated and there are no placeholder zeros.</Notice>;
  }

  return (
    <div className="card overflow-hidden">
      <div className="scroll-x">
        <table className="data-table" style={{ minWidth: 640 }}>
          <caption className="sr-only">Recent DEMO trades for {token.symbol}</caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Side</th>
              <th scope="col">Amount</th>
              <th scope="col">Quote</th>
              <th scope="col">Wallet</th>
              <th scope="col" className="text-right">Receipt</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.hash}>
                <td className="text-[12px] text-zinc-600">{relativeTime(row.at)}</td>
                <td>
                  <span className={row.kind === 'buy' ? 'text-green-700' : 'text-red-700'}>{row.kind === 'buy' ? 'Buy' : 'Sell'}</span>
                </td>
                <td className="num">{formatAmount(row.base, 18, 2)} {token.symbol}</td>
                <td className="num">{formatWeth(row.quote, 4)}</td>
                <td className="truncate-address">{shortenAddress(row.wallet)}</td>
                <td className="text-right">
                  <Link href={`/transactions/${CHAIN_ID}/${row.hash}`} className="inline-flex items-center gap-1 text-[12px] text-violet-700 hover:underline">
                    View <ArrowUpRight aria-hidden className="h-3 w-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-zinc-200 px-3 py-2 text-[11px] text-zinc-500">
        DEMO trades derived from the same deterministic candle adapter as the chart. They are internal to this preview and have no on-chain existence.
      </p>
    </div>
  );
}

function HoldersTable({ token, isDataFailure }: { token: LaunchToken; isDataFailure: boolean }) {
  const holders = useMemo(() => {
    const isNmbc = token.symbol === 'NMBC';
    const rows = isNmbc
      ? DEMO_HOLDERS
      : [
          { wallet: token.curve, balanceRaw: token.curveState.baseReserve, shareBps: 7000, label: 'Curve reserve' },
          ...Array.from({ length: 4 }, (_, index) => ({
            wallet: demoWallet(token.token, index) as `0x${string}`,
            balanceRaw: (token.curveState.baseReserve / BigInt(14 + index * 3)),
            shareBps: Math.round(6 + index),
            label: index === 0 ? 'Top holder (DEMO)' : 'Holder (DEMO)',
          })),
        ];
    return rows;
  }, [token]);

  if (isDataFailure) {
    return <Notice tone="warn" title="Holder analytics unavailable">Holder distribution needs an indexed dataset. It is not estimated from the curve reserves.</Notice>;
  }

  return (
    <div className="card overflow-hidden">
      <div className="scroll-x">
        <table className="data-table" style={{ minWidth: 560 }}>
          <caption className="sr-only">Holders of {token.symbol} in the DEMO dataset</caption>
          <thead>
            <tr>
              <th scope="col">Wallet</th>
              <th scope="col">Label</th>
              <th scope="col">Balance</th>
              <th scope="col">Share</th>
            </tr>
          </thead>
          <tbody>
            {holders.map((holder) => (
              <tr key={holder.wallet}>
                <td>
                  <Link href={`/profile/${CHAIN_ID}/${holder.wallet}`} className="truncate-address hover:underline">
                    {shortenAddress(holder.wallet)}
                  </Link>
                </td>
                <td className="text-[12px] text-zinc-600">{holder.label}</td>
                <td className="num">{formatAmount(holder.balanceRaw, 18, 0)}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-200">
                      <span className="block h-full rounded-full bg-violet-600" style={{ width: `${Math.min(100, holder.shareBps / 100)}%` }} />
                    </div>
                    <span className="num text-[11.5px]">{formatBps(holder.shareBps * 100)}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-zinc-200 px-3 py-2 text-[11px] text-zinc-500">
        Holder analytics are a conditional feature: they require indexed data with a stated window and method. These rows are DEMO only.
      </p>
    </div>
  );
}

function AboutPanel({ token }: { token: LaunchToken }) {
  return (
    <div className="space-y-3">
      <section className="card p-4">
        <h2 className="section-title">About</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-zinc-700">{token.description}</p>
        <div className="mt-3 flex flex-wrap gap-2 text-[12px]">
          {token.social.website && (
            <a href={token.social.website} target="_blank" rel="noreferrer noopener" className="btn btn--secondary btn--sm">
              Website <ExternalIcon aria-hidden className="h-3 w-3" />
            </a>
          )}
          {token.social.x && (
            <a href={token.social.x} target="_blank" rel="noreferrer noopener" className="btn btn--secondary btn--sm">
              X profile <ExternalIcon aria-hidden className="h-3 w-3" />
            </a>
          )}
          {token.social.telegram && (
            <a href={token.social.telegram} target="_blank" rel="noreferrer noopener" className="btn btn--secondary btn--sm">
              Telegram <ExternalIcon aria-hidden className="h-3 w-3" />
            </a>
          )}
          {!token.social.website && !token.social.x && !token.social.telegram && <span className="text-[11.5px] text-zinc-500">No external social links were supplied.</span>}
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">Owner-configured social links are ordinary metadata. This app has no community feed, comments or chat.</p>
      </section>

      <section className="card p-4">
        <h2 className="section-title">Allocation &amp; policy</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            { label: 'Curve sale', value: 70, note: 'sold on the bonding curve' },
            { label: 'Locked base', value: 20, note: 'team release schedule' },
            { label: 'Migration base', value: 10, note: 'reserved for the destination pool' },
          ].map((row) => (
            <div key={row.label}>
              <div className="flex justify-between text-[12px]">
                <span className="font-medium">{row.label}</span>
                <span className="num">{row.value}%</span>
              </div>
              <div className="progress mt-1">
                <span style={{ width: `${row.value}%` }} />
              </div>
              <p className="mt-1 text-[10.5px] text-zinc-500">{row.note}</p>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <Notice tone="info" title="Allocation shown is a DEMO illustration">
            These percentages are fictional fixtures, not an approved policy. A real launch requires reconciled supply, curve and migration budgets (see the operator budget check).
          </Notice>
        </div>
        <div className="mt-3">
          <KeyValue
            rows={[
              { label: 'Token contract', value: <span className="font-mono">{token.token}</span> },
              { label: 'Curve', value: <a href={EXPLORER.address(token.curve)} target="_blank" rel="noreferrer noopener" className="font-mono text-violet-700 underline underline-offset-2">{shortenAddress(token.curve)}</a> },
              { label: 'Creator', value: <Link href={`/profile/${CHAIN_ID}/${token.creator}`} className="font-mono text-violet-700 underline underline-offset-2">{shortenAddress(token.creator)}</Link> },
              { label: 'Config identity', value: <span className="font-mono">DEMO · not registered</span> },
              { label: 'Chain', value: `${GIWA_SEPOLIA.name} (${GIWA_SEPOLIA.chainId})` },
              { label: 'Graduation policy', value: GRADUATION_PROFILE.label },
            ]}
          />
        </div>
      </section>
    </div>
  );
}

function ReleasesPanel({ token }: { token: LaunchToken }) {
  const locks = DEMO_VESTING_LOCKS.filter((lock) => lock.token.toLowerCase() === token.token.toLowerCase());
  if (locks.length === 0) {
    return (
      <EmptyState
        title="No release schedule for this launch"
        description="No vesting lock references this token in the DEMO dataset. That is an empty result, not a failed read."
        action={
          <Link href="/vesting" className="btn btn--secondary btn--sm">
            Open token releases
          </Link>
        }
      />
    );
  }
  return (
    <div className="card overflow-hidden">
      <table className="data-table">
        <caption className="sr-only">Release locks for {token.symbol}</caption>
        <thead>
          <tr>
            <th scope="col">Lock</th>
            <th scope="col">Recipient</th>
            <th scope="col">Claimed</th>
            <th scope="col" className="text-right">Detail</th>
          </tr>
        </thead>
        <tbody>
          {locks.map((lock) => (
            <tr key={lock.lock}>
              <td className="truncate-address">{shortenAddress(lock.lock)}</td>
              <td className="truncate-address">{shortenAddress(lock.recipient)}</td>
              <td className="num">
                {formatAmount(lock.claimedRaw, 18, 0)} / {formatAmount(lock.totalRaw, 18, 0)}
              </td>
              <td className="text-right">
                <Link href={`/vesting/${CHAIN_ID}/${lock.lock}`} className="text-[12px] text-violet-700 hover:underline">
                  Open lock
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-zinc-200 px-3 py-2 text-[11px] text-zinc-500">
        <Info aria-hidden className="mr-1 inline h-3 w-3" />
        Lock parameters such as the cliff and revocability are non-revocable for the shown profile and cannot be edited in this app.
      </p>
    </div>
  );
}
