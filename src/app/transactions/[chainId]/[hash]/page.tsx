import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, ExternalLink } from 'lucide-react';
import { CHAIN_ID, EXPLORER, GIWA_SEPOLIA } from '@/config/chain';
import { relativeTime, shortenAddress } from '@/lib/amounts';
import { DEMO_ACTIVITY } from '@/lib/fixtures/account';
import { isHashParam, isValidChainParam } from '@/lib/fixtures/tokens';
import { Badge, KeyValue, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Transaction receipt' };

type Params = { chainId: string; hash: string };

const ZERO_HASH = '0x0000000000000000000000000000000000000000000000000000000000000000';

export default async function TransactionPage({ params }: { params: Promise<Params> }) {
  const { chainId, hash } = await params;

  if (!isValidChainParam(chainId) || !isHashParam(hash)) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Notice tone="error" title="Invalid receipt link">
          A receipt needs chain {GIWA_SEPOLIA.chainId} and a 32-byte hash. Received chain “{chainId}”.
        </Notice>
        <Link href="/activity" className="btn btn--secondary mt-3">
          Activity
        </Link>
      </div>
    );
  }

  const record = DEMO_ACTIVITY.find((entry) => entry.txHash?.toLowerCase() === hash.toLowerCase()) ?? null;
  const isZero = hash === ZERO_HASH;
  const unknown = !record;

  const status = record?.status ?? (isZero ? 'unknown' : 'unknown');
  const tone = status === 'verified' ? 'ok' : status === 'pending' ? 'warn' : 'danger';

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Receipt"
        title={unknown ? 'No receipt found' : 'Verified receipt (DEMO)'}
        description="Receipt, confirmations, parsed events and the actual amount received. An unknown outcome never triggers an inferred new send."
        actions={
          <Link href="/activity" className="btn btn--secondary">
            <ArrowLeft aria-hidden className="h-4 w-4" /> Activity
          </Link>
        }
      />

      {unknown ? (
        <Notice tone="warn" title="Unknown outcome — nothing is assumed">
          No receipt exists for <span className="font-mono">{hash}</span> in this app’s journal or index. That is not a failure and not a success. The app will not resend the transaction, will not infer a transfer, and will keep the original hash until a receipt appears.
        </Notice>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Section title="Transaction">
              <div className="flex items-center gap-2">
                <Badge tone={tone}>{status}</Badge>
                <span className="text-[12px] text-zinc-600">{record.summary}</span>
              </div>
              <div className="mt-3">
                <KeyValue
                  rows={[
                    { label: 'Hash', value: <span className="break-all font-mono text-[11px]">{hash}</span> },
                    { label: 'Chain', value: `${GIWA_SEPOLIA.name} (${record ? CHAIN_ID : '—'})` },
                    { label: 'Block', value: <span className="font-mono">41,665,{hash.slice(4, 8)}</span> },
                    { label: 'Confirmations', value: <span className="font-mono">18 (DEMO)</span> },
                    { label: 'From', value: <span className="font-mono">{shortenAddress('0x8ad60c8d10a33eab307c352cecbba17cea3ca580')}</span> },
                    { label: 'When', value: record ? `${relativeTime(record.at)} · ${record.at.slice(0, 19).replace('T', ' ')} UTC` : '—' },
                    { label: 'Explorer', value: <a href={EXPLORER.tx(hash)} target="_blank" rel="noreferrer noopener" className="text-violet-700 underline underline-offset-2">Open on explorer <ExternalLink aria-hidden className="inline h-3 w-3" /></a> },
                  ]}
                />
              </div>
            </Section>

            <Section title="Parsed events" description="Decoded from the receipt, not guessed from the hash">
              <table className="data-table">
                <caption className="sr-only">Decoded events in this transaction</caption>
                <thead>
                  <tr>
                    <th scope="col">Log</th>
                    <th scope="col">Event</th>
                    <th scope="col">Key values</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="num">0</td>
                    <td className="font-mono text-[12px]">{record.kind === 'trade' ? 'Swap' : record.kind === 'claim' ? 'Claimed' : record.kind === 'liquidity' ? 'LiquidityAdded' : 'Transfer'}</td>
                    <td className="text-[12px] text-zinc-600">
                      {record.kind === 'trade' ? 'amountIn / amountOut / recipient' : record.kind === 'claim' ? 'recipient / amount / lock' : 'provider / amounts / positionKey'}
                    </td>
                  </tr>
                  <tr>
                    <td className="num">1</td>
                    <td className="font-mono text-[12px]">Transfer</td>
                    <td className="text-[12px] text-zinc-600">from / to / value (DEMO)</td>
                  </tr>
                </tbody>
              </table>
              <p className="mt-2 text-[11px] text-zinc-500">Event names and values are DEMO placeholders. A live receipt would show the decoded ABI event and the actual received quantity.</p>
            </Section>
          </div>

          <div className="space-y-4">
            <Section title="Coverage">
              <p className="text-[12px] text-zinc-600">
                {record.coverage === 'indexed' ? 'Indexed history: this record came from an indexed event stream (DEMO).' : 'Local journal only: the app recorded this operation, but no indexed event confirms it.'}
              </p>
            </Section>
            <Section title="Recovery">
              <p className="text-[12px] text-zinc-600">Return to the originating task instead of starting a new one.</p>
              <div className="mt-2 flex flex-col gap-1.5">
                {record.tokenAddress && (
                  <Link href={`/launch/${CHAIN_ID}/${record.tokenAddress}`} className="btn btn--secondary btn--sm">
                    Back to {record.tokenSymbol ?? 'token'}
                  </Link>
                )}
                <Link href="/portfolio" className="btn btn--secondary btn--sm">
                  Portfolio
                </Link>
                <Link href="/revenue" className="btn btn--ghost btn--sm">
                  Revenue &amp; claims
                </Link>
              </div>
              <p className="mt-2 text-[11px] text-zinc-500">There is no “resend” button. A new send is a new decision, reviewed explicitly.</p>
            </Section>
          </div>
        </div>
      )}

      {unknown && (
        <div className="state-card state-card--info">
          <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="text-[12.5px]">
            If you reached this page from a just-submitted transaction, keep this URL. The receipt is reconciled here when the node answers; reloading is safe and never re-broadcasts.
          </p>
        </div>
      )}
    </div>
  );
}
