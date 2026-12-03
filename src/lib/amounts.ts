import { formatUnits, parseUnits } from 'viem';

/** Exact decimal formatting. Financial values are bigint until they are text. */
export function formatAmount(raw: bigint, decimals: number, maxFractionDigits = 4): string {
  const value = formatUnits(raw, decimals);
  const negative = value.startsWith('-');
  const unsigned = negative ? value.slice(1) : value;
  const [whole = '0', fraction = ''] = unsigned.split('.');
  const trimmed = fraction.slice(0, maxFractionDigits).replace(/0+$/, '');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const out = trimmed.length > 0 ? `${grouped}.${trimmed}` : grouped;
  return negative ? `-${out}` : out;
}

export function formatWeth(raw: bigint, maxFractionDigits = 4): string {
  return `${formatAmount(raw, 18, maxFractionDigits)} WETH`;
}

/** Parse human input into raw units, returning null instead of throwing. */
export function tryParseAmount(input: string, decimals: number): bigint | null {
  const cleaned = input.trim().replace(/,/g, '').replace(/\s*WETH$/i, '');
  if (!/^\d*(\.\d*)?$/.test(cleaned) || cleaned === '' || cleaned === '.') return null;
  const [whole = '', fraction = ''] = cleaned.split('.');
  if (fraction.length > decimals) return null;
  try {
    return parseUnits(`${whole === '' ? '0' : whole}${fraction ? `.${fraction}` : ''}`, decimals);
  } catch {
    return null;
  }
}

/** 0x1234…abcd — never a full address in a dense table. */
export function shortenAddress(address: string, lead = 6, tail = 4): string {
  if (address.length <= lead + tail + 2) return address;
  return `${address.slice(0, lead)}…${address.slice(-tail)}`;
}

export function shortenHash(hash: string): string {
  return shortenAddress(hash, 10, 6);
}

/** Percent of a target, in basis points, capped for display only. */
export function progressBps(current: bigint, target: bigint): number {
  if (target <= 0n) return 0;
  const bps = Number((current * 10000n) / target);
  return Math.max(0, Math.min(10000, bps));
}

export function formatBps(bps: number): string {
  return `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;
}

export function formatInteger(value: number): string {
  return value.toLocaleString('en-US');
}

/** Compact, display-only number for counts (never for token amounts). */
export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return String(Math.round(value));
}

export function formatUsdEstimate(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'Unavailable';
  return `≈ $${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

export function relativeTime(iso: string, now: Date = new Date('2026-12-03T20:00:00.000Z')): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 'unknown';
  const diffMinutes = Math.round((now.getTime() - then) / 60000);
  if (diffMinutes < 1) return 'just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const hours = Math.round(diffMinutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
