import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, ExternalLink, RefreshCw } from 'lucide-react';
import { CHAIN_ID, EXPLORER, GIWA_SEPOLIA } from '@/config/chain';
import { shortenAddress, shortenHash } from '@/lib/amounts';
import { isHashParam, isValidChainParam } from '@/lib/fixtures/tokens';
import { Badge, KeyValue, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Creation result' };

type Params = { chainId: string; hash: string };
type Search = { demo?: string; name?: string; symbol?: string };

export default async function CreateResultPage({ params, searchParams }: { params: Promise<Params>; searchParams: Promise<Search> }) {
  const { chainId, hash } = await params;
  const query = await searchParams;

  if (!isValidChainParam(chainId) || !isHashParam(hash)) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <Notice tone="error" title="Invalid result link">
          A creation result needs a supported chain ({GIWA_SEPOLIA.chainId}) and a 32-byte transaction hash. Received chain “{chainId}” and hash “{shortenAddress(hash, 10, 6)}”.
        </Notice>
        <Link href="/create" className="btn btn--secondary mt-3">
          Back to Create
        </Link>
      </div>
    );
  }

  const isDemo = query.demo === '1';
  const label = query.name && query.symbol ? `${query.name} (${query.symbol})` : 'Unnamed DEMO token';

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Creation result"
        title="Pending — waiting for a receipt"
        description="This screen is the single place to resume indexing or migration for a creation. It never creates the token again on refresh."
        actions={
          <Link href="/creator" className="btn btn--secondary">
            Creator workspace
          </Link>
        }
      />

      {isDemo && (
        <Notice tone="warn" title="DEMO submission — no transaction was sent">
          There is no on-chain receipt for {shortenHash(hash)}. The token below exists only in this preview. Nothing was signed, broadcast or paid for.
        </Notice>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Section title="Transaction" description="Receipt reconciliation state">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <Clock aria-hidden className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[13.5px] font-medium">
                  Pending <Badge tone="warn">no receipt yet</Badge>
                </p>
                <p className="mt-1 text-[12.5px] text-zinc-600">
                  The app stores the hash immediately and reloads the receipt instead of re-sending. A pending hash is never treated as a success, and an unknown outcome is never used to infer a new transaction.
                </p>
              </div>
            </div>
            <div className="mt-3">
              <KeyValue
                rows={[
                  { label: 'Draft', value: label },
                  { label: 'Chain', value: `${GIWA_SEPOLIA.name} (${GIWA_SEPOLIA.chainId})` },
                  { label: 'Transaction hash', value: <span className="font-mono">{hash}</span> },
                  { label: 'Explorer', value: <a className="text-violet-700 underline underline-offset-2" href={EXPLORER.tx(hash)} target="_blank" rel="noreferrer noopener">Open explorer <ExternalLink aria-hidden className="inline h-3 w-3" /></a> },
                  { label: 'Token derived from receipt', value: 'Not available while pending' },
                  { label: 'Creator manager', value: 'Available after a verified receipt' },
                ]}
              />
            </div>
          </Section>

          <Section title="Recovery actions" description="Resuming does not create a second token">
            <div className="flex flex-wrap gap-2">
              <Link href={`/create/result/${CHAIN_ID}/${hash}`} className="btn btn--secondary">
                <RefreshCw aria-hidden className="h-4 w-4" /> Re-check receipt
              </Link>
              <Link href="/activity" className="btn btn--secondary">
                Open activity journal
              </Link>
              <Link href="/transactions/91342/0x0000000000000000000000000000000000000000000000000000000000000000" className="btn btn--ghost">
                Receipt viewer
              </Link>
            </div>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[12px] text-zinc-600">
              <li>Indexing can be resumed once a verified receipt yields the token address.</li>
              <li>Migrating to the creator manager requires the derived token; it cannot be guessed from the draft.</li>
              <li>If the receipt reverts, the draft stays intact and the app offers a fix-and-review step instead of a blind retry.</li>
            </ul>
          </Section>
        </div>

        <div className="space-y-4">
          <Section title="What this page will show">
            <ul className="space-y-2 text-[12.5px] text-zinc-600">
              <li><strong className="text-zinc-800">Pending:</strong> stored hash, no receipt, no token link.</li>
              <li><strong className="text-zinc-800">Verified:</strong> actual token address parsed from the receipt, link to the token and the creator manager.</li>
              <li><strong className="text-zinc-800">Reverted:</strong> decoded revert reason, draft preserved, no re-broadcast.</li>
            </ul>
          </Section>
          <Section title="Share">
            <p className="text-[12px] text-zinc-600">Bookmark or share this URL to come back to the same result. Refreshing is always safe: it reads state, it does not resubmit.</p>
          </Section>
        </div>
      </div>
    </div>
  );
}
