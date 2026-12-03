# Release readiness

Generated 2026-12-03 for My Launchpad. Status legend: **READY** = implemented and verifiable in this build; **BLOCKED** = needs an owner action or external qualification; **NOT RUN** = implemented but not executed in the authoring sandbox.

## Gates

| Gate | Status | Evidence / blocker |
| --- | --- | --- |
| 27 declared routes exist and render | READY (code) | `docs/page-coverage.json` 27/27 files present; `npx tsc --noEmit` passes |
| Strict TypeScript | READY | `tsc --noEmit` clean (Next 15 async `params`/`searchParams` typed, no module-scope browser access) |
| Domain & storage checks | READY | `npm run test:domain` — 36 logic + 14 server checks pass |
| Production build | NOT RUN here | Authoring sandbox caps memory at ~300 MB; `next build` aborts before compilation. CI runs it on Node 24 |
| Dependency graph resolves | READY | `npm install` completes; `package-lock.json` generated |
| Brand is editable in one file / operator screen | READY | `src/config/site.ts`, `/operator → Branding` (auth-gated) |
| Light, responsive, English UI | READY (code) | Design tokens in `globals.css`; 360 px layout rules; no dark theme |
| DEMO vs live separation | READY | Header DEMO badge + scenario selector; live adapter returns unavailable |
| Graduation policy 6.5 WETH + Config #6 block | READY | `src/config/graduation.ts`, `checkBlockedConfig`, wizard revalidation |
| Curve/migration budget invariants | READY (code) | `validateCurveBudget`, operator pass/fail presets |
| Live graduation Config | BLOCKED | No registered identity, recipients, fee split or owner signature |
| Chart preview | READY (code) | Lightweight Charts 4.2.3, 1m–1D, candles/line, volume, crosshair, fit/reset/fullscreen |
| Advanced Charts | BLOCKED | No licensed assets; `SETUP_REQUIRED_ADVANCED_CHARTS_ACCESS` |
| Indexed chart/trade/holder history | BLOCKED | No indexer or OHLCV service |
| Wallet discovery + network switch | READY (code) | EIP-6963 + EIP-1193, switch/add chain, wrong-network states |
| Live signing | BLOCKED | No verified deployment or approved transaction plan |
| Image upload + validation + readback | READY (code) | multipart route, magic-byte + dimension checks, immutable asset route |
| Live metadata publication | BLOCKED | Local assets are not live-eligible; no provider connected |
| Operator mutations | BLOCKED | `OPERATOR_TOKEN` unset → 403 by default |
| Deployment | BLOCKED | DEMO cannot deploy; no provider workflow, costs or rollback |
| 203-command inventory | READY (reference) | `/terminal` explorer + dry run; `docs/feature-coverage.json` all `reference-only` |
| Rewards programme | BLOCKED | Not configured; explicit “not configured” state |
| Terms / privacy | BLOCKED | Drafts only, owner approval pending |
| Support channel | BLOCKED | Not configured; no contact invented |
| Local full-stack persistence | NOT RUN here | `start:local` verifies health + storage + settings; cannot run in this sandbox |

## What was actually executed

- `npm install --no-audit --no-fund` — succeeded (117 packages).
- `npx tsc --noEmit` — succeeded with `strict: true` and `skipLibCheck: true`.
- `npm run test:domain` — **50/50 checks pass** (36 domain + 14 server), covering the graduation literal and invariants, blocked Config identity, phase semantics, chart adapter determinism, vesting math, image byte validation and storage round-trip.
- `next build` / `next dev` — attempted, aborted by the sandbox's ~300 MB per-process memory cap. No build error from the project was observed; none is claimed.

## Required before any public claim

1. Green CI (`npm install`, `tsc --noEmit`, `next build`, route smoke test).
2. A local run with `npm run start:local` and manual journeys: discover → token → chart → review (rejected in wallet) → receipt; create draft → resume; watchlist reload; wrong network switch.
3. Owner-supplied graduation Config, recipients and fee split; Config #6 regression re-run.
4. Connected media provider with anonymous readback.
5. Approved terms, privacy policy and a real support channel.
6. Deployment provider, cost approval and rollback plan.

Until then this is a **complete DEMO**, not a live launchpad.
