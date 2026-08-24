import { useEffect, useState } from 'react';
import type { AnalysisDetail } from '@shared';
import { getAnalysis, getErrorMessage } from '@/lib/api';

const ACTIVE_POLL_MS = 2000;
const ERROR_POLL_MS = 5000;

export function useAnalysis(analysisId: string) {
  const [analysis, setAnalysis] = useState<AnalysisDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let firstTick = true;

    async function tick() {
      try {
        const data = await getAnalysis(analysisId);
        if (cancelled) return;
        setAnalysis(data);
        setError(null);
        if (data.status === 'queued' || data.status === 'processing') {
          timer = setTimeout(tick, ACTIVE_POLL_MS);
        }
      } catch (caught) {
        if (cancelled) return;
        setError(getErrorMessage(caught));
        timer = setTimeout(tick, ERROR_POLL_MS);
      } finally {
        if (firstTick && !cancelled) {
          setLoading(false);
          firstTick = false;
        }
      }
    }

    void tick();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [analysisId]);

  return { analysis, error, loading };
}
