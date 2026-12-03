'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Loader2, Save, ShieldAlert, XCircle } from 'lucide-react';
import { AMMORA_DEPLOYMENT, CHAIN_ID, GIWA_SEPOLIA } from '@/config/chain';
import { BLOCKED_CONFIGS, GRADUATION_PROFILE, POLICY_INPUTS_REQUIRED, TEST_PROFILE_PRESETS } from '@/config/graduation';
import { formatBps, formatWeth, tryParseAmount } from '@/lib/amounts';
import { phaseFromStatus, validateCurveBudget } from '@/lib/graduation';
import { DEMO_ACTIVITY } from '@/lib/fixtures/account';
import { DEMO_TOKENS } from '@/lib/fixtures/tokens';
import { COMMAND_MODULES, COMMAND_TOTAL } from '@/data/commands';
import { Badge, KeyValue, Notice, Section, Stat } from '@/components/ui/kit';

type Tab = 'overview' | 'launches' | 'configs' | 'capabilities' | 'health' | 'reconciliation' | 'branding' | 'reports' | 'deployment';

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'launches', label: 'Launches' },
  { id: 'configs', label: 'Configs / fees' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'health', label: 'Data health' },
  { id: 'reconciliation', label: 'Reconciliation' },
  { id: 'branding', label: 'Branding & storage' },
  { id: 'reports', label: 'Reports' },
  { id: 'deployment', label: 'Deployment' },
];

type DeployStatus = {
  mode: string;
  target: { provider: string; project: string };
  storage: { provider: string; directory: string; writable: boolean; durable: boolean; note: string };
  checks: { id: string; label: string; status: 'ready' | 'missing' | 'blocked'; detail: string }[];
  canDeploy: boolean;
  blockers: string[];
  reason: string;
  costs: string;
  rollback: string;
};

const BUDGET_PRESET_OK = {
  totalSupply: '1000000000',
  curveBaseSold: '700000000',
  migrationBase: '100000000',
  lockedBase: '200000000',
  grossMigrationQuote: '5',
  postFeeQuote: '5.5',
  migrationBaseReserve: '300000000',
  capacity: '6.6',
  threshold: '6.5',
};

const BUDGET_PRESET_FAIL = { ...BUDGET_PRESET_OK, migrationBaseReserve: '0', lockedBase: '450000000' };

