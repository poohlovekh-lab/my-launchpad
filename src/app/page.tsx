import { Suspense } from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, FlaskConical } from 'lucide-react';
import { siteConfig } from '@/config/site';
import { FeaturedStrip, MarketSummary } from '@/components/tokens/market-summary';
import { TokenExplorer } from '@/components/tokens/token-explorer';
import { PageHeader } from '@/components/ui/kit';

export const metadata: Metadata = {
  title: 'Discover launches',
  description: 'Browse bonding-curve launches on GIWA Sepolia: search, filter, table and grid views.',
};

export default function HomePage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="GIWA Sepolia · 91342"
        title="Launches on My Launchpad"
        description="A product-first discovery screen: featured launches, a scoped market summary and the full searchable feed. No marketing hero, and no wallet is required to browse."
        actions={
          <>
            <Link href="/create" className="btn btn--primary">
              Create a token
            </Link>
            <Link href="/terminal" className="btn btn--secondary">
              Open terminal <ArrowRight aria-hidden className="h-4 w-4" />
            </Link>
          </>
        }
      />

      <div className="state-card state-card--info">
        <FlaskConical aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-medium">DEMO preview — {siteConfig.name}</p>
          <p className="text-[12.5px]">
            Every launch, balance and chart below is a deterministic fixture. The app keeps DEMO and live reads separate: a failed live read is never replaced with a mock value. Graduation target:{' '}
            <Link href="/operator?tab=configs" className="underline underline-offset-2">
              Standard 6.5 WETH policy
            </Link>
            .
          </p>
        </div>
      </div>

      <FeaturedStrip />
      <MarketSummary />

      <section aria-labelledby="feed-heading" className="space-y-2">
        <h2 id="feed-heading" className="text-[17px] font-semibold tracking-tight">
          All launches
        </h2>
        <Suspense fallback={<div className="skeleton h-[420px] w-full" />}>
          <TokenExplorer />
        </Suspense>
      </section>
    </div>
  );
}
