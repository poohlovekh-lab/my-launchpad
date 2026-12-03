import type { Metadata } from 'next';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { Badge, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Terms' };

export default function TermsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Policy"
        title="Service terms"
        description="Draft terms for this DEMO deployment. They are not owner-approved and must not be presented as final."
        actions={<Badge tone="warn">Draft · not approved</Badge>}
      />

      <Notice tone="warn" title="These terms are a draft">
        The owner has not supplied approved service terms. This page is a draft template describing how the app behaves today; it is not legal advice and not a binding agreement. Publishing terms requires an owner-supplied, reviewed policy — including entity name, governing law and a contact.
      </Notice>

      <div className="card p-5">
        <div className="prose-sm max-w-none space-y-4 text-[13px] leading-relaxed text-zinc-700">
          <section>
            <h2 className="text-[15px] font-semibold text-zinc-900">1. What this service is</h2>
            <p className="mt-1">
              {siteConfig.name} is a testnet interface for creating and trading bonding-curve tokens on {siteConfig.languageLabel === 'English' ? 'GIWA Sepolia (chain 91342)' : 'GIWA Sepolia (chain 91342)'}. It is not a mainnet product, a broker, an exchange or an investment adviser. Nothing here is a solicitation to invest.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-zinc-900">2. DEMO data</h2>
            <p className="mt-1">
              Every token, balance, chart, receipt and metric in this build is fictional DEMO data unless a live deployment is explicitly configured and verified. Balances have no monetary value.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-zinc-900">3. Your responsibility</h2>
            <p className="mt-1">
              You are responsible for your wallet, its keys and every transaction you approve. The app never asks for a seed phrase or private key. Review each quote, approval and signature in your wallet before signing.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-zinc-900">4. Immutable on-chain records</h2>
            <p className="mt-1">
              Token creation, curve parameters, fees and graduation policy are immutable once recorded on-chain. Metadata edits do not change economics. A different policy requires a new launch or an explicitly authorised new policy.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-zinc-900">5. No warranty; testnet risk</h2>
            <p className="mt-1">
              The service is provided “as is” without warranties. Testnet software can fail, be reset or change without notice. Transaction outcomes may be pending, reverted or unknown; the app reconciles receipts but cannot guarantee any result.
            </p>
          </section>
          <section>
            <h2 className="text-[15px] font-semibold text-zinc-900">6. Contact and revision</h2>
            <p className="mt-1">
              Version <span className="font-mono">{siteConfig.legal.termsVersion}</span>. No approved contact is configured. When the owner supplies approved terms, this page must be replaced, the revision recorded, and the change dated.
            </p>
          </section>
        </div>
      </div>

      <Section title="Operational status">
        <p className="text-[12.5px] text-zinc-600">
          Owner approval: <strong>pending</strong>. This draft is shown so the interface does not pretend to have approved terms. See <Link href="/privacy" className="text-violet-700 underline underline-offset-2">Privacy</Link> for the data practices that actually apply in this build.
        </p>
      </Section>
    </div>
  );
}
