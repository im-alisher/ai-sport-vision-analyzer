import { Activity, Flame, Gauge, Route, ScanLine, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const features = [
  {
    icon: ScanLine,
    title: 'Player detection',
    description:
      'YOLOv8-Pose finds every person on every frame with bounding boxes and confidence scoring.',
  },
  {
    icon: Activity,
    title: 'Pose estimation',
    description:
      '17-keypoint COCO skeletons are rendered over each athlete so body mechanics become visible.',
  },
  {
    icon: Route,
    title: 'Motion trails',
    description:
      'ByteTrack assigns stable IDs and colorful fading trails reveal each player’s trajectory.',
  },
  {
    icon: Flame,
    title: 'Movement heatmaps',
    description:
      'Position density is aggregated into a vivid heatmap that shows where the action lives.',
  },
  {
    icon: Gauge,
    title: 'Instant analytics',
    description:
      'Distance covered, speed peaks, activity score and position metrics computed automatically.',
  },
  {
    icon: ShieldCheck,
    title: 'Local & private',
    description:
      'Everything runs on your hardware. No cloud uploads, no subscriptions, no data leaving the building.',
  },
];

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Features</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            A complete vision pipeline in one click
          </h2>
          <p className="mt-4 text-zinc-600 dark:text-zinc-400">
            From raw footage to quantified performance — each stage of the pipeline is
            production-engineered and runs locally.
          </p>
        </div>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Card
              key={feature.title}
              className="group transition-colors duration-200 hover:border-indigo-500/40 dark:hover:border-indigo-500/40"
            >
              <CardContent className="p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/15 to-cyan-500/15 text-indigo-600 ring-1 ring-inset ring-indigo-500/20 dark:text-indigo-300">
                  <feature.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold tracking-tight">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
