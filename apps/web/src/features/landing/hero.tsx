import { Link } from 'react-router-dom';
import { Sparkles, Upload, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

function PreviewPanel() {
  return (
    <div className="relative mx-auto mt-16 max-w-4xl">
      <div className="pointer-events-none absolute -inset-x-8 -top-10 bottom-0 rounded-[3rem] bg-gradient-to-r from-indigo-500/20 via-sky-500/10 to-cyan-400/20 blur-3xl" />
      <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-950 shadow-2xl shadow-indigo-500/10 dark:border-zinc-800">
        <div className="flex items-center gap-1.5 border-b border-white/5 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
          <span className="ml-3 hidden text-xs text-zinc-500 sm:block">
            sparring-session.mp4 — analyzed
          </span>
        </div>
        <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-zinc-900 via-zinc-950 to-black">
          <svg viewBox="0 0 640 360" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <path
              d="M80 300 C 160 260, 180 180, 280 170 S 420 220, 480 150 S 560 110, 600 90"
              fill="none"
              stroke="url(#trail)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="1 10"
            />
            <defs>
              <linearGradient id="trail" x1="0" y1="0" x2="640" y2="0" gradientUnits="userSpaceOnUse">
                <stop stopColor="#22d3ee" />
                <stop offset="1" stopColor="#a78bfa" />
              </linearGradient>
            </defs>
            <g stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" opacity="0.9">
              <line x1="250" y1="140" x2="250" y2="185" />
              <line x1="250" y1="150" x2="228" y2="168" />
              <line x1="250" y1="150" x2="272" y2="168" />
              <line x1="250" y1="185" x2="238" y2="225" />
              <line x1="250" y1="185" x2="262" y2="225" />
              <line x1="238" y1="225" x2="232" y2="262" />
              <line x1="262" y1="225" x2="270" y2="262" />
            </g>
            <g fill="#22d3ee">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <circle key={i} cx={[250, 228, 272, 238, 262, 232, 270][i]} cy={[140, 168, 168, 225, 225, 262, 262][i]} r="4" />
              ))}
            </g>
            <g stroke="#f472b6" strokeWidth="3" strokeLinecap="round" opacity="0.85">
              <line x1="430" y1="120" x2="430" y2="165" />
              <line x1="430" y1="130" x2="408" y2="148" />
              <line x1="430" y1="130" x2="452" y2="148" />
              <line x1="430" y1="165" x2="418" y2="205" />
              <line x1="430" y1="165" x2="442" y2="205" />
              <line x1="418" y1="205" x2="412" y2="242" />
              <line x1="442" y1="205" x2="450" y2="242" />
            </g>
            <g fill="#f472b6">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <circle key={i} cx={[430, 408, 452, 418, 442, 412, 450][i]} cy={[120, 148, 148, 205, 205, 242, 242][i]} r="4" />
              ))}
            </g>
          </svg>
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <span className="rounded-md border border-cyan-400/30 bg-cyan-400/10 px-2 py-1 text-[11px] font-medium text-cyan-300 backdrop-blur">
              Player 01
            </span>
            <span className="rounded-md border border-pink-400/30 bg-pink-400/10 px-2 py-1 text-[11px] font-medium text-pink-300 backdrop-blur">
              Player 02
            </span>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-white/5 border-t border-white/5 text-center">
          <div className="px-4 py-4">
            <p className="text-lg font-semibold text-white">82</p>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Activity score</p>
          </div>
          <div className="px-4 py-4">
            <p className="text-lg font-semibold text-white">2</p>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Players tracked</p>
          </div>
          <div className="px-4 py-4">
            <p className="text-lg font-semibold text-white">1 240</p>
            <p className="text-[11px] uppercase tracking-wider text-zinc-500">Frames analyzed</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden pb-20 pt-16 sm:pt-24">
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[30rem] w-[50rem] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-3xl dark:bg-indigo-500/10" />
      <div className="pointer-events-none absolute -right-40 top-40 h-80 w-80 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="relative mx-auto max-w-6xl px-4 text-center sm:px-6">
        <Badge tone="accent" className="mb-6">
          <Sparkles className="h-3.5 w-3.5" />
          AI-powered sports analytics
        </Badge>
        <h1 className="mx-auto max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
          Turn game footage into <span className="text-gradient">motion intelligence</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">
          Upload a boxing, running or football clip and SportVision detects every player,
          estimates their pose, traces colorful motion trails and turns it all into
          heatmaps and performance analytics — entirely on your machine.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/upload" className="contents">
            <Button size="lg" className="w-full sm:w-auto">
              <Upload className="h-4 w-4" />
              Analyze your first video
            </Button>
          </Link>
          <a href="#how-it-works" className="contents">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              See how it works
              <ArrowRight className="h-4 w-4" />
            </Button>
          </a>
        </div>
        <p className="mt-5 text-xs text-zinc-400 dark:text-zinc-500">
          Local-first · No cloud required · No paid APIs
        </p>
        <PreviewPanel />
      </div>
    </section>
  );
}
