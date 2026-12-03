import type { Address } from 'viem';
import { BLOCKED_CONFIGS, GRADUATION_PROFILE, type BlockedConfig } from '@/config/graduation';
import type { CurveState, LaunchPhase } from '@/lib/types';
import { progressBps } from '@/lib/amounts';

/**
 * V4 curve status semantics: 2 = ready to migrate, 3 = migrated.
 * `status >= 2` must never be collapsed into "Graduated" — 2 is ready, not done.
 */
export function phaseFromStatus(status: number): LaunchPhase {
  switch (status) {
    case 0:
    case 1:
      return 'curve';
    case 2:
      return 'migration-ready';
    case 3:
      return 'graduated';
    default:
      return 'unknown';
  }
}

export function isReadyToMigrate(status: number): boolean {
  return status === 2;
}

export function isMigrated(status: number): boolean {
  return status === 3;
}

/** The curve's own target, or null when the policy uses a price target instead. */
export function curveTargetRaw(curve: CurveState): bigint | null {
  return curve.migrationQuoteThreshold > 0n ? curve.migrationQuoteThreshold : null;
}

export function progressForCurve(curve: CurveState): number | null {
  const target = curveTargetRaw(curve);
  if (target === null) return null;
  return progressBps(curve.quoteReserve, target);
}

export function remainingRaw(curve: CurveState): bigint | null {
  const target = curveTargetRaw(curve);
  if (target === null) return null;
  return target > curve.quoteReserve ? target - curve.quoteReserve : 0n;
}

/**
 * True only when this curve's actual threshold equals the recommended 6.5 WETH
 * profile. Anything else keeps its own target in the UI.
 */
export function usesStandardTarget(curve: CurveState): boolean {
  return curve.migrationQuoteThreshold === GRADUATION_PROFILE.migrationQuoteThresholdRaw;
}

export type GraduationDisplay = {
  followsStandardTarget: boolean;
  targetRaw: bigint | null;
  /** e.g. "3.41 / 6.5 WETH" only for a real 6.5 WETH threshold. */
  targetLabel: string;
  progress: number | null;
  remainingLabel: string | null;
  phase: LaunchPhase;
  readyToMigrate: boolean;
  migrated: boolean;
  note: string;
};

/**
 * Progress is always shown against the curve's *actual* target. Existing
 * launches keep their own thresholds; the 6.5 WETH wording is not pasted onto
 * a curve that never had that target.
 */
export function describeGraduation(curve: CurveState, formatWeth: (raw: bigint) => string): GraduationDisplay {
  const phase = phaseFromStatus(curve.status);
  const target = curveTargetRaw(curve);
  const standard = usesStandardTarget(curve);
  const progress = progressForCurve(curve);
  const remaining = remainingRaw(curve);

  if (target === null) {
    return {
      followsStandardTarget: false,
      targetRaw: null,
      targetLabel: 'Price-target policy (not configured)',
      progress: null,
      remainingLabel: null,
      phase,
      readyToMigrate: phase === 'migration-ready',
      migrated: phase === 'graduated',
      note:
        'This curve has a zero migration quote threshold. Its policy uses another trigger; a 6.5 WETH progress bar would be false here.',
    };
  }

  if (standard) {
    return {
      followsStandardTarget: true,
      targetRaw: target,
      targetLabel: `${formatWeth(curve.quoteReserve)} / ${GRADUATION_PROFILE.targetHuman} WETH`,
      progress,
      remainingLabel: remaining === null || remaining === 0n ? 'Target reached' : `${formatWeth(remaining)} remaining`,
      phase,
      readyToMigrate: phase === 'migration-ready',
      migrated: phase === 'graduated',
      note:
        phase === 'graduated'
          ? 'Migrated: a canonical pool and migration receipt must both be verified before this is shown as complete.'
          : phase === 'migration-ready'
            ? 'Ready to migrate means the curve is ready for a separate migration transaction — not a completed pool.'
            : GRADUATION_PROFILE.metricExplainer,
    };
  }

  return {
    followsStandardTarget: false,
    targetRaw: target,
    targetLabel: `${formatWeth(curve.quoteReserve)} / ${formatWeth(target)}`,
    progress,
    remainingLabel: remaining === null || remaining === 0n ? 'Target reached' : `${formatWeth(remaining)} remaining`,
    phase,
    readyToMigrate: phase === 'migration-ready',
    migrated: phase === 'graduated',
    note: 'This curve has its own target, preserved from launch. It is not the recommended 6.5 WETH profile.',
  };
}

