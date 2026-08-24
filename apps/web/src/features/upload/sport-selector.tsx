import type { SportType } from '@shared';
import { cn } from '@/lib/utils';
import { Trophy, Wind, Zap } from 'lucide-react';

const SPORT_OPTIONS: Array<{ value: SportType; label: string; icon: typeof Zap }> = [
  { value: 'boxing', label: 'Boxing', icon: Zap },
  { value: 'running', label: 'Running', icon: Wind },
  { value: 'football', label: 'Football', icon: Trophy },
];

export function SportSelector({
  value,
  onChange,
  disabled,
}: {
  value: SportType | null;
  onChange: (sport: SportType) => void;
  disabled?: boolean;
}) {
  return (
    <div className={cn('grid grid-cols-3 gap-2', disabled && 'pointer-events-none opacity-60')}>
      {SPORT_OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
              selected
                ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 shadow-sm shadow-indigo-500/10 dark:text-indigo-300'
                : 'border-zinc-300 text-zinc-600 hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:bg-zinc-800/60',
            )}
          >
            <option.icon className="h-4 w-4" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
