import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import type { AnalysisDetail } from '@shared';
import { PageShell } from '@/components/layout/page-shell';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Skeleton } from '@/components/ui/skeleton';
import { useAnalysis } from '@/hooks/use-analysis';
import { StatusBadge } from '@/features/analysis/status-badge';
import { StatusTimeline } from '@/features/analysis/status-timeline';
import { formatBytes, formatDate } from '@/lib/format';

function AnalysisSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-64" />
      <Card>
        <CardContent className="space-y-4 p-6">
          <Skeleton className="h-2 w-full rounded-full" />
          <div className="space-y-5 pt-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-5 w-5 rounded-full" />
                <Skeleton className="h-4 w-40" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ErrorPanel({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-300"
    >
      <p className="flex items-center gap-2 font-medium">
        <AlertTriangle className="h-4 w-4" />
        Unable to load this analysis
      </p>
      <p className="mt-1">{message}</p>
    </div>
  );
}

function CompletedNotice({ analysis }: { analysis: AnalysisDetail }) {
  return (
    <Card className="border-emerald-500/30 bg-emerald-500/5">
      <CardContent className="flex flex-col items-start gap-3 p-6 sm:flex-row sm:items-center">
        <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-500" />
        <div className="flex-1">
          <p className="text-sm font-semibold">Analysis complete</p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            The vision engine finished all stages. The full results dashboard — annotated video,
            heatmaps and analytics cards — arrives with the results viewer release.
          </p>
        </div>
        <Link to="/upload" className="contents">
          <Button variant="secondary" size="sm">
            Analyze another video
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

export default function AnalysisPage() {
  const { analysisId } = useParams<{ analysisId: string }>();
  const { analysis, error, loading } = useAnalysis(analysisId ?? '');

  if (!analysisId) {
    return (
      <PageShell>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
          <ErrorPanel message="No analysis id was provided in the URL." />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <section className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <Link
          to="/upload"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          New analysis
        </Link>

        {loading && (
          <div className="mt-6">
            <AnalysisSkeleton />
          </div>
        )}

        {!loading && error && !analysis && (
          <div className="mt-6">
            <ErrorPanel message={error} />
          </div>
        )}

        {!loading && analysis && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">Analysis</h1>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono text-xs">{analysis.id.slice(0, 8)}</span>
                  <Badge tone="accent" className="capitalize">
                    {analysis.sport}
                  </Badge>
                  <StatusBadge status={analysis.status} />
                  <span>{formatDate(analysis.createdAt)}</span>
                </p>
              </div>
            </div>

            <Card>
              <CardContent className="p-6">
                <div className="mb-1 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>Overall progress</span>
                  <span className="font-mono tabular-nums">{analysis.progress}%</span>
                </div>
                <ProgressBar value={analysis.progress} active={analysis.status !== 'completed' && analysis.status !== 'failed'} />
                <div className="mt-6">
                  <StatusTimeline stages={analysis.stages} />
                </div>
              </CardContent>
            </Card>

            {analysis.status === 'failed' && (
              <ErrorPanel message={analysis.error ?? 'The analysis failed for an unknown reason.'} />
            )}

            {analysis.status === 'completed' && <CompletedNotice analysis={analysis} />}

            <p className="text-xs text-zinc-400 dark:text-zinc-500">
              Source file: {analysis.upload.originalName} · {formatBytes(analysis.upload.sizeBytes)}
            </p>
          </div>
        )}
      </section>
    </PageShell>
  );
}
