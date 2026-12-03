'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, FileText, Plus } from 'lucide-react';
import { CHAIN_ID } from '@/config/chain';
import { formatAmount, formatWeth, relativeTime, shortenAddress } from '@/lib/amounts';
import { describeGraduation, phaseFromStatus } from '@/lib/graduation';
import { DEMO_REVENUE_SOURCES } from '@/lib/fixtures/account';
import { tokensCreatedBy } from '@/lib/fixtures/tokens';
import { DEMO_DRAFT } from '@/lib/fixtures/account';
import { useDemoScenario } from '@/components/providers/demo-scenario';
import { useWallet } from '@/components/providers/wallet';
import { Badge, EmptyState, Notice, Section, Stat, TokenMark } from '@/components/ui/kit';

export function CreatorWorkspace() {
  const { scenario } = useDemoScenario();
  const wallet = useWallet();
  const address = wallet.address ?? (scenario.roles.includes('creator') ? scenario.address : null);

  const launches = useMemo(() => (address ? tokensCreatedBy(address) : []), [address]);
  const fees = DEMO_REVENUE_SOURCES.filter((source) => source.kind === 'fee-vault' || source.kind === 'partner');
  const claimable = fees.reduce((sum, source) => sum + source.claimableRaw, 0n);
  const received = fees.reduce((sum, source) => sum + source.receivedRaw, 0n);

  if (!address) {
    return (
      <EmptyState
        title="No creator account selected"
        description="The creator workspace lists launches you created. Connect a wallet, or switch the DEMO role to Creator to see a populated workspace."
        action={
          <Link href="/create" className="btn btn--primary btn--sm">
            <Plus aria-hidden className="h-3.5 w-3.5" /> Create a token
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="card grid grid-cols-2 gap-4 p-4 md:grid-cols-4">
        <Stat label="Launches" value={String(launches.length)} sub="owned by this account" />
        <Stat label="Claimable fees" value={formatWeth(claimable, 4)} sub="received separately" />
        <Stat label="Received fees" value={formatWeth(received, 4)} sub="paid out, not market value" />
        <Stat label="Drafts" value={DEMO_DRAFT ? '1' : '0'} sub="resumable" />
      </div>

      {launches.length === 0 ? (
        <EmptyState
          title="This account has not created a launch yet"
          description="An empty list here is a real empty result for this address, not a failed read. The DEMO Creator role has three launches."
          action={
            <Link href="/create" className="btn btn--primary btn--sm">
              Start a draft
            </Link>
          }
        />
      ) : (
        <Section title="My launches" description="Phase, graduation target and the way into each manager." padded={false}>
          <div className="scroll-x">
            <table className="data-table" style={{ minWidth: 780 }}>
              <caption className="sr-only">Launches created by this account</caption>
              <thead>
                <tr>
                  <th scope="col">Token</th>
                  <th scope="col">Phase</th>
                  <th scope="col">Graduation</th>
                  <th scope="col">24h volume</th>
                  <th scope="col">Created</th>
                  <th scope="col" className="text-right">Manage</th>
                </tr>
              </thead>
              <tbody>
                {launches.map((token) => {
                  const graduation = describeGraduation(token.curveState, (raw) => formatWeth(raw));
                  return (
                    <tr key={token.token}>
                      <td>
                        <div className="flex items-center gap-2">
                          <TokenMark hue={token.image.hue} mark={token.image.mark} size={28} />
                          <div>
                            <p className="text-[13px] font-medium">{token.name}</p>
                            <p className="text-[11px] text-zinc-500">{token.symbol}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge tone={phaseFromStatus(token.curveState.status) === 'graduated' ? 'ok' : phaseFromStatus(token.curveState.status) === 'migration-ready' ? 'warn' : 'brand'}>
                          {phaseFromStatus(token.curveState.status)}
                        </Badge>
                      </td>
                      <td className="num text-[12px]">{graduation.targetLabel}</td>
                      <td className="num text-[12px]">{formatWeth(token.volume24hQuoteRaw, 1)}</td>
                      <td className="text-[11.5px] text-zinc-600">{relativeTime(token.createdAt)}</td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1">
                          <Link href={`/launch/${CHAIN_ID}/${token.token}`} className="btn btn--ghost btn--sm">
                            Public
                          </Link>
                          <Link href={`/creator/${CHAIN_ID}/${token.token}`} className="btn btn--secondary btn--sm">
                            Manager <ArrowRight aria-hidden className="h-3 w-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Drafts" description="Saved without secrets; resume revalidates the Config identity.">
          <div className="rounded-lg border border-zinc-200 p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[13px] font-medium">{DEMO_DRAFT.name}</p>
                <p className="text-[11.5px] text-zinc-500">
                  {DEMO_DRAFT.symbol} · saved {relativeTime(DEMO_DRAFT.updatedAt)} · {DEMO_DRAFT.status}
                </p>
                <p className="mt-1 text-[11.5px] text-amber-700">{DEMO_DRAFT.validationNote}</p>
              </div>
              <FileText aria-hidden className="h-4 w-4 text-zinc-400" />
            </div>
            <div className="mt-2 flex gap-2">
              <Link href="/create" className="btn btn--secondary btn--sm">
                Resume in Create
              </Link>
              <Link href="/create?step=policy" className="btn btn--ghost btn--sm">
                Re-check policy
              </Link>
            </div>
          </div>
        </Section>

        <Section title="Setup issues" description="Things that block a live path, stated plainly.">
          <ul className="space-y-2 text-[12px]">
            <li className="flex items-start gap-2">
              <AlertTriangle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                <strong>Graduation Config:</strong> 6.5 WETH is a recommended target, not a registered Config. Live Create stays unavailable.{' '}
                <Link href="/operator?tab=configs" className="text-violet-700 underline underline-offset-2">
                  Operator configs
                </Link>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <AlertTriangle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                <strong>Media storage:</strong> local DEMO only. Live metadata publication needs a connected provider and anonymous readback.{' '}
                <Link href="/operator?tab=branding" className="text-violet-700 underline underline-offset-2">
                  Media &amp; storage
                </Link>
              </span>
            </li>
            <li className="flex items-start gap-2">
              <AlertTriangle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                <strong>Fees:</strong> received fees are shown separately from market value. No USD figure is invented.
              </span>
            </li>
          </ul>
        </Section>
      </div>

      <Notice tone="info" title="Account">
        {wallet.address ? (
          <>Connected wallet <span className="font-mono">{shortenAddress(wallet.address)}</span>. Launches are filtered by this address.</>
        ) : (
          <>
            DEMO Creator role <span className="font-mono">{shortenAddress(address)}</span> ({formatAmount(0n, 18, 2)} WETH claimed in fixtures). Not a connected wallet.
          </>
        )}
      </Notice>
    </div>
  );
}
