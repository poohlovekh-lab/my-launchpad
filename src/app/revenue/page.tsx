import type { Metadata } from 'next';
import Link from 'next/link';
import { CHAIN_ID } from '@/config/chain';
import { formatWeth } from '@/lib/amounts';
import { DEMO_REVENUE_SOURCES } from '@/lib/fixtures/account';
import { AccountGate } from '@/components/account/account-gate';
import { Badge, EmptyState, Notice, PageHeader, Section, Stat } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Revenue & claims' };

const KIND_LABEL: Record<string, string> = {
  'fee-vault': 'FeeVault',
  partner: 'Partner',
  lp: 'LP',
  dfs: 'DFS distribution',
  referral: 'Referral',
};

export default function RevenuePage() {
  const claimable = DEMO_REVENUE_SOURCES.reduce((sum, source) => sum + source.claimableRaw, 0n);
  const received = DEMO_REVENUE_SOURCES.reduce((sum, source) => sum + source.receivedRaw, 0n);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Revenue"
        title="Revenue and claims"
        description="FeeVault, partner, LP, DFS and referral revenue are kept separate. Each row states claimable, received and the role that can claim it."
      />

      <AccountGate
        title="Connect to see revenue"
        description="Claims belong to a fee owner, beneficiary or LP. Connect a wallet, or switch the DEMO role to Holder or Creator."
      >
        <div className="card grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
          <Stat label="Claimable" value={formatWeth(claimable, 4)} sub="all sources" />
          <Stat label="Received" value={formatWeth(received, 4)} sub="paid out in DEMO" />
          <Stat label="Sources" value={String(DEMO_REVENUE_SOURCES.length)} sub="separate ledgers" />
          <Stat label="Delegation" value="None" sub="no delegate configured" mono={false} />
        </div>

        <Section title="By source" description="A claim is reviewed per source; there is no blanket “claim all” across different modules." padded={false}>
          <div className="scroll-x">
            <table className="data-table" style={{ minWidth: 820 }}>
              <caption className="sr-only">Revenue sources and claim eligibility</caption>
              <thead>
                <tr>
                  <th scope="col">Source</th>
                  <th scope="col">Kind</th>
                  <th scope="col">Your role</th>
                  <th scope="col">Claimable</th>
                  <th scope="col">Received</th>
                  <th scope="col">Payout</th>
                  <th scope="col" className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_REVENUE_SOURCES.map((source) => (
                  <tr key={source.id}>
                    <td className="text-[12.5px] font-medium">{source.title}</td>
                    <td>
                      <Badge tone="neutral">{KIND_LABEL[source.kind] ?? source.kind}</Badge>
                    </td>
                    <td className="text-[12px] text-zinc-600">{source.role}</td>
                    <td className="num">{formatWeth(source.claimableRaw)}</td>
                    <td className="num">{formatWeth(source.receivedRaw)}</td>
                    <td className="max-w-[220px] text-[11.5px] text-zinc-600">{source.payoutNote}</td>
                    <td className="text-right">
                      {source.claimableRaw > 0n ? (
                        <button type="button" className="btn btn--secondary btn--sm" disabled title="Claim requires an eligible role, a reviewed source and a signature. No verified deployment is configured.">
                          Review claim
                        </button>
                      ) : (
                        <span className="text-[11.5px] text-zinc-500">Nothing claimable</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="Claim review" description="What a real claim would show">
            <ul className="list-disc space-y-1 pl-4 text-[12px] text-zinc-600">
              <li>The exact source contract and the role that authorises the call.</li>
              <li>Recipient address, amount in raw units and the fee applied.</li>
              <li>A receipt after signing; claimable and received update only from the receipt.</li>
              <li>Zero claimable is not submitted — it shows “nothing claimable”.</li>
            </ul>
            <p className="mt-2 text-[11.5px] text-zinc-500">
              Claims are disabled in this build: no verified deployment or role qualification exists. The page does not simulate a payout.
            </p>
          </Section>

          <Section title="Payment history" description="Indexed in a live deployment; DEMO here">
            {DEMO_REVENUE_SOURCES.filter((source) => source.receivedRaw > 0n).length === 0 ? (
              <EmptyState title="No payments yet" description="Nothing has been paid out for these sources." />
            ) : (
              <ul className="divide-y divide-zinc-100 text-[12.5px]">
                {DEMO_REVENUE_SOURCES.filter((source) => source.receivedRaw > 0n).map((source) => (
                  <li key={source.id} className="flex items-center justify-between gap-2 py-2">
                    <span>{source.title}</span>
                    <span className="font-mono">{formatWeth(source.receivedRaw)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[11.5px] text-zinc-500">
              Delegation to another address is not configured. If it were, this table would show the delegate and the authorisation, not just a balance.
            </p>
          </Section>
        </div>

        <Notice tone="info" title="Received is not market value">
          Fees received are cash-flow, not a valuation of a token or a position. USD conversion needs a sourced rate and is not shown. Related:{' '}
          <Link href="/portfolio" className="underline underline-offset-2">
            portfolio
          </Link>{' '}
          ·{' '}
          <Link href={`/creator/${CHAIN_ID}/0x36f29131d85b4aeb5be04d84093a8afdff2493ad`} className="underline underline-offset-2">
            launch manager
          </Link>
        </Notice>
      </AccountGate>
    </div>
  );
}
