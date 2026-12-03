'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { AlertTriangle, Wallet } from 'lucide-react';
import { GIWA_SEPOLIA } from '@/config/chain';
import { useDemoScenario } from '@/components/providers/demo-scenario';
import { useWallet } from '@/components/providers/wallet';

export function ConnectButton({ label = 'Connect wallet' }: { label?: string }) {
  const wallet = useWallet();
  return (
    <button type="button" className="btn btn--primary" onClick={() => void wallet.connect()}>
      <Wallet aria-hidden className="h-4 w-4" />
      {wallet.status === 'connecting' ? 'Connecting…' : label}
    </button>
  );
}

export function NetworkBanner() {
  const wallet = useWallet();
  if (!wallet.address || wallet.status !== 'wrong-network') return null;
  return (
    <div className="state-card state-card--warn" role="status">
      <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="flex-1">
        <p className="font-medium">Wrong network</p>
        <p className="text-[12.5px]">
          The wallet is on chain {wallet.chainId ?? 'unknown'}. This app reads and writes {GIWA_SEPOLIA.name} ({GIWA_SEPOLIA.chainId}). Reads below may be unavailable until you switch.
        </p>
      </div>
      <button type="button" className="btn btn--secondary btn--sm" onClick={() => void wallet.switchNetwork()}>
        Switch network
      </button>
    </div>
  );
}

/**
 * Account-required boundary.
 *
 * DEMO roles are virtual: they populate the view but are never presented as a
 * connected wallet. With no wallet and no role, the page shows the disconnected
 * state and the way back to the task instead of private data.
 */
export function AccountGate({
  children,
  title,
  description,
  allowScenario = true,
}: {
  children: ReactNode;
  title: string;
  description: string;
  allowScenario?: boolean;
}) {
  const { scenario, hydrated } = useDemoScenario();
  const wallet = useWallet();
  const demoRole = allowScenario && scenario.roles.length > 0;

  if (wallet.address) {
    return (
      <div className="space-y-4">
        <NetworkBanner />
        <div className="state-card state-card--info">
          <Wallet aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <p className="text-[12.5px]">
            Wallet connected: <span className="font-mono">{wallet.address.slice(0, 6)}…{wallet.address.slice(-4)}</span>. Live account reads are not wired in this
            build, so the figures below are still DEMO fixtures, not your wallet’s balances.
          </p>
        </div>
        {children}
      </div>
    );
  }

  if (demoRole) {
    return (
      <div className="space-y-4">
        <div className="state-card state-card--info">
          <Wallet aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">
              DEMO role: {scenario.label} <span className="font-normal text-zinc-500">· not a connected wallet</span>
            </p>
            <p className="text-[12.5px]">
              Showing fictional data for {scenario.address.slice(0, 6)}…{scenario.address.slice(-4)}. Nothing here is signed, spent or on-chain.
            </p>
          </div>
        </div>
        {children}
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="mx-auto max-w-lg text-center">
        <Wallet aria-hidden className="mx-auto h-7 w-7 text-violet-700" />
        <h2 className="mt-3 text-[17px] font-semibold">{title}</h2>
        <p className="mt-1.5 text-[13px] text-zinc-600">{description}</p>
        {!hydrated ? (
          <div className="skeleton mx-auto mt-4 h-9 w-40" />
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <ConnectButton />
            <Link href="/get-started" className="btn btn--secondary">
              Network &amp; wallet guide
            </Link>
          </div>
        )}
        <p className="mt-3 text-[11.5px] text-zinc-500">
          In a hurry? Switch the DEMO role selector to Holder, Creator, Recipient or Operator to see this page populated with fictional data.
        </p>
      </div>
    </div>
  );
}
