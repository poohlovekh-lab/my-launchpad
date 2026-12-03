# Setup required

Everything below is deliberately unfinished. Each item blocks a specific live behaviour; none is hidden behind a fake success state. Status values follow `docs/feature-coverage.json`.

## 1. Graduation Config (blocks live Create)

| Needed | Why |
| --- | --- |
| Registered Config identity: chain + registry + `configId` + `configHash` | `standard-6-5-weth` is a recommended target with `registeredConfigId: null` |
| Owner signature on the registration | An on-chain Config is not automatically approved by this owner |
| Recipients: migration partner, fee vault, creator fee recipient | Recipients are policy fields the owner has not supplied |
| Fee split / bps | Same |
| Total supply, decimals, sale / locked / migration allocations | Needed for the budget invariants |
| Curve segments, start/terminal price, per-segment quote capacity | Proves the 6.5 WETH target is reachable |
| Migration fee, destination model/range/liquidity | Proves the pool can be initialised at the terminal price |
| LP lock ratio, locked-base vesting schedule | Same |

**Blocked identity:** chain `91342`, Registry `0x6d043014972b87406C4757a5f2d655A24e0b0aF9`, Config `6`, hash `0x6048908774397e0691bb0e19f72dabb790eb0d892d6081d3622b39e7f738e667` — never use for new launches, even if enabled. Do not silently substitute Config #10; #4/#5 are not quick defaults.

Status: **blocked-by-configuration** → `docs/graduation-policy-coverage.json`.

## 2. Verified Ammora deployment (blocks all writes)

No deployment attestation, Registry capability read or role qualification was performed. SDK `0.3.9` is pinned and its types are used, but no SDK call path is wired. “Address is not zero” is not a capability proof.

Status: **blocked-by-deployment**.

## 3. Media storage provider (blocks live metadata publication)

Local DEMO storage works and is validated. Live publication needs one external provider connected with server-side credentials, a real upload and an anonymous readback identity check.

- Recommended image default: **Cloudinary**
- Alternatives: **Supabase Storage**, **Pinata public IPFS**
- Local assets are marked `liveEligible: false` and can never be live metadata.

Status: **blocked-by-configuration** → `docs/media-storage-coverage.json`.

## 4. TradingView Advanced Charts (blocks the requested engine)

`requestedEngine: tradingview-advanced-charts`. No licensed assets are present and none are fetched or committed. The app renders a **Lightweight Charts 4.2.3** preview with the required attribution and the label `SETUP_REQUIRED_ADVANCED_CHARTS_ACCESS`. The Advanced Datafeed contract is implemented against the same adapter so a future wiring is a swap.

Status: **blocked** → `docs/chart-coverage.json`.

## 5. Indexed history + holder analytics

No indexer/worker, no OHLCV service, no holder dataset. DEMO charts are deterministic fixtures and the live adapter returns an explicit `unavailable` instead of falling back to fixtures. Holder analytics, leaderboards and P&L stay hidden/explained rather than zero.

## 6. Operator authentication (blocks server mutations)

`OPERATOR_TOKEN` is not configured. Every `PATCH /api/settings` and `POST /api/deploy/status` returns 403 until it exists in the hosting secret store. The DEMO role selector grants nothing server-side.

## 7. Deployment provider (blocks publishing)

DEMO preview cannot invoke a deployment. No provider credentials, target approval, cost quote or rollback plan exist. `/api/deploy/status` reports blockers and `canDeploy: false`, and the Deploy action is disabled.

## 8. Owner-supplied policies and support channel

- Terms and privacy pages are **drafts**, clearly marked not approved. Publishing needs owner text, entity name, governing law and a data-protection contact.
- No support channel (email, chat, ticket queue) is configured. The Report dialog says plainly that nothing is delivered. No contact is invented.
- Rewards programme: **not configured**. No points, airdrop or APR is shown.

## 9. Environment used to author this build

The authoring sandbox enforces a ~300 MB memory cap and ships without Node.js. A Node 24 runtime was downloaded and `npx tsc --noEmit` passes in strict mode, and `npm install` resolves the dependency graph. `next build` and a browser session could **not** run here; that is why execution evidence is recorded as `not-executed` rather than claimed. CI (`.github/workflows/ci.yml`) runs `npm install`, `npx tsc --noEmit`, `npm run build` and a route smoke test on Node 24.
