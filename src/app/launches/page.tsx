import { Suspense } from 'react';
import type { Metadata } from 'next';
import { TokenExplorer } from '@/components/tokens/token-explorer';
import { PageHeader } from '@/components/ui/kit';

export const metadata: Metadata = {
  title: 'Explore launches',
  description: 'Search, filter, sort and save launches on GIWA Sepolia. URL state is preserved.',
};

export default function LaunchesPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Explore"
        title="Explore launches"
        description="Search by name, symbol, token address or creator. New, Trending, Near graduation and Graduated tabs share the same reviewed dataset as the home feed and the terminal. Filters live in the URL, so Back restores your feed state."
      />
      <Suspense fallback={<div className="skeleton h-[420px] w-full" />}>
        <TokenExplorer initialTab="all" />
      </Suspense>
    </div>
  );
}
