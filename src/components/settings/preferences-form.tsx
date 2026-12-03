'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, RotateCcw, Save } from 'lucide-react';
import { tryParseAmount } from '@/lib/amounts';
import { Notice, Section } from '@/components/ui/kit';

type Prefs = { slippageBps: number; deadlineMinutes: number; defaultBuy: string };

const KEY = 'my-launchpad:preferences';
const DEFAULTS: Prefs = { slippageBps: 100, deadlineMinutes: 20, defaultBuy: '0.05' };

export function PreferencesForm() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [hydrated, setHydrated] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Prefs>;
        setPrefs({
          slippageBps: typeof parsed.slippageBps === 'number' ? parsed.slippageBps : DEFAULTS.slippageBps,
          deadlineMinutes: typeof parsed.deadlineMinutes === 'number' ? parsed.deadlineMinutes : DEFAULTS.deadlineMinutes,
          defaultBuy: typeof parsed.defaultBuy === 'string' ? parsed.defaultBuy : DEFAULTS.defaultBuy,
        });
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  const save = () => {
    if (prefs.slippageBps < 10 || prefs.slippageBps > 500) {
      setError('Slippage must be between 0.10% and 5.00%.');
      return;
    }
    if (prefs.deadlineMinutes < 1 || prefs.deadlineMinutes > 120) {
      setError('Deadline must be between 1 and 120 minutes.');
      return;
    }
    if (tryParseAmount(prefs.defaultBuy, 18) === null) {
      setError('Default buy must be a WETH amount with up to 18 decimals.');
      return;
    }
    setError(null);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(prefs));
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch {
      setError('This browser blocked local storage, so the preference was not saved.');
    }
  };

  const reset = () => {
    if (!window.confirm('Clear local data in this browser? This removes preferences, the watchlist and the DEMO role. It does not touch anything on-chain.')) return;
    try {
      window.localStorage.removeItem(KEY);
      window.localStorage.removeItem('my-launchpad:watchlist');
      window.localStorage.removeItem('my-launchpad:demo-scenario');
      window.localStorage.removeItem('my-launchpad:wallet-provider');
    } catch {
      // ignore
    }
    setPrefs(DEFAULTS);
    setResetDone(true);
  };

  return (
    <div className="space-y-4">
      <Section title="Interface" description="Owner-fixed in this build">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="field">
            <label className="label" htmlFor="language">
              Language
            </label>
            <select id="language" className="select" defaultValue="en" disabled>
              <option value="en">English</option>
            </select>
            <p className="hint">The website UI is English for the whole surface. Changing it is an owner build decision, not a local preference.</p>
          </div>
          <div className="field">
            <label className="label" htmlFor="theme">
              Theme
            </label>
            <select id="theme" className="select" defaultValue="light" disabled>
              <option value="light">Light</option>
            </select>
            <p className="hint">Light theme only. No dark palette is shipped, so no broken contrast is offered.</p>
          </div>
        </div>
      </Section>

      <Section title="Trading defaults" description="Stored in this browser only">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="field">
            <label className="label" htmlFor="slippage">
              Slippage limit (bps)
            </label>
            <input
              id="slippage"
              className="input font-mono"
              type="number"
              min={10}
              max={500}
              value={prefs.slippageBps === 0 ? '' : prefs.slippageBps}
              onChange={(event) => setPrefs((current) => ({ ...current, slippageBps: Number(event.target.value) }))}
            />
            <p className="hint">{(prefs.slippageBps / 100).toFixed(2)}% · allowed range 0.10%–5.00%</p>
          </div>
          <div className="field">
            <label className="label" htmlFor="deadline">
              Quote deadline (minutes)
            </label>
            <input
              id="deadline"
              className="input font-mono"
              type="number"
              min={1}
              max={120}
              value={prefs.deadlineMinutes === 0 ? '' : prefs.deadlineMinutes}
              onChange={(event) => setPrefs((current) => ({ ...current, deadlineMinutes: Number(event.target.value) }))}
            />
            <p className="hint">A stale review is invalidated after this window.</p>
          </div>
          <div className="field">
            <label className="label" htmlFor="default-buy">
              Default buy (WETH)
            </label>
            <input
              id="default-buy"
              className="input font-mono"
              value={prefs.defaultBuy}
              onChange={(event) => setPrefs((current) => ({ ...current, defaultBuy: event.target.value }))}
            />
            <p className="hint">Prefills the trade panel; it never signs anything.</p>
          </div>
        </div>
        {error && <p className="mt-2 text-[12px] text-red-700" role="alert">{error}</p>}
        <div className="mt-3 flex items-center gap-2">
          <button type="button" className="btn btn--primary" onClick={save} disabled={!hydrated}>
            {saved ? <Check aria-hidden className="h-4 w-4" /> : <Save aria-hidden className="h-4 w-4" />} {saved ? 'Saved' : 'Save preferences'}
          </button>
          <span className="text-[11.5px] text-zinc-500">Browser-local. Not shared, not synced, not on-chain.</span>
        </div>
      </Section>

      <Section title="Wallet & network">
        <p className="text-[12px] text-zinc-600">
          The wallet menu in the header handles connect, account change, network switch and disconnect. Network switching always targets GIWA Sepolia ({91342}) and returns you to the task you were on.
        </p>
        <div className="mt-2 flex gap-2">
          <Link href="/get-started" className="btn btn--secondary btn--sm">
            Wallet guide
          </Link>
          <Link href="/operator?tab=branding" className="btn btn--ghost btn--sm">
            Operator branding
          </Link>
        </div>
      </Section>

      <Section title="Local data">
        <p className="text-[12px] text-zinc-600">
          Preferences, the watchlist and the DEMO role live in this browser. Uploaded DEMO assets and drafts live in the app’s local store. Resetting here does not delete drafts or assets, and never touches an on-chain record.
        </p>
        <button type="button" className="btn btn--danger mt-2" onClick={reset}>
          <RotateCcw aria-hidden className="h-4 w-4" /> Reset local data
        </button>
        {resetDone && <p className="mt-2 text-[12px] text-green-700">Local data cleared. Reload to see the default DEMO role.</p>}
      </Section>

      <Notice tone="info" title="Three different scopes">
        <ul className="list-disc space-y-0.5 pl-4">
          <li><strong>Local preferences</strong> — this browser, editable here.</li>
          <li><strong>Public profile / metadata</strong> — needs an authenticated backend; not exposed in this build.</li>
          <li><strong>On-chain policy</strong> — immutable for a launch; changing it requires a new policy, never a settings toggle.</li>
        </ul>
      </Notice>
    </div>
  );
}
