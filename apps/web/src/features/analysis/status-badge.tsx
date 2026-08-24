import type { JobStatus } from '@shared';
import { AlertTriangle, CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/badge';

const STATUS_META: Record<JobStatus, { label: string; tone: BadgeTone }> = {
  queued: { label: 'Queued', tone: 'neutral' },
  processing: { label: 'Processing', tone: 'accent' },
  completed: { label: 'Completed', tone: 'success' },
  failed: { label: 'Failed', tone: 'danger' },
};

export function StatusBadge({ status }: { status: JobStatus }) {
  const meta = STATUS_META[status];
  return (
    <Badge tone={meta.tone}>
      {status === 'queued' && <Clock className="h-3 w-3" />}
      {status === 'processing' && <Loader2 className="h-3 w-3 animate-spin" />}
      {status === 'completed' && <CheckCircle2 className="h-3 w-3" />}
      {status === 'failed' && <AlertTriangle className="h-3 w-3" />}
      {meta.label}
    </Badge>
  );
}
