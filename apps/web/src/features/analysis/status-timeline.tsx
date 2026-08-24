import type { StageProgress } from '@shared';
import { CheckCircle2, Circle, Loader2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

function StageIcon({ state }: { state: StageProgress['state'] }) {
  switch (state) {
    case 'done':
      return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
    case 'active':
      return <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />;
    case 'failed':
      return <XCircle className="h-5 w-5 text-red-500" />;
    default:
      return <Circle className="h-5 w-5 text-zinc-300 dark:text-zinc-700" />;
  }
}

export function StatusTimeline({ stages }: { stages: StageProgress[] }) {
  return (
    <ol className="relative space-y-1">
      {stages.map((stage, index) => {
        const isLast = index === stages.length - 1;
        const lineState =
          stage.state === 'done' || stage.state === 'active'
            ? 'bg-gradient-to-b from-indigo-500 to-cyan-500'
            : 'bg-zinc-200 dark:bg-zinc-800';
        return (
          <li key={stage.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <StageIcon state={stage.state} />
              {!isLast && <span className={cn('my-1 w-px flex-1', lineState)} />}
            </div>
            <div className={cn('pb-5', isLast && 'pb-0')}>
              <p
                className={cn(
                  'text-sm font-medium',
                  stage.state === 'pending' && 'text-zinc-400 dark:text-zinc-600',
                )}
              >
                {stage.label}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-500">
                {stage.state === 'active' && 'In progress…'}
                {stage.state === 'done' && 'Finished'}
                {stage.state === 'failed' && 'Something went wrong'}
                {stage.state === 'pending' && 'Waiting'}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
