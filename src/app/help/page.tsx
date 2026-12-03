import type { Metadata } from 'next';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { InlineLink, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Help' };

const FAQ = [
  {
    q: 'How do I launch a token?',
    a: 'Open Create, add details and artwork, review the prefilled 6.5 WETH Standard policy, set allocations, then review. In this build the final step records a DEMO submission: live creation needs an approved Config identity and a verified deployment.',
  },
  {
    q: 'How does trading work?',
    a: 'A token trades on its bonding curve until it graduates. A buy sends WETH to the curve and receives tokens minus the curve fee; a sell does the reverse. You always review the quote before signing.',
  },
  {
    q: 'What does “graduation” mean here?',
    a: 'Graduation is a separate migration transaction after the curve reaches its quote target. “Ready to migrate” (status 2) is not graduated. Only status 3 with a verified canonical pool is shown as graduated, and 100% progress alone is not a completed pool.',
  },
  {
    q: 'Who receives trading fees?',
    a: 'Fees are split between the protocol, the creator and any configured partner. Received fees are not market value; the Revenue page keeps claimable and received amounts separate per source.',
  },
  {
    q: 'How do token releases work?',
    a: 'A lock stores a token, a recipient, a total, a start, a cliff and a linear period. Vested = total × elapsed / period after the cliff, capped at total. Only the recipient can claim, and a zero claimable amount is not submitted.',
  },
  {
    q: 'Why is a button disabled?',
    a: 'Either the capability is not deployed, the role is missing, the network is wrong, or a preflight check failed. The button’s title and the surrounding notice state which. Nothing is hidden behind an error after signing.',
  },
] as const;

export default function HelpPage() {
  return (
    <div className="space-y-4">
      <PageHeader eyebrow="Support" title="Help and support" description="How to launch, trade, graduate, receive fees and claim releases — plus what to do when something looks wrong." />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Section title="Common questions">
            <dl className="divide-y divide-zinc-100">
              {FAQ.map((entry) => (
                <div key={entry.q} className="py-3">
                  <dt className="text-[13.5px] font-medium">{entry.q}</dt>
                  <dd className="mt-1 text-[12.5px] leading-relaxed text-zinc-600">{entry.a}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section id="fees" title="Fee explanation">
            <p className="text-[12.5px] leading-relaxed text-zinc-600">
              A trading fee is taken on each curve trade and split by the protocol’s fee policy. A migration fee applies when the curve graduates into a pool. The exact bps and recipient split are policy fields the owner has not supplied in this build, so the app does not print a percentage it cannot verify.
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-[12px] text-zinc-600">
              <li>DEMO trade panel shows a 1.00% illustrative curve fee, labelled DEMO.</li>
              <li>Fees received by a creator are shown on <InlineLink href="/revenue">Revenue &amp; claims</InlineLink>.</li>
              <li>No fee is charged by simply browsing or connecting a wallet.</li>
            </ul>
          </Section>

          <Section title="When something looks wrong">
            <ul className="space-y-2 text-[12.5px]">
              <li><strong>Wrong network:</strong> the header shows a switch action; writes are blocked until it matches.</li>
              <li><strong>Pending or unknown transaction:</strong> open the receipt link. The app reconciles the existing hash and never resends automatically.</li>
              <li><strong>Chart empty:</strong> no trades have been indexed. Nothing is fabricated to fill the chart.</li>
              <li><strong>Stale data:</strong> metrics that cannot be read show “Unavailable” with a retry — never zero.</li>
              <li><strong>Upload rejected:</strong> the server checks real bytes and rejects HTML/SVG, oversized files and dimensions beyond 4096px.</li>
            </ul>
          </Section>
        </div>

        <div className="space-y-4">
          <Notice tone="warn" title="Support channel not configured">
            No support inbox, chat or ticket queue is configured for this deployment, so none is listed. The app will not invent a contact address. The operator can configure a real channel; until then, use the token’s Report dialog to see exactly what handling exists.
          </Notice>
          <Section title="Report content">
            <p className="text-[12px] text-zinc-600">
              Each token page has a Report action. It opens a dialog with reasons and states plainly that nothing is delivered while no channel is configured. Never include a wallet secret.
            </p>
          </Section>
          <Section title="Read next">
            <ul className="space-y-1 text-[12.5px]">
              <li><InlineLink href="/get-started">Get started and connect</InlineLink></li>
              <li><InlineLink href="/terms">Terms</InlineLink></li>
              <li><InlineLink href="/privacy">Privacy</InlineLink></li>
              <li><Link href={siteConfig.externalLinks.ammoraDocs} className="text-violet-700 underline underline-offset-2" target="_blank" rel="noreferrer noopener">Ammora documentation</Link></li>
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
