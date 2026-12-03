'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { formatAmount, formatWeth, tryParseAmount } from '@/lib/amounts';
import { formatBps } from '@/lib/amounts';
import { pricePerTokenRaw } from '@/lib/graduation';
import type { LaunchToken, TradeKind } from '@/lib/types';
import { findToken } from '@/lib/fixtures/tokens';
import { DEMO_HOLDINGS } from '@/lib/fixtures/account';
import { useDemoScenario } from '@/components/providers/demo-scenario';
import { useWallet } from '@/components/providers/wallet';
import { ConnectButton } from '@/components/account/account-gate';
import { Notice } from '@/components/ui/kit';

const FEE_BPS = 100n; // 1% DEMO curve fee
const SLIPPAGE_BPS = 100n;
const BPS = 10_000n;

type Quote = {
  amountInRaw: bigint;
  amountOutRaw: bigint;
  feeRaw: bigint;
  minOutRaw: bigint;
  priceImpactBps: number;
  newPriceRaw: bigint | null;
};

function quoteBuy(quoteInRaw: bigint, token: LaunchToken): Quote | null {
  const reserveQuote = token.curveState.quoteReserve;
  const reserveBase = token.curveState.baseReserve;
  if (quoteInRaw <= 0n || reserveBase <= 0n || reserveQuote <= 0n) return null;
  const fee = (quoteInRaw * FEE_BPS) / BPS;
  const net = quoteInRaw - fee;
  const out = (reserveBase * net) / (reserveQuote + net);
  const minOut = (out * (BPS - SLIPPAGE_BPS)) / BPS;
  const spot = (reserveQuote * 10n ** 18n) / reserveBase;
  const next = ((reserveQuote + net) * 10n ** 18n) / (reserveBase - out);
  const impact = spot > 0n ? Number(((next - spot) * BPS) / spot) : 0;
  return { amountInRaw: quoteInRaw, amountOutRaw: out, feeRaw: fee, minOutRaw: minOut, priceImpactBps: impact, newPriceRaw: next };
}

function quoteSell(baseInRaw: bigint, token: LaunchToken): Quote | null {
  const reserveQuote = token.curveState.quoteReserve;
  const reserveBase = token.curveState.baseReserve;
  if (baseInRaw <= 0n || reserveBase <= 0n || reserveQuote <= 0n || baseInRaw >= reserveBase) return null;
  const gross = (reserveQuote * baseInRaw) / (reserveBase + baseInRaw);
  const fee = (gross * FEE_BPS) / BPS;
  const out = gross - fee;
  const minOut = (out * (BPS - SLIPPAGE_BPS)) / BPS;
  const spot = (reserveQuote * 10n ** 18n) / reserveBase;
  const next = ((reserveQuote - gross) * 10n ** 18n) / (reserveBase + baseInRaw);
  const impact = spot > 0n ? Number(((spot - next) * BPS) / spot) : 0;
  return { amountInRaw: baseInRaw, amountOutRaw: out, feeRaw: fee, minOutRaw: minOut, priceImpactBps: impact, newPriceRaw: next };
}

type Stage = 'quote' | 'review' | 'receipt';

type DemoReceipt = { hash: string; kind: TradeKind; amountInRaw: bigint; amountOutRaw: bigint; at: string };

