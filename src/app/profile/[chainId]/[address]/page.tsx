import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, EyeOff } from 'lucide-react';
import { CHAIN_ID, EXPLORER, GIWA_SEPOLIA } from '@/config/chain';
import { formatWeth, relativeTime, shortenAddress } from '@/lib/amounts';
import { describeGraduation, phaseFromStatus } from '@/lib/graduation';
import { isAddressParam, isValidChainParam, tokensCreatedBy } from '@/lib/fixtures/tokens';
import { Badge, EmptyState, Notice, PageHeader, Section, TokenMark } from '@/components/ui/kit';
import { CopyButton, ShareButton } from '@/components/ui/actions';

export const metadata: Metadata = { title: 'Public profile' };

type Params = { chainId: string; address: string };

export default async function ProfilePage({ params }: { params: Promise<Params> }) {
  const { chainId, address } = await params;

  if (!isValidChainParam(chainId) || !isAddressParam(address)) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Notice tone="error" title="Invalid profile link">
          A profile needs chain {GIWA_SEPOLIA.chainId} and a 20-byte address.
        </Notice>
      </div>
    );
  }

  const launches = tokensCreatedBy(address);
  const isDemoCreator = launches.length > 0;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Public profile"
        title={isDemoCreator ? 'Creator' : 'Address'}
        description="Address identity, created launches and public chain activity. Drafts, private preferences, notifications and admin data never appear here."
        actions={<ShareButton path={`/profile/${CHAIN_ID}/${address}`} title="Public profile" />}
      />

      <div className="card p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-2">
              <span className="break-all font-mono text-[15px]">{shortenAddress(address, 10, 8)}</span>
              <Badge tone="neutral">{GIWA_SEPOLIA.name}</Badge>
              {isDemoCreator && <Badge tone="brand">Creator</Badge>}
            </p>
            <p className="mt-1 break-all font-mono text-[11px] text-zinc-500">{address}</p>
          </div>
          <div className="flex gap-1">
            <CopyButton value={address} label="Copy address" />
            <a href={EXPLORER.address(address)} target="_blank" rel="noreferrer noopener" className="btn btn--secondary btn--sm">
              Explorer
            </a>
          </div>
        </div>
        <p className="mt-3 text-[12px] text-zinc-600">
          {isDemoCreator
            ? 'This address created the launches below in the DEMO dataset. A signed profile or social metadata is optional and not present.'
            : 'This address has no launched tokens in the reviewed DEMO dataset. That is an empty result for this address, not a failed read.'}
        </p>
      </div>

      {launches.length === 0 ? (
        <EmptyState title="No public launches" description="Nothing to show for this address yet. Private drafts and settings are never exposed to fill the page." />
      ) : (
        <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {launches.map((token) => {
            const graduation = describeGraduation(token.curveState, (raw) => formatWeth(raw));
            const phase = phaseFromStatus(token.curveState.status);
            return (
              <li key={token.token} className="card p-3.5">
                <div className="flex items-start gap-2.5">
                  <TokenMark hue={token.image.hue} mark={token.image.mark} size={34} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/launch/${CHAIN_ID}/${token.token}`} className="block truncate text-[13.5px] font-semibold hover:underline">
                      {token.name}
                    </Link>
                    <p className="text-[11.5px] text-zinc-500">
                      {token.symbol} · {relativeTime(token.createdAt)}
                    </p>
                  </div>
                  <Badge tone={phase === 'graduated' ? 'ok' : phase === 'migration-ready' ? 'warn' : 'brand'}>{phase}</Badge>
                </div>
                <p className="mt-2 text-[11.5px] text-zinc-600">{graduation.targetLabel}</p>
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Public chain activity">
          <p className="text-[12px] text-zinc-600">
            Only public events linked to this address would appear. In this build the activity list is DEMO and scoped to the signed-in account, so it is not reproduced here for an arbitrary address.
          </p>
        </Section>
        <Section title="What is not public">
          <ul className="list-disc space-y-1 pl-4 text-[12px] text-zinc-600">
            <li>Unsaved and saved drafts.</li>
            <li>Local preferences and trading defaults.</li>
            <li>Notifications, watchlist entries and admin notes.</li>
            <li>Operator-only data (reconciliation, reports, deployment).</li>
          </ul>
          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-zinc-500">
            <EyeOff aria-hidden className="mt-0.5 h-3 w-3 shrink-0" /> This page is read-only for everyone, including the address owner.
          </p>
        </Section>
      </div>

      {!isDemoCreator && (
        <Notice tone="info" title="No identity claim">
          There is no signed profile for this address, so the app does not attach a name, avatar or social handle to it. An unsigned label would be impersonation bait.
        </Notice>
      )}

      <p className="flex items-start gap-1.5 text-[11px] text-zinc-500">
        <AlertTriangle aria-hidden className="mt-0.5 h-3 w-3 shrink-0" />
        A creator link here is informational. Ownership of an address is proven by a signature, never by a page.
      </p>
    </div>
  );
}