export function checkBlockedConfig(input: {
  chainId: number;
  registry: string;
  configId: string;
  configHash: string;
}): BlockedConfig | null {
  const normalise = (value: string) => value.trim().toLowerCase();
  return (
    BLOCKED_CONFIGS.find(
      (blocked) =>
        blocked.chainId === input.chainId &&
        normalise(blocked.registry) === normalise(input.registry) &&
        blocked.configId === String(input.configId).trim() &&
        normalise(blocked.configHash) === normalise(input.configHash),
    ) ?? null
  );
}

/** Convenience: the quarantined identity as the Create planner sees it. */
export function isQuarantinedConfigId(configId: string | number | bigint): boolean {
  return String(configId).trim() === '6';
}

export type CurveBudgetPlan = {
  totalSupplyRaw: bigint;
  worstCaseCurveBaseSoldRaw: bigint;
  grossMigrationBaseRequiredRaw: bigint;
  lockedBaseTotalRaw: bigint;
  grossMigrationQuoteRequiredRaw: bigint;
  postFeeMigrationQuoteRaw: bigint;
  migrationBaseReserveRaw: bigint;
  /** Full-curve quote capacity: prove the curve can collect the target. */
  fullCurveQuoteCapacityRaw?: bigint;
  migrationQuoteThresholdRaw?: bigint;
};

export type BudgetCheck = { ok: boolean; violations: { code: string; message: string }[] };

/**
 * Bigint-only reconciliation. Structural SDK/registry validity is *not*
 * sufficient — these three invariants are checked explicitly.
 */
export function validateCurveBudget(plan: CurveBudgetPlan): BudgetCheck {
  const violations: BudgetCheck['violations'] = [];
  const baseRequired = plan.worstCaseCurveBaseSoldRaw + plan.grossMigrationBaseRequiredRaw + plan.lockedBaseTotalRaw;

  if (plan.totalSupplyRaw < baseRequired) {
    violations.push({
      code: 'TOTAL_SUPPLY_SHORT',
      message: `totalSupply (${plan.totalSupplyRaw}) < curve base sold + migration base + locked base (${baseRequired}).`,
    });
  }
  if (plan.postFeeMigrationQuoteRaw < plan.grossMigrationQuoteRequiredRaw) {
    violations.push({
      code: 'MIGRATION_QUOTE_SHORT',
      message: `Post-fee migration quote (${plan.postFeeMigrationQuoteRaw}) < required migration quote (${plan.grossMigrationQuoteRequiredRaw}).`,
    });
  }
  const lockedAndMigration = plan.grossMigrationBaseRequiredRaw + plan.lockedBaseTotalRaw;
  if (plan.migrationBaseReserveRaw < lockedAndMigration) {
    violations.push({
      code: 'BASE_RESERVE_SHORT',
      message: `Base reserve at migration (${plan.migrationBaseReserveRaw}) < migration base + locked base (${lockedAndMigration}).`,
    });
  }
  if (plan.migrationBaseReserveRaw === 0n && plan.grossMigrationBaseRequiredRaw > 0n) {
    violations.push({
      code: 'ZERO_MIGRATION_BASE',
      message: 'Zero migration base threshold must still reserve the derived nonzero destination base. Config #6 failed exactly here.',
    });
  }
  if (
    plan.fullCurveQuoteCapacityRaw !== undefined &&
    plan.migrationQuoteThresholdRaw !== undefined &&
    plan.migrationQuoteThresholdRaw > 0n &&
    plan.fullCurveQuoteCapacityRaw < plan.migrationQuoteThresholdRaw
  ) {
    violations.push({
      code: 'TARGET_UNREACHABLE',
      message: `The curve can only collect ${plan.fullCurveQuoteCapacityRaw} quote, below the ${plan.migrationQuoteThresholdRaw} target. A threshold-only edit on a small curve is not a valid upgrade.`,
    });
  }

  return { ok: violations.length === 0, violations };
}

/** Bigint price (quote raw per 1 base token) derived only from reserves. */
export function pricePerTokenRaw(quoteReserve: bigint, baseReserve: bigint, baseDecimals = 18): bigint | null {
  if (baseReserve === 0n) return null;
  const scale = 10n ** BigInt(baseDecimals);
  return (quoteReserve * scale) / baseReserve;
}

export function maxBidDepth(curve: CurveState): string {
  return curve.baseReserve > 0n ? 'depth available' : 'no base inventory';
}

export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000' as Address;
