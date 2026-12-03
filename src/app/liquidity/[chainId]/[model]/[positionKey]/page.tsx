import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { CHAIN_ID, EXPLORER } from '@/config/chain';
import { formatAmount, formatWeth, shortenAddress } from '@/lib/amounts';
import { DEMO_LIQUIDITY_POSITIONS } from '@/lib/fixtures/account';
import { isValidChainParam } from '@/lib/fixtures/tokens';
import { Badge, KeyValue, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Manage liquidity position' };

type Params = { chainId: string; model: string; positionKey: string };

export default async function LiquidityPositionPage({ params }: { params: Promise<Params> }) {
  const { chainId, model, positionKey } = await params;
  const decoded = decodeURIComponent(positionKey);
  const position = isValidChainParam(chainId) ? DEMO_LIQUIDITY_POSITIONS.find((entry) => entry.model === model && entry.positionKey === decoded) ?? null : null;

  if (!position) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="state-card state-card--error" role="alert">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">Position not found</p>
            <p className="text-[13px]">
              No position matches <span className="font-mono">{model}</span> / <span className="font-mono">{shortenAddress(decoded, 14, 8)}</span>. A positionKey must resolve to an exact manager, pool and owner — an NFT id alone is not globally unique.
            </p>
            <Link href="/liquidity" className="btn btn--secondary btn--sm mt-2">
              Liquidity overview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={`${position.model.toUpperCase()} position`}
        title={`${position.token0.symbol} / ${position.token1.symbol}`}
        description="Principal, range, fees and locks, with the full lifecycle. Advanced actions are offered only when the module supports them."
        actions={
          <Link href="/liquidity" className="btn btn--secondary">
            All positions
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Section title="Position identity">
            <KeyValue
              rows={[
                { label: 'Model', value: <Badge tone="neutral">{position.model.toUpperCase()}</Badge> },
                { label: 'P1 / model owner', value: <span className="font-mono">{shortenAddress(position.owner)}</span> },
                { label: 'Manager / pool', value: <a className="font-mono text-violet-700 underline underline-offset-2" href={EXPLORER.address(position.pool)} target="_blank" rel="noreferrer noopener">{position.pool}</a> },
                { label: 'positionKey', value: <span className="break-all font-mono text-[11px]">{position.positionKey}</span> },
                { label: 'Range / bins', value: position.rangeLabel },
                { label: 'Locked', value: position.locked ? 'Yes — close is disabled while locked' : 'No' },
              ]}
            />
          </Section>

          <Section title="Principal & fees">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">{position.token0.symbol}</p>
                <p className="font-mono text-[14px]">{formatAmount(position.token0.amountRaw, 18, 3)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">{position.token1.symbol}</p>
                <p className="font-mono text-[14px]">{formatWeth(position.token1.amountRaw, 4)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">Unclaimed fees</p>
                <p className="font-mono text-[14px]">{formatWeth(position.feesQuoteRaw)}</p>
              </div>
            </div>
            <p className="mt-2 text-[11.5px] text-zinc-500">Fees are quoted in WETH because this pool’s quote asset is WETH; the second token is not converted to a USD value.</p>
          </Section>

          <Section title="Lifecycle">
            <div className="grid gap-2 sm:grid-cols-4">
              <button type="button" className="btn btn--secondary" disabled title="Add liquidity needs a bound module, approval and signature.">
                Add
              </button>
              <button type="button" className="btn btn--secondary" disabled title="Remove needs a bound module and a signature.">
                Remove
              </button>
              <button type="button" className="btn btn--secondary" disabled title="Claim needs the position manager binding.">
                Claim fees
              </button>
              <button type="button" className="btn btn--danger" disabled title="Close is unavailable while the position is locked.">
                Close
              </button>
            </div>
            <p className="mt-2 text-[11.5px] text-zinc-500">
              Each action would be serialized per wallet and chain, journaled before submission, and reconciled from the receipt. No action here sends a transaction.
            </p>
          </Section>
        </div>

        <div className="space-y-4">
          <Notice tone="warn" title="Capability state">
            The {position.model.toUpperCase()} module is not bound to a verified deployment in this build, so all lifecycle actions are disabled with this reason. The position is DEMO data.
          </Notice>
          <Section title="Owner">
            <p className="text-[12.5px] text-zinc-600">Only an authorised position role can change this position.</p>
            <p className="mt-1 font-mono text-[12px]">{position.owner}</p>
            <Link href={`/profile/${CHAIN_ID}/${position.owner}`} className="mt-2 inline-block text-[12px] text-violet-700 underline underline-offset-2">
              Public profile
            </Link>
          </Section>
        </div>
      </div>
    </div>
  );
}
