import type { Metadata } from 'next';
import { PageHeader, Section } from '@/components/ui/kit';
import { TerminalBoard } from '@/components/terminal/terminal-board';
import { CommandExplorer } from '@/components/commands/command-explorer';
import { COMMAND_TOTAL, COMMAND_MODULES } from '@/data/commands';

export const metadata: Metadata = { title: 'Launch terminal' };

export default function TerminalPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Terminal"
        title="Launch terminal"
        description="Three lifecycle columns — New, Near graduation, Graduated — with compact cards, declared thresholds and a bounded refresh. The same verified identities as Explore, never a duplicate or an invented migration status."
      />

      <TerminalBoard />

      <section id="commands" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[17px] font-semibold tracking-tight">Command inventory ({COMMAND_TOTAL})</h2>
          <p className="text-[11.5px] text-zinc-500">
            Ammora SDK 0.3.9 · {COMMAND_MODULES.length} modules · explore and dry-run only
          </p>
        </div>
        <Section title="Explore & simulate" description="Search every command, inspect its module and run a manifest-level dry run. Nothing is executed.">
          <CommandExplorer />
        </Section>
      </section>
    </div>
  );
}
