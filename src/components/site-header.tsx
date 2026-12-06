'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  FlaskConical,
  Menu,
  Search,
  Star,
  Wallet,
  X,
} from 'lucide-react';
import { DEMO_SCENARIOS, PRIMARY_SCENARIO_IDS } from '@/lib/fixtures/scenarios';
import type { DemoScenarioId } from '@/lib/types';
import { useDemoScenario } from '@/components/providers/demo-scenario';
import { useWallet } from '@/components/providers/wallet';
import { shortenAddress } from '@/lib/amounts';
import { GIWA_SEPOLIA } from '@/config/chain';

const PRIMARY_NAV = [
  { href: '/', label: 'Discover' },
  { href: '/terminal', label: 'Terminal' },
  { href: '/creator', label: 'Creator' },
  { href: '/rewards', label: 'Rewards' },
  { href: '/portfolio', label: 'Portfolio' },
] as const;

const MORE_NAV = [
  { href: '/watchlist', label: 'Watchlist' },
  { href: '/revenue', label: 'Revenue & claims' },
  { href: '/vesting', label: 'Token releases' },
  { href: '/liquidity', label: 'Liquidity' },
  { href: '/earn', label: 'Earn' },
  { href: '/activity', label: 'Activity' },
  { href: '/settings', label: 'Settings' },
  { href: '/help', label: 'Help' },
] as const;

const MOBILE_NAV = [
  { href: '/', label: 'Discover' },
  { href: '/terminal', label: 'Terminal' },
  { href: '/create', label: 'Create' },
  { href: '/portfolio', label: 'Portfolio' },
] as const;

