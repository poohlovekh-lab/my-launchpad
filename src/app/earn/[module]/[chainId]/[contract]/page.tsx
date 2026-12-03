import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { CHAIN_ID, EXPLORER } from '@/config/chain';
import { DEMO_EARN_MODULES } from '@/lib/fixtures/account';
import { isValidChainParam } from '@/lib/fixtures/tokens';
import { Badge, KeyValue, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Programme detail' };

type Params = { module: string; chainId: string; contract: string };

export default async function EarnModulePage({ params }: { params: Promise<Params> }) {
  const { module, chainId, contract } = await params;
  const program = isValidChainParam(chainId) ? DEMO_EARN_MODULES.find((entry) => entry.module === module && entry.contract.toLowerCase() === contract.toLowerCase()) ?? null : null;

  if (!program) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="state-card state-card--error" role="alert">
          <AlertTriangle aria-hidden className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">Programme not found</p>
            <p className="text-[13px]">
              No programme matches <span className="font-mono">{module}</span> at <span className="font-mono">{contract}</span> on this chain. A programme is identified by module + contract, never by a label alone.
            </p>
            <Link href="/earn" className="btn btn--secondary btn--sm mt-2">
              Back to Earn
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const actions =
    program.module === 'staking'
      ? ['Stake', 'Cooldown withdraw', 'Cancel unstake', 'Claim rewards']
      : program.module === 'presales'
        ? ['Participate', 'Refund', 'Claim allocation']
        : program.module === 'airdrop'
          ? ['Check eligibility', 'Claim']
          : ['Deposit', 'Request withdrawal', 'Cancel withdrawal', 'Claim'];

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={`${program.module} programme`}
        title={program.title}
        description="Terms, your position or allocation, eligibility and the supported exit paths. A module that is not deployed states the reason instead of failing at signature time."
        actions={
          <Link href="/earn" className="btn btn--secondary">
            All programmes
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <Section title="Programme">
            <KeyValue
              rows={[
                { label: 'Module', value: program.module },
                { label: 'Contract', value: <a className="font-mono text-violet-700 underline underline-offset-2" href={EXPLORER.address(program.contract)} target="_blank" rel="noreferrer noopener">{program.contract}</a> },
                { label: 'Chain', value: `${CHAIN_ID}` },
                { label: 'Status', value: <Badge tone={program.status === 'available' ? 'ok' : program.status === 'setup-required' ? 'warn' : 'danger'}>{program.status}</Badge> },
                { label: 'Position', value: program.positionNote },
                { label: 'Eligibility', value: program.module === 'airdrop' ? 'Merkle proof required; illustrative DEMO allocation only' : 'Role/allowlist checked by the module' },
              ]}
            />
            <p className="mt-2 text-[12px] leading-relaxed text-zinc-600">{program.reason}</p>
          </Section>

          <Section title="Actions" description="Only paths the module supports are offered">
            <div className="grid gap-2 sm:grid-cols-2">
              {actions.map((action) => (
                <button key={action} type="button" className="btn btn--secondary" disabled title={program.reason}>
                  {action}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11.5px] text-zinc-500">
              Each disabled action carries the capability reason. A pending request would show its own id and status, and cancelling it would be a separate signed action.
            </p>
          </Section>
        </div>

        <div className="space-y-4">
          <Notice tone={program.status === 'available' ? 'info' : 'warn'} title="Honest capability state">
            {program.status === 'available'
              ? 'This programme is reachable in DEMO only. No real deposit, allocation or reward exists.'
              : 'This programme is not usable in this deployment. The page explains what is missing instead of offering a failing signature request.'}
          </Notice>
          <Section title="No invented returns">
            <p className="text-[12px] text-zinc-600">
              There is no APR, APY or reward estimate on this page because no reviewed programme rules and calculation window are configured. A number here would be a fabrication.
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}
