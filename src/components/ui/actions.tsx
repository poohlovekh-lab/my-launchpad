'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Flag, Link2, Share2, X } from 'lucide-react';

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

export function CopyButton({ value, label = 'Copy', small = true }: { value: string; label?: string; small?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <button
      type="button"
      className={`btn btn--ghost ${small ? 'btn--sm' : ''}`}
      onClick={async () => {
        const ok = await copyText(value);
        setCopied(ok);
        setFailed(!ok);
        if (!ok) window.setTimeout(() => setFailed(false), 2400);
      }}
      aria-label={`${label}: ${value}`}
    >
      {copied ? <Check aria-hidden className="h-3.5 w-3.5 text-green-600" /> : <Copy aria-hidden className="h-3.5 w-3.5" />}
      <span>{copied ? 'Copied' : failed ? 'Copy failed' : label}</span>
    </button>
  );
}

export function ShareButton({ path, title }: { path: string; title: string }) {
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(null), 2400);
    return () => window.clearTimeout(timer);
  }, [status]);

  return (
    <button
      type="button"
      className="btn btn--secondary btn--sm"
      onClick={async () => {
        const url = new URL(path, window.location.origin).toString();
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share({ title, url });
            setStatus('Shared');
            return;
          } catch {
            // fall through to copy
          }
        }
        const ok = await copyText(url);
        setStatus(ok ? 'Link copied' : 'Copy failed');
      }}
    >
      {status ? <Link2 aria-hidden className="h-3.5 w-3.5" /> : <Share2 aria-hidden className="h-3.5 w-3.5" />}
      <span>{status ?? 'Share'}</span>
    </button>
  );
}

/**
 * Report dialog. No support channel is configured for this deployment, so the
 * dialog states that plainly instead of inventing an inbox or a ticket system.
 */
export function ReportButton({ subject, kind }: { subject: string; kind: 'token' | 'profile' | 'content' }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('misleading-metadata');
  const [note, setNote] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <>
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => setOpen(true)}>
        <Flag aria-hidden className="h-3.5 w-3.5" /> Report
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4" role="presentation" onClick={(event) => event.target === event.currentTarget && setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-labelledby="report-title" className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="report-title" className="text-[15px] font-semibold">
                  Report {kind}
                </h2>
                <p className="mt-1 break-all text-[11.5px] text-zinc-500">{subject}</p>
              </div>
              <button ref={closeRef} type="button" className="btn btn--ghost btn--sm" aria-label="Close report dialog" onClick={() => setOpen(false)}>
                <X aria-hidden className="h-4 w-4" />
              </button>
            </div>

            {submitted ? (
              <div className="mt-4 space-y-2 text-[13px]">
                <p className="font-medium">Nothing was submitted.</p>
                <p className="text-zinc-600">
                  No reporting or support channel is configured for this deployment, so the app will not pretend to deliver a report. A local note was kept in this tab only.
                </p>
                <p className="rounded-lg bg-zinc-50 p-2 text-[11.5px] text-zinc-600">
                  Operator setup: configure a real support channel and a moderation queue, then wire this dialog to it. Until then, the canonical place to inspect the token is its detail page and the operator data-health tab.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="field">
                  <label className="label" htmlFor="report-reason">
                    Reason
                  </label>
                  <select id="report-reason" className="select" value={reason} onChange={(event) => setReason(event.target.value)}>
                    <option value="misleading-metadata">Misleading name, image or description</option>
                    <option value="impersonation">Impersonation</option>
                    <option value="broken-chart">Chart or data does not match the token</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label" htmlFor="report-note">
                    What should the operator know?
                  </label>
                  <textarea id="report-note" className="textarea" value={note} onChange={(event) => setNote(event.target.value)} maxLength={500} placeholder="Do not include private keys, seed phrases or passwords." />
                </div>
                <p className="text-[11px] text-zinc-500">
                  Never share a wallet secret here. This app will never ask for one.
                </p>
              </div>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="btn btn--secondary" onClick={() => setOpen(false)}>
                {submitted ? 'Close' : 'Cancel'}
              </button>
              {!submitted && (
                <button type="button" className="btn btn--primary" onClick={() => setSubmitted(true)}>
                  Review handling
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