export function SiteHeader({ brandName }: { brandName: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const { scenarioId, scenario, setScenario } = useDemoScenario();
  const wallet = useWallet();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const mobilePanelRef = useRef<HTMLDivElement | null>(null);
  const walletPanelRef = useRef<HTMLDivElement | null>(null);
  const walletButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
    setWalletOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMobileOpen(false);
      setMoreOpen(false);
      setSearchOpen(false);
      if (walletOpen) {
        setWalletOpen(false);
        walletButtonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [walletOpen]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/launches?q=${encodeURIComponent(trimmed)}` : '/launches');
    setMobileOpen(false);
    setSearchOpen(false);
  };

  const isOperatorRole = scenarioId === 'operator';

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-7xl items-center gap-2 px-3 py-2.5 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label={`${brandName} home`}>
          <span
            aria-hidden
            className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white"
            style={{ background: 'linear-gradient(140deg,#7c3aed,#4c1d95)' }}
          >
            M
          </span>
          <span className="hidden text-[15px] font-semibold tracking-tight sm:block">{brandName}</span>
        </Link>

        <div className="hidden sm:flex items-center gap-1.5">
          <span className="badge badge--demo" title="DEMO fixtures only. No live deployment, no real funds.">
            DEMO MODE
          </span>
          <Link
            href="/get-started"
            className={`hidden lg:inline-flex badge ${
              wallet.status === 'connected' ? 'badge--ok' : wallet.status === 'wrong-network' ? 'badge--warn' : 'badge--neutral'
            }`}
            title="Live GIWA Sepolia (91342) RPC & wallet status — separate from DEMO data"
          >
            {wallet.status === 'connected'
              ? 'GIWA 91342 · Wallet'
              : wallet.status === 'wrong-network'
                ? 'Wrong network'
                : 'GIWA 91342 RPC'}
          </Link>
        </div>

        <nav aria-label="Primary" className="ml-2 hidden items-center gap-0.5 xl:flex">
          {PRIMARY_NAV.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link" aria-current={pathname === item.href ? 'page' : undefined}>
              {item.label}
            </Link>
          ))}
          <Link href="/create" className="nav-link" aria-current={pathname === '/create' ? 'page' : undefined}>
            Create
          </Link>
          <div className="relative">
            <button type="button" className="nav-link" aria-expanded={moreOpen} aria-haspopup="true" onClick={() => setMoreOpen((open) => !open)}>
              More <ChevronDown aria-hidden className="h-3.5 w-3.5" />
            </button>
            {moreOpen && (
              <div className="absolute right-0 top-10 w-52 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-lg">
                {MORE_NAV.map((item) => (
                  <Link key={item.href} href={item.href} className="block rounded-lg px-2.5 py-2 text-sm hover:bg-zinc-50">
                    {item.label}
                  </Link>
                ))}
                {isOperatorRole && (
                  <Link href="/operator" className="block rounded-lg px-2.5 py-2 text-sm font-medium text-violet-700 hover:bg-violet-50">
                    Operator (DEMO role)
                  </Link>
                )}
              </div>
            )}
          </div>
        </nav>

        <div className="relative ml-auto hidden md:block">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            aria-expanded={searchOpen}
            aria-controls="global-search-panel"
            aria-label="Search tokens"
            onClick={() => setSearchOpen((open) => !open)}
          >
            <Search aria-hidden className="h-4 w-4" />
          </button>
          {searchOpen && (
            <form
              id="global-search-panel"
              onSubmit={submitSearch}
              role="search"
              className="absolute right-0 top-10 z-50 w-[320px] max-w-[calc(100vw-1.5rem)] rounded-xl border border-zinc-200 bg-white p-2 shadow-xl"
            >
              <label htmlFor="global-search" className="sr-only">
                Search tokens by name, symbol or address
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="global-search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Name, symbol or 0x…"
                  className="input h-9 text-[13px]"
                  autoComplete="off"
                  autoFocus
                />
                <button type="submit" className="btn btn--secondary btn--sm shrink-0">
                  Go
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <label htmlFor="scenario-select" className="hidden whitespace-nowrap text-[11px] font-medium text-zinc-500 lg:block">
            DEMO role
          </label>
          <select
            id="scenario-select"
            className="select h-9 shrink-0 text-[12.5px]"
            style={{ width: 128 }}
            value={scenarioId}
            onChange={(event) => setScenario(event.target.value as DemoScenarioId)}
            title={scenario.description}
          >
            <optgroup label="Roles">
              {PRIMARY_SCENARIO_IDS.map((id) => {
                const entry = DEMO_SCENARIOS.find((candidate) => candidate.id === id)!;
                return (
                  <option key={id} value={id}>
                    {entry.label}
                  </option>
                );
              })}
            </optgroup>
            <optgroup label="State scenarios">
              {DEMO_SCENARIOS.filter((entry) => !PRIMARY_SCENARIO_IDS.includes(entry.id)).map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </optgroup>
          </select>

          <div className="hidden sm:flex">
            <Link href="/watchlist" className="btn btn--ghost btn--sm" aria-label="Watchlist">
              <Star aria-hidden className="h-4 w-4" />
            </Link>
          </div>

          <div className="relative">
            <button
              ref={walletButtonRef}
              type="button"
              className="btn btn--primary btn--sm"
              aria-expanded={walletOpen}
              aria-haspopup="dialog"
              onClick={() => setWalletOpen((open) => !open)}
            >
              <Wallet aria-hidden className="h-3.5 w-3.5" />
              {wallet.address ? (
                <span className="font-mono text-[12px]">{shortenAddress(wallet.address, 4, 3)}</span>
              ) : wallet.status === 'connecting' ? (
                'Connecting…'
              ) : (
                'Connect wallet'
              )}
            </button>

            {walletOpen && (
              <div
                ref={walletPanelRef}
                role="dialog"
                aria-label="Wallet"
                className="absolute right-0 top-11 z-50 w-[300px] rounded-xl border border-zinc-200 bg-white p-3 shadow-xl"
              >
                {!wallet.address ? (
                  <div className="space-y-2">
                    <p className="text-[13px] font-medium">Connect a browser wallet</p>
                    <p className="text-[11.5px] text-zinc-500">
                      Accounts are requested only now, after your click. {GIWA_SEPOLIA.name} ({GIWA_SEPOLIA.chainId}) is a testnet.
                    </p>
                    {wallet.providers.length === 0 && (
                      <p className="rounded-lg bg-zinc-50 p-2 text-[11.5px] text-zinc-600">
                        No EIP-6963 wallet announced itself yet. You can keep using DEMO scenarios without a wallet.
                      </p>
                    )}
                    <button type="button" className="btn btn--primary btn--sm btn--block" onClick={() => void wallet.connect()}>
                      {wallet.providers.length > 0 ? `Connect ${wallet.providers[0]!.name}` : 'Connect browser wallet'}
                    </button>
                    {wallet.providers.length > 1 &&
                      wallet.providers.slice(1).map((provider) => (
                        <button key={provider.rdns} type="button" className="btn btn--secondary btn--sm btn--block" onClick={() => void wallet.connect(provider.rdns)}>
                          {provider.name}
                        </button>
                      ))}
                    <Link href="/get-started" className="block pt-1 text-center text-[12px] text-violet-700 underline underline-offset-2">
                      Wallet and network guide
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-wide text-zinc-500">{wallet.providerName ?? 'Wallet'}</span>
                      <span className={`badge ${wallet.status === 'connected' ? 'badge--ok' : 'badge--warn'}`}>
                        {wallet.status === 'connected' ? 'GIWA Sepolia' : 'Wrong network'}
                      </span>
                    </div>
                    <p className="break-all font-mono text-[12px] text-zinc-700">{wallet.address}</p>
                    {wallet.status === 'wrong-network' && (
                      <button type="button" className="btn btn--secondary btn--sm btn--block" onClick={() => void wallet.switchNetwork()}>
                        Switch to {GIWA_SEPOLIA.name}
                      </button>
                    )}
                    <Link href={`/profile/91342/${wallet.address}`} className="block rounded-lg px-2 py-1.5 text-[13px] hover:bg-zinc-50">
                      Public profile
                    </Link>
                    <Link href="/activity" className="block rounded-lg px-2 py-1.5 text-[13px] hover:bg-zinc-50">
                      Activity
                    </Link>
                    <Link href="/settings" className="block rounded-lg px-2 py-1.5 text-[13px] hover:bg-zinc-50">
                      Settings
                    </Link>
                    <button type="button" className="block w-full rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-zinc-50" onClick={() => void wallet.switchNetwork()}>
                      Network · {wallet.chainId ?? 'unknown'}
                    </button>
                    <button type="button" className="block w-full rounded-lg px-2 py-1.5 text-left text-[13px] text-red-700 hover:bg-red-50" onClick={wallet.disconnect}>
                      Disconnect
                    </button>
                  </div>
                )}
                {wallet.error && (
                  <p className="mt-2 rounded-lg bg-red-50 p-2 text-[11.5px] text-red-800" role="alert">
                    {wallet.error}
                  </p>
                )}
                <p className="mt-2 border-t border-zinc-100 pt-2 text-[10.5px] leading-snug text-zinc-500">
                  The DEMO role selector is separate from this wallet. Selecting a role never connects or signs.
                </p>
              </div>
            )}
          </div>

          <div className="xl:hidden">
            <button type="button" className="btn btn--ghost btn--sm" aria-expanded={mobileOpen} aria-controls="mobile-nav" aria-label="Open navigation" onClick={() => setMobileOpen((open) => !open)}>
              {mobileOpen ? <X aria-hidden className="h-4 w-4" /> : <Menu aria-hidden className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      <nav aria-label="Mobile" className="flex items-center gap-1 overflow-x-auto border-t border-zinc-100 px-2 py-1.5 xl:hidden">
        {MOBILE_NAV.map((item) => (
          <Link key={item.href} href={item.href} className="nav-link shrink-0 text-[13px]" aria-current={pathname === item.href ? 'page' : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>

      {mobileOpen && (
        <div id="mobile-nav" ref={mobilePanelRef} className="border-t border-zinc-200 bg-white px-4 py-3 xl:hidden">
          <form onSubmit={submitSearch} role="search" className="mb-3 md:hidden">
            <label htmlFor="global-search-mobile" className="label mb-1 block">
              Search tokens
            </label>
            <div className="flex gap-2">
              <input
                id="global-search-mobile"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="input"
                placeholder="Name, symbol or 0x address"
                autoComplete="off"
              />
              <button type="submit" className="btn btn--secondary">
                Go
              </button>
            </div>
          </form>
          <div className="grid grid-cols-2 gap-1">
            {[...PRIMARY_NAV, { href: '/create', label: 'Create' }, ...MORE_NAV, ...(isOperatorRole ? [{ href: '/operator', label: 'Operator (DEMO)' }] : [])].map((item) => (
              <Link key={item.href} href={item.href} className="rounded-lg px-2 py-2 text-sm hover:bg-zinc-50" onClick={() => setMobileOpen(false)}>
                {item.label}
              </Link>
            ))}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-[11px] text-zinc-500">
            <FlaskConical aria-hidden className="mt-0.5 h-3 w-3 shrink-0" />
            <span>
              <strong>DEMO MODE:</strong> {scenario.label} ({scenario.description}) ·{' '}
              <Link href="/get-started" className="text-violet-700 underline underline-offset-2" onClick={() => setMobileOpen(false)}>
                GIWA Sepolia (91342) RPC &amp; Wallet
              </Link>
            </span>
          </p>
        </div>
      )}
    </header>
  );
}