export function OperatorWorkspace({ initialTab }: { initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [status, setStatus] = useState<DeployStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);

  const loadStatus = useCallback(async () => {
    setLoadingStatus(true);
    setStatusError(null);
    try {
      const response = await fetch('/api/deploy/status', { cache: 'no-store' });
      if (!response.ok) throw new Error(`Readiness request failed (${response.status}).`);
      setStatus((await response.json()) as DeployStatus);
    } catch (error) {
      setStatusError(error instanceof Error ? error.message : 'Readiness request failed.');
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 border-b border-zinc-200 pb-1.5" role="tablist" aria-label="Operator sections">
        {TABS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            className={`chip ${tab === entry.id ? 'chip--active' : ''}`}
            onClick={() => {
              setTab(entry.id);
              const url = new URL(window.location.href);
              url.searchParams.set('tab', entry.id);
              window.history.replaceState(null, '', url.toString());
            }}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <Overview status={status} loading={loadingStatus} error={statusError} reload={loadStatus} />}
      {tab === 'launches' && <Launches />}
      {tab === 'configs' && <Configs />}
      {tab === 'capabilities' && <Capabilities />}
      {tab === 'health' && <DataHealth status={status} loading={loadingStatus} error={statusError} reload={loadStatus} />}
      {tab === 'reconciliation' && <Reconciliation />}
      {tab === 'branding' && <Branding />}
      {tab === 'reports' && <Reports />}
      {tab === 'deployment' && <Deployment status={status} loading={loadingStatus} error={statusError} reload={loadStatus} />}
    </div>
  );
}

function Overview({ status, loading, error, reload }: { status: DeployStatus | null; loading: boolean; error: string | null; reload: () => void }) {
  const ready = status?.checks.filter((check) => check.status === 'ready').length ?? 0;
  const total = status?.checks.length ?? 0;
  return (
    <div className="space-y-4">
      <div className="card grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
        <Stat label="Mode" value={status?.mode ?? 'demo'} sub="DEMO preview by default" mono={false} />
        <Stat label="Readiness" value={`${ready} / ${total}`} sub="checks passing" />
        <Stat label="Launches (DEMO)" value={String(DEMO_TOKENS.length)} sub="fixtures" />
        <Stat label="Commands" value={String(COMMAND_TOTAL)} sub={`${COMMAND_MODULES.length} modules`} />
      </div>

      <Section title="Readiness" description="Fetched from /api/deploy/status — server-evaluated, secret-free" actions={<button type="button" className="btn btn--secondary btn--sm" onClick={reload}>Re-check</button>}>
        {loading && (
          <p className="flex items-center gap-2 text-[12.5px] text-zinc-500">
            <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> Checking readiness…
          </p>
        )}
        {error && <Notice tone="error" title="Readiness unavailable">{error}</Notice>}
        {status && (
          <ul className="space-y-2">
            {status.checks.map((check) => (
              <li key={check.id} className="flex items-start gap-2 text-[12.5px]">
                {check.status === 'ready' ? (
                  <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                ) : check.status === 'missing' ? (
                  <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                ) : (
                  <XCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                )}
                <span>
                  <span className="font-medium">{check.label}</span> — {check.detail}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Notice tone="warn" title="DEMO preview cannot deploy">
        This workspace renders operator screens, but DEMO preview cannot invoke a deployment. Real provider work requires an authenticated owner and server-side role checks; a role selector in the browser grants nothing.
      </Notice>
    </div>
  );
}

function Launches() {
  return (
    <Section title="Launches" description="Reviewed DEMO feed with phase and target honesty" padded={false}>
      <div className="scroll-x">
        <table className="data-table" style={{ minWidth: 800 }}>
          <caption className="sr-only">All DEMO launches</caption>
          <thead>
            <tr>
              <th scope="col">Token</th>
              <th scope="col">Curve status</th>
              <th scope="col">Phase</th>
              <th scope="col">Target</th>
              <th scope="col">Quote reserve</th>
              <th scope="col" className="text-right">Open</th>
            </tr>
          </thead>
          <tbody>
            {DEMO_TOKENS.map((token) => (
              <tr key={token.token}>
                <td className="text-[12.5px] font-medium">{token.symbol}</td>
                <td className="num">{token.curveState.status}</td>
                <td>
                  <Badge tone={phaseFromStatus(token.curveState.status) === 'graduated' ? 'ok' : phaseFromStatus(token.curveState.status) === 'migration-ready' ? 'warn' : 'neutral'}>
                    {phaseFromStatus(token.curveState.status)}
                  </Badge>
                </td>
                <td className="num text-[11.5px]">
                  {token.curveState.migrationQuoteThreshold === GRADUATION_PROFILE.migrationQuoteThresholdRaw ? 'Standard 6.5 WETH' : formatWeth(token.curveState.migrationQuoteThreshold)}
                </td>
                <td className="num">{formatWeth(token.curveState.quoteReserve)}</td>
                <td className="text-right">
                  <Link href={`/launch/${CHAIN_ID}/${token.token}`} className="text-[12px] text-violet-700 hover:underline">
                    Detail
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-zinc-200 px-3 py-2 text-[11px] text-zinc-500">
        A launch with its own target is never relabelled as the Standard profile. Status 2 is “ready to migrate”, not graduated.
      </p>
    </Section>
  );
}

function Configs() {
  const [values, setValues] = useState(BUDGET_PRESET_OK);
  const parsed = useMemo(() => {
    const decimals = 18;
    return {
      totalSupplyRaw: tryParseAmount(values.totalSupply, decimals),
      worstCaseCurveBaseSoldRaw: tryParseAmount(values.curveBaseSold, decimals),
      grossMigrationBaseRequiredRaw: tryParseAmount(values.migrationBase, decimals),
      lockedBaseTotalRaw: tryParseAmount(values.lockedBase, decimals),
      grossMigrationQuoteRequiredRaw: tryParseAmount(values.grossMigrationQuote, decimals),
      postFeeMigrationQuoteRaw: tryParseAmount(values.postFeeQuote, decimals),
      migrationBaseReserveRaw: tryParseAmount(values.migrationBaseReserve, decimals),
      fullCurveQuoteCapacityRaw: tryParseAmount(values.capacity, decimals),
      migrationQuoteThresholdRaw: tryParseAmount(values.threshold, decimals),
    };
  }, [values]);

  const check = useMemo(() => {
    const entries = Object.entries(parsed);
    if (entries.some(([, value]) => value === null)) return null;
    return validateCurveBudget({
      totalSupplyRaw: parsed.totalSupplyRaw!,
      worstCaseCurveBaseSoldRaw: parsed.worstCaseCurveBaseSoldRaw!,
      grossMigrationBaseRequiredRaw: parsed.grossMigrationBaseRequiredRaw!,
      lockedBaseTotalRaw: parsed.lockedBaseTotalRaw!,
      grossMigrationQuoteRequiredRaw: parsed.grossMigrationQuoteRequiredRaw!,
      postFeeMigrationQuoteRaw: parsed.postFeeMigrationQuoteRaw!,
      migrationBaseReserveRaw: parsed.migrationBaseReserveRaw!,
      fullCurveQuoteCapacityRaw: parsed.fullCurveQuoteCapacityRaw!,
      migrationQuoteThresholdRaw: parsed.migrationQuoteThresholdRaw!,
    });
  }, [parsed]);

  const fields: { key: keyof typeof BUDGET_PRESET_OK; label: string }[] = [
    { key: 'totalSupply', label: 'Total supply' },
    { key: 'curveBaseSold', label: 'Worst-case curve base sold' },
    { key: 'migrationBase', label: 'Gross migration base required' },
    { key: 'lockedBase', label: 'Locked base total' },
    { key: 'grossMigrationQuote', label: 'Gross migration quote required' },
    { key: 'postFeeQuote', label: 'Post-fee migration quote' },
    { key: 'migrationBaseReserve', label: 'Base reserve at migration' },
    { key: 'capacity', label: 'Full-curve quote capacity' },
    { key: 'threshold', label: 'Target threshold' },
  ];

  return (
    <div className="space-y-4">
      <Section title="Default graduation profile" description="Recommended target — not a registered Config">
        <KeyValue
          rows={[
            { label: 'Profile', value: GRADUATION_PROFILE.label },
            { label: 'Raw threshold', value: <span className="font-mono">{GRADUATION_PROFILE.migrationQuoteThresholdRaw.toString()}</span> },
            { label: 'Metric', value: GRADUATION_PROFILE.metric, mono: false },
            { label: 'Registered Config ID', value: String(GRADUATION_PROFILE.registeredConfigId) },
            { label: 'Registry', value: <span className="font-mono">{AMMORA_DEPLOYMENT.registry}</span> },
          ]}
        />
        <p className="mt-2 text-[11.5px] text-zinc-600">{GRADUATION_PROFILE.approvalScope}</p>
        <p className="mt-1 text-[11.5px] text-zinc-600">{GRADUATION_PROFILE.metricExplainer}</p>
      </Section>

      <Section title="Quarantined Config" description="Blocked even when the Registry reports it enabled">
        <div className="rounded-lg border border-red-200 bg-red-50/60 p-3 text-[12px]">
          <p className="flex items-center gap-1.5 font-semibold text-red-800">
            <ShieldAlert aria-hidden className="h-4 w-4" /> Config #{BLOCKED_CONFIGS[0]!.configId} · {BLOCKED_CONFIGS[0]!.status}
          </p>
          <KeyValue
            rows={[
              { label: 'Chain', value: String(BLOCKED_CONFIGS[0]!.chainId) },
              { label: 'Registry', value: <span className="break-all font-mono">{BLOCKED_CONFIGS[0]!.registry}</span> },
              { label: 'configHash', value: <span className="break-all font-mono">{BLOCKED_CONFIGS[0]!.configHash}</span> },
              { label: 'Evidence block', value: <span className="font-mono">{BLOCKED_CONFIGS[0]!.evidenceBlock}</span> },
              { label: 'Evidence curve', value: <span className="break-all font-mono">{BLOCKED_CONFIGS[0]!.evidenceCurve}</span> },
            ]}
          />
          <p className="mt-1 text-red-800">{BLOCKED_CONFIGS[0]!.reason}</p>
          <p className="mt-1 text-[11px] text-red-700">Do not silently switch to #10. #4/#5 are not quick-graduation defaults.</p>
        </div>
      </Section>

      <Section
        title="Curve & migration budget check"
        description="Bigint invariants over an illustrative DEMO plan — not an approved policy"
        actions={
          <div className="flex gap-1">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setValues(BUDGET_PRESET_OK)}>
              Load passing example
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setValues(BUDGET_PRESET_FAIL)}>
              Load failing example
            </button>
          </div>
        }
      >
        <div className="grid gap-2 sm:grid-cols-3">
          {fields.map((field) => (
            <div className="field" key={field.key}>
              <label className="label" htmlFor={`budget-${field.key}`}>
                {field.label}
              </label>
              <input
                id={`budget-${field.key}`}
                className="input font-mono text-[12.5px]"
                value={values[field.key]}
                onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
              />
            </div>
          ))}
        </div>
        {check ? (
          check.ok ? (
            <div className="mt-3 state-card state-card--ok">
              <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="text-[12px]">
                All three invariants hold for this plan, and the curve can collect the {formatWeth(GRADUATION_PROFILE.migrationQuoteThresholdRaw)} target ({formatBps(
                  Number(((parsed.fullCurveQuoteCapacityRaw ?? 0n) * 10000n) / GRADUATION_PROFILE.migrationQuoteThresholdRaw),
                )} capacity). Structural validity is still not an approved Config.
              </p>
            </div>
          ) : (
            <ul className="mt-3 space-y-1.5">
              {check.violations.map((violation) => (
                <li key={violation.code} className="state-card state-card--error text-[12px]">
                  <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>{violation.code}</strong> — {violation.message}
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : (
          <p className="mt-3 text-[12px] text-red-700">Every field must be a positive decimal amount (up to 18 decimals).</p>
        )}
        <p className="mt-2 text-[11px] text-zinc-500">Like this example but don’t confuse it with approval: the real plan needs the owner’s supply, curve, fee and destination choices.</p>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Owner inputs still required">
          <ul className="list-disc space-y-1 pl-4 text-[12px] text-zinc-600">
            {POLICY_INPUTS_REQUIRED.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-2 text-[11.5px] text-zinc-500">A missing owner choice is requested in plain language, never invented.</p>
        </Section>
        <Section title="Test profiles (hidden from creators)">
          <ul className="space-y-2 text-[12px]">
            {TEST_PROFILE_PRESETS.map((preset) => (
              <li key={preset.id} className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 px-2.5 py-1.5">
                <span>
                  {preset.label}
                  <span className="ml-1 font-mono text-[10.5px] text-zinc-500">{preset.raw.toString()}</span>
                </span>
                <Badge tone="warn">test only</Badge>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[11.5px] text-zinc-500">Tiny quick presets never appear in the recommended path, and a valid standard check must fail for them rather than rename them Standard.</p>
        </Section>
      </div>
    </div>
  );
}

function Capabilities() {
  return (
    <div className="space-y-4">
      <Section title="Source inventory" description={`${COMMAND_TOTAL} commands across ${COMMAND_MODULES.length} modules`}>
        <div className="grid gap-2 sm:grid-cols-3">
          {COMMAND_MODULES.map((module) => (
            <div key={module.group} className="rounded-lg border border-zinc-200 p-2.5 text-[12px]">
              <div className="flex justify-between">
                <span className="font-medium">{module.group}</span>
                <span className="num text-zinc-500">{module.commands.length}</span>
              </div>
              <p className="mt-0.5 truncate text-[10.5px] text-zinc-500">{module.title}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11.5px] text-zinc-500">
          Presence in the inventory is not a capability. Live writes need a verified deployment, the right role and a signature. Explore and dry-run each command in the{' '}
          <Link href="/terminal#commands" className="text-violet-700 underline underline-offset-2">
            terminal
          </Link>
          .
        </p>
      </Section>
      <Notice tone="warn" title="Capability checks that are NOT satisfied">
        No deployment attestation, no Registry capability read and no role qualification has been performed in this build. “Address is not zero” is not a capability proof.
      </Notice>
    </div>
  );
}

function DataHealth({ status, loading, error, reload }: { status: DeployStatus | null; loading: boolean; error: string | null; reload: () => void }) {
  return (
    <div className="space-y-4">
      <Section title="Storage & persistence" actions={<button type="button" className="btn btn--secondary btn--sm" onClick={reload}>Re-check</button>}>
        {loading && <p className="text-[12.5px] text-zinc-500">Checking…</p>}
        {error && <Notice tone="error" title="Unavailable">{error}</Notice>}
        {status && (
          <KeyValue
            rows={[
              { label: 'Provider', value: status.storage.provider },
              { label: 'Writable', value: status.storage.writable ? 'Yes' : 'No' },
              { label: 'Durable', value: status.storage.durable ? 'Yes (project local)' : 'No (ephemeral temp)' },
              { label: 'Directory', value: <span className="break-all font-mono text-[11px]">{status.storage.directory}</span> },
              { label: 'Note', value: status.storage.note, mono: false },
            ]}
          />
        )}
      </Section>
      <Section title="Indexer">
        <p className="text-[12.5px] text-zinc-600">
          No external indexer worker is configured. DEMO charts and trade tables are deterministic fixtures; live history would come from an indexed service with freshness and coverage labels.
        </p>
      </Section>
      <Notice tone="info" title="Missing is not zero">
        When a read fails, the UI shows “Unavailable” and a retry. It never substitutes a mock value for a failed live read.
      </Notice>
    </div>
  );
}

function Reconciliation() {
  const pending = DEMO_ACTIVITY.filter((entry) => entry.status === 'pending' || entry.status === 'unknown');
  return (
    <Section title="Reconciliation" description="Pending and unknown outcomes, with their original hashes" padded={false}>
      <div className="scroll-x">
        <table className="data-table" style={{ minWidth: 720 }}>
          <caption className="sr-only">Items awaiting reconciliation</caption>
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Status</th>
              <th scope="col">Hash</th>
              <th scope="col" className="text-right">Open</th>
            </tr>
          </thead>
          <tbody>
            {pending.map((entry) => (
              <tr key={entry.id}>
                <td className="text-[12.5px]">{entry.summary}</td>
                <td>
                  <Badge tone={entry.status === 'pending' ? 'warn' : 'danger'}>{entry.status}</Badge>
                </td>
                <td className="truncate-address">{entry.txHash ? `${entry.txHash.slice(0, 12)}…` : 'none'}</td>
                <td className="text-right">
                  {entry.txHash ? (
                    <Link href={`/transactions/${CHAIN_ID}/${entry.txHash}`} className="text-[12px] text-violet-700 hover:underline">
                      Receipt
                    </Link>
                  ) : (
                    <span className="text-[11.5px] text-zinc-500">Journal only</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-zinc-200 px-3 py-2 text-[11px] text-zinc-500">
        Reconciliation reads receipts. It never re-broadcasts, never infers a transfer from an unknown outcome, and never asks for a donation of tokens to cover a shortfall.
      </p>
    </Section>
  );
}

function Branding() {
  const [brand, setBrand] = useState({ name: 'My Launchpad', tagline: '', description: '' });
  const [token, setToken] = useState('');
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch('/api/settings', { cache: 'no-store' });
        if (!response.ok) return;
        const payload = (await response.json()) as { brand?: { name: string; tagline: string; description: string } };
        if (payload.brand) setBrand(payload.brand);
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    setResult(null);
    try {
      const response = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-operator-token': token },
        body: JSON.stringify({ brand }),
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string; code?: string };
      setResult({
        ok: Boolean(payload.ok),
        message: payload.ok ? 'Brand updated. Reload to see it in the header.' : `${payload.code ?? 'DENIED'} — ${payload.error ?? 'Rejected.'}`,
      });
    } catch (error) {
      setResult({ ok: false, message: error instanceof Error ? error.message : 'Request failed.' });
    } finally {
      setSaving(false);
      setToken('');
    }
  };

  return (
    <div className="space-y-4">
      <Section title="Branding" description="One place to rename the product. Nothing is saved until the server accepts it.">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="field">
            <label className="label" htmlFor="brand-name">
              Product name
            </label>
            <input id="brand-name" className="input" value={brand.name} onChange={(event) => setBrand((current) => ({ ...current, name: event.target.value }))} maxLength={48} disabled={!loaded} />
          </div>
          <div className="field">
            <label className="label" htmlFor="brand-tagline">
              Tagline
            </label>
            <input id="brand-tagline" className="input" value={brand.tagline} onChange={(event) => setBrand((current) => ({ ...current, tagline: event.target.value }))} maxLength={120} disabled={!loaded} />
          </div>
        </div>
        <div className="field mt-3">
          <label className="label" htmlFor="brand-description">
            Description
          </label>
          <textarea id="brand-description" className="textarea" value={brand.description} onChange={(event) => setBrand((current) => ({ ...current, description: event.target.value }))} maxLength={280} disabled={!loaded} />
        </div>
        <div className="field mt-3">
          <label className="label" htmlFor="operator-token">
            Operator token (server-side check)
          </label>
          <input
            id="operator-token"
            className="input font-mono"
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="x-operator-token value"
            autoComplete="off"
          />
          <p className="hint">Sent once as a request header and cleared immediately. Never stored in the browser or in a draft. With no OPERATOR_TOKEN on the server, every write is denied.</p>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={saving || !loaded}>
            {saving ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Save aria-hidden className="h-4 w-4" />} Save branding
          </button>
          <span className="text-[11.5px] text-zinc-500">Editing src/config/site.ts changes the built-in default.</span>
        </div>
        {result && (
          <p className={`mt-2 text-[12px] ${result.ok ? 'text-green-700' : 'text-red-700'}`} role="status">
            {result.message}
          </p>
        )}
      </Section>

      <Section title="Media & storage" description="One provider, connected once by the operator">
        <KeyValue
          rows={[
            { label: 'Current provider', value: 'Local demo (project files, temp fallback)' },
            { label: 'States', value: 'Local demo · Not connected · Checking · Ready · Quota reached · Error', mono: false },
            { label: 'Creators see', value: 'A file picker only — never credentials', mono: false },
            { label: 'Recommended external', value: 'Cloudinary (image default); Supabase Storage / Pinata as alternatives', mono: false },
          ]}
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="btn btn--secondary btn--sm" disabled title="A provider must be connected with server-side credentials first.">
            Test connection
          </button>
          <Link href="/api/storage/upload" className="btn btn--ghost btn--sm">
            Upload limits
          </Link>
        </div>
        <p className="mt-2 text-[11.5px] text-zinc-500">
          No provider is connected, so live metadata publication is blocked. A local thumbnail is not proof that a provider works, and an image upload never implies that metadata was published.
        </p>
      </Section>
    </div>
  );
}

function Reports() {
  return (
    <Section title="Reports" description="Operator-only summaries">
      <p className="text-[12.5px] text-zinc-600">
        No reports are queued or scheduled. Generating a report would use the app’s own data and never invent a metric. The reports screen stays empty rather than showing a fabricated chart.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 p-2.5 text-[12px]">
          <p className="text-zinc-500">Launches</p>
          <p className="font-mono text-[14px]">{DEMO_TOKENS.length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 p-2.5 text-[12px]">
          <p className="text-zinc-500">Pending reconciliations</p>
          <p className="font-mono text-[14px]">{DEMO_ACTIVITY.filter((entry) => entry.status === 'pending' || entry.status === 'unknown').length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 p-2.5 text-[12px]">
          <p className="text-zinc-500">Reports configured</p>
          <p className="font-mono text-[14px]">0</p>
        </div>
      </div>
    </Section>
  );
}

function Deployment({ status, loading, error, reload }: { status: DeployStatus | null; loading: boolean; error: string | null; reload: () => void }) {
  const [message, setMessage] = useState<string | null>(null);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);

  const deploy = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch('/api/deploy/status', { method: 'POST', headers: { 'x-operator-token': token } });
      const payload = (await response.json()) as { ok?: boolean; error?: string; code?: string };
      setMessage(payload.ok ? 'Deployment started.' : `${payload.code ?? 'DENIED'} — ${payload.error ?? 'Refused.'}`);
    } catch (requestError) {
      setMessage(requestError instanceof Error ? requestError.message : 'Request failed.');
    } finally {
      setBusy(false);
      setToken('');
    }
  };

  return (
    <div className="space-y-4">
      <Section title="Deployment readiness" actions={<button type="button" className="btn btn--secondary btn--sm" onClick={reload}>Re-check</button>}>
        {loading && <p className="text-[12.5px] text-zinc-500">Checking…</p>}
        {error && <Notice tone="error" title="Unavailable">{error}</Notice>}
        {status && (
          <>
            <KeyValue
              rows={[
                { label: 'Target', value: `${status.target.provider} · ${status.target.project}` },
                { label: 'Mode', value: status.mode },
                { label: 'Can deploy', value: status.canDeploy ? 'Yes' : 'No' },
                { label: 'Blockers', value: status.blockers.length > 0 ? status.blockers.join(', ') : 'none', mono: false },
                { label: 'Costs', value: status.costs, mono: false },
                { label: 'Rollback', value: status.rollback, mono: false },
              ]}
            />
            <ul className="mt-3 space-y-1.5">
              {status.checks.map((check) => (
                <li key={check.id} className="flex items-start gap-2 text-[12px]">
                  {check.status === 'ready' ? <CheckCircle2 aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-600" /> : <XCircle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />}
                  <span>
                    <strong>{check.label}</strong>: {check.detail}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section title="Final Deploy" description="The only place a publish action would live">
        <div className="field">
          <label className="label" htmlFor="deploy-token">
            Operator token
          </label>
          <input id="deploy-token" className="input font-mono" type="password" value={token} onChange={(event) => setToken(event.target.value)} autoComplete="off" />
        </div>
        <button type="button" className="btn btn--primary mt-3" onClick={() => void deploy()} disabled={busy || !status?.canDeploy}>
          {busy ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null} Deploy
        </button>
        <p className="mt-2 text-[11.5px] text-zinc-500">
          Disabled because readiness has blockers. Clicking would still fail server-side: DEMO preview cannot deploy, and this build has no provider workflow. Duplicate clicks are prevented server-side, and no public URL is reported without a health check.
        </p>
        {message && (
          <p className="mt-2 rounded-lg bg-zinc-50 p-2 text-[12px] text-zinc-700" role="status">
            {message}
          </p>
        )}
      </Section>
    </div>
  );
}