export function TradePanel({ tokenAddress }: { tokenAddress: string }) {
  const token = useMemo(() => findToken(tokenAddress), [tokenAddress]);

  const { scenario } = useDemoScenario();
  const wallet = useWallet();
  const [kind, setKind] = useState<TradeKind>('buy');
  const [amount, setAmount] = useState('0.05');
  const [stage, setStage] = useState<Stage>('quote');
  const [receipt, setReceipt] = useState<DemoReceipt | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!token) return null;

  const holding = DEMO_HOLDINGS.find((entry) => entry.token.toLowerCase() === token.token.toLowerCase());
  const balanceBase = holding?.balanceRaw ?? 0n;
  const parsed = tryParseAmount(amount, kind === 'buy' ? 18 : 18);
  const quote = parsed === null ? null : kind === 'buy' ? quoteBuy(parsed, token) : quoteSell(parsed, token);
  const price = pricePerTokenRaw(token.curveState.quoteReserve, token.curveState.baseReserve);
  const canActCommercially = Boolean(wallet.address) || scenario.roles.length > 0;
  const wrongNetwork = wallet.address !== null && wallet.status === 'wrong-network';
  const insufficient = kind === 'sell' && parsed !== null && parsed > balanceBase;

  const reset = () => {
    setStage('quote');
    setError(null);
  };

  const simulateFill = () => {
    if (!quote) return;
    setStage('receipt');
    setReceipt({
      hash: `demo-${Math.random().toString(16).slice(2, 10)}${Date.now().toString(16).slice(-6)}`,
      kind,
      amountInRaw: quote.amountInRaw,
      amountOutRaw: quote.amountOutRaw,
      at: new Date().toISOString(),
    });
  };

  return (
    <section aria-labelledby="trade-heading" className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-zinc-200 px-3.5 py-2.5">
        <h2 id="trade-heading" className="section-title">
          Trade {token.symbol}
        </h2>
        <span className="badge badge--demo">DEMO</span>
      </div>

      <div className="p-3.5">
        <div className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1" role="tablist" aria-label="Trade side">
          {(['buy', 'sell'] as TradeKind[]).map((side) => (
            <button
              key={side}
              type="button"
              role="tab"
              aria-selected={kind === side}
              className={`rounded-md py-1.5 text-[13px] font-semibold capitalize ${kind === side ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500'}`}
              onClick={() => {
                setKind(side);
                setAmount(side === 'buy' ? '0.05' : '1000');
                reset();
              }}
            >
              {side}
            </button>
          ))}
        </div>

        {stage === 'receipt' && receipt ? (
          <div className="space-y-3">
            <div className="state-card state-card--ok">
              <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-medium">DEMO fill recorded locally</p>
                <p className="text-[12px]">No transaction was sent, no wallet was asked to sign, and no funds moved.</p>
              </div>
            </div>
            <dl className="space-y-1.5 text-[12.5px]">
              <Row label="Side" value={receipt.kind === 'buy' ? `Buy ${token.symbol}` : `Sell ${token.symbol}`} />
              <Row label={receipt.kind === 'buy' ? 'Spend' : 'Sell'} value={receipt.kind === 'buy' ? formatWeth(receipt.amountInRaw) : `${formatAmount(receipt.amountInRaw, 18, 2)} ${token.symbol}`} />
              <Row label="Receive" value={receipt.kind === 'buy' ? `${formatAmount(receipt.amountOutRaw, 18, 2)} ${token.symbol}` : formatWeth(receipt.amountOutRaw)} />
              <Row label="DEMO reference" value={<span className="font-mono">{receipt.hash}</span>} />
              <Row label="Recorded" value={new Date(receipt.at).toISOString().replace('T', ' ').slice(0, 19) + ' UTC'} />
            </dl>
            <p className="text-[11.5px] text-zinc-500">
              A real trade needs a connected wallet, a reviewed quote and a signature. The receipt would then live at{' '}
              <span className="font-mono">/transactions/91342/&lt;hash&gt;</span>.
            </p>
            <button type="button" className="btn btn--secondary btn--block" onClick={() => { reset(); setReceipt(null); }}>
              Trade again
            </button>
          </div>
        ) : stage === 'review' && quote ? (
          <div className="space-y-3">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3">
              <p className="text-[11px] uppercase tracking-wide text-zinc-500">Review order</p>
              <p className="mt-1 text-[14px] font-semibold">
                {kind === 'buy' ? (
                  <>
                    {formatWeth(quote.amountInRaw)} → {formatAmount(quote.amountOutRaw, 18, 2)} {token.symbol}
                  </>
                ) : (
                  <>
                    {formatAmount(quote.amountInRaw, 18, 2)} {token.symbol} → {formatWeth(quote.amountOutRaw)}
                  </>
                )}
              </p>
            </div>
            <dl className="space-y-1.5 text-[12.5px]">
              <Row label="Curve fee (1.00%)" value={kind === 'buy' ? formatWeth(quote.feeRaw) : formatWeth(quote.feeRaw)} />
              <Row label="Minimum received (1% slippage)" value={kind === 'buy' ? `${formatAmount(quote.minOutRaw, 18, 2)} ${token.symbol}` : formatWeth(quote.minOutRaw)} />
              <Row label="Price impact" value={formatBps(quote.priceImpactBps)} />
              <Row label="Quote expiry" value="20 minutes (settings default)" />
              <Row label="Network" value="GIWA Sepolia · 91342" />
            </dl>
            {quote.priceImpactBps > 300 && (
              <Notice tone="warn" title="High price impact">
                This order moves the curve more than 3%. Consider a smaller amount; the quote is not a promise.
              </Notice>
            )}
            <div className="flex gap-2">
              <button type="button" className="btn btn--secondary flex-1" onClick={reset}>
                Back
              </button>
              {wallet.address ? (
                <button type="button" className="btn btn--primary flex-1" onClick={simulateFill}>
                  Sign in wallet (not wired)
                </button>
              ) : (
                <button type="button" className="btn btn--primary flex-1" onClick={simulateFill}>
                  Record DEMO fill
                </button>
              )}
            </div>
            {wallet.address && (
              <p className="text-[11px] text-amber-700">
                Live signing is not enabled: no reviewed deployment or approved Config is configured. “Sign in wallet” also records a DEMO fill so the receipt state stays testable.
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="field">
              <div className="flex items-baseline justify-between">
                <label htmlFor="trade-amount" className="label">
                  {kind === 'buy' ? 'You pay (WETH)' : `You sell (${token.symbol})`}
                </label>
                <span className="text-[11px] text-zinc-500">
                  Balance: {kind === 'buy' ? (wallet.address ? 'wallet read not wired' : scenario.roles.length > 0 ? 'DEMO 0.42 WETH' : '—') : `${formatAmount(balanceBase, 18, 2)} ${token.symbol}`}
                </span>
              </div>
              <div className="relative">
                <input
                  id="trade-amount"
                  className="input pr-16 font-mono"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    setError(null);
                  }}
                  aria-describedby="trade-amount-hint"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-zinc-500">{kind === 'buy' ? 'WETH' : token.symbol}</span>
              </div>
              <div className="flex gap-1">
                {(kind === 'buy' ? ['0.01', '0.05', '0.1'] : ['25', '50', '100']).map((preset) => (
                  <button key={preset} type="button" className="chip text-[11px]" onClick={() => { setAmount(preset); setError(null); }}>
                    {kind === 'buy' ? `${preset} WETH` : `${preset}%`}
                  </button>
                ))}
              </div>
              <p id="trade-amount-hint" className="hint">
                {parsed === null ? 'Enter a positive amount with up to 18 decimals.' : kind === 'buy' ? 'Quote is computed against the curve reserves with bigint arithmetic.' : 'Selling returns WETH after the curve fee.'}
              </p>
            </div>

            <div className="rounded-lg border border-zinc-200 bg-zinc-50/70 p-3 text-[12.5px]">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500">You receive (est.)</span>
                <span className="font-mono">
                  {quote ? (kind === 'buy' ? `${formatAmount(quote.amountOutRaw, 18, 2)} ${token.symbol}` : formatWeth(quote.amountOutRaw)) : '—'}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-zinc-500">Curve price</span>
                <span className="font-mono">{price === null ? 'Unavailable' : `${formatAmount(price, 18, 12)} WETH`}</span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-zinc-500">Price impact</span>
                <span className="font-mono">{quote ? formatBps(quote.priceImpactBps) : '—'}</span>
              </div>
            </div>

            {error && <Notice tone="error">{error}</Notice>}
            {wrongNetwork && (
              <Notice tone="warn" title="Wrong network">
                Switch the wallet to GIWA Sepolia ({91342}) before trading. No quote is signed on another chain.
              </Notice>
            )}
            {insufficient && <Notice tone="warn" title="Insufficient balance">You cannot sell more than the balance shown for this DEMO account.</Notice>}

            {!canActCommercially ? (
              <div className="space-y-2">
                <Notice tone="info" title="Connect to trade">
                  Quotes are visible to visitors. Requesting an account, approving and signing happen only after you connect a wallet or pick a DEMO role with an account.
                </Notice>
                <ConnectButton label="Connect wallet to trade" />
                <Link href="/get-started" className="btn btn--secondary btn--block">
                  Wallet &amp; network guide
                </Link>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn--primary btn--block"
                disabled={!quote || insufficient || wrongNetwork}
                onClick={() => {
                  if (!quote) {
                    setError('Enter a valid amount to get a quote.');
                    return;
                  }
                  setStage('review');
                  setError(null);
                }}
              >
                Review order <ArrowRight aria-hidden className="h-4 w-4" />
              </button>
            )}

            <p className="text-[11px] leading-relaxed text-zinc-500">
              DEMO curve. The fee, slippage and price impact are computed from fictional reserves. A live trade would use the SDK quote, an explicit approval step and a signature you review in the wallet.
            </p>
          </div>
        )}

        {stage === 'quote' && wallet.status === 'connecting' && (
          <p className="mt-2 flex items-center gap-1 text-[11.5px] text-zinc-500">
            <Loader2 aria-hidden className="h-3 w-3 animate-spin" /> Waiting for the wallet…
          </p>
        )}
        {stage === 'quote' && wallet.status === 'error' && wallet.error && (
          <p className="mt-2 flex items-start gap-1 text-[11.5px] text-red-700" role="alert">
            <AlertTriangle aria-hidden className="mt-0.5 h-3 w-3 shrink-0" /> {wallet.error}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-zinc-200 px-3.5 py-2 text-[11px] text-zinc-500">
        <span>Quote source: DEMO curve reserves</span>
        <button type="button" className="inline-flex items-center gap-1 hover:text-zinc-800" onClick={reset}>
          <RefreshCw aria-hidden className="h-3 w-3" /> Reset
        </button>
      </div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <dt className="text-zinc-500">{label}</dt>
      <dd className="text-right font-mono">{value}</dd>
    </div>
  );
}
