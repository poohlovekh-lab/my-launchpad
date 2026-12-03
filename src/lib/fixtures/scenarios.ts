import type { Address } from 'viem';
import type { DemoScenarioId, ScenarioAccount } from '@/lib/types';

/**
 * DEMO preview scenarios. These are virtual roles, not connected wallets:
 * selecting a scenario never signs, never spends and never implies ownership.
 * A real wallet connection is a separate, explicit action.
 */
export const DEMO_SCENARIOS: readonly ScenarioAccount[] = [
  {
    id: 'visitor',
    label: 'Visitor',
    description: 'No wallet, no roles. Read-only discovery and token detail.',
    address: '0xe077bb473f86046aa6e5031bc286c546bef1727a',
    roles: [],
    highlight: 'Wallet-required pages show a connect prompt instead of private data.',
  },
  {
    id: 'holder',
    label: 'Holder',
    description: 'Holds NMBC, FXTL and PLAO; has LP and claimable release rows.',
    address: '0x8ad60c8d10a33eab307c352cecbba17cea3ca580',
    roles: ['holder', 'lp'],
    highlight: 'Portfolio, activity and trade receipt flow are populated.',
  },
  {
    id: 'creator',
    label: 'Creator',
    description: 'Created NMBC, KITE and PLAO. Owns a resumable draft.',
    address: '0x089b29901f930b30e91cc5c01e3edb57d8166696',
    roles: ['creator'],
    highlight: 'Creator workspace, per-launch manager and draft resume are populated.',
  },
  {
    id: 'recipient',
    label: 'Recipient',
    description: 'Beneficiary of one team release lock and one LP vesting lock.',
    address: '0x8a311cecf2a746c87700599d6d311d2c7cb09eed',
    roles: ['recipient'],
    highlight: 'Release schedule detail and an eligible claim are populated.',
  },
  {
    id: 'operator',
    label: 'Operator',
    description: 'Degraded operator role for the DEMO workspace. Real mutations still require server auth.',
    address: '0xb2e80b6dc1e7a4c10e2b1a7a189a96aa934a49a3',
    roles: ['operator'],
    highlight: 'Operator tabs render; Deploy and branding writes are denied without an operator token.',
  },
  {
    id: 'recovery',
    label: 'Recovery',
    description: 'A pending migration and an unknown-outcome transaction to reconcile.',
    address: '0x8ad60c8d10a33eab307c352cecbba17cea3ca580',
    roles: ['holder', 'creator'],
    highlight: 'Exercises pending/reverted/unknown states and receipt reconciliation.',
  },
  {
    id: 'data-failure',
    label: 'Data failure',
    description: 'Indexer unavailable: the app must show stale/offline states, never mock values.',
    address: '0xe077bb473f86046aa6e5031bc286c546bef1727a',
    roles: [],
    highlight: 'Every metric shows "unavailable" with a retry affordance.',
  },
] as const;

/** The five scenarios the owner asked for, in the order shown in the header. */
export const PRIMARY_SCENARIO_IDS: readonly DemoScenarioId[] = ['visitor', 'holder', 'creator', 'recipient', 'operator'];

export function getScenario(id: string | null | undefined): ScenarioAccount {
  return DEMO_SCENARIOS.find((entry) => entry.id === id) ?? DEMO_SCENARIOS[0]!;
}

export function scenarioRequiresWallet(id: DemoScenarioId): boolean {
  return id !== 'visitor' && id !== 'data-failure';
}

export function portfolioAddressFor(scenarioId: DemoScenarioId): Address | null {
  const scenario = getScenario(scenarioId);
  return scenario.roles.length > 0 ? scenario.address : null;
}
