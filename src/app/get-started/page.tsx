import type { Metadata } from 'next';
import Link from 'next/link';
import { Droplets, Fuel, Network, ShieldCheck } from 'lucide-react';
import { GIWA_SEPOLIA, QUOTE_ASSET } from '@/config/chain';
import { siteConfig } from '@/config/site';
import { WalletSetup } from '@/components/onboarding/wallet-setup';
import { GiwaLivePanel } from '@/components/onboarding/giwa-live-panel';
import { KeyValue, Notice, PageHeader, Section } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Get started' };

type Search = { next?: string };

export default async function GetStartedPage({ searchParams }: { searchParams: Promise<Search> }) {
  const query = await searchParams;
  const next = query.next && query.next.startsWith('/') ? query.next : '/launches';

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="New user"
        title="Get started and connect"
        description="A plain-language guide to the network, the wallet, the quote asset and gas — plus a link back to whatever you were trying to do."
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <Section title="1. The network" description={`${GIWA_SEPOLIA.name} · testnet`}>
            <div className="flex items-start gap-3">
              <Network aria-hidden className="mt-0.5 h-4 w-4 text-violet-700" />
              <div>
                <p className="text-[13px]">
                  {GIWA_SEPOLIA.name} is a testnet with chain ID <span className="font-mono">{GIWA_SEPOLIA.chainId}</span> (<span className="font-mono">{GIWA_SEPOLIA.chainIdHex}</span>). Tokens and balances here have no mainnet value.
                </p>
                <p className="mt-1 text-[11.5px] text-zinc-500">
                  RPC: <span className="font-mono">{GIWA_SEPOLIA.rpcUrl}</span> · Explorer:{' '}
                  <a className="underline underline-offset-2" href={GIWA_SEPOLIA.blockExplorerUrl} target="_blank" rel="noreferrer noopener">
                    {GIWA_SEPOLIA.blockExplorerUrl}
                  </a>
                </p>
                <div className="mt-3">
                  <GiwaLivePanel />
                </div>
              </div>
            </div>
          </Section>

          <Section title="2. Your wallet" description="EIP-6963 discovery with an EIP-1193 fallback">
            <WalletSetup />
            <p className="mt-3 text-[11.5px] leading-relaxed text-zinc-500">
              Accounts are requested only when you press connect. If the wallet is on another chain, the app asks to switch — it never switches silently and never rejects the task you came for. WalletConnect is not enabled: it needs an operator project ID.
            </p>
          </Section>

          <Section title="3. Quote asset and gas">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <Droplets aria-hidden className="mt-0.5 h-4 w-4 text-violet-700" />
                <p className="text-[12.5px]">
                  <strong>{QUOTE_ASSET.symbol}</strong> is the quote asset for the recommended graduation profile, with {QUOTE_ASSET.decimals} decimals. {QUOTE_ASSET.wrapping}
                </p>
              </div>
              <div className="flex items-start gap-2">
                <Fuel aria-hidden className="mt-0.5 h-4 w-4 text-violet-700" />
                <p className="text-[12.5px]">
                  Gas is paid in native ETH on GIWA Sepolia. Keep a small ETH balance for approvals and swaps; the app cannot sponsor gas in this build.
                </p>
              </div>
            </div>
            <div className="mt-3">
              <KeyValue
                rows={[
                  { label: 'Recommended graduation target', value: '6.5 WETH of net quote reserve on the curve' },
                  { label: 'Chain', value: `${GIWA_SEPOLIA.chainId}` },
                  { label: 'Testnet funding', value: <a className="text-violet-700 underline underline-offset-2" href={siteConfig.externalLinks.giwaFaucet} target="_blank" rel="noreferrer noopener">Verify the faucet on the Ammora/GIWA docs</a> },
                  { label: 'Mainnet', value: 'Not supported by this build' },
                ]}
              />
            </div>
          </Section>

          <Section title="4. Return to your task">
            <p className="text-[12.5px] text-zinc-600">Connection keeps your place. Continue to the page you came from:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Link href={next} className="btn btn--primary">
                Continue
              </Link>
              <Link href="/launches" className="btn btn--secondary">
                Explore launches
              </Link>
              <Link href="/create" className="btn btn--ghost">
                Create a token
              </Link>
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">Return target: <span className="font-mono">{next}</span></p>
          </Section>
        </div>

        <div className="space-y-4">
          <Notice tone="info" title="You can browse without a wallet">
            Discovery, token detail, charts, terms, privacy and help are all reachable without connecting. A wallet is only needed for an account-specific view or a write.
          </Notice>
          <Section title="Safety">
            <ul className="space-y-1.5 text-[12px] text-zinc-600">
              <li className="flex items-start gap-1.5">
                <ShieldCheck aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-700" />
                This app never asks for a seed phrase, private key or password.
              </li>
              <li className="flex items-start gap-1.5">
                <ShieldCheck aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-700" />
                Every write is reviewed in your wallet before signing.
              </li>
              <li className="flex items-start gap-1.5">
                <ShieldCheck aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-700" />
                A wrong network blocks writes instead of quietly switching.
              </li>
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
