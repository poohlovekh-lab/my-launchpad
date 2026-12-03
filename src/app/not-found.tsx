import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <p className="font-mono text-[12px] uppercase tracking-[0.2em] text-violet-700">404 · not found</p>
      <h1 className="mt-2 text-[24px] font-semibold tracking-tight">This page does not exist</h1>
      <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-zinc-600">
        The route is not part of My Launchpad. Nothing is guessed, redirected or filled with placeholder data. Use search or go back to discovery.
      </p>
      <div className="mt-5 flex justify-center gap-2">
        <Link href="/" className="btn btn--primary">
          Discover
        </Link>
        <Link href="/launches" className="btn btn--secondary">
          Explore launches
        </Link>
        <Link href="/help" className="btn btn--ghost">
          Help
        </Link>
      </div>
    </div>
  );
}
