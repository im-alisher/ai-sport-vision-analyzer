import { ArrowUpRight, Trophy, Wind, Zap } from 'lucide-react';
import { Card } from '@/components/ui/card';

const sports = [
  {
    icon: Zap,
    name: 'Boxing',
    description:
      'Lateral movement, center control and burst intensity — quantified for every round.',
  },
  {
    icon: Wind,
    name: 'Running',
    description: 'Stride lines, pace zones and route density across the track or field.',
  },
  {
    icon: Trophy,
    name: 'Football',
    description: 'Positioning maps, off-ball movement and coverage per player.',
  },
];

export function SportsShowcase() {
  return (
    <section id="sports" className="scroll-mt-20 py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Sports</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Tuned for the way athletes move
          </h2>
          <p className="mt-4 text-zinc-600 dark:text-zinc-400">
            Sport-specific analytics start with boxing, with running and football on the same engine.
          </p>
        </div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {sports.map((sport) => (
            <Card
              key={sport.name}
              className="group relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10"
            >
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-1 opacity-80"
                style={{
                  background:
                    'linear-gradient(90deg, transparent, rgba(99,102,241,0.6), rgba(34,211,238,0.6), transparent)',
                }}
              />
              <div className="p-6">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                    <sport.icon className="h-5 w-5" />
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-zinc-300 transition-colors group-hover:text-indigo-500 dark:text-zinc-600" />
                </div>
                <h3 className="mt-4 text-[15px] font-semibold tracking-tight">{sport.name}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {sport.description}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

