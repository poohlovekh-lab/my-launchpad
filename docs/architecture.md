# Architecture

## Shape

```
src/
  app/                     route segments (27 pages) + 6 API routes
  components/              client and server components, grouped by feature
    providers/             DEMO scenario context, EIP-6963/EIP-1193 wallet context
    chart/                 Lightweight Charts boundary
    token/ tokens/ create/ creator/ account/ vesting/ terminal/ operator/ commands/ settings/ onboarding/ ui/
  config/                  site (brand), chain, graduation policy, navigation-free
  data/commands.ts         generated 203-command inventory
  lib/
    amounts.ts             bigint formatting/parsing (viem formatUnits/parseUnits)
    graduation.ts          phase semantics, progress, blocked Config, budget invariants
    chart/adapter.ts       dataset key, deterministic DEMO bars, Advanced Datafeed contract
    vesting.ts             linear release + cliff math
    fixtures/              tokens, scenarios, account data (fictional, typed)
    server/                store (fs + temp fallback), images (byte validation), settings, operator auth
    types.ts               domain types derived from the pinned SDK vocabulary
```

## Boundaries

- **Server components** render public content and read settings/fixtures. They never touch `window`.
- **Client components** own wallet, chart, upload, dialogs and local preferences. They import only client-safe modules; no client file imports `src/lib/server/*` (checked).
- **API routes** are `force-dynamic`, Node runtime, and validate their input: uploads inspect bytes, drafts reject secret-like keys, operator writes check a server token with `timingSafeEqual`.
- **No secret** appears in `NEXT_PUBLIC_*`, a client bundle, a draft or a response body.

## Data flow

1. A route validates `chainId` / address / hash parameters before rendering.
2. Domain data comes from **typed DEMO fixtures** (bigint amounts). The same module is used by server and client so no BigInt crosses the RSC boundary.
3. The chart adapter derives bars from the token's own reserves; the last close is pinned to the reserve-implied price so the chart and graduation panel cannot disagree.
4. Where a live read would be required (indexer, holder analytics, USD rate, LP/earn modules), the UI shows **Unavailable** with a reason — never a fixture fallback in live mode.

## Graduation model

- `phaseFromStatus`: 0/1 → curve, 2 → migration-ready, 3 → graduated, else unknown. `status >= 2` is never used for “graduated”.
- Progress = `quoteReserve / migrationQuoteThreshold` for **that curve**. The 6.5 WETH wording appears only when the threshold equals `6500000000000000000n`.
- `checkBlockedConfig` requires chain + registry + configId + configHash to match exactly, and blocks Config #6 in the planner, the wizard review and saved-draft revalidation.
- `validateCurveBudget` enforces, in bigint: total supply coverage, post-fee migration quote, base reserve at migration, nonzero derived migration base, and reachability of the target within full-curve capacity.

## Money handling

- All amounts cross JSON/DB boundaries as decimal strings and are computed as `bigint`.
- `formatUnits`/`parseUnits` (viem) are the only conversion points; floats appear only in chart display values after validation.
- Price is derived from reserves (`quoteReserve * 10^18 / baseReserve`), never stored as a float.

## Wallet and transactions

- EIP-6963 announce/request discovery, EIP-1193 `window.ethereum` fallback.
- `eth_requestAccounts` only on an explicit click; `accountsChanged`, `chainChanged`, `disconnect` handled; wrong network is a state with an explicit switch (plus `wallet_addEthereumChain` fallback).
- No live write exists. The DEMO trade panel follows quote → review → DEMO receipt and says so at every step. A future live path keeps the transaction state machine: disconnected / wrong-network / unsupported / blocked / preview-ready / awaiting-signature / submitted / confirming / reconciling / verified / reverted / rejected / unknown, with a journal before submit and the hash stored immediately.

## Storage

- `LAUNCHPAD_DATA_DIR` → `.data/` → OS temp, probed for writability at first use.
- Atomic JSON writes (temp + rename) for settings and drafts; assets get unique ids and immutable cache headers.
- Readiness reports `durable: false` on a read-only host instead of claiming persistence.

## Accessibility and layout

- One UI font stack and one monospace stack; no webfont fetch at build.
- Skip link, focus-visible rings, labelled controls, `aria-pressed`/`aria-selected`, keyboard Escape closes dialogs, progress bars expose `aria-valuenow`.
- 360 px: no horizontal page scroll; wide tables scroll inside their own container; chart toolbar wraps; trade panel is never sticky over the chart.
