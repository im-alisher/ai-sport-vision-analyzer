import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ChevronLeft, ChevronRight, Clock, History, Users } from 'lucide-react';
import { JOB_STATUSES, SPORT_TYPES, type AnalysisSummary, type JobStatus, type SportType } from '@shared';
import { PageShell } from '@/components/layout/page-shell';
import { Badge } from '@/components/ui/badge';
import { Button, buttonClasses } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { listAnalyses } from '@/lib/api';
import { formatDuration, formatNumber } from '@/lib/format';

const PAGE_SIZE = 9;

type SportFilter = SportType | 'all';
type StatusFilter = JobStatus | 'all';

function HistoryCard({ item }: { item: AnalysisSummary }) {
  const completed = item.status === 'completed';

  return (
    <Link to={`/analyses/${item.id}`} className="group block">
      <Card className="h-full overflow-hidden transition-all duration-150 group-hover:-translate-y-0.5 group-hover:shadow-md">
        <div className="relative aspect-video w-full overflow-hidden bg-zinc-100 dark:bg-zinc-800">
          {item.thumbnailUrl ? (
            <img
              src={item.thumbnailUrl}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-zinc-400 dark:text-zinc-600">
              <History className="h-8 w-8" />
            </div>
          )}
          <span className="absolute left-2 top-2">
            <Badge tone="accent" className="capitalize">
              {item.sport}
            </Badge>
          </span>
        </div>
        <CardContent className="space-y-2 p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-mono">{item.id.slice(0, 8)}</span>
            <span className="capitalize">{item.status}</span>
          </div>
          <p className="text-sm font-medium">
            {new Date(item.createdAt).toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </p>
          {completed ? (
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-zinc-600 dark:text-zinc-300">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-indigo-500" />
                {formatNumber(item.playersDetected ?? 0, 0)} players
              </span>
              <span className="inline-flex items-center gap-1">
                <Activity className="h-3.5 w-3.5 text-indigo-500" />
                score {formatNumber(item.activityScore ?? 0)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-indigo-500" />
                {formatDuration(item.durationSeconds ?? 0)}
              </span>
            </div>
          ) : (
            <p className="pt-1 text-xs text-zinc-400 dark:text-zinc-500">
              {item.status === 'failed' ? 'Processing failed' : `${item.progress}% processed`}
            </p>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}

export default function HistoryPage() {
  const [sport, setSport] = useState<SportFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AnalysisSummary[]>([]);
  const [pageInfo, setPageInfo] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await listAnalyses({
        page,
        pageSize: PAGE_SIZE,
        sport: sport === 'all' ? undefined : sport,
        status: status === 'all' ? undefined : status,
      });
      setItems(result.items);
      setPageInfo({ total: result.total, totalPages: result.totalPages });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load analyses.');
    } finally {
      setLoading(false);
    }
  }, [page, sport, status]);

  useEffect(() => {
    void load();
  }, [load]);

  function changeFilter<T extends string>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  return (
    <PageShell>
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Analysis history</h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Every run of the vision engine, newest first.
            </p>
          </div>
          <Link to="/upload" className={buttonClasses('primary', 'sm')}>
            New analysis
          </Link>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {(['all', ...SPORT_TYPES] as SportFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => changeFilter<SportFilter>(setSport)(value)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                sport === value
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                  : 'border-zinc-300 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500'
              }`}
            >
              {value}
            </button>
          ))}
          <span aria-hidden className="mx-1 hidden w-px self-stretch bg-zinc-200 dark:bg-zinc-700 sm:block" />
          {(['all', ...JOB_STATUSES] as StatusFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => changeFilter<StatusFilter>(setStatus)(value)}
              className={`rounded-full border px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                status === value
                  ? 'border-cyan-500 bg-cyan-500/10 text-cyan-600 dark:text-cyan-300'
                  : 'border-zinc-300 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500'
              }`}
            >
              {value}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-video w-full rounded-none" />
                <CardContent className="space-y-2 p-4">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-32" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-8 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-600 dark:text-red-300"
          >
            {error}
          </div>
        ) : items.length === 0 ? (
          <Card className="mt-8">
            <CardContent className="flex flex-col items-center gap-3 p-12 text-center">
              <History className="h-8 w-8 text-zinc-400" />
              <p className="text-sm font-medium">No analyses yet</p>
              <p className="max-w-sm text-xs text-zinc-500 dark:text-zinc-400">
                Upload a clip to see detection, tracking and analytics results appear here.
              </p>
              <Link to="/upload" className={`${buttonClasses('primary', 'sm')} mt-2`}>
                Analyze a video
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <HistoryCard key={item.id} item={item} />
              ))}
            </div>

            {pageInfo.totalPages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-8 flex items-center justify-between text-sm text-zinc-500 dark:text-zinc-400"
              >
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
                <span className="tabular-nums">
                  Page {page} of {pageInfo.totalPages} · {pageInfo.total} runs
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page >= pageInfo.totalPages}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </nav>
            )}
          </>
        )}
      </section>
    </PageShell>
  );
}
