import Link from 'next/link';
import { siteConfig } from '@/config/site';
import { GIWA_SEPOLIA } from '@/config/chain';

export function SiteFooter({ brandName }: { brandName: string }) {
  return (
    <footer className="mt-12 border-t border-zinc-200 bg-white">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="text-sm font-semibold">{brandName}</p>
          <p className="mt-2 max-w-md text-[12.5px] leading-relaxed text-zinc-600">{siteConfig.tagline}</p>
          <p className="mt-3 text-[11.5px] text-zinc-500">
            {GIWA_SEPOLIA.name} · chain {GIWA_SEPOLIA.chainId} · Ammora SDK 0.3.9 · testnet profile
          </p>
        </div>
        <div>
          <p className="section-title">Product</p>
          <ul className="mt-2 space-y-1.5 text-[12.5px] text-zinc-600">
            <li><Link className="hover:underline" href="/launches">Explore launches</Link></li>
            <li><Link className="hover:underline" href="/terminal">Launch terminal</Link></li>
            <li><Link className="hover:underline" href="/rewards">Points &amp; rewards</Link></li>
            <li><Link className="hover:underline" href="/operator">Operator workspace</Link></li>
          </ul>
        </div>
        <div>
          <p className="section-title">Help &amp; policies</p>
          <ul className="mt-2 space-y-1.5 text-[12.5px] text-zinc-600">
            <li><Link className="hover:underline" href="/help">Help</Link></li>
            <li><Link className="hover:underline" href="/help#fees">Fee explanation</Link></li>
            <li><Link className="hover:underline" href="/terms">Terms</Link></li>
            <li><Link className="hover:underline" href="/privacy">Privacy</Link></li>
            <li>
              {siteConfig.support.configured && siteConfig.support.url ? (
                <a className="hover:underline" href={siteConfig.support.url}>Support</a>
              ) : (
                <span className="text-zinc-500">Support channel not configured</span>
              )}
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-zinc-100">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-4 text-[11px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            DEMO build. Every token, balance and receipt here is fictional. No funds move, no mainnet release is implied.
          </p>
          <p>
            Terms {siteConfig.legal.termsVersion} · Privacy {siteConfig.legal.privacyVersion} · owner approval pending
          </p>
        </div>
      </div>
    </footer>
  );
}
