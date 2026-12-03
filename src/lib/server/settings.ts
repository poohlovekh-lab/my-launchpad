import { cache } from 'react';
import { defaultBrand, type BrandSettings } from '@/config/site';
import { readJson, writeJson, SETTINGS_LIMITS, type PersistedSettings } from '@/lib/server/store';

export const DEFAULT_SETTINGS: PersistedSettings = {
  version: 1,
  brand: { ...defaultBrand },
  trading: { slippageBps: 100, deadlineMinutes: 20, defaultBuyWeth: '0.05' },
  updatedAt: null,
  updatedBy: 'default',
};

function sanitiseBrand(input: unknown): BrandSettings {
  const record = (input ?? {}) as Record<string, unknown>;
  const pick = (key: keyof BrandSettings, max: number, fallback: string): string => {
    const value = record[key];
    if (typeof value !== 'string') return fallback;
    const trimmed = value.trim();
    return trimmed.length === 0 ? fallback : trimmed.slice(0, max);
  };
  return {
    name: pick('name', SETTINGS_LIMITS.nameMax, DEFAULT_SETTINGS.brand.name),
    tagline: pick('tagline', SETTINGS_LIMITS.taglineMax, DEFAULT_SETTINGS.brand.tagline),
    description: pick('description', SETTINGS_LIMITS.descriptionMax, DEFAULT_SETTINGS.brand.description),
  };
}

function sanitiseTrading(input: unknown): PersistedSettings['trading'] {
  const record = (input ?? {}) as Record<string, unknown>;
  const slippage = Number(record.slippageBps);
  const deadline = Number(record.deadlineMinutes);
  const buy = typeof record.defaultBuyWeth === 'string' ? record.defaultBuyWeth.trim() : '';
  return {
    slippageBps: Number.isFinite(slippage)
      ? Math.min(SETTINGS_LIMITS.slippageMax, Math.max(SETTINGS_LIMITS.slippageMin, Math.round(slippage)))
      : DEFAULT_SETTINGS.trading.slippageBps,
    deadlineMinutes: Number.isFinite(deadline)
      ? Math.min(SETTINGS_LIMITS.deadlineMax, Math.max(SETTINGS_LIMITS.deadlineMin, Math.round(deadline)))
      : DEFAULT_SETTINGS.trading.deadlineMinutes,
    defaultBuyWeth: /^\d+(\.\d{0,18})?$/.test(buy) ? buy : DEFAULT_SETTINGS.trading.defaultBuyWeth,
  };
}

export async function readSettings(): Promise<PersistedSettings> {
  const stored = await readJson<Partial<PersistedSettings>>('settings', {});
  return {
    version: 1,
    brand: sanitiseBrand(stored.brand),
    trading: sanitiseTrading(stored.trading),
    updatedAt: typeof stored.updatedAt === 'string' ? stored.updatedAt : null,
    updatedBy: stored.updatedBy === 'operator' || stored.updatedBy === 'local-preview' ? stored.updatedBy : 'default',
  };
}

export async function writeSettings(
  patch: { brand?: unknown; trading?: unknown },
  actor: PersistedSettings['updatedBy'],
): Promise<PersistedSettings> {
  const current = await readSettings();
  const next: PersistedSettings = {
    version: 1,
    brand: patch.brand === undefined ? current.brand : sanitiseBrand(patch.brand),
    trading: patch.trading === undefined ? current.trading : sanitiseTrading(patch.trading),
    updatedAt: new Date().toISOString(),
    updatedBy: actor,
  };
  await writeJson('settings', next);
  return next;
}

/** Per-request memoised brand read used by the root layout. */
export const getBrand = cache(async (): Promise<BrandSettings> => {
  const settings = await readSettings();
  return settings.brand;
});
