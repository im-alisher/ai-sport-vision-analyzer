import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Download,
  FileJson,
  FileSpreadsheet,
  Film,
} from 'lucide-react';
import type { AnalysisDetail } from '@shared';
import { buttonClasses } from '@/components/ui/button';

interface ExportItem {
  href: string;
  label: string;
  hint: string;
  icon: typeof FileJson;
}

export function ExportMenu({ analysis }: { analysis: AnalysisDetail }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const items: ExportItem[] = [
    {
      href: analysis.downloadUrl,
      label: 'Annotated video',
      hint: 'MP4',
      icon: Film,
    },
  ];

  if (analysis.exportLinks) {
    items.push(
      {
        href: analysis.exportLinks.resultJson,
        label: 'Full result',
        hint: 'JSON',
        icon: FileJson,
      },
      {
        href: analysis.exportLinks.metricsCsv,
        label: 'Summary metrics',
        hint: 'CSV',
        icon: FileSpreadsheet,
      },
      {
        href: analysis.exportLinks.tracksCsv,
        label: 'Track samples',
        hint: 'CSV',
        icon: FileSpreadsheet,
      },
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        className={buttonClasses('secondary', 'sm')}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Download className="h-3.5 w-3.5" />
        Export
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Export options"
          className="absolute right-0 z-20 mt-2 w-60 overflow-hidden rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900"
        >
          {items.map((item) => (
            <a
              key={item.href}
              role="menuitem"
              href={item.href}
              download
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <item.icon className="h-4 w-4 shrink-0 text-indigo-500" />
              <span className="flex-1">{item.label}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                {item.hint}
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
