import type { Metadata } from 'next';
import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { Badge, KeyValue, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Privacy' };

export default function PrivacyPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Policy"
        title="Privacy information"
        description="What this build actually stores, where it lives and how long it stays. Written against the real behaviour, not an aspirational policy."
        actions={<Badge tone="warn">Draft · owner approval pending</Badge>}
      />

      <Notice tone="warn" title="Draft, matching real behaviour">
        This is a draft description of the current implementation, not owner-approved legal text. It does not promise anonymity: the app handles wallet addresses and uploaded files, which can identify a person.
      </Notice>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Section title="What is stored">
            <div className="space-y-3 text-[13px] leading-relaxed text-zinc-700">
              <p>
                <strong>Wallet address.</strong> When you connect, the address is held in memory for the session. It is not uploaded to a server by this build and not written to durable storage.
              </p>
              <p>
                <strong>Local preferences.</strong> Slippage, deadline, default buy amount, the watchlist and the selected DEMO role are stored in your browser’s local storage. They never leave the device.
              </p>
              <p>
                <strong>Drafts and uploads.</strong> A saved draft (name, symbol, description, asset reference, allocations) and uploaded DEMO images are stored in the app’s local data directory on the server host, or the OS temp directory when the host is read-only.
              </p>
              <p>
                <strong>Operation journal.</strong> Transaction hashes and states may be recorded so a pending or unknown outcome can be reconciled. No signature or key is ever stored.
              </p>
              <p>
                <strong>Analytics.</strong> None is configured. There is no third-party analytics tag, advertising pixel or session recorder in this build.
              </p>
            </div>
          </Section>

          <Section title="Where it lives and how long">
            <KeyValue
              rows={[
                { label: 'Browser local storage', value: 'Preferences, watchlist, DEMO role — until you clear them', mono: false },
                { label: 'Server local data dir', value: 'Drafts, uploaded images, settings — until deleted by the operator', mono: false },
                { label: 'Ephemeral host', value: 'Falls back to OS temp; lost on restart', mono: false },
                { label: 'On-chain', value: 'A submitted transaction is public and permanent', mono: false },
                { label: 'Third-party', value: 'None configured (no storage provider, no analytics)', mono: false },
              ]}
            />
            <p className="mt-2 text-[11.5px] text-zinc-500">
              If a media provider (Cloudinary, Supabase Storage, Pinata) is connected later, uploaded token images and metadata become publicly readable by design — that is required for a token to be usable. The operator must disclose that before enabling it.
            </p>
          </Section>

          <Section title="What the app does not do">
            <ul className="list-disc space-y-1 pl-4 text-[12.5px] text-zinc-700">
              <li>It does not ask for a seed phrase, private key or password.</li>
              <li>It does not sell or share contact data; it collects no email or phone number.</li>
              <li>It does not promise anonymity while handling a wallet address.</li>
              <li>It does not run hidden tracking; the health endpoint returns only a temporary preview marker.</li>
            </ul>
          </Section>
        </div>

        <div className="space-y-4">
          <Section title="Your controls">
            <ul className="space-y-1.5 text-[12.5px] text-zinc-700">
              <li>Disconnect the wallet at any time from the header menu.</li>
              <li>Clear browser-local data from <Link href="/settings" className="text-violet-700 underline underline-offset-2">Settings</Link>.</li>
              <li>Deleting a draft or DEMO image is an operator action on the local store.</li>
              <li>On-chain data cannot be deleted; it is public.</li>
            </ul>
          </Section>
          <Section title="Contact">
            <p className="text-[12.5px] text-zinc-700">
              No data-protection contact is configured. The operator must supply one before this policy can be approved. Do not send secrets to any address you find outside this app.
            </p>
          </Section>
          <Section title="Version">
            <p className="font-mono text-[12px]">{siteConfig.legal.privacyVersion}</p>
            <p className="mt-1 text-[11.5px] text-zinc-500">Owner approval: pending.</p>
          </Section>
        </div>
      </div>
    </div>
  );
}
