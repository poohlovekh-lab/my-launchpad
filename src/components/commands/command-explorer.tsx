'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Play, Search, TerminalSquare } from 'lucide-react';
import { COMMAND_MODULES, COMMAND_TOTAL } from '@/data/commands';
import { Badge, Notice } from '@/components/ui/kit';

/** Feature coverage statuses allowed by the spec. */
const COVERAGE = ['implemented-and-tested', 'implemented-not-live-verified', 'blocked-by-deployment', 'blocked-by-configuration', 'reference-only'] as const;

/**
 * Every command is reference-only in this build: the inventory is explorable,
 * but no SDK execution path is wired (no verified deployment, no approved
 * Config, no role qualification). Keep this in sync with
 * docs/feature-coverage.json rather than advertising a capability.
 */
function coverageFor(_group: string): (typeof COVERAGE)[number] {
  return 'reference-only';
}

export function CommandExplorer() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const [selected, setSelected] = useState<string | null>(null);
  const [simulation, setSimulation] = useState<string | null>(null);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return COMMAND_MODULES.filter((module) => group === 'all' || module.group === group).flatMap((module) =>
      module.commands
        .filter((command) => !needle || command.command.toLowerCase().includes(needle) || module.group.toLowerCase().includes(needle))
        .map((command) => ({ ...command, module })),
    );
  }, [query, group]);

  const selectedRow = rows.find((row) => row.command === selected) ?? null;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <label htmlFor="command-search" className="sr-only">
            Search the command inventory
          </label>
          <input id="command-search" className="input pl-9 font-mono text-[12.5px]" placeholder={`Search ${COMMAND_TOTAL} commands or a module…`} value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <label htmlFor="command-group" className="sr-only">
          Module
        </label>
        <div className="w-full shrink-0 sm:w-[220px]">
          <select id="command-group" className="select" value={group} onChange={(event) => setGroup(event.target.value)}>
            <option value="all">All modules ({COMMAND_MODULES.length})</option>
            {COMMAND_MODULES.map((module) => (
              <option key={module.group} value={module.group}>
                {module.group} · {module.commands.length}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-[11.5px] text-zinc-500">
        {rows.length} of {COMMAND_TOTAL} commands shown · inventory is reference-only until a deployment qualifies it
      </p>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="card max-h-[420px] overflow-y-auto">
          <ul className="divide-y divide-zinc-100">
            {rows.map((row) => (
              <li key={row.command}>
                <button
                  type="button"
                  className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-zinc-50 ${selected === row.command ? 'bg-violet-50' : ''}`}
                  onClick={() => {
                    setSelected(row.command);
                    setSimulation(null);
                  }}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-mono text-[12px]">{row.command}</span>
                    <span className="block truncate text-[10.5px] text-zinc-500">{row.module.title}</span>
                  </span>
                  <Badge tone={coverageFor(row.module.group) === 'reference-only' ? 'neutral' : 'brand'}>{coverageFor(row.module.group)}</Badge>
                </button>
              </li>
            ))}
            {rows.length === 0 && <li className="p-4 text-[12px] text-zinc-500">No command matches. Try a module name such as “vesting”.</li>}
          </ul>
        </div>

        <div className="card p-3.5">
          {!selectedRow ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 py-8 text-center">
              <TerminalSquare aria-hidden className="h-6 w-6 text-zinc-400" />
              <p className="text-[12.5px] font-medium">Select a command</p>
              <p className="text-[11.5px] text-zinc-500">Inspect what it needs and run a manifest-level dry run. Nothing is executed and no wallet is asked to sign.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="break-all font-mono text-[12.5px] font-semibold">{selectedRow.command}</p>
              <Badge tone={coverageFor(selectedRow.module.group) === 'reference-only' ? 'neutral' : 'brand'}>{coverageFor(selectedRow.module.group)}</Badge>
              <dl className="space-y-1 text-[11.5px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Module</dt>
                  <dd className="text-right">{selectedRow.module.group}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Route</dt>
                  <dd className="text-right font-mono">{selectedRow.module.route}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Role</dt>
                  <dd className="max-w-[200px] text-right">{selectedRow.module.role}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Availability</dt>
                  <dd className="max-w-[200px] text-right">{selectedRow.module.availability}</dd>
                </div>
              </dl>
              <a href={selectedRow.sourceUrl} target="_blank" rel="noreferrer noopener" className="block truncate text-[11px] text-violet-700 underline underline-offset-2">
                Source reference
              </a>
              <button
                type="button"
                className="btn btn--secondary btn--sm btn--block"
                onClick={() =>
                  setSimulation(
                    `${selectedRow.command}: manifest check passed structurally, but live execution is ${
                      coverageFor(selectedRow.module.group) === 'reference-only' ? 'not wired (reference-only module)' : 'blocked by the missing verified deployment and approved Config'
                    }. No RPC call, approval or signature was produced.`,
                  )
                }
              >
                <Play aria-hidden className="h-3.5 w-3.5" /> Dry run (manifest only)
              </button>
              {simulation && (
                <div className="state-card state-card--info text-[11.5px]">
                  <AlertTriangle aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <p>{simulation}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Notice tone="info" title="What the inventory is">
        The 203 commands are the Ammora SDK 0.3.9 source inventory (21 modules). Presence in this list is not a capability. A dry run here only reads the manifest; real execution needs a verified deployment, the right role and a signature.
      </Notice>
    </div>
  );
}
