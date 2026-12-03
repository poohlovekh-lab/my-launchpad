/**
 * Domain checks that do not need a browser or a Next.js server.
 *
 * Run: npm run test:domain
 * (compiles to CommonJS in .tmp-test with tsconfig.test.json, then executes.)
 */
import { GRADUATION_PROFILE, BLOCKED_CONFIGS } from '@/config/graduation';
import {
  checkBlockedConfig,
  describeGraduation,
  phaseFromStatus,
  pricePerTokenRaw,
  usesStandardTarget,
  validateCurveBudget,
} from '@/lib/graduation';
import { formatBps, formatWeth, progressBps, tryParseAmount } from '@/lib/amounts';
import { findTokenBySymbol } from '@/lib/fixtures/tokens';
import { buildDataset, buildDemoBars, datasetKey } from '@/lib/chart/adapter';
import { claimableRaw, vestedRaw } from '@/lib/vesting';
import { DEMO_VESTING_LOCKS } from '@/lib/fixtures/account';

const results: string[] = [];
const check = (name: string, ok: boolean, detail = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);

/* Graduation policy identity ------------------------------------------------ */
check('raw target literal is exact', GRADUATION_PROFILE.migrationQuoteThresholdRaw === 6500000000000000000n, GRADUATION_PROFILE.migrationQuoteThresholdRaw.toString());
check('18-decimal parse round-trip', tryParseAmount('6.5', 18) === 6500000000000000000n);
check('display shows 6.5 WETH', formatWeth(6500000000000000000n) === '6.5 WETH', formatWeth(6500000000000000000n));
check('17-decimal input cannot fake 6.5', tryParseAmount('6.50000000000000000', 17) !== 6500000000000000000n);
check('progress bps caps at 100%', progressBps(10n, 5n) === 10000 && progressBps(0n, 5n) === 0);

/* Lifecycle semantics ------------------------------------------------------- */
check('status 0/1 are curve', phaseFromStatus(0) === 'curve' && phaseFromStatus(1) === 'curve');
check('status 2 is ready, not graduated', phaseFromStatus(2) === 'migration-ready');
check('status 3 is graduated', phaseFromStatus(3) === 'graduated');
check('unknown status is unknown', phaseFromStatus(9) === 'unknown');

/* Config identity ----------------------------------------------------------- */
const registry = '0x6d043014972b87406C4757a5f2d655A24e0b0aF9';
const blocked = checkBlockedConfig({ chainId: 91342, registry, configId: '6', configHash: BLOCKED_CONFIGS[0]!.configHash.toUpperCase().replace('0X', '0x') });
check('Config #6 blocked, case-insensitive', blocked !== null);
const config10 = checkBlockedConfig({ chainId: 91342, registry, configId: '10', configHash: BLOCKED_CONFIGS[0]!.configHash });
check('Config #10 is not blocked as #10 (no silent substitute claim)', config10 === null);
const wrongChain = checkBlockedConfig({ chainId: 1, registry, configId: '6', configHash: BLOCKED_CONFIGS[0]!.configHash });
check('same identifiers on another chain do not match', wrongChain === null);

/* Budget invariants --------------------------------------------------------- */
const validPlan = validateCurveBudget({
  totalSupplyRaw: 1000000000000000000000000000n,
  worstCaseCurveBaseSoldRaw: 700000000000000000000000000n,
  grossMigrationBaseRequiredRaw: 100000000000000000000000000n,
  lockedBaseTotalRaw: 200000000000000000000000000n,
  grossMigrationQuoteRequiredRaw: 5000000000000000000n,
  postFeeMigrationQuoteRaw: 5500000000000000000n,
  migrationBaseReserveRaw: 300000000000000000000000000n,
  fullCurveQuoteCapacityRaw: 6600000000000000000n,
  migrationQuoteThresholdRaw: 6500000000000000000n,
});
check('reserved-base plan passes all invariants', validPlan.ok, validPlan.violations.map((v) => v.code).join(',') || 'clean');

const badPlan = validateCurveBudget({
  totalSupplyRaw: 900000000000000000000000000n,
  worstCaseCurveBaseSoldRaw: 700000000000000000000000000n,
  grossMigrationBaseRequiredRaw: 100000000000000000000000000n,
  lockedBaseTotalRaw: 200000000000000000000000000n,
  grossMigrationQuoteRequiredRaw: 5000000000000000000n,
  postFeeMigrationQuoteRaw: 4000000000000000000n,
  migrationBaseReserveRaw: 0n,
  fullCurveQuoteCapacityRaw: 3000000000000000000n,
  migrationQuoteThresholdRaw: 6500000000000000000n,
});
const badCodes = badPlan.violations.map((v) => v.code);
check('underfunded plan fails supply + quote', !badPlan.ok && badCodes.includes('TOTAL_SUPPLY_SHORT') && badCodes.includes('MIGRATION_QUOTE_SHORT'), badCodes.join(','));
check('unreachable target rejected', badCodes.includes('TARGET_UNREACHABLE'), badCodes.join(','));

