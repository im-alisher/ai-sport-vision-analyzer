import { Activity, Users } from 'lucide-react';
import type { ActivityLevel, AnalysisResult } from '@shared';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { formatDuration, formatNumber } from '@/lib/format';

const LEVEL_TONES: Record<ActivityLevel, BadgeTone> = {
  low: 'neutral',
  medium: 'accent',
  high: 'success',
};

export function SummaryPanel({ result }: { result: AnalysisResult }) {
  const { video, detection, tracking, analytics } = result;

  return (
    <Card>
      <CardContent className="space-y-5 p-5">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <Activity className="h-3.5 w-3.5 text-indigo-500" />
            Activity score
          </p>
          <div className="mt-1 flex items-end gap-2">
            <span className="text-4xl font-semibold tabular-nums leading-none tracking-tight">
              {formatNumber(analytics.activity.score)}
            </span>
            <Badge tone={LEVEL_TONES[analytics.activity.level]} className="mb-0.5 capitalize">
              {analytics.activity.level}
            </Badge>
          </div>
          <ProgressBar value={analytics.activity.score} label="Activity score" className="mt-2" />
        </div>

        <div className="flex items-center gap-3 rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800/50">
          <Users className="h-8 w-8 shrink-0 text-indigo-500" />
          <div>
            <p className="text-lg font-semibold tabular-nums leading-tight">
              {tracking.totalTracks}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">players tracked</p>
          </div>
          <div className="ml-auto text-right text-xs text-zinc-500 dark:text-zinc-400">
            <p>{detection.model}</p>
            <p>{tracking.algorithm}</p>
          </div>
        </div>

        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500 dark:text-zinc-400">Duration</dt>
            <dd className="tabular-nums font-medium">{formatDuration(video.durationSeconds)}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500 dark:text-zinc-400">Resolution</dt>
            <dd className="tabular-nums font-medium">
              {video.resolution.width}×{video.resolution.height}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500 dark:text-zinc-400">Frames</dt>
            <dd className="tabular-nums font-medium">
              {formatNumber(video.frameCount, 0)} @ {formatNumber(video.fps, 1)} fps
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500 dark:text-zinc-400">Avg detections / frame</dt>
            <dd className="tabular-nums font-medium">
              {formatNumber(detection.averageDetectionsPerFrame, 2)}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
