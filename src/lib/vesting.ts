import type { VestingLock } from '@/lib/types';

/** Fixed demo clock so every render (server and client) agrees. */
export const DEMO_NOW = Date.parse('2026-12-03T20:00:00.000Z');

/**
 * Linear release with a cliff, computed in bigint.
 * Nothing here is a financial promise: it is the schedule stored with the lock.
 */
export function vestedRaw(lock: VestingLock, atMs: number = DEMO_NOW): bigint {
  const start = Date.parse(lock.start);
  if (Number.isNaN(start) || lock.totalRaw <= 0n) return 0n;
  const elapsedSeconds = Math.floor((atMs - start) / 1000);
  if (elapsedSeconds < lock.cliffSeconds) return 0n;
  if (lock.periodSeconds <= 0) return lock.totalRaw;
  if (elapsedSeconds >= lock.periodSeconds) return lock.totalRaw;
  return (lock.totalRaw * BigInt(elapsedSeconds)) / BigInt(lock.periodSeconds);
}

export function claimableRaw(lock: VestingLock, atMs: number = DEMO_NOW): bigint {
  const vested = vestedRaw(lock, atMs);
  return vested > lock.claimedRaw ? vested - lock.claimedRaw : 0n;
}

export function remainingRaw(lock: VestingLock, atMs: number = DEMO_NOW): bigint {
  return lock.totalRaw > lock.claimedRaw ? lock.totalRaw - lock.claimedRaw : 0n;
}

export function cliffEndsAt(lock: VestingLock): string {
  const start = Date.parse(lock.start);
  return new Date(start + lock.cliffSeconds * 1000).toISOString();
}

export function scheduleEndsAt(lock: VestingLock): string {
  const start = Date.parse(lock.start);
  return new Date(start + lock.periodSeconds * 1000).toISOString();
}

export function nextReleaseLabel(lock: VestingLock, atMs: number = DEMO_NOW): string {
  const start = Date.parse(lock.start);
  const cliffEnd = start + lock.cliffSeconds * 1000;
  if (atMs < cliffEnd) return `Cliff ends ${cliffEndsAt(lock).slice(0, 10)}`;
  if (lock.periodSeconds > 0 && atMs < start + lock.periodSeconds * 1000) return 'Continuous linear release — claimable any time';
  return 'Fully released';
}
