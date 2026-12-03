import type { Metadata } from 'next';
import { PageHeader, Section } from '@/components/ui/kit';
import { WatchlistView } from '@/components/token/watchlist-button';

export const metadata: Metadata = {
  title: 'Watchlist',
  description: 'Tokens you saved in this browser. No account sync is implied.',
};

export default function WatchlistPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Saved"
        title="Watchlist"
        description="Saved tokens persist by chain and token address in this browser. Account-synchronised watchlists and price alerts require an authenticated backend and a notification service — neither is configured here."
      />
      <Section title="Saved launches" description="Save or remove from any card or token detail page.">
        <WatchlistView />
      </Section>
    </div>
  );
}
