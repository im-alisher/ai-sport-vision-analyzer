import { Download } from 'lucide-react';
import type { AnalysisDetail, AnalysisResult } from '@shared';
import { buttonClasses } from '@/components/ui/button';
import { AnalyticsGrid } from './analytics-grid';
import { HeatmapCard } from './heatmap-card';
import { PositionCard } from './position-card';
import { ProcessedVideo } from './processed-video';
import { SummaryPanel } from './summary-panel';
import { WarningsPanel } from './warnings-panel';

interface ResultsDashboardProps {
  analysis: AnalysisDetail;
  result: AnalysisResult;
}

export function ResultsDashboard({ analysis, result }: ResultsDashboardProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Full breakdown of the vision run — annotated playback, density map and derived metrics.
        </p>
        <a href={analysis.downloadUrl} className={buttonClasses('secondary', 'sm')}>
          <Download className="h-3.5 w-3.5" />
          Download
        </a>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <ProcessedVideo
            src={analysis.processedVideoUrl}
            poster={analysis.thumbnailUrl}
            browserCompatible={result.browserCompatibleVideo}
          />
          {result.heatmap.enabled && analysis.heatmapUrl && (
            <HeatmapCard src={analysis.heatmapUrl} />
          )}
        </div>

        <div className="min-w-0 space-y-6">
          <SummaryPanel result={result} />
          <AnalyticsGrid analytics={result.analytics} sport={result.sport} />
          <PositionCard
            quadrants={result.analytics.position.quadrants}
            centroidNormalized={result.analytics.position.centroidNormalized}
          />
          <WarningsPanel warnings={result.warnings} />
        </div>
      </div>
    </div>
  );
}
