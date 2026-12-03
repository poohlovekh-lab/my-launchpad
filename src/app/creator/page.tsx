import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/ui/kit';
import { CreatorWorkspace } from '@/components/creator/creator-workspace';

export const metadata: Metadata = { title: 'Creator workspace' };

export default function CreatorPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Creator"
        title="Creator workspace"
        description="Your launches, drafts, phase and earnings. Claimable fees are kept separate from market value, and setup issues are listed instead of hidden."
        actions={
          <Link href="/create" className="btn btn--primary">
            New token
          </Link>
        }
      />
      <CreatorWorkspace />
    </div>
  );
}
