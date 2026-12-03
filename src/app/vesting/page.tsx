import type { Metadata } from 'next';
import Link from 'next/link';
import { CHAIN_ID } from '@/config/chain';
import { formatAmount, shortenAddress } from '@/lib/amounts';
import { claimableRaw, nextReleaseLabel, remainingRaw } from '@/lib/vesting';
import { DEMO_VESTING_LOCKS } from '@/lib/fixtures/account';
import { AccountGate } from '@/components/account/account-gate';
import { Badge, EmptyState, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Token releases' };

export default function VestingPage() {
  const active = DEMO_VESTING_LOCKS.filter((lock) => lock.claimedRaw < lock.totalRaw);
  const completed = DEMO_VESTING_LOCKS.filter((lock) => lock.claimedRaw >= lock.totalRaw);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Releases"
        title="Token releases"
        description="Received and created locks, the next release, claimable and remaining amounts. Each lock has its own address and a non-revocable schedule."
        actions={
          <button type="button" className="btn btn--secondary" disabled title="Standalone lock creation requires a funded wallet and a supported SDK flow.">
            Create standalone lock
          </button>
        }
      />

      <AccountGate
        title="Connect to see your releases"
        description="Release schedules are attached to a recipient address. Connect a wallet, or switch the DEMO role to Recipient."
      >
        <Section title="Active locks" description={`${active.length} of ${DEMO_VESTING_LOCKS.length} locks still have a remaining balance.`} padded={false}>
          {active.length === 0 ? (
            <div className="p-4">
              <EmptyState title="No active releases" description="Every lock in this dataset is fully claimed. This is an empty result, not a failed read." />
            </div>
          ) : (
            <div className="scroll-x">
              <table className="data-table" style={{ minWidth: 820 }}>
                <caption className="sr-only">Active vesting locks</caption>
                <thead>
                  <tr>
                    <th scope="col">Lock</th>
                    <th scope="col">Token</th>
                    <th scope="col">Recipient</th>
                    <th scope="col">Next release</th>
                    <th scope="col">Claimable</th>
                    <th scope="col">Remaining</th>
                    <th scope="col" className="text-right">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {active.map((lock) => (
                    <tr key={lock.lock}>
                      <td className="truncate-address">{shortenAddress(lock.lock)}</td>
                      <td>
                        <Badge tone="neutral">{lock.tokenSymbol}</Badge>
                      </td>
                      <td className="truncate-address">{shortenAddress(lock.recipient)}</td>
                      <td className="text-[11.5px] text-zinc-600">{nextReleaseLabel(lock)}</td>
                      <td className="num">{formatAmount(claimableRaw(lock), 18, 2)}</td>
                      <td className="num">{formatAmount(remainingRaw(lock), 18, 0)}</td>
                      <td className="text-right">
                        <Link href={`/vesting/${CHAIN_ID}/${lock.lock}`} className="btn btn--secondary btn--sm">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>

        <Section title="Completed locks" description="Fully claimed. Kept for history." padded={false}>
          <div className="scroll-x">
            <table className="data-table" style={{ minWidth: 620 }}>
              <caption className="sr-only">Completed vesting locks</caption>
              <thead>
                <tr>
                  <th scope="col">Lock</th>
                  <th scope="col">Token</th>
                  <th scope="col">Claimed</th>
                  <th scope="col" className="text-right">Detail</th>
                </tr>
              </thead>
              <tbody>
                {completed.map((lock) => (
                  <tr key={lock.lock}>
                    <td className="truncate-address">{shortenAddress(lock.lock)}</td>
                    <td>{lock.tokenSymbol}</td>
                    <td className="num">{formatAmount(lock.claimedRaw, 18, 0)}</td>
                    <td className="text-right">
                      <Link href={`/vesting/${CHAIN_ID}/${lock.lock}`} className="text-[12px] text-violet-700 hover:underline">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Notice tone="info" title="Standalone lock creation">
          Creating a new lock needs a funding wallet, a supported SDK path and a signature. This build has no verified deployment, so the action is disabled instead of simulating a lock. A wrong recipient or a zero claimable amount is handled by the lock detail page, not by hiding the button.
        </Notice>
      </AccountGate>
    </div>
  );
}
