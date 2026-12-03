'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEMO_SCENARIOS, getScenario } from '@/lib/fixtures/scenarios';
import type { DemoScenarioId, ScenarioAccount } from '@/lib/types';

type ScenarioContextValue = {
  scenarioId: DemoScenarioId;
  scenario: ScenarioAccount;
  hydrated: boolean;
  setScenario: (id: DemoScenarioId) => void;
  isDataFailure: boolean;
};

const ScenarioContext = createContext<ScenarioContextValue | null>(null);
const STORAGE_KEY = 'my-launchpad:demo-scenario';

export function DemoScenarioProvider({ children }: { children: ReactNode }) {
  const [scenarioId, setScenarioId] = useState<DemoScenarioId>('visitor');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored && DEMO_SCENARIOS.some((entry) => entry.id === stored)) {
        setScenarioId(stored as DemoScenarioId);
      }
    } catch {
      // Storage can be disabled; the default scenario is still valid.
    }
    setHydrated(true);
  }, []);

  const setScenario = useCallback((id: DemoScenarioId) => {
    setScenarioId(id);
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<ScenarioContextValue>(
    () => ({
      scenarioId,
      scenario: getScenario(scenarioId),
      hydrated,
      setScenario,
      isDataFailure: scenarioId === 'data-failure',
    }),
    [scenarioId, hydrated, setScenario],
  );

  return <ScenarioContext.Provider value={value}>{children}</ScenarioContext.Provider>;
}

export function useDemoScenario(): ScenarioContextValue {
  const context = useContext(ScenarioContext);
  if (!context) {
    throw new Error('useDemoScenario must be used inside DemoScenarioProvider');
  }
  return context;
}
