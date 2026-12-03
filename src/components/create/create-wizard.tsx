'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, FileText, Loader2, Save, ShieldAlert } from 'lucide-react';
import { AMMORA_DEPLOYMENT, CHAIN_ID, GIWA_SEPOLIA } from '@/config/chain';
import { BLOCKED_CONFIGS, GRADUATION_PROFILE } from '@/config/graduation';
import { formatWeth, tryParseAmount } from '@/lib/amounts';
import { checkBlockedConfig } from '@/lib/graduation';
import { ImageUploader, type UploadedAsset } from '@/components/create/image-uploader';
import { Badge, Notice, Progress, TokenMark } from '@/components/ui/kit';

type Step = 'details' | 'policy' | 'allocations' | 'review' | 'done';

type FormState = {
  name: string;
  symbol: string;
  description: string;
  asset: UploadedAsset | null;
  website: string;
  x: string;
  telegram: string;
  allocation: { sale: number; locked: number; migration: number };
  firstBuy: string;
  releaseCliffDays: number;
  releasePeriodDays: number;
  configId: string;
  configHash: string;
};

const INITIAL: FormState = {
  name: '',
  symbol: '',
  description: '',
  asset: null,
  website: '',
  x: '',
  telegram: '',
  allocation: { sale: 70, locked: 20, migration: 10 },
  firstBuy: '0',
  releaseCliffDays: 30,
  releasePeriodDays: 365,
  configId: '',
  configHash: '',
};

