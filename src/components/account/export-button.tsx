'use client';

import { Download } from 'lucide-react';

export function ExportButton({ fileName, rows }: { fileName: string; rows: Record<string, string>[] }) {
  const download = () => {
    if (rows.length === 0) return;
    const columns = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const csv = [columns.join(','), ...rows.map((row) => columns.map((column) => escape(row[column] ?? '')).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <button type="button" className="btn btn--secondary btn--sm" onClick={download} disabled={rows.length === 0}>
      <Download aria-hidden className="h-3.5 w-3.5" /> Export CSV
    </button>
  );
}
