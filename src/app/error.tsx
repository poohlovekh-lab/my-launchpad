'use client';

import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <AlertTriangle aria-hidden className="mx-auto h-8 w-8 text-amber-600" />
      <h1 className="mt-3 text-[22px] font-semibold tracking-tight">Something failed to render</h1>
      <p className="mt-2 text-[13px] leading-relaxed text-zinc-600">
        This is a recoverable error. No transaction was sent and nothing was signed. The technical detail is intentionally not shown on the page.
      </p>
      {error.digest && <p className="mt-1 font-mono text-[11px] text-zinc-400">digest {error.digest}</p>}
      <div className="mt-5 flex justify-center gap-2">
        <button type="button" className="btn btn--primary" onClick={reset}>
          <RotateCcw aria-hidden className="h-4 w-4" /> Try again
        </button>
        <Link href="/" className="btn btn--secondary">
          Back to discovery
        </Link>
      </div>
    </div>
  );
}
