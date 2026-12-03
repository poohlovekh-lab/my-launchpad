import Link from 'next/link';
import type { ReactNode } from 'react';
import { Info } from 'lucide-react';

/** Server-safe presentation primitives. No hooks, no browser APIs. */

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-violet-700">{eyebrow}</p>}
        <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-zinc-900 sm:text-[26px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-3xl text-[13.5px] leading-relaxed text-zinc-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Section({
  id,
  title,
  description,
  actions,
  children,
  padded = true,
}: {
  id?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  padded?: boolean;
}) {
  return (
    <section id={id} className="card" aria-labelledby={id ? `${id}-heading` : undefined}>
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-zinc-200 px-4 py-3">
        <div>
          <h2 id={id ? `${id}-heading` : undefined} className="section-title">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-[12px] text-zinc-500">{description}</p>}
        </div>
        {actions}
      </div>
      <div className={padded ? 'p-4' : ''}>{children}</div>
    </section>
  );
}

export function Stat({ label, value, sub, mono = true }: { label: string; value: string; sub?: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={`mt-1 text-[17px] font-semibold ${mono ? 'font-mono' : ''}`}>{value}</p>
      {sub && <p className="mt-0.5 text-[11.5px] text-zinc-500">{sub}</p>}
    </div>
  );
}

export function Badge({
  tone = 'neutral',
  children,
  title,
}: {
  tone?: 'neutral' | 'brand' | 'ok' | 'warn' | 'danger' | 'demo';
  children: ReactNode;
  title?: string;
}) {
  return (
    <span className={`badge badge--${tone}`} title={title}>
      {children}
    </span>
  );
}

export function Notice({
  tone = 'info',
  title,
  children,
}: {
  tone?: 'info' | 'warn' | 'error' | 'ok';
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className={`state-card state-card--${tone}`} role={tone === 'error' ? 'alert' : undefined}>
      <Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">
        {title && <p className="font-medium">{title}</p>}
        <div className="text-[13px] leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/60 px-6 py-10 text-center">
      <p className="text-sm font-medium text-zinc-800">{title}</p>
      <p className="max-w-md text-[12.5px] text-zinc-600">{description}</p>
      {action}
    </div>
  );
}

export function TokenMark({ hue, mark, size = 32 }: { hue: number; mark: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="token-mark"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size / 2.9)),
        background: `linear-gradient(140deg, hsl(${hue} 72% 52%), hsl(${(hue + 28) % 360} 68% 38%))`,
      }}
    >
      {mark}
    </span>
  );
}

export function Progress({ value, ok = false, label }: { value: number; ok?: boolean; label: string }) {
  const percent = Math.min(100, Math.max(0, value));
  return (
    <div className={`progress ${ok ? 'progress--ok' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)} aria-label={label}>
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

export function KeyValue({ rows }: { rows: { label: string; value: ReactNode; mono?: boolean }[] }) {
  return (
    <dl className="divide-y divide-zinc-100">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
          <dt className="text-[12px] text-zinc-500">{row.label}</dt>
          <dd className={`text-[12.5px] ${row.mono ? 'font-mono' : ''} text-right`}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DemoDataNote({ children }: { children?: ReactNode }) {
  return (
    <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11.5px] leading-relaxed text-zinc-600">
      <strong className="font-semibold text-zinc-700">DEMO data.</strong>{' '}
      {children ?? 'All tokens, balances, receipts and metrics on this page are fictional fixtures. No on-chain read, no transaction and no valuation is implied.'}
    </p>
  );
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" className="text-violet-700 underline underline-offset-2 hover:text-violet-900">
      {children}
    </a>
  );
}

export function InlineLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-violet-700 underline underline-offset-2 hover:text-violet-900">
      {children}
    </Link>
  );
}

export function TableShell({ children, minWidth = 720 }: { children: ReactNode; minWidth?: number }) {
  return (
    <div className="scroll-x -mx-4 px-4 sm:mx-0 sm:px-0">
      <div style={{ minWidth }}>{children}</div>
    </div>
  );
}
