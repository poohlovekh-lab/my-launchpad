import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { CHAIN_ID, GIWA_SEPOLIA } from '@/config/chain';
import { findToken, isAddressParam, isValidChainParam } from '@/lib/fixtures/tokens';
import { TokenDetail } from '@/components/token/token-detail';
import { formatWeth } from '@/lib/amounts';

type Params = { chainId: string; token: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { token } = await params;
  const found = findToken(token);
  return {
    title: found ? `${found.name} (${found.symbol})` : 'Token detail',
    description: found?.description ?? 'Token detail on GIWA Sepolia.',
  };
}

export default async function TokenPage({ params }: { params: Promise<Params> }) {
  const { chainId, token } = await params;

  if (!isValidChainParam(chainId)) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="state-card state-card--error" role="alert">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">Unsupported chain</p>
            <p className="text-[13px]">
              This app only serves {GIWA_SEPOLIA.name} (chain {CHAIN_ID}). Chain “{chainId}” is not configured, so no read or write is attempted.
            </p>
            <div className="mt-2 flex gap-2">
              <Link href="/get-started" className="btn btn--secondary btn--sm">
                Switch network guide
              </Link>
              <Link href="/launches" className="btn btn--ghost btn--sm">
                Back to explore
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!isAddressParam(token)) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="state-card state-card--error" role="alert">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">Invalid token address</p>
            <p className="text-[13px]">
              “{token}” is not a 20-byte hex address. A token page is keyed by contract address, not by ticker, so duplicate symbols cannot collide.
            </p>
            <Link href="/launches" className="btn btn--secondary btn--sm mt-2">
              Back to explore
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const found = findToken(token);
  if (!found) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="state-card state-card--warn" role="status">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">Not found in the reviewed feed</p>
            <p className="text-[13px]">
              The address is valid but has no reviewed launch record (token <span className="font-mono">{token}</span>). No token data, chart or price is invented for it.
            </p>
            <Link href="/launches" className="btn btn--secondary btn--sm mt-2">
              Search launches
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <nav aria-label="Breadcrumb" className="text-[11.5px] text-zinc-500">
        <Link href="/launches" className="hover:underline">
          Explore
        </Link>{' '}
        / <span className="text-zinc-700">{found.symbol}</span>
        {found.curveState.migrationQuoteThreshold > 0n && (
          <span className="ml-2 text-zinc-400">
            target {formatWeth(found.curveState.migrationQuoteThreshold)} · net quote reserve
          </span>
        )}
      </nav>
      <TokenDetail tokenAddress={found.token} />
    </div>
  );
}
