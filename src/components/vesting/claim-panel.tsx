'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { CHAIN_ID } from '@/config/chain';
import { formatAmount } from '@/lib/amounts';
import { claimableRaw, vestedRaw } from '@/lib/vesting';
import { DEMO_VESTING_LOCKS } from '@/lib/fixtures/account';
import { useDemoScenario } from '@/components/providers/demo-scenario';
import { useWallet } from '@/components/providers/wallet';
import { ConnectButton } from '@/components/account/account-gate';
import { Notice, Progress } from '@/components/ui/kit';

export function ClaimPanel({ lockAddress }: { lockAddress: string }) {
  const lock = useMemo(() => DEMO_VESTING_LOCKS.find((entry) => entry.lock.toLowerCase() === lockAddress.toLowerCase()) ?? null, [lockAddress]);
  const { scenario } = useDemoScenario();
  const wallet = useWallet();
  const [claimed, setClaimed] = useState(false);

  if (!lock) return null;

  const vested = vestedRaw(lock);
  const claimable = claimableRaw(lock);
  const account = wallet.address ?? (scenario.roles.includes('recipient') || scenario.roles.includes('creator') ? scenario.address : null);
  const isRecipient = account !== null && account.toLowerCase() === lock.recipient.toLowerCase();
  const percent = lock.totalRaw > 0n ? Number((vested * 10000n) / lock.totalRaw) / 100 : 0;

  return (
    <section className="card p-4" aria-labelledby="claim-heading">
      <h2 id="claim-heading" className="section-title">
        Claim
      </h2>
      <div className="mt-2">
        <Progress value={percent} label={`Vested ${percent} percent`} />
        <div className="mt-1 flex justify-between text-[11.5px] text-zinc-500">
          <span>Vested {formatAmount(vested, 18, 0)} / {formatAmount(lock.totalRaw, 18, 0)}</span>
          <span>{percent.toFixed(1)}%</span>
        </div>
      </div>

      <dl className="mt-3 space-y-1.5 text-[12.5px]">
        <div className="flex justify-between">
          <dt className="text-zinc-500">Claimable now</dt>
          <dd className="font-mono">{formatAmount(claimable, 18, 2)} {lock.tokenSymbol}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-zinc-500">Already claimed</dt>
          <dd className="font-mono">{formatAmount(lock.claimedRaw, 18, 0)} {lock.tokenSymbol}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-zinc-500">Recipient</dt>
          <dd className="font-mono">{lock.recipient.slice(0, 8)}…{lock.recipient.slice(-6)}</dd>
        </div>
      </dl>

      {claimed ? (
        <div className="mt-3 state-card state-card--ok">
          <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">DEMO claim recorded</p>
            <p className="text-[12px]">No signature and no transfer. A real claim would create a receipt at /transactions/{CHAIN_ID}/&lt;hash&gt; and refresh the remaining amount.</p>
          </div>
        </div>
      ) : !account ? (
        <div className="mt-3 space-y-2">
          <Notice tone="info" title="Connect as the recipient">
            This schedule belongs to one recipient. Connect a wallet, or switch the DEMO role to Recipient to test an eligible claim.
          </Notice>
          <ConnectButton label="Connect wallet" />
        </div>
      ) : !isRecipient ? (
        <Notice tone="warn" title="Not the recipient">
          The selected account is not this lock’s recipient, so the claim is unavailable. The app shows a reason rather than a failing signature prompt.
        </Notice>
      ) : claimable === 0n ? (
        <Notice tone="info" title="Nothing claimable">
          Zero claimable right now. A claim of zero is not submitted; the schedule shows the cliff end and the next accrual instead.
        </Notice>
      ) : (
        <button type="button" className="btn btn--primary btn--block mt-3" onClick={() => setClaimed(true)}>
          Claim {formatAmount(claimable, 18, 2)} {lock.tokenSymbol} (DEMO)
        </button>
      )}
      <p className="mt-2 text-[11px] text-zinc-500">
        The lock is non-revocable for this profile. Claiming does not change the schedule. <Link href="/vesting" className="underline underline-offset-2">All releases</Link>
      </p>
    </section>
  );
}
