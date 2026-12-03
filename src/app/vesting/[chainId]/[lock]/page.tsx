import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle, Lock } from 'lucide-react';
import { CHAIN_ID, EXPLORER, GIWA_SEPOLIA } from '@/config/chain';
import { formatAmount, shortenAddress } from '@/lib/amounts';
import { cliffEndsAt, claimableRaw, nextReleaseLabel, remainingRaw, scheduleEndsAt, vestedRaw } from '@/lib/vesting';
import { DEMO_VESTING_LOCKS } from '@/lib/fixtures/account';
import { isAddressParam, isValidChainParam } from '@/lib/fixtures/tokens';
import { ClaimPanel } from '@/components/vesting/claim-panel';
import { Badge, KeyValue, Notice, PageHeader, Progress, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Release schedule' };

type Params = { chainId: string; lock: string };

export default async function VestingLockPage({ params }: { params: Promise<Params> }) {
  const { chainId, lock } = await params;
  const record = isAddressParam(lock) && isValidChainParam(chainId) ? DEMO_VESTING_LOCKS.find((entry) => entry.lock.toLowerCase() === lock.toLowerCase()) ?? null : null;

  if (!record) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="state-card state-card--warn" role="status">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">{isAddressParam(lock) ? 'Lock not found' : 'Invalid lock address'}</p>
            <p className="text-[13px]">
              {isAddressParam(lock)
                ? `No lock record exists for ${shortenAddress(lock)} on ${GIWA_SEPOLIA.name}. Nothing is inferred from a similar address.`
                : 'A lock link needs chain 91342 and a 20-byte lock address.'}
            </p>
            <Link href="/vesting" className="btn btn--secondary btn--sm mt-2">
              All releases
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const vested = vestedRaw(record);
  const claimable = claimableRaw(record);
  const remaining = remainingRaw(record);
  const percent = record.totalRaw > 0n ? Number((vested * 10000n) / record.totalRaw) / 100 : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Release schedule"
        title={`${record.tokenSymbol} lock`}
        description="The actual lock address, funding, token, recipient, schedule and release history. Public to read; claiming is restricted to the recipient."
        actions={
          <Link href="/vesting" className="btn btn--secondary">
            All releases
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Section title="Lock" description="Non-revocable for this profile">
            <KeyValue
              rows={[
                { label: 'Lock address', value: <a className="font-mono text-violet-700 underline underline-offset-2" href={EXPLORER.address(record.lock)} target="_blank" rel="noreferrer noopener">{record.lock}</a> },
                { label: 'Token', value: <span className="font-mono">{record.tokenSymbol} · {shortenAddress(record.token)}</span> },
                { label: 'Funder', value: <span className="font-mono">{record.funder}</span> },
                { label: 'Recipient', value: <Link className="font-mono text-violet-700 underline underline-offset-2" href={`/profile/${CHAIN_ID}/${record.recipient}`}>{record.recipient}</Link> },
                { label: 'Total', value: <span className="font-mono">{formatAmount(record.totalRaw, 18, 0)} {record.tokenSymbol}</span> },
                { label: 'Revocable', value: record.revocable ? 'Yes' : 'No — fixed for this profile' },
                { label: 'Chain', value: `${GIWA_SEPOLIA.name} (${record.chainId})` },
              ]}
            />
          </Section>

          <Section title="Schedule" description="Continuous linear release after a cliff">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">Start</p>
                <p className="font-mono text-[12.5px]">{record.start.slice(0, 10)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">Cliff ends</p>
                <p className="font-mono text-[12.5px]">{cliffEndsAt(record).slice(0, 10)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-zinc-500">Schedule ends</p>
                <p className="font-mono text-[12.5px]">{scheduleEndsAt(record).slice(0, 10)}</p>
              </div>
            </div>
            <div className="mt-3">
              <Progress value={percent} ok={percent >= 100} label={`Released ${percent} percent`} />
              <div className="mt-1 flex justify-between text-[11.5px] text-zinc-500">
                <span>{nextReleaseLabel(record)}</span>
                <span>{formatAmount(vested, 18, 0)} / {formatAmount(record.totalRaw, 18, 0)} released</span>
              </div>
            </div>
            <p className="mt-2 text-[11.5px] text-zinc-500">
              Amounts are computed with bigint from the stored start, cliff and period. A claim of zero is not submitted, and a wrong recipient sees a reason instead of a wallet prompt.
            </p>
          </Section>

          <Section title="Release &amp; claim history" description="DEMO history">
            <table className="data-table">
              <caption className="sr-only">Claim history for this lock</caption>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Amount</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="text-[12px] text-zinc-600">2026-11-15 00:06 UTC</td>
                  <td className="num">{formatAmount(record.claimedRaw, 18, 0)} {record.tokenSymbol}</td>
                  <td><Badge tone="ok">Verified (DEMO)</Badge></td>
                </tr>
                <tr>
                  <td className="text-[12px] text-zinc-600">2026-12-03 20:00 UTC</td>
                  <td className="num">{formatAmount(remaining, 18, 0)} {record.tokenSymbol}</td>
                  <td><Badge tone="neutral">Unreleased</Badge></td>
                </tr>
              </tbody>
            </table>
          </Section>
        </div>

        <div className="space-y-4">
          <ClaimPanel lockAddress={record.lock} />
          <section className="card p-4">
            <h2 className="section-title flex items-center gap-1.5">
              <Lock aria-hidden className="h-3.5 w-3.5" /> Restrictions
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-[11.5px] text-zinc-600">
              <li>Only the recorded recipient can claim.</li>
              <li>The schedule cannot be shortened or revoked in this profile.</li>
              <li>Claiming transfers tokens; it does not create a new lock.</li>
              <li>Claimable right now: <span className="font-mono">{formatAmount(claimable, 18, 2)} {record.tokenSymbol}</span>.</li>
            </ul>
          </section>
          <Notice tone="info" title="Where this number comes from">
            Vested = total × elapsed / period after the cliff, capped at total, minus already claimed. No interest, APR or price is implied.
          </Notice>
        </div>
      </div>
    </div>
  );
}
