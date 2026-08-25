import { useState } from 'react';
import { AlertTriangle, Video } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardTitle } from '@/components/ui/card';

interface ProcessedVideoProps {
  src: string | null;
  poster: string | null;
  browserCompatible: boolean;
}

export function ProcessedVideo({ src, poster, browserCompatible }: ProcessedVideoProps) {
  const [failed, setFailed] = useState(false);
  const playable = browserCompatible && Boolean(src) && !failed;
  const unavailableMessage = browserCompatible
    ? 'The annotated video could not be loaded from the API server. Make sure the API is running, then refresh this page.'
    : 'The annotated copy could not be re-encoded for browser playback (ffmpeg may be missing on the server). Use the download button to grab the processed MP4.';

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2">
            <Video className="h-4 w-4 text-indigo-500" />
            Annotated video
          </CardTitle>
          {!playable && (
            <Badge tone="warning">
              <AlertTriangle className="h-3 w-3" />
              Inline playback unavailable
            </Badge>
          )}
        </div>

        {playable ? (
          <video
            key={src}
            controls
            preload="metadata"
            poster={poster ?? undefined}
            src={src ?? undefined}
            onError={() => setFailed(true)}
            className="aspect-video w-full rounded-xl border border-zinc-200 bg-black dark:border-zinc-800"
          />
        ) : (
          <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center dark:border-zinc-700 dark:bg-zinc-900/60">
            <AlertTriangle className="h-6 w-6 text-amber-500" />
            <p className="max-w-md text-sm text-zinc-600 dark:text-zinc-300">
              {unavailableMessage}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
