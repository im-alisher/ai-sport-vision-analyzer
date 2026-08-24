import { cn } from '@/lib/utils';

export function ProgressBar({
  value,
  label,
  active,
  className,
}: {
  value: number;
  label?: string;
  active?: boolean;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800', className)}
    >
      <div
        className={cn(
          'h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-300',
          active && 'animate-pulse',
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
