import { Compass } from 'lucide-react';
import type { QuadrantDistribution } from '@shared';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { formatPercent } from '@/lib/format';

interface Segment {
  key: keyof QuadrantDistribution;
  label: string;
  barClass: string;
  dotClass: string;
}

const SEGMENTS: Segment[] = [
  { key: 'topLeft', label: 'Top left', barClass: 'bg-indigo-500', dotClass: 'bg-indigo-500' },
  { key: 'topRight', label: 'Top right', barClass: 'bg-cyan-500', dotClass: 'bg-cyan-500' },
  { key: 'bottomLeft', label: 'Bottom left', barClass: 'bg-emerald-500', dotClass: 'bg-emerald-500' },
  { key: 'bottomRight', label: 'Bottom right', barClass: 'bg-amber-500', dotClass: 'bg-amber-500' },
];

interface PositionCardProps {
  quadrants: QuadrantDistribution;
  centroidNormalized?: { x: number; y: number };
}

export function PositionCard({ quadrants, centroidNormalized }: PositionCardProps) {
  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <CardTitle className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-indigo-500" />
          Position distribution
        </CardTitle>

        <div
          role="img"
          aria-label="Share of tracked positions per screen quadrant"
          className="flex h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
        >
          {SEGMENTS.map((segment) => (
            <div
              key={segment.key}
              className={segment.barClass}
              style={{ width: `${Math.max(0, quadrants[segment.key]) * 100}%` }}
            />
          ))}
        </div>

        <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-300">
          {SEGMENTS.map((segment) => (
            <li key={segment.key} className="flex items-center gap-1.5">
              <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${segment.dotClass}`} />
              <span>{segment.label}</span>
              <span className="ml-auto tabular-nums text-zinc-400 dark:text-zinc-500">
                {formatPercent(quadrants[segment.key])}
              </span>
            </li>
          ))}
        </ul>

        {centroidNormalized && (
          <p className="text-xs text-zinc-400 dark:text-zinc-500">
            Average position: {formatPercent(centroidNormalized.x, 0)} across ·{' '}
            {formatPercent(centroidNormalized.y, 0)} down the frame.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
