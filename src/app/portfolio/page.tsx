import type { Metadata } from 'next';
import Link from 'next/link';
import { CHAIN_ID } from '@/config/chain';
import { formatAmount, formatWeth, shortenAddress } from '@/lib/amounts';
import { pricePerTokenRaw } from '@/lib/graduation';
import { DEMO_HOLDINGS, DEMO_LIQUIDITY_POSITIONS, DEMO_REVENUE_SOURCES, DEMO_VESTING_LOCKS } from '@/lib/fixtures/account';
import { findTokenBySymbol } from '@/lib/fixtures/tokens';
import { AccountGate } from '@/components/account/account-gate';
import { Badge, InlineLink, KeyValue, Notice, PageHeader, Section, Stat, TableShell } from '@/components/ui/kit';

export const metadata: Metadata = { title: 'My portfolio' };

export default function PortfolioPage() {
  const claimableFees = DEMO_REVENUE_SOURCES.reduce((sum, source) => sum + source.claimableRaw, 0n);
  const totalHeld = DEMO_HOLDINGS.reduce((sum, holding) => {
    const token = findTokenBySymbol(holding.symbol);
    const price = token ? pricePerTokenRaw(token.curveState.quoteReserve, token.curveState.baseReserve) : null;
    if (!token || price === null) return sum;
    return sum + (holding.balanceRaw * price) / 10n ** 18n;
  }, 0n);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Account"
        title="My portfolio"
        description="Holdings, LP positions, claimable fees and releases in one place. Valuation coverage is stated per row; P&L is hidden unless cost basis is reconciled."
      />

      <AccountGate
        title="Connect to see your portfolio"
        description="Holdings, positions and claims belong to an account. Connect a wallet, or switch the DEMO role to Holder to preview a populated portfolio."
      >
        <div className="space-y-4">
          <div className="card grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
            <Stat label="Tokens held" value={String(DEMO_HOLDINGS.length)} sub="DEMO balances" />
            <Stat label="Estimated value" value={formatWeth(totalHeld, 4)} sub="curve marks only" />
            <Stat label="Claimable fees" value={formatWeth(claimableFees, 4)} sub="FeeVault + LP + partner" />
            <Stat label="Valuation coverage" value="3 of 4" sub="HBRD uses a pool mark" mono={false} />
          </div>

          <Section title="Holdings" description="Every row states how it was valued. A missing cost basis hides P&L instead of inventing it.">
            <TableShell minWidth={680}>
              <table className="data-table">
                <caption className="sr-only">Token holdings with valuation coverage</caption>
                <thead>
                  <tr>
                    <th scope="col">Token</th>
                    <th scope="col">Balance</th>
                    <th scope="col">Valuation method</th>
                    <th scope="col">Cost basis</th>
                    <th scope="col">P&amp;L</th>
                    <th scope="col" className="text-right">Open</th>
                  </tr>
                </thead>
                <tbody>
                  {DEMO_HOLDINGS.map((holding) => {
                    const token = findTokenBySymbol(holding.symbol);
                    return (
                      <tr key={holding.token}>
                        <td>
                          <p className="text-[13px] font-medium">{holding.name}</p>
                          <p className="text-[11.5px] text-zinc-500">{holding.symbol}</p>
                        </td>
                        <td className="num">{formatAmount(holding.balanceRaw, 18, 2)}</td>
                        <td>
                          <Badge tone={holding.valuation === 'unavailable' ? 'warn' : 'neutral'}>
                            {holding.valuation === 'curve-mark' ? 'Curve mark' : holding.valuation === 'pool-mark' ? 'Pool mark' : 'Unavailable'}
                          </Badge>
                        </td>
                        <td className="max-w-[220px] text-[11.5px] text-zinc-600">{holding.costBasisNote}</td>
                        <td className="text-[11.5px] text-zinc-500">Hidden</td>
                        <td className="text-right">
                          {token ? (
                            <Link href={`/launch/${CHAIN_ID}/${token.token}`} className="btn btn--secondary btn--sm">
                              Trade
                            </Link>
                          ) : (
                            <span className="text-[11.5px] text-zinc-500">Unavailable</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableShell>
            <p className="mt-2 text-[11px] text-zinc-500">
              P&amp;L requires a reconciled cost basis with a stated method and window. It is a conditional feature here, so it shows “Hidden” rather than a made-up number.
            </p>
          </Section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Section title="Liquidity positions" description="ARL and ALMM positions owned by this account.">
              <ul className="divide-y divide-zinc-100">
                {DEMO_LIQUIDITY_POSITIONS.map((position) => (
                  <li key={position.positionKey} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium">
                        {position.token0.symbol} / {position.token1.symbol}{' '}
                        <span className="text-[11px] uppercase text-zinc-500">{position.model}</span>
                      </p>
                      <p className="text-[11.5px] text-zinc-500">
                        {formatAmount(position.token0.amountRaw, 18, 2)} {position.token0.symbol} · {formatWeth(position.token1.amountRaw, 3)} · fees {formatWeth(position.feesQuoteRaw, 4)}
                      </p>
                    </div>
                    <Link href={`/liquidity/${CHAIN_ID}/${position.model}/${position.positionKey}`} className="btn btn--secondary btn--sm shrink-0">
                      Manage
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>

            <Section title="Claimable & releases" description="Separate from market value.">
              <KeyValue
                rows={[
                  { label: 'Claimable fees', value: <span className="font-mono">{formatWeth(claimableFees, 4)}</span> },
                  { label: 'Release locks', value: `${DEMO_VESTING_LOCKS.filter((lock) => lock.claimedRaw < lock.totalRaw).length} active`, mono: false },
                  { label: 'Next release', value: 'Cliff ends 2027-01-04 (DEMO)', mono: false },
                ]}
              />
              <div className="mt-2 flex gap-2">
                <InlineLink href="/revenue">Revenue &amp; claims</InlineLink>
                <InlineLink href="/vesting">Token releases</InlineLink>
              </div>
            </Section>
          </div>

          <Notice tone="info" title="What is not shown">
            No P&amp;L, no leaderboard rank and no USD total: each needs a stated method or a sourced rate. The portfolio does not promise email or push alerts; activity here is in-app only.
          </Notice>
        </div>
      </AccountGate>
    </div>
  );
}
