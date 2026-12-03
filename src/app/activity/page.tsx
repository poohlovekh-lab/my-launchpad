import type { Metadata } from 'next';
import Link from 'next/link';
import { CHAIN_ID } from '@/config/chain';
import { formatAmount, relativeTime, shortenHash } from '@/lib/amounts';
import { DEMO_ACTIVITY } from '@/lib/fixtures/account';
import { AccountGate } from '@/components/account/account-gate';
import { ExportButton } from '@/components/account/export-button';
import { Badge, EmptyState, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Activity' };

const KINDS = ['all', 'trade', 'launch', 'liquidity', 'claim', 'pending'] as const;
const STATUSES = ['all', 'verified', 'pending', 'reverted', 'unknown', 'local-only'] as const;

type Search = { kind?: string; status?: string };

export default async function ActivityPage({ searchParams }: { searchParams: Promise<Search> }) {
  const query = await searchParams;
  const kind = KINDS.includes((query.kind ?? 'all') as (typeof KINDS)[number]) ? query.kind ?? 'all' : 'all';
  const status = STATUSES.includes((query.status ?? 'all') as (typeof STATUSES)[number]) ? query.status ?? 'all' : 'all';

  const rows = DEMO_ACTIVITY.filter((row) => (kind === 'all' || row.kind === kind) && (status === 'all' || row.status === status));

  const exportRows = rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    status: row.status,
    token: row.tokenSymbol ?? '',
    tokenAddress: row.tokenAddress ?? '',
    summary: row.summary,
    txHash: row.txHash ?? '',
    at: row.at,
    coverage: row.coverage,
  }));

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Account"
        title="Activity and updates"
        description="Your trades, launches, liquidity actions and claims. Coverage is labelled per row: indexed history, local journal only, or DEMO."
      />

      <AccountGate
        title="Connect to see your activity"
        description="Activity belongs to an account. Connect a wallet, or switch the DEMO role to Holder or Creator."
      >
        <Section
          title="Records"
          description={`${rows.length} of ${DEMO_ACTIVITY.length} records`}
          actions={<ExportButton fileName="my-launchpad-activity.csv" rows={exportRows} />}
        >
          <div className="mb-3 flex flex-wrap gap-1.5" aria-label="Filter by kind">
            {KINDS.map((entry) => (
              <Link
                key={entry}
                href={`/activity?kind=${entry}${status === 'all' ? '' : `&status=${status}`}`}
                className={`chip ${kind === entry ? 'chip--active' : ''}`}
                scroll={false}
              >
                {entry === 'all' ? 'All kinds' : entry}
              </Link>
            ))}
          </div>
          <div className="mb-3 flex flex-wrap gap-1.5" aria-label="Filter by status">
            {STATUSES.map((entry) => (
              <Link
                key={entry}
                href={`/activity?status=${entry}${kind === 'all' ? '' : `&kind=${kind}`}`}
                className={`chip ${status === entry ? 'chip--active' : ''}`}
                scroll={false}
              >
                {entry === 'all' ? 'All statuses' : entry}
              </Link>
            ))}
          </div>

          {rows.length === 0 ? (
            <EmptyState title="No records match these filters" description="This is an empty result, not a failed read. Clear a filter to see the journal again." action={<Link href="/activity" className="btn btn--secondary btn--sm">Clear filters</Link>} />
          ) : (
            <div className="scroll-x">
              <table className="data-table" style={{ minWidth: 760 }}>
                <caption className="sr-only">Account activity records</caption>
                <thead>
                  <tr>
                    <th scope="col">When</th>
                    <th scope="col">Type</th>
                    <th scope="col">Summary</th>
                    <th scope="col">Status</th>
                    <th scope="col">Coverage</th>
                    <th scope="col" className="text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="whitespace-nowrap text-[12px] text-zinc-600">{relativeTime(row.at)}</td>
                      <td className="text-[12px] capitalize">{row.kind}</td>
                      <td className="text-[12.5px]">{row.summary}</td>
                      <td>
                        <Badge
                          tone={
                            row.status === 'verified' ? 'ok' : row.status === 'pending' ? 'warn' : row.status === 'unknown' || row.status === 'reverted' ? 'danger' : 'neutral'
                          }
                        >
                          {row.status}
                        </Badge>
                      </td>
                      <td className="text-[11px] text-zinc-500">
                        {row.coverage === 'indexed' ? 'Indexed history' : row.coverage === 'journal-only' ? 'Local journal only' : 'DEMO fixture'}
                      </td>
                      <td className="text-right">
                        {row.txHash ? (
                          <Link href={`/transactions/${CHAIN_ID}/${row.txHash}`} className="font-mono text-[11.5px] text-violet-700 hover:underline">
                            {shortenHash(row.txHash)}
                          </Link>
                        ) : (
                          <span className="text-[11.5px] text-zinc-500">No hash</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Notice tone="info" title="What “local journal only” means">
            These entries exist in this app’s operation journal, not in an indexed on-chain history. They are kept so a pending or unknown outcome can be reconciled — never to imply a confirmed transfer. Export writes only what is on screen.
          </Notice>
        </Section>

        <Section title="Pending actions" description="Work that needs a decision, not a resend.">
          <ul className="space-y-2 text-[12.5px]">
            {DEMO_ACTIVITY.filter((row) => row.status === 'pending' || row.status === 'unknown').map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2">
                <span>{row.summary}</span>
                <Link href="/activity?status=pending" className="btn btn--secondary btn--sm">
                  Reconcile
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-zinc-500">
            An unknown outcome keeps its original hash. The app will not infer a new send; it waits for the receipt or asks you to review before anything else is signed. Amount shown for DEMO pending rows:{' '}
            {formatAmount(0n, 18, 2)} WETH (none, it is pending).
          </p>
        </Section>
      </AccountGate>
    </div>
  );
}
