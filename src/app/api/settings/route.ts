import { NextResponse } from 'next/server';
import { GIWA_SEPOLIA } from '@/config/chain';
import { GRADUATION_PROFILE } from '@/config/graduation';
import { siteConfig, type BrandSettings } from '@/config/site';
import { readSettings, writeSettings } from '@/lib/server/settings';
import { checkOperator } from '@/lib/server/operator';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Public settings (safe to cache-bust):
 *   brand, trading defaults, chain, mode, graduation profile identity.
 * No secret and no server path is returned.
 */
export async function GET() {
  const settings = await readSettings();
  return NextResponse.json(
    {
      ok: true,
      mode: process.env.NEXT_PUBLIC_LAUNCHPAD_MODE === 'live' ? 'live' : 'demo',
      brand: settings.brand,
      trading: settings.trading,
      updatedAt: settings.updatedAt,
      updatedBy: settings.updatedBy,
      chain: { chainId: GIWA_SEPOLIA.chainId, name: GIWA_SEPOLIA.name, testnet: GIWA_SEPOLIA.testnet },
      graduation: {
        id: GRADUATION_PROFILE.id,
        label: GRADUATION_PROFILE.label,
        migrationQuoteThresholdRaw: GRADUATION_PROFILE.migrationQuoteThresholdRaw.toString(),
        registeredConfigId: GRADUATION_PROFILE.registeredConfigId,
      },
      language: siteConfig.languageLabel,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function readString(source: Record<string, unknown>, key: keyof BrandSettings, max: number): string | undefined {
  const value = source[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > max) return undefined;
  return trimmed;
}

/**
 * Operator branding + trading defaults.
 * Requires an authenticated operator token; the DEMO role selector alone is
 * never enough, and UI visibility is not the security boundary.
 */
export async function PATCH(request: Request) {
  const decision = checkOperator(request);
  if (!decision.allowed) {
    return NextResponse.json({ ok: false, code: decision.code, error: decision.reason }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, code: 'INVALID_JSON', error: 'Body must be JSON.' }, { status: 400 });
  }
  const record = asRecord(body);
  if (!record) {
    return NextResponse.json({ ok: false, code: 'INVALID_BODY', error: 'Expected an object with brand and/or trading.' }, { status: 400 });
  }

  const brandRecord = asRecord(record.brand);
  const tradingRecord = asRecord(record.trading);

  const brand: Record<string, string> = {};
  if (brandRecord) {
    const name = readString(brandRecord, 'name', 48);
    const tagline = readString(brandRecord, 'tagline', 120);
    const description = readString(brandRecord, 'description', 280);
    if (name) brand.name = name;
    if (tagline) brand.tagline = tagline;
    if (description) brand.description = description;
  }

  const trading: Record<string, number | string> = {};
  if (tradingRecord) {
    const slippage = Number(tradingRecord.slippageBps);
    const deadline = Number(tradingRecord.deadlineMinutes);
    if (Number.isFinite(slippage) && slippage >= 10 && slippage <= 500) trading.slippageBps = Math.round(slippage);
    if (Number.isFinite(deadline) && deadline >= 1 && deadline <= 120) trading.deadlineMinutes = Math.round(deadline);
    if (typeof tradingRecord.defaultBuyWeth === 'string' && /^\d+(\.\d{0,18})?$/.test(tradingRecord.defaultBuyWeth)) {
      trading.defaultBuyWeth = tradingRecord.defaultBuyWeth;
    }
  }

  if (Object.keys(brand).length === 0 && Object.keys(trading).length === 0) {
    return NextResponse.json({ ok: false, code: 'NOTHING_TO_UPDATE', error: 'No valid field was supplied.' }, { status: 400 });
  }

  const next = await writeSettings(
    {
      brand: Object.keys(brand).length > 0 ? { ...(await readSettings()).brand, ...brand } : undefined,
      trading: Object.keys(trading).length > 0 ? { ...(await readSettings()).trading, ...trading } : undefined,
    },
    'operator',
  );
  return NextResponse.json({ ok: true, brand: next.brand, trading: next.trading, updatedAt: next.updatedAt, updatedBy: next.updatedBy });
}
