import type { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';

interface MetricCardProps {
  icon?: ReactNode;
  label: string;
  value: string;
  hint?: string;
}

export function MetricCard({ icon, label, value, hint }: MetricCardProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          {icon}
          <span className="truncate">{label}</span>
        </div>
        <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight">{value}</p>
        {hint && (
          <p className="mt-0.5 truncate text-xs text-zinc-400 dark:text-zinc-500" title={hint}>
            {hint}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
