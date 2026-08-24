import {
  Activity,
  Compass,
  Flame,
  Gauge,
  MoveHorizontal,
  Repeat,
  Route,
  Zap,
} from 'lucide-react';
import type { AnalyticsBundle, SportType } from '@shared';
import { MetricCard } from './metric-card';
import { formatNumber, formatPercent } from '@/lib/format';

interface AnalyticsGridProps {
  analytics: AnalyticsBundle;
  sport: SportType;
}

export function AnalyticsGrid({ analytics, sport }: AnalyticsGridProps) {
  const { movement, activity, position, sportSpecific } = analytics;
  const boxing = sport === 'boxing' ? sportSpecific.boxing : undefined;

  return (
    <div className="grid grid-cols-2 gap-3">
      <MetricCard
        icon={<Route className="h-3.5 w-3.5 text-indigo-500" />}
        label="Distance covered"
        value={`${formatNumber(movement.distancePixels, 0)} px`}
      />
      <MetricCard
        icon={<Gauge className="h-3.5 w-3.5 text-indigo-500" />}
        label="Avg speed"
        value={`${formatNumber(movement.averageSpeedPixelsPerSecond)} px/s`}
      />
      <MetricCard
        icon={<Zap className="h-3.5 w-3.5 text-indigo-500" />}
        label="Peak speed"
        value={`${formatNumber(movement.peakSpeedPixelsPerSecond)} px/s`}
      />
      <MetricCard
        icon={<Repeat className="h-3.5 w-3.5 text-indigo-500" />}
        label="Direction changes"
        value={formatNumber(movement.directionChanges, 0)}
      />
      <MetricCard
        icon={<Compass className="h-3.5 w-3.5 text-indigo-500" />}
        label="Court coverage"
        value={formatPercent(position.coverageRatio)}
      />
      <MetricCard
        icon={<Activity className="h-3.5 w-3.5 text-indigo-500" />}
        label="Turn rate"
        value={`${formatNumber(activity.turnRatePerSecond, 2)} /s`}
      />
      {boxing && (
        <>
          <MetricCard
            icon={<MoveHorizontal className="h-3.5 w-3.5 text-indigo-500" />}
            label="Lateral movement"
            value={formatPercent(boxing.lateralMovementRatio)}
            hint="Share of motion along the ring axis"
          />
          <MetricCard
            icon={<Flame className="h-3.5 w-3.5 text-indigo-500" />}
            label="Burst efforts"
            value={formatNumber(boxing.burstCount, 0)}
            hint="Sustained speed spikes above baseline"
          />
        </>
      )}
    </div>
  );
}
