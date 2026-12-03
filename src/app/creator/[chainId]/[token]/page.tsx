import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { GIWA_SEPOLIA } from '@/config/chain';
import { findToken, isAddressParam, isValidChainParam } from '@/lib/fixtures/tokens';
import { LaunchManager } from '@/components/creator/launch-manager';
import { PageHeader } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Manage launch' };

type Params = { chainId: string; token: string };

export default async function CreatorLaunchPage({ params }: { params: Promise<Params> }) {
  const { chainId, token } = await params;
  const valid = isValidChainParam(chainId) && isAddressParam(token);
  const found = valid ? findToken(token) : null;

  if (!valid || !found) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="state-card state-card--error" role="alert">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">{valid ? 'Launch not found' : 'Invalid manager link'}</p>
            <p className="text-[13px]">
              {valid
                ? 'No reviewed launch exists for this address, so there is nothing to manage.'
                : `A manager link needs chain ${GIWA_SEPOLIA.chainId} and a 20-byte token address.`}
            </p>
            <Link href="/creator" className="btn btn--secondary btn--sm mt-2">
              Creator workspace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Authorized creator"
        title="Manage launch"
        description="Role-specific management for one launch. Only verified authority actions are offered; immutable economics require a new policy."
      />
      <div className="state-card state-card--info">
        <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="text-[12.5px]">
          Server-side role checks are required for any mutation. This build has no authenticated creator session, so every action that would change state is read-only or disabled — the DEMO role selector never grants write authority.
        </p>
      </div>
      <LaunchManager tokenAddress={found.token} />
    </div>
  );
}
