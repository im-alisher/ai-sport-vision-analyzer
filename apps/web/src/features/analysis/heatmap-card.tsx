import { Flame } from 'lucide-react';
import { Card, CardContent, CardTitle } from '@/components/ui/card';

export function HeatmapCard({ src }: { src: string }) {
  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-6">
        <CardTitle className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-indigo-500" />
          Movement heatmap
        </CardTitle>
        <img
          src={src}
          alt="Movement density heatmap across the analyzed video"
          loading="lazy"
          className="w-full rounded-xl border border-zinc-200 dark:border-zinc-800"
        />
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Player position density over the whole session — brighter regions mark where players
          spent the most time.
        </p>
      </CardContent>
    </Card>
  );
}
