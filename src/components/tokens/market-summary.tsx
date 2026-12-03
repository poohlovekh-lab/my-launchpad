import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { formatAmount, formatBps, formatCompact, formatWeth, shortenAddress } from '@/lib/amounts';
import { describeGraduation, phaseFromStatus, pricePerTokenRaw } from '@/lib/graduation';
import { DEMO_TOKENS, FEATURED_TOKENS } from '@/lib/fixtures/tokens';
import { Badge, Progress, TokenMark } from '@/components/ui/kit';

export function FeaturedStrip() {
  return (
    <section aria-labelledby="featured-heading">
      <div className="mb-2 flex items-baseline justify-between">
        <h2 id="featured-heading" className="section-title">
          Featured
        </h2>
        <Link href="/launches?tab=trending" className="text-[12px] text-violet-700 hover:underline">
          See trending
        </Link>
      </div>
      <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {FEATURED_TOKENS.map((token) => {
          const graduation = describeGraduation(token.curveState, (raw) => formatWeth(raw));
          const percent = graduation.progress === null ? 0 : graduation.progress / 100;
          const price = pricePerTokenRaw(token.curveState.quoteReserve, token.curveState.baseReserve);
          return (
            <li key={token.token} className="card card--flat p-3">
              <Link href={`/launch/${token.chainId}/${token.token}`} className="group block">
                <div className="flex items-center gap-2">
                  <TokenMark hue={token.image.hue} mark={token.image.mark} size={30} />
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold group-hover:underline">{token.name}</p>
                    <p className="text-[10.5px] text-zinc-500">{token.symbol}</p>
                  </div>
                  <ArrowUpRight aria-hidden className="ml-auto h-3.5 w-3.5 text-zinc-400" />
                </div>
                <p className="mt-2 font-mono text-[11.5px] text-zinc-700">{price === null ? 'Unavailable' : `${formatAmount(price, 18, 11)} WETH`}</p>
                <div className="mt-1.5">
                  <Progress value={percent} label={`${token.symbol} graduation progress`} />
                  <div className="mt-1 flex justify-between text-[10px] text-zinc-500">
                    <span>{formatBps(graduation.progress ?? 0)}</span>
                    <span>{phaseFromStatus(token.curveState.status) === 'graduated' ? 'Graduated' : 'to target'}</span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function MarketSummary() {
  const totalQuote = DEMO_TOKENS.reduce((sum, token) => sum + token.curveState.quoteReserve, 0n);
  const totalVolume = DEMO_TOKENS.reduce((sum, token) => sum + token.volume24hQuoteRaw, 0n);
  const graduated = DEMO_TOKENS.filter((token) => phaseFromStatus(token.curveState.status) === 'graduated').length;
  const ready = DEMO_TOKENS.filter((token) => phaseFromStatus(token.curveState.status) === 'migration-ready').length;
  const onCurve = DEMO_TOKENS.length - graduated - ready;

  return (
    <section aria-labelledby="market-heading" className="card card--flat p-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="market-heading" className="section-title">
          GIWA Sepolia market summary
        </h2>
        <Badge tone="neutral">DEMO fixture · WETH units</Badge>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-zinc-500">Launches tracked</dt>
          <dd className="font-mono text-[16px] font-semibold">{DEMO_TOKENS.length}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-zinc-500">Curve reserves</dt>
          <dd className="font-mono text-[16px] font-semibold">{formatWeth(totalQuote, 2)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-zinc-500">24h volume</dt>
          <dd className="font-mono text-[16px] font-semibold">{formatWeth(totalVolume, 1)}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-zinc-500">On curve / ready</dt>
          <dd className="font-mono text-[16px] font-semibold">
            {onCurve} / {ready}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-wide text-zinc-500">Graduated</dt>
          <dd className="font-mono text-[16px] font-semibold">{graduated}</dd>
        </div>
      </dl>
      <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
        Sums are over the fictional DEMO feed. “Ready” means status 2 (ready to migrate) and is not counted as graduated; only status 3 with a canonical pool counts as graduated. Holder totals are {formatCompact(DEMO_TOKENS.reduce((sum, token) => sum + token.holders, 0))} in this fixture.
      </p>
    </section>
  );
}

export function CreatorLine({ address }: { address: string }) {
  return (
    <Link href={`/profile/91342/${address}`} className="truncate-address hover:underline">
      {shortenAddress(address)}
    </Link>
  );
}
