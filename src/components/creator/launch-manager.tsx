'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Lock } from 'lucide-react';
import { CHAIN_ID, EXPLORER } from '@/config/chain';
import { GRADUATION_PROFILE } from '@/config/graduation';
import { formatAmount, formatBps, formatWeth, relativeTime, shortenAddress } from '@/lib/amounts';
import { describeGraduation } from '@/lib/graduation';
import { DEMO_REVENUE_SOURCES, DEMO_VESTING_LOCKS } from '@/lib/fixtures/account';
import { findToken } from '@/lib/fixtures/tokens';
import { Badge, EmptyState, InlineLink, KeyValue, Notice, Progress } from '@/components/ui/kit';

type Tab = 'overview' | 'metadata' | 'graduation' | 'fees' | 'allocations' | 'recovery';

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'metadata', label: 'Metadata' },
  { id: 'graduation', label: 'Trading & graduation' },
  { id: 'fees', label: 'Fees & recipients' },
  { id: 'allocations', label: 'Allocations & releases' },
  { id: 'recovery', label: 'Recovery' },
];

export function LaunchManager({ tokenAddress }: { tokenAddress: string }) {
  const token = useMemo(() => findToken(tokenAddress), [tokenAddress]);
  const [tab, setTab] = useState<Tab>('overview');

  if (!token) {
    return <EmptyState title="Launch not found" description="No reviewed launch exists for this address. Nothing is invented for the manager." />;
  }

  const graduation = describeGraduation(token.curveState, (raw) => formatWeth(raw));

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[20px] font-semibold">{token.name}</h1>
              <span className="text-[13px] text-zinc-500">{token.symbol}</span>
              <Badge tone={graduation.migrated ? 'ok' : graduation.readyToMigrate ? 'warn' : 'brand'}>
                {graduation.migrated ? 'Graduated' : graduation.readyToMigrate ? 'Ready to migrate' : 'On curve'}
              </Badge>
            </div>
            <p className="mt-1 text-[11.5px] text-zinc-500">
              <span className="font-mono">{token.token}</span> · created {relativeTime(token.createdAt)} · chain {CHAIN_ID}
            </p>
          </div>
          <div className="flex gap-2">
            <Link href={`/launch/${CHAIN_ID}/${token.token}`} className="btn btn--secondary btn--sm">
              Public page
            </Link>
            <Link href="/creator" className="btn btn--ghost btn--sm">
              All launches
            </Link>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-zinc-200 pb-1.5" role="tablist" aria-label="Launch manager sections">
        {TABS.map((entry) => (
          <button key={entry.id} type="button" role="tab" aria-selected={tab === entry.id} className={`chip ${tab === entry.id ? 'chip--active' : ''}`} onClick={() => setTab(entry.id)}>
            {entry.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card p-4">
            <h2 className="section-title">Launch state</h2>
            <div className="mt-2">
              <KeyValue
                rows={[
                  { label: 'Phase', value: graduation.phase },
                  { label: 'Curve status', value: <span className="font-mono">{token.curveState.status}</span> },
                  { label: 'Base reserve', value: <span className="font-mono">{formatAmount(token.curveState.baseReserve, 18, 0)}</span> },
                  { label: 'Quote reserve', value: <span className="font-mono">{formatWeth(token.curveState.quoteReserve)}</span> },
                  { label: 'Canonical pool', value: token.curveState.canonicalPool ? <span className="font-mono">{shortenAddress(token.curveState.canonicalPool)}</span> : 'Not discovered' },
                  { label: 'Holders (DEMO)', value: token.holders.toLocaleString('en-US') },
                ]}
              />
            </div>
          </section>
          <section className="card p-4">
            <h2 className="section-title">Earnings vs market value</h2>
            <p className="mt-1 text-[11.5px] text-zinc-500">Kept separate on purpose. Fees received are not a valuation of the token.</p>
            <div className="mt-3 space-y-2">
              {DEMO_REVENUE_SOURCES.filter((source) => source.kind === 'fee-vault').map((source) => (
                <div key={source.id} className="rounded-lg border border-zinc-200 p-2.5 text-[12px]">
                  <div className="flex justify-between">
                    <span className="font-medium">Claimable</span>
                    <span className="font-mono">{formatWeth(source.claimableRaw)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-600">
                    <span>Received</span>
                    <span className="font-mono">{formatWeth(source.receivedRaw)}</span>
                  </div>
                </div>
              ))}
              <p className="text-[11.5px] text-zinc-500">Market value: not calculated. A market value would need a sourced price and a stated supply definition.</p>
            </div>
          </section>
        </div>
      )}

      {tab === 'metadata' && (
        <section className="card p-4">
          <h2 className="section-title">Permitted metadata edits</h2>
          <p className="mt-1 text-[12px] text-zinc-600">
            Off-chain metadata (name, description, image, socials) can be edited by the launch owner through an authenticated metadata backend. Symbol, supply, curve, fees and graduation target are immutable without a new policy.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="field">
              <label className="label" htmlFor="meta-name">
                Name
              </label>
              <input id="meta-name" className="input" defaultValue={token.name} disabled />
            </div>
            <div className="field">
              <label className="label" htmlFor="meta-symbol">
                Symbol (immutable)
              </label>
              <input id="meta-symbol" className="input font-mono" defaultValue={token.symbol} disabled />
            </div>
          </div>
          <div className="field mt-3">
            <label className="label" htmlFor="meta-description">
              Description
            </label>
            <textarea id="meta-description" className="textarea" defaultValue={token.description} disabled />
          </div>
          <div className="mt-3">
            <Notice tone="warn" title="Edits are disabled in this build">
              Saving metadata needs an authenticated owner session and a durable metadata backend. Neither is configured, so the fields are read-only rather than pretending to save. The uploaded image reference stays immutable once a launch hash exists.
            </Notice>
          </div>
          <button type="button" className="btn btn--primary mt-3" disabled>
            <Lock aria-hidden className="h-3.5 w-3.5" /> Save metadata
          </button>
        </section>
      )}

      {tab === 'graduation' && (
        <section className="card p-4">
          <h2 className="section-title">Trading &amp; graduation</h2>
          <p className="mt-2 font-mono text-[15px]">{graduation.targetLabel}</p>
          {graduation.progress !== null && (
            <div className="mt-2">
              <Progress value={graduation.progress / 100} ok={graduation.migrated} label="Graduation progress" />
              <p className="mt-1 text-[11.5px] text-zinc-500">{formatBps(graduation.progress)} · {graduation.remainingLabel}</p>
            </div>
          )}
          <div className="mt-3">
            <Notice tone={graduation.readyToMigrate ? 'warn' : 'info'} title={graduation.readyToMigrate ? 'Ready to migrate — not graduated' : 'Progress follows the curve’s own target'}>
              {graduation.note}
            </Notice>
          </div>
          <KeyValue
            rows={[
              { label: 'Policy', value: GRADUATION_PROFILE.label },
              { label: 'Raw threshold', value: <span className="font-mono">{token.curveState.migrationQuoteThreshold.toString()}</span> },
              { label: 'Registered Config', value: 'None (recommended target only)' },
              { label: 'Migration receipt', value: 'None recorded' },
            ]}
          />
          <p className="mt-2 text-[11.5px] text-zinc-500">
            Before a Graduate action the app would preflight the base and quote budget, the adapter and any existing receipt. Insufficient inventory becomes an incident state instead of repeated wallet prompts.
          </p>
        </section>
      )}

      {tab === 'fees' && (
        <section className="card p-4">
          <h2 className="section-title">Fees &amp; recipients</h2>
          <table className="data-table mt-2">
            <caption className="sr-only">Fee sources and recipients</caption>
            <thead>
              <tr>
                <th scope="col">Source</th>
                <th scope="col">Role</th>
                <th scope="col">Claimable</th>
                <th scope="col">Received</th>
              </tr>
            </thead>
            <tbody>
              {DEMO_REVENUE_SOURCES.map((source) => (
                <tr key={source.id}>
                  <td className="text-[12.5px]">{source.title}</td>
                  <td className="text-[12px] text-zinc-600">{source.role}</td>
                  <td className="num">{formatWeth(source.claimableRaw)}</td>
                  <td className="num">{formatWeth(source.receivedRaw)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11.5px] text-zinc-500">
            Recipient and fee split are policy fields the owner has not supplied. They are not editable here; changing immutable economics requires a new policy.
          </p>
        </section>
      )}

      {tab === 'allocations' && (
        <section className="card p-4">
          <h2 className="section-title">Allocations &amp; releases</h2>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {[
              { label: 'Curve sale', value: 70 },
              { label: 'Locked base', value: 20 },
              { label: 'Migration base', value: 10 },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-[12px]">
                  <span>{row.label}</span>
                  <span className="num">{row.value}%</span>
                </div>
                <div className="progress mt-1">
                  <span style={{ width: `${row.value}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-amber-700">DEMO illustration only — not an approved allocation.</p>
          <h3 className="section-title mt-4">Release locks</h3>
          <ul className="mt-1 divide-y divide-zinc-100">
            {DEMO_VESTING_LOCKS.filter((lock) => lock.token.toLowerCase() === token.token.toLowerCase()).map((lock) => (
              <li key={lock.lock} className="flex items-center justify-between gap-2 py-2 text-[12.5px]">
                <span className="font-mono">{shortenAddress(lock.lock)}</span>
                <span>
                  {formatAmount(lock.claimedRaw, 18, 0)} / {formatAmount(lock.totalRaw, 18, 0)} claimed
                </span>
                <InlineLink href={`/vesting/${CHAIN_ID}/${lock.lock}`}>Open</InlineLink>
              </li>
            ))}
            {DEMO_VESTING_LOCKS.filter((lock) => lock.token.toLowerCase() === token.token.toLowerCase()).length === 0 && (
              <li className="py-2 text-[12px] text-zinc-500">No release lock references this token.</li>
            )}
          </ul>
        </section>
      )}

      {tab === 'recovery' && (
        <section className="card p-4">
          <h2 className="section-title">Recovery</h2>
          <Notice tone="warn" title="Pending migration (DEMO scenario)">
            A migration transaction is pending for this launch in the Recovery scenario. The app keeps the hash and reconciles the receipt; it never sends a second migration because the first is slow.
          </Notice>
          <div className="mt-3">
            <KeyValue
              rows={[
                { label: 'Pending hash', value: <span className="font-mono">0x9b66…fc6d</span> },
                { label: 'Reconcile', value: <Link href={`/transactions/${CHAIN_ID}/0x9b66130d2c7c05ee662b24fdca0a32bfda1a0cb1102fb3e53168eb61b378fc6d`} className="text-violet-700 underline underline-offset-2">Open receipt</Link> },
                { label: 'Wallet prompts', value: 'Suppressed while the incident is open' },
                { label: 'Explorer', value: <a href={EXPLORER.address(token.curve)} target="_blank" rel="noreferrer noopener" className="text-violet-700 underline underline-offset-2">Curve on explorer</a> },
              ]}
            />
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[11.5px] text-zinc-500">
            <AlertTriangle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            An insufficient base or quote inventory moves this page to an actionable setup state; it must not trigger repeated signatures or ask anyone to donate tokens.
          </p>
        </section>
      )}
    </div>
  );
}
