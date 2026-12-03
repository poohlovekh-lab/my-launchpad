import type { Metadata } from 'next';
import Link from 'next/link';
import { CHAIN_ID } from '@/config/chain';
import { formatAmount, formatWeth, shortenAddress } from '@/lib/amounts';
import { DEMO_LIQUIDITY_POSITIONS } from '@/lib/fixtures/account';
import { AccountGate } from '@/components/account/account-gate';
import { Badge, Notice, PageHeader, Section, Stat } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'Liquidity' };

export default function LiquidityPage() {
  const fees = DEMO_LIQUIDITY_POSITIONS.reduce((sum, position) => sum + position.feesQuoteRaw, 0n);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="LP"
        title="Liquidity"
        description="Available pools and your positions, labelled by model and owner. Each position opens its full management page; add, remove, claim and close are offered only where the module supports them."
      />

      <AccountGate
        title="Connect to see your positions"
        description="LP positions belong to an owner address. Connect a wallet, or switch the DEMO role to Holder (which includes an LP role)."
      >
        <div className="card grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
          <Stat label="Positions" value={String(DEMO_LIQUIDITY_POSITIONS.length)} sub="ARL + ALMM" />
          <Stat label="Unclaimed fees" value={formatWeth(fees, 4)} sub="across positions" />
          <Stat label="Locked" value={String(DEMO_LIQUIDITY_POSITIONS.filter((position) => position.locked).length)} sub="LP lock active" />
          <Stat label="Pools" value="3" sub="discovered pools (DEMO)" mono={false} />
        </div>

        <Section title="Your positions" description="positionKey resolves to the exact manager / pool / owner, not just an NFT id." padded={false}>
          <div className="scroll-x">
            <table className="data-table" style={{ minWidth: 860 }}>
              <caption className="sr-only">Liquidity positions</caption>
              <thead>
                <tr>
                  <th scope="col">Pool</th>
                  <th scope="col">Model</th>
                  <th scope="col">Position key</th>
                  <th scope="col">Assets</th>
                  <th scope="col">Range</th>
                  <th scope="col">Fees</th>
                  <th scope="col" className="text-right">Manage</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_LIQUIDITY_POSITIONS.map((position) => (
                  <tr key={position.positionKey}>
                    <td className="text-[12.5px] font-medium">
                      {position.token0.symbol} / {position.token1.symbol}
                    </td>
                    <td>
                      <Badge tone="neutral">{position.model.toUpperCase()}</Badge>
                    </td>
                    <td className="truncate-address max-w-[220px] truncate" title={position.positionKey}>
                      {position.positionKey}
                    </td>
                    <td className="num text-[11.5px]">
                      {formatAmount(position.token0.amountRaw, 18, 0)} {position.token0.symbol}
                      <br />
                      {formatWeth(position.token1.amountRaw, 3)}
                    </td>
                    <td className="text-[11.5px] text-zinc-600">
                      {position.rangeLabel} {position.locked && <Badge tone="warn">Locked</Badge>}
                    </td>
                    <td className="num">{formatWeth(position.feesQuoteRaw)}</td>
                    <td className="text-right">
                      <Link href={`/liquidity/${CHAIN_ID}/${position.model}/${encodeURIComponent(position.positionKey)}`} className="btn btn--secondary btn--sm">
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <div className="grid gap-4 lg:grid-cols-2">
          <Section title="Available pools" description="Deposit entry points">
            <ul className="divide-y divide-zinc-100 text-[12.5px]">
              <li className="flex items-center justify-between py-2">
                <span>HBRD / WETH · ARL · full range</span>
                <button type="button" className="btn btn--secondary btn--sm" disabled title="Deposit requires a reviewed SDK module, approval and signature.">
                  Add liquidity
                </button>
              </li>
              <li className="flex items-center justify-between py-2">
                <span>TDLF / WETH · ALMM · bins</span>
                <button type="button" className="btn btn--secondary btn--sm" disabled title="Deposit requires a reviewed SDK module, approval and signature.">
                  Add liquidity
                </button>
              </li>
              <li className="flex items-center justify-between py-2">
                <span>ATLG / WETH · ARL · full range</span>
                <button type="button" className="btn btn--secondary btn--sm" disabled title="Deposit requires a reviewed SDK module, approval and signature.">
                  Add liquidity
                </button>
              </li>
            </ul>
            <p className="mt-2 text-[11.5px] text-zinc-500">Pools are listed only when discovered and bound to a model; a pool address alone is not a deposit route.</p>
          </Section>

          <Section title="Model notes">
            <ul className="list-disc space-y-1 pl-4 text-[12px] text-zinc-600">
              <li><strong>ARL</strong> — full-range AMM position; add/remove/claim through the position manager.</li>
              <li><strong>ALMM</strong> — bin-based position; range is expressed as bins and rewards are claimed separately from fees.</li>
              <li>Closing a position requires no outstanding principal and no active lock. A locked position cannot be closed.</li>
            </ul>
            <p className="mt-2 text-[11.5px] text-zinc-500">
              Owner: <span className="font-mono">{shortenAddress(DEMO_LIQUIDITY_POSITIONS[0]!.owner)}</span> (DEMO)
            </p>
          </Section>
        </div>

        <Notice tone="info" title="Live actions are disabled">
          No verified ARL/ALMM deployment is bound for this app, so deposit, remove, claim and close are disabled with their reason. Unsupported actions explain the missing capability instead of pretending to work.
        </Notice>
      </AccountGate>
    </div>
  );
}
