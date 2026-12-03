import type { Metadata } from 'next';
import Link from 'next/link';
import { CHAIN_ID } from '@/config/chain';
import { DEMO_EARN_MODULES } from '@/lib/fixtures/account';
import { Badge, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Earn' };

const STATUS_TONE: Record<string, 'ok' | 'warn' | 'danger' | 'neutral'> = {
  available: 'ok',
  'setup-required': 'warn',
  'blocked-by-deployment': 'danger',
};

export default function EarnPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Participate"
        title="Earn and distributions"
        description="Staking, Vaults, presales and airdrops, each with its real capability state. No yield, APR or reward is invented — a module that is not deployed says so."
      />

      <Section title="Programmes" description="Availability comes from the deployment, not from a toggle in the UI.">
        <ul className="grid gap-3 sm:grid-cols-2">
          {DEMO_EARN_MODULES.map((module) => (
            <li key={module.module} className="rounded-xl border border-zinc-200 p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[13.5px] font-semibold capitalize">{module.module}</p>
                  <p className="text-[11.5px] text-zinc-500">{module.title}</p>
                </div>
                <Badge tone={STATUS_TONE[module.status] ?? 'neutral'}>{module.status}</Badge>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-zinc-600">{module.reason}</p>
              <p className="mt-1 text-[11.5px] text-zinc-500">{module.positionNote}</p>
              <div className="mt-2 flex items-center justify-between">
                <span className="break-all font-mono text-[10.5px] text-zinc-400">{module.contract}</span>
                <Link href={`/earn/${module.module}/${CHAIN_ID}/${module.contract}`} className="btn btn--secondary btn--sm">
                  Open
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Why returns are absent">
          <p className="text-[12.5px] leading-relaxed text-zinc-600">
            A yield figure needs a reviewed programme, a calculation window and a source. None is configured, so this page shows no APR, no estimated earnings and no projected points. “Available” here means the DEMO module state is reachable — not that a deposit is possible.
          </p>
        </Section>
        <Section title="Exit paths">
          <ul className="list-disc space-y-1 pl-4 text-[12px] text-zinc-600">
            <li>Each programme detail lists its supported exit: withdraw, cancel, refund or claim.</li>
            <li>A pending request is shown with its own status; it is not cancelled by refreshing.</li>
            <li>Unsupported modules explain the missing capability instead of hiding the page.</li>
          </ul>
        </Section>
      </div>

      <Notice tone="info" title="No deposits in this build">
        Every deposit, stake and participate action needs a bound module, an approval and a signature. The buttons are disabled with their reason on each detail page.
      </Notice>
    </div>
  );
}
