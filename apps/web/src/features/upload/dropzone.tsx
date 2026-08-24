import { useRef, useState, type DragEvent } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Film, UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Dropzone({
  onFile,
  accept,
  hint,
  icon: Icon = UploadCloud,
  title,
  subtitle,
  disabled,
}: {
  onFile: (file: File) => void;
  accept: string;
  hint: string;
  icon?: LucideIcon;
  title: string;
  subtitle: string;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!disabled) setDragging(true);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-disabled={disabled}
      onClick={() => !disabled && inputRef.current?.click()}
      onKeyDown={(event) => {
        if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragging(false)}
      className={cn(
        'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:p-10',
        dragging
          ? 'border-indigo-500 bg-indigo-500/5'
          : 'border-zinc-300 hover:border-indigo-400 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:border-indigo-500/60 dark:hover:bg-zinc-800/40',
        disabled && 'pointer-events-none opacity-60',
      )}
    >
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/15 to-cyan-500/15 text-indigo-600 ring-1 ring-inset ring-indigo-500/20 dark:text-indigo-300">
        {dragging ? <Film className="h-6 w-6" /> : <Icon className="h-6 w-6" />}
      </span>
      <p className="mt-4 text-sm font-medium">{title}</p>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{subtitle}</p>
      <p className="mt-3 text-[11px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{hint}</p>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={accept}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onFile(file);
          event.target.value = '';
        }}
      />
    </div>
  );
}
