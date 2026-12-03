# My Launchpad

An Ammora launchpad application for **GIWA Sepolia (chain 91342)**, built with **Next.js 15 App Router + React 19 + strict TypeScript + Tailwind CSS v4 + viem + `@ammora-protocol/sdk@0.3.9` + Lightweight Charts**.

The app is a complete, clickable **DEMO** of all 27 declared launchpad routes. It deliberately does **not** pretend to be a live deployment: no transaction is signed, no funds move, and every fixture is labelled. Everything that would require an owner decision — a registered graduation Config, recipients, fee split, a media provider, a deployment target — is shown as a blocker with a specific setup action.

> Read [`SETUP_REQUIRED.md`](./SETUP_REQUIRED.md) before presenting this as a production product.
> Operators should start with [`OWNER_GUIDE.md`](./OWNER_GUIDE.md).

---

## What is here

| Area | State |
| --- | --- |
| 27 declared routes | **Implemented** (`docs/page-coverage.json`: 27/27) |
| Brand and design | Light, graphite `#18181B`, restrained violet `#6D28D9`, white/grey cards, responsive 360 px → desktop, English UI |
| Graduation policy | `standard-6-5-weth`, raw `6500000000000000000`, Config #6 blocked, bigint budget validators |
| Charts | TradingView **Lightweight** preview; Advanced Charts is `SETUP_REQUIRED_ADVANCED_CHARTS_ACCESS` |
| Wallet | EIP-6963 discovery + EIP-1193 fallback, GIWA Sepolia switch/add, wrong-network states |
| Storage | Real multipart uploads to durable local storage (temp fallback), byte-level validation, anonymous readback |
| APIs | `/api/health`, `/api/settings`, `/api/drafts`, `/api/storage/upload`, `/api/storage/asset/[id]`, `/api/deploy/status` |
| Live trading / deployment | **Intentionally unavailable** and explained in the UI |

Excluded by design: Community page, token discussion tabs, social feed, comments, posting and chat infrastructure. Owner-configured social links remain plain metadata.

## Quick start

Requirements: **Node 24** on macOS, Linux or WSL (the reference launcher rejects native Windows), and npm.

```bash
# 1. Install once to create package-lock.json (the repo ships without a lock
#    because the build sandbox had no Node.js; CI does the same).
npm install --no-audit --no-fund

# 2. Type-check, run domain checks, build
npx tsc --noEmit
npm run test:domain
npm run build

# 3. Start the full local stack (installs from the lock if needed, then verifies
#    /api/health, /api/deploy/status and /api/settings before printing the URL)
npm run start:local
# or: npm run start:local -- --port 3100
```

`npm run start:local` prints the preview URL and DEMO deep links, then keeps the server alive. Stop it with Ctrl+C; the helper stops the process group it created and removes its lock file. It never provisions a remote resource.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Production server |
| `npm run start:local` | Orchestrated local preview with readiness checks (`scripts/start-local.mjs`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test:domain` | 50 dependency-free checks: graduation bigint policy, blocked Config, budget invariants, phase semantics, chart adapter determinism, vesting, upload byte validation, storage round-trip |

## DEMO scenarios

The header has a `DEMO MODE` badge and a **DEMO role** selector, separate from `Connect wallet`:

| Scenario | What it shows |
| --- | --- |
| Visitor | No wallet, no roles; wallet-required pages show a connect prompt |
| Holder | Holdings, LP positions, activity, trade receipt flow, claimable fees |
| Creator | Three launches, a resumable draft, earnings vs market value, setup issues |
| Recipient | Release locks, eligible and zero-claimable states |
| Operator | Operator tabs render; mutations still require the server token |
| Recovery | Pending migration and an unknown-outcome transaction to reconcile |
| Data failure | Every metric shows “Unavailable” with retry — never mock values |

Selecting a role never connects a wallet, signs or spends.

## Routes

`/` · `/launches` · `/watchlist` · `/launch/[chainId]/[token]` · `/create` · `/create/result/[chainId]/[hash]` · `/profile/[chainId]/[address]` · `/portfolio` · `/activity` · `/creator` · `/creator/[chainId]/[token]` · `/revenue` · `/vesting` · `/vesting/[chainId]/[lock]` · `/liquidity` · `/liquidity/[chainId]/[model]/[positionKey]` · `/earn` · `/earn/[module]/[chainId]/[contract]` · `/transactions/[chainId]/[hash]` · `/settings` · `/get-started` · `/help` · `/terms` · `/privacy` · `/operator` · `/terminal` · `/rewards`

## Branding

Edit `src/config/site.ts` for the built-in default, or change it at `/operator → Branding` (writes require the server's `OPERATOR_TOKEN`; see `.env.example`). Nothing is hard-coded in page copy: the header and footer read the stored brand.

## Documentation map

- `OWNER_GUIDE.md` — operator walk-through with the real button names
- `SETUP_REQUIRED.md` — everything that is not finished and why
- `docs/page-coverage.json` — 27 routes with files, states and exclusions
- `docs/feature-coverage.json` — all 203 SDK commands, each `reference-only` with a reason
- `docs/graduation-policy-coverage.json` — policy identity, invariants, regression cases
- `docs/chart-coverage.json` — engine, dataset key, intervals, blocked gates
- `docs/media-storage-coverage.json` — provider state, limits, publication gate
- `docs/wallet-coverage.json` — discovery, network, states, what is not enabled
- `docs/local-stack-coverage.json` — startup, persistence, evidence
- `docs/architecture.md`, `docs/release-readiness.md`
- `docs/sources/` — the untouched Ammora spec snapshot (never hand-edit)

## Honesty rules this build follows

- No mock value replaces a failed live read; unavailable is shown as unavailable.
- Status 2 (ready to migrate) is not graduated; only status 3 with a pool is.
- A token with its own threshold is never relabelled 6.5 WETH.
- A local upload is never live token metadata.
- No invented support inbox, contact, points balance, APR or report delivery.
- Nothing is signed, sent or published from this build.