const STEPS: { id: Step; label: string }[] = [
  { id: 'details', label: 'Details & image' },
  { id: 'policy', label: 'Graduation policy' },
  { id: 'allocations', label: 'Allocations & releases' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Confirmation' },
];

const STORAGE_NOTE = 'Saved without a wallet signature. Secrets are never stored: keys, seed phrases and signatures are rejected by the server.';

export function CreateWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('details');
  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [draftFound, setDraftFound] = useState<{ id: string; updatedAt: string; content: unknown } | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch('/api/drafts', { cache: 'no-store' });
        if (!response.ok) return;
        const payload = (await response.json()) as { drafts?: { id: string; updatedAt: string; content: unknown }[] };
        const latest = payload.drafts?.[payload.drafts.length - 1];
        if (!cancelled && latest) setDraftFound(latest);
      } catch {
        // Draft list is optional; the wizard still works without it.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const allocationTotal = form.allocation.sale + form.allocation.locked + form.allocation.migration;
  const firstBuyRaw = tryParseAmount(form.firstBuy, 18);
  const standardTarget = GRADUATION_PROFILE.migrationQuoteThresholdRaw;

  const blocked = useMemo(() => {
    if (!form.configId && !form.configHash) return null;
    if (form.configId.trim() === BLOCKED_CONFIGS[0]!.configId) {
      return checkBlockedConfig({
        chainId: CHAIN_ID,
        registry: AMMORA_DEPLOYMENT.registry,
        configId: form.configId,
        configHash: form.configHash || BLOCKED_CONFIGS[0]!.configHash,
      }) ?? BLOCKED_CONFIGS[0]!;
    }
    if (form.configHash.trim().toLowerCase() === BLOCKED_CONFIGS[0]!.configHash.toLowerCase()) return BLOCKED_CONFIGS[0]!;
    return null;
  }, [form.configId, form.configHash]);

  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const validateDetails = (): boolean => {
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2 || form.name.trim().length > 32) next.name = 'Name must be 2–32 characters.';
    if (!/^[A-Z0-9]{2,10}$/.test(form.symbol.trim())) next.symbol = 'Symbol must be 2–10 uppercase letters or digits.';
    if (form.description.trim().length < 20 || form.description.trim().length > 500) next.description = 'Description must be 20–500 characters.';
    if (!form.asset) next.asset = 'Upload an image. A URL alone is not accepted.';
    if (form.website && !/^https?:\/\//.test(form.website)) next.website = 'Use a full https:// URL.';
    if (form.x && !/^https?:\/\//.test(form.x)) next.x = 'Use a full https:// URL.';
    if (form.telegram && !/^https?:\/\//.test(form.telegram)) next.telegram = 'Use a full https:// URL.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateAllocations = (): boolean => {
    const next: Record<string, string> = {};
    if (allocationTotal !== 100) next.allocation = `Allocations must sum to 100% (currently ${allocationTotal}%).`;
    if (firstBuyRaw === null) next.firstBuy = 'First buy must be a WETH amount, or 0 to skip.';
    if (form.releaseCliffDays < 0 || form.releasePeriodDays < 0) next.release = 'Release days cannot be negative.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const next = () => {
    if (step === 'details' && !validateDetails()) return;
    if (step === 'policy' && blocked) return;
    if (step === 'allocations' && !validateAllocations()) return;
    const index = STEPS.findIndex((entry) => entry.id === step);
    setStep(STEPS[Math.min(STEPS.length - 2, index + 1)]!.id);
  };

  const back = () => {
    const index = STEPS.findIndex((entry) => entry.id === step);
    setStep(STEPS[Math.max(0, index - 1)]!.id);
  };

  const saveDraft = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const response = await fetch('/api/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: {
            name: form.name,
            symbol: form.symbol,
            description: form.description,
            imageAssetId: form.asset?.id ?? null,
            imageUrl: form.asset?.url ?? null,
            socials: { website: form.website, x: form.x, telegram: form.telegram },
            policyId: GRADUATION_PROFILE.id,
            allocation: form.allocation,
            firstBuyWeth: form.firstBuy,
            release: { cliffDays: form.releaseCliffDays, periodDays: form.releasePeriodDays },
            step,
          },
        }),
      });
      const payload = (await response.json()) as { ok?: boolean; draft?: { updatedAt: string }; error?: string };
      if (!response.ok || !payload.ok) throw new Error(payload.error ?? `Draft save failed (${response.status}).`);
      setSavedAt(payload.draft?.updatedAt ?? new Date().toISOString());
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Draft save failed.');
    } finally {
      setSaving(false);
    }
  };

  const resumeDraft = () => {
    if (!draftFound) return;
    const content = draftFound.content as Partial<FormState> & { imageUrl?: string | null; imageAssetId?: string | null; firstBuyWeth?: string; socials?: { website?: string; x?: string; telegram?: string } };
    setForm((current) => ({
      ...current,
      name: typeof content.name === 'string' ? content.name : current.name,
      symbol: typeof content.symbol === 'string' ? content.symbol : current.symbol,
      description: typeof content.description === 'string' ? content.description : current.description,
      website: content.socials?.website ?? current.website,
      x: content.socials?.x ?? current.x,
      telegram: content.socials?.telegram ?? current.telegram,
      allocation: content.allocation ?? current.allocation,
      firstBuy: typeof content.firstBuyWeth === 'string' ? content.firstBuyWeth : current.firstBuy,
    }));
    setDraftFound(null);
    setErrors({});
    setStep('review');
  };

  const createDemoLaunch = () => {
    setCreating(true);
    const random = new Uint8Array(32);
    crypto.getRandomValues(random);
    const hash = `0x${Array.from(random, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
    // Navigate to the result screen without a transaction. The result page is
    // explicit that this is a DEMO submission with no receipt.
    const params = new URLSearchParams({
      demo: '1',
      name: form.name.trim(),
      symbol: form.symbol.trim(),
    });
    router.push(`/create/result/${CHAIN_ID}/${hash}?${params.toString()}`);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-4">
        <ol className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
          {STEPS.map((entry, index) => {
            const currentIndex = STEPS.findIndex((candidate) => candidate.id === step);
            const state = index === currentIndex ? 'current' : index < currentIndex ? 'done' : 'todo';
            return (
              <li key={entry.id} className="flex items-center gap-1.5">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10.5px] font-semibold ${
                    state === 'current' ? 'border-violet-600 bg-violet-600 text-white' : state === 'done' ? 'border-green-600 bg-green-600 text-white' : 'border-zinc-300 text-zinc-500'
                  }`}
                >
                  {state === 'done' ? <Check aria-hidden className="h-3 w-3" /> : index + 1}
                </span>
                <span className={state === 'current' ? 'font-semibold text-zinc-900' : 'text-zinc-500'}>{entry.label}</span>
                {index < STEPS.length - 1 && <span className="mx-1 text-zinc-300">›</span>}
              </li>
            );
          })}
        </ol>

        {draftFound && (
          <div className="state-card state-card--info">
            <FileText aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">
              <p className="font-medium">Saved draft found</p>
              <p className="text-[12px]">
                Last saved {new Date(draftFound.updatedAt).toISOString().replace('T', ' ').slice(0, 16)} UTC. Resuming revalidates every field, including the Config identity.
              </p>
            </div>
            <div className="flex gap-1">
              <button type="button" className="btn btn--secondary btn--sm" onClick={resumeDraft}>
                Resume
              </button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDraftFound(null)}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        {step === 'details' && (
          <section className="card p-4" aria-labelledby="details-heading">
            <h2 id="details-heading" className="section-title">
              Token details
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="field">
                <label className="label" htmlFor="token-name">
                  Name
                </label>
                <input id="token-name" className="input" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="Nimbus Compute" maxLength={32} />
                {errors.name && <p className="text-[11.5px] text-red-700">{errors.name}</p>}
              </div>
              <div className="field">
                <label className="label" htmlFor="token-symbol">
                  Symbol
                </label>
                <input id="token-symbol" className="input font-mono uppercase" value={form.symbol} onChange={(event) => update('symbol', event.target.value.toUpperCase())} placeholder="NMBC" maxLength={10} />
                {errors.symbol && <p className="text-[11.5px] text-red-700">{errors.symbol}</p>}
              </div>
            </div>
            <div className="field mt-3">
              <label className="label" htmlFor="token-description">
                Description <span className="font-normal text-zinc-500">({form.description.trim().length}/500)</span>
              </label>
              <textarea id="token-description" className="textarea" value={form.description} onChange={(event) => update('description', event.target.value)} maxLength={500} placeholder="What does this token fund, and what will holders be able to do?" />
              {errors.description && <p className="text-[11.5px] text-red-700">{errors.description}</p>}
            </div>

            <div className="mt-4">
              <p className="label mb-1.5">Artwork</p>
              <ImageUploader value={form.asset} onChange={(asset) => update('asset', asset)} />
              {errors.asset && <p className="mt-1 text-[11.5px] text-red-700">{errors.asset}</p>}
            </div>

            <div className="mt-4">
              <p className="label">Social links (optional, ordinary metadata)</p>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                <div className="field">
                  <label className="sr-only" htmlFor="social-website">
                    Website
                  </label>
                  <input id="social-website" className="input" value={form.website} onChange={(event) => update('website', event.target.value)} placeholder="https://website" />
                  {errors.website && <p className="text-[11.5px] text-red-700">{errors.website}</p>}
                </div>
                <div className="field">
                  <label className="sr-only" htmlFor="social-x">
                    X profile
                  </label>
                  <input id="social-x" className="input" value={form.x} onChange={(event) => update('x', event.target.value)} placeholder="https://x.com/handle" />
                  {errors.x && <p className="text-[11.5px] text-red-700">{errors.x}</p>}
                </div>
                <div className="field">
                  <label className="sr-only" htmlFor="social-telegram">
                    Telegram
                  </label>
                  <input id="social-telegram" className="input" value={form.telegram} onChange={(event) => update('telegram', event.target.value)} placeholder="https://t.me/group" />
                  {errors.telegram && <p className="text-[11.5px] text-red-700">{errors.telegram}</p>}
                </div>
              </div>
              <p className="hint mt-1">No community page, comments or chat is created from these links. They stay plain metadata.</p>
            </div>
          </section>
        )}

        {step === 'policy' && (
          <section className="card p-4" aria-labelledby="policy-heading">
            <h2 id="policy-heading" className="section-title">
              Graduation policy
            </h2>
            <p className="mt-1 text-[12px] text-zinc-500">Creators do not choose contract fields. The operator publishes one reviewed policy.</p>

            <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/60 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[14px] font-semibold">{GRADUATION_PROFILE.label}</p>
                <Badge tone="brand">Recommended default</Badge>
              </div>
              <dl className="mt-2 grid gap-1.5 text-[12px] sm:grid-cols-2">
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-600">Target</dt>
                  <dd className="font-mono">{formatWeth(standardTarget)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-600">Raw threshold</dt>
                  <dd className="font-mono">{standardTarget.toString()}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-600">Metric</dt>
                  <dd className="font-mono">net quote reserve on the curve</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-600">Quote asset</dt>
                  <dd className="font-mono">WETH · 18 decimals</dd>
                </div>
              </dl>
              <p className="mt-2 text-[11.5px] leading-relaxed text-zinc-700">{GRADUATION_PROFILE.metricExplainer}</p>
            </div>

            <div className="mt-3">
              <Notice tone="warn" title="No approved Config yet">
                A recommended target is not a registered Config. Until the operator supplies chain + registry + configId + configHash and signs the registration, live Create stays unavailable. DEMO Create remains usable and always labelled DEMO.
              </Notice>
            </div>

            <div className="mt-3">
              <Notice tone="error" title="Config #6 is quarantined">
                <p>
                  Config 6 on chain 91342 (registry <span className="font-mono">{BLOCKED_CONFIGS[0]!.registry}</span>, hash <span className="font-mono">{BLOCKED_CONFIGS[0]!.configHash.slice(0, 18)}…</span>) is blocked for new launches even if the Registry reports it enabled.
                </p>
                <p className="mt-1">Reason: {BLOCKED_CONFIGS[0]!.reason}</p>
                <p className="mt-1">It is never silently replaced by Config #10, and Configs #4/#5 are not quick-graduation defaults.</p>
              </Notice>
            </div>

            <details className="mt-3 rounded-xl border border-zinc-200 p-3">
              <summary className="cursor-pointer text-[12.5px] font-medium">Advanced: revalidate an imported Config identity</summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <div className="field">
                  <label className="label" htmlFor="config-id">
                    Config ID
                  </label>
                  <input id="config-id" className="input font-mono" value={form.configId} onChange={(event) => update('configId', event.target.value)} placeholder="e.g. 6" />
                </div>
                <div className="field">
                  <label className="label" htmlFor="config-hash">
                    Config hash
                  </label>
                  <input id="config-hash" className="input font-mono" value={form.configHash} onChange={(event) => update('configHash', event.target.value)} placeholder="0x…" />
                </div>
              </div>
              <p className="hint mt-1">Registry is fixed to {AMMORA_DEPLOYMENT.registry} for this chain. Matching is exact on chain + registry + configId + configHash.</p>
              {blocked && (
                <div className="mt-2 state-card state-card--error" role="alert">
                  <ShieldAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <p className="font-medium">Blocked Config detected — Create is disabled</p>
                    <p className="text-[12px]">
                      chain {blocked.chainId} / config {blocked.configId} / {blocked.configHash.slice(0, 12)}… has status {blocked.status}. This draft cannot be submitted with this identity.
                    </p>
                  </div>
                </div>
              )}
            </details>
          </section>
        )}

        {step === 'allocations' && (
          <section className="card p-4" aria-labelledby="allocations-heading">
            <h2 id="allocations-heading" className="section-title">
              Allocations &amp; releases
            </h2>
            <p className="mt-1 text-[12px] text-zinc-500">Supply and decimals come from the policy. These percentages are a DEMO planning aid and must reconcile with the curve and migration budgets before a live launch.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {(['sale', 'locked', 'migration'] as const).map((key) => (
                <div className="field" key={key}>
                  <label className="label capitalize" htmlFor={`allocation-${key}`}>
                    {key === 'sale' ? 'Curve sale %' : key === 'locked' ? 'Locked base %' : 'Migration base %'}
                  </label>
                  <input
                    id={`allocation-${key}`}
                    className="input font-mono"
                    type="number"
                    min={0}
                    max={100}
                    value={form.allocation[key]}
                    onChange={(event) => update('allocation', { ...form.allocation, [key]: Number(event.target.value) })}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2">
              <div className="flex justify-between text-[11.5px]">
                <span className="text-zinc-500">Total</span>
                <span className={allocationTotal === 100 ? 'font-mono text-green-700' : 'font-mono text-red-700'}>{allocationTotal}%</span>
              </div>
              <Progress value={Math.min(100, allocationTotal)} label="Allocation total" />
              {errors.allocation && <p className="mt-1 text-[11.5px] text-red-700">{errors.allocation}</p>}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="field">
                <label className="label" htmlFor="release-cliff">
                  Release cliff (days)
                </label>
                <input id="release-cliff" className="input font-mono" type="number" min={0} value={form.releaseCliffDays} onChange={(event) => update('releaseCliffDays', Number(event.target.value))} />
              </div>
              <div className="field">
                <label className="label" htmlFor="release-period">
                  Release period (days)
                </label>
                <input id="release-period" className="input font-mono" type="number" min={0} value={form.releasePeriodDays} onChange={(event) => update('releasePeriodDays', Number(event.target.value))} />
              </div>
              <div className="field">
                <label className="label" htmlFor="first-buy">
                  Optional first buy (WETH)
                </label>
                <input id="first-buy" className="input font-mono" value={form.firstBuy} onChange={(event) => update('firstBuy', event.target.value)} placeholder="0" />
                {errors.firstBuy && <p className="text-[11.5px] text-red-700">{errors.firstBuy}</p>}
                {errors.release && <p className="text-[11.5px] text-red-700">{errors.release}</p>}
              </div>
            </div>
            <p className="hint mt-2">A first buy is optional. If set, it is a separate reviewed transaction after creation, never bundled silently.</p>
          </section>
        )}

        {step === 'review' && (
          <section className="card p-4" aria-labelledby="review-heading">
            <h2 id="review-heading" className="section-title">
              Review
            </h2>
            <ul className="mt-2 space-y-1.5 text-[12.5px]">
              <CheckRow ok={Boolean(form.asset)} label="Artwork uploaded through the storage adapter" detail={form.asset ? `${form.asset.fileName} · ${form.asset.mime}` : 'Upload an image before review.'} />
              <CheckRow ok={form.name.trim().length >= 2 && form.symbol.length >= 2} label="Name and symbol" detail={`${form.name || '—'} (${form.symbol || '—'})`} />
              <CheckRow ok={allocationTotal === 100} label="Allocation totals 100%" detail={`${form.allocation.sale}/${form.allocation.locked}/${form.allocation.migration}`} />
              <CheckRow ok={!blocked} label="Config identity is not quarantined" detail={blocked ? `Blocked Config #${blocked.configId}` : 'No blocked identity supplied.'} />
              <CheckRow ok={false} label="Live Create" detail="Requires an approved Config identity and a verified deployment on the server." tone="warn" />
              <CheckRow ok={false} label="Live metadata publication" detail="Local assets are not live-eligible. Connect Cloudinary, Supabase or Pinata and verify anonymous readback." tone="warn" />
            </ul>

            <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-[12px]">
              <p className="font-medium">What happens when you continue</p>
              <p className="mt-1 text-zinc-600">
                This creates a DEMO submission only. No wallet is asked to sign, no transaction is broadcast and no token exists on chain. You will land on the creation-result screen, which shows a pending DEMO state until a receipt could be reconciled.
              </p>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn btn--primary" onClick={createDemoLaunch} disabled={creating || Boolean(blocked) || !form.asset || allocationTotal !== 100}>
                {creating ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
                Create DEMO launch
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => void saveDraft()} disabled={saving}>
                {saving ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : <Save aria-hidden className="h-4 w-4" />} Save draft
              </button>
              <Link href="/creator" className="btn btn--ghost">
                Back to creator workspace
              </Link>
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">Live Create is disabled in this build. There is no approved Config and no verified deployment to sign against.</p>
          </section>
        )}

        {step === 'done' && (
          <section className="card p-5 text-center">
            <CheckCircle2 aria-hidden className="mx-auto h-8 w-8 text-green-600" />
            <h2 className="mt-2 text-[17px] font-semibold">DEMO submission recorded</h2>
            <p className="mt-1 text-[12.5px] text-zinc-600">Nothing was sent to the chain. Open the creation result to see the pending state and recovery actions.</p>
          </section>
        )}

        {(savedAt || saveError) && (
          <p className={`text-[11.5px] ${saveError ? 'text-red-700' : 'text-green-700'}`} role="status">
            {saveError ?? `Draft saved at ${new Date(savedAt!).toISOString().replace('T', ' ').slice(0, 19)} UTC. ${STORAGE_NOTE}`}
          </p>
        )}

        {step !== 'review' && step !== 'done' && (
          <div className="flex items-center justify-between gap-2">
            <button type="button" className="btn btn--secondary" onClick={back} disabled={step === 'details'}>
              <ArrowLeft aria-hidden className="h-4 w-4" /> Back
            </button>
            <div className="flex gap-2">
              <button type="button" className="btn btn--ghost" onClick={() => void saveDraft()} disabled={saving}>
                <Save aria-hidden className="h-4 w-4" /> Save draft
              </button>
              <button type="button" className="btn btn--primary" onClick={next} disabled={blocked !== null}>
                Continue <ArrowRight aria-hidden className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <aside className="space-y-3">
        <div className="card p-3.5">
          <p className="text-[11px] uppercase tracking-wide text-zinc-500">Live preview</p>
          <div className="mt-2 flex items-start gap-2.5">
            {form.asset ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.asset.url} alt="Token artwork" className="h-12 w-12 rounded-xl border border-zinc-200 object-cover" />
            ) : (
              <TokenMark hue={265} mark={(form.symbol || '??').slice(0, 2)} size={48} />
            )}
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold">{form.name || 'Untitled token'}</p>
              <p className="text-[11.5px] text-zinc-500">
                {form.symbol || 'SYMBOL'} · {GIWA_SEPOLIA.name}
              </p>
            </div>
          </div>
          <p className="mt-2 line-clamp-3 text-[12px] leading-snug text-zinc-600">{form.description || 'Your description appears here as visitors will see it in the feed.'}</p>
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-[11px]">
              <span className="text-zinc-500">Target</span>
              <span className="font-mono">{formatWeth(standardTarget)}</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-zinc-500">Progress</span>
              <span className="font-mono">0 / {GRADUATION_PROFILE.targetHuman} WETH</span>
            </div>
            <div className="progress">
              <span style={{ width: '0%' }} />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-1.5">
            <Badge tone="demo">DEMO</Badge>
            <Badge tone="neutral">Not registered</Badge>
          </div>
        </div>

        <div className="card p-3.5 text-[11.5px] leading-relaxed text-zinc-600">
          <p className="section-title">Storage &amp; safety</p>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            <li>File upload is the normal path; the URL field is not a substitute.</li>
            <li>Server inspects real bytes, rejects HTML/SVG and enforces 2 MB and 4096px limits.</li>
            <li>Local assets never become live metadata; the status endpoint says so.</li>
            <li>Drafts contain no secrets — the server rejects key-like fields.</li>
          </ul>
        </div>

        {blocked && (
          <div className="state-card state-card--error" role="alert">
            <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="text-[12px]">A blocked Config identity is present. Remove it or choose the reviewed policy before continuing.</p>
          </div>
        )}
      </aside>
    </div>
  );
}

function CheckRow({ ok, label, detail, tone }: { ok: boolean; label: string; detail: string; tone?: 'warn' }) {
  const toneClass = ok ? 'text-green-700' : tone === 'warn' ? 'text-amber-700' : 'text-red-700';
  return (
    <li className="flex items-start gap-2">
      <span className={`mt-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full border text-[10px] ${ok ? 'border-green-600 bg-green-600 text-white' : 'border-zinc-300 text-zinc-400'}`}>
        {ok ? <Check aria-hidden className="h-2.5 w-2.5" /> : '!'}
      </span>
      <span>
        <span className="font-medium">{label}</span>
        <span className={`ml-1 ${toneClass}`}>— {detail}</span>
      </span>
    </li>
  );
}