const zeroBase = validateCurveBudget({
  totalSupplyRaw: 1000000000000000000000000000n,
  worstCaseCurveBaseSoldRaw: 700000000000000000000000000n,
  grossMigrationBaseRequiredRaw: 0n,
  lockedBaseTotalRaw: 200000000000000000000000000n,
  grossMigrationQuoteRequiredRaw: 0n,
  postFeeMigrationQuoteRaw: 0n,
  migrationBaseReserveRaw: 0n,
});
check('zero threshold still needs reserved destination base', !zeroBase.ok && zeroBase.violations.some((v) => v.code === 'BASE_RESERVE_SHORT' || v.code === 'ZERO_MIGRATION_BASE'), zeroBase.violations.map((v) => v.code).join(','));

/* Curve display honesty ----------------------------------------------------- */
const nmbc = findTokenBySymbol('NMBC')!;
const sble = findTokenBySymbol('SBLE')!;
const nmbcView = describeGraduation(nmbc.curveState, formatWeth);
check('6.5 WETH curve shows the standard label', nmbcView.followsStandardTarget && nmbcView.targetLabel.includes('6.5 WETH'), nmbcView.targetLabel);
check('progress matches reserve/threshold', nmbcView.progress === Number((nmbc.curveState.quoteReserve * 10000n) / 6500000000000000000n), String(nmbcView.progress));
const sbleView = describeGraduation(sble.curveState, formatWeth);
check('legacy curve keeps its own target', !sbleView.followsStandardTarget && sbleView.targetLabel.includes('0.05 WETH'), sbleView.targetLabel);
check('usesStandardTarget compares exact raw', usesStandardTarget(nmbc.curveState) && !usesStandardTarget(sble.curveState));

const price = pricePerTokenRaw(nmbc.curveState.quoteReserve, nmbc.curveState.baseReserve)!;
check('price comes only from reserves', price === (nmbc.curveState.quoteReserve * 10n ** 18n) / nmbc.curveState.baseReserve, price.toString());

/* Charts -------------------------------------------------------------------- */
const barsA = buildDemoBars(nmbc, '15m');
const barsB = buildDemoBars(nmbc, '15m');
check('demo candles are deterministic', barsA.length === 160 && barsA[0]!.close === barsB[0]!.close && barsA[159]!.close === barsB[159]!.close);
check('OHLC bounds and nonnegative volume hold', barsA.every((b) => b.high >= Math.max(b.open, b.close) && b.low <= Math.min(b.open, b.close) && b.volume >= 0));
check('15m buckets align to UTC seconds', barsA.every((b) => b.time % 900 === 0));
check('1D buckets align to 00:00 UTC', buildDemoBars(nmbc, '1d').every((b) => b.time % 86400 === 0));
check('last close pinned to reserve price', Math.abs(barsA[159]!.close / Number(price) * 1e18 - 1) < 1e-6, `${barsA[159]!.close}`);
const dataset = buildDataset(nmbc, '15m');
check('dataset key carries identity + resolution', datasetKey(dataset).includes('chain:91342') && datasetKey(dataset).includes(`token:${nmbc.token}`) && datasetKey(dataset).includes('res:15m'));
const other = buildDataset(findTokenBySymbol('HBRD')!, '15m');
check('different tokens get different keys', datasetKey(dataset) !== datasetKey(other));
check('graduated token uses pool venue', datasetKey(other).includes('venue:pool:'));

/* Vesting ------------------------------------------------------------------- */
const lock = DEMO_VESTING_LOCKS[0]!;
check('vesting is capped at total', vestedRaw(lock, Date.parse('2030-01-01T00:00:00Z')) === lock.totalRaw);
check('cliff blocks early vesting', vestedRaw(lock, Date.parse(lock.start) + 1000) === 0n);
check('claimable never negative', claimableRaw(lock, Date.parse('2026-12-03T20:00:00Z')) >= 0n);
const fullyClaimed = DEMO_VESTING_LOCKS[2]!;
check('fully claimed lock has zero claimable', claimableRaw(fullyClaimed) === 0n);

/* Formatting ---------------------------------------------------------------- */
check('thousands grouping keeps exactness', formatWeth(1234567890000000000000n, 2) === '1,234.56 WETH', formatWeth(1234567890000000000000n, 2));
check('bps formatting', formatBps(9015) === '90.2%' || formatBps(9015).startsWith('90'), formatBps(9015));
check('invalid amount rejected', tryParseAmount('1.2.3', 18) === null && tryParseAmount('-1', 18) === null);

const failed = results.filter((row) => row.startsWith('FAIL'));
console.log(results.join('\n'));
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) process.exitCode = 1;
