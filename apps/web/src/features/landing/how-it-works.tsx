import { Cpu, TrendingUp, Upload } from 'lucide-react';
import { Card } from '@/components/ui/card';

const steps = [
  {
    icon: Upload,
    step: '01',
    title: 'Upload your footage',
    description:
      'Drag & drop a clip from any camera. MP4, WebM, MOV and more — validated instantly before anything happens.',
  },
  {
    icon: Cpu,
    step: '02',
    title: 'The AI pipeline takes over',
    description:
      'Detection, pose estimation and multi-object tracking run frame by frame on your own GPU or CPU.',
  },
  {
    icon: TrendingUp,
    step: '03',
    title: 'Explore the insights',
    description:
      'Watch the annotated video with trails and skeletons, study heatmaps and export the numbers that matter.',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-y border-zinc-200/70 bg-zinc-50/60 py-20 dark:border-zinc-800/70 dark:bg-zinc-900/30 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">How it works</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Three steps from footage to insight
          </h2>
        </div>
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.step}>
              <Card className="relative h-full">
                <span className="absolute right-5 top-5 text-4xl font-bold text-zinc-100 dark:text-zinc-800">
                  {step.step}
                </span>
                <div className="p-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-md shadow-indigo-500/25">
                    <step.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-[15px] font-semibold tracking-tight">{step.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {step.description}
                  </p>
                </div>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
