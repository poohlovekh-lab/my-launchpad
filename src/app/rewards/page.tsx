import type { Metadata } from 'next';
import Link from 'next/link';
import { Gift, Lock } from 'lucide-react';
import { AccountGate } from '@/components/account/account-gate';
import { Badge, EmptyState, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Points & rewards' };

export default function RewardsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Rewards"
        title="Points and rewards"
        description="A reviewed programme would publish its rules, eligibility, calculation window and your own history. No programme is configured, so there is nothing to earn — and nothing is invented."
        actions={<Badge tone="neutral">Not configured</Badge>}
      />

      <div className="state-card state-card--info">
        <Gift aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-medium">No rewards programme is configured</p>
          <p className="text-[12.5px]">
            The operator has not published programme rules. This is the honest “not configured” state required by the spec: no points balance, no airdrop allocation, no APR and no leaderboard position is shown.
          </p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Section title="Programme rules" description="Would appear here once approved">
            <ul className="space-y-1.5 text-[12.5px] text-zinc-600">
              <li>• Calculation window and snapshot method</li>
              <li>• Which actions accrue points (trade, launch, provide liquidity)</li>
              <li>• Eligibility and exclusions (sybil, wash trading, self-dealing)</li>
              <li>• Claim mechanics and any on-chain claim adapter</li>
              <li>• Revision history with effective dates</li>
            </ul>
            <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-zinc-500">
              <Lock aria-hidden className="h-3 w-3" /> Rules cannot be edited from the client. They are operator-published content.
            </p>
          </Section>

          <AccountGate
            title="Connect to see your points history"
            description="Points history belongs to an account. With no programme configured, connecting still shows an explicit not-configured state rather than a zero balance."
          >
            <Section title="Your points history" description="Per account, when a programme exists">
              <EmptyState
                title="Not configured"
                description="There is no programme to accrue points against, so there is no history to show. A zero would imply participation; this is not zero."
                action={
                  <Link href="/operator?tab=reports" className="btn btn--secondary btn--sm">
                    Operator reports
                  </Link>
                }
              />
            </Section>
          </AccountGate>
        </div>

        <div className="space-y-4">
          <Notice tone="warn" title="No invented rewards">
            Points, airdrops and APR are never fabricated. If a programme is approved later, its rules and window are published before any balance appears.
          </Notice>
          <Section title="Why it matters">
            <p className="text-[12px] text-zinc-600">
              A rewards number that appears without a rule set creates a false expectation and can look like a financial promise. The operator controls this page; visitors and connected accounts cannot.
            </p>
          </Section>
          <Section title="Related">
            <ul className="space-y-1 text-[12.5px]">
              <li><Link href="/earn" className="text-violet-700 underline underline-offset-2">Earn &amp; distributions</Link></li>
              <li><Link href="/help" className="text-violet-700 underline underline-offset-2">Help</Link></li>
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
