import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { OperatorWorkspace } from '@/components/operator/operator-workspace';
import { PageHeader } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Operator workspace' };

type Tab = 'overview' | 'launches' | 'configs' | 'capabilities' | 'health' | 'reconciliation' | 'branding' | 'reports' | 'deployment';
const TABS: Tab[] = ['overview', 'launches', 'configs', 'capabilities', 'health', 'reconciliation', 'branding', 'reports', 'deployment'];

export default async function OperatorPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const query = await searchParams;
  const initialTab = TABS.includes((query.tab ?? 'overview') as Tab) ? ((query.tab ?? 'overview') as Tab) : 'overview';

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Operator surface · DEMO"
        title="Operator workspace"
        description="Config review, capabilities, data health, reconciliation, branding, reports and deployment readiness. Mutations are checked server-side; the DEMO role selector grants no authority."
        actions={
          <Link href="/terminal#commands" className="btn btn--secondary">
            Command inventory
          </Link>
        }
      />

      <div className="state-card state-card--info">
        <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
        <p className="text-[12.5px]">
          You are seeing the operator surface in DEMO. Branding writes and deployment require the server’s <span className="font-mono">OPERATOR_TOKEN</span>; without it every mutation returns 403. Direct URL access to this page is not authorization.
        </p>
      </div>

      <OperatorWorkspace initialTab={initialTab} />
    </div>
  );
}
