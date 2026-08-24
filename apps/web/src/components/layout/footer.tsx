import { LogoMark } from './logo-mark';

export function Footer() {
  return (
    <footer className="border-t border-zinc-200/70 py-10 dark:border-zinc-800/70">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 text-center sm:flex-row sm:justify-between sm:text-left sm:px-6">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <div>
            <p className="text-sm font-semibold tracking-tight">SportVision AI</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Sports video intelligence, running entirely on your machine.
            </p>
          </div>
        </div>
        <p className="text-xs text-zinc-400 dark:text-zinc-500">
          Built with React · NestJS · FastAPI · YOLO Pose
        </p>
      </div>
    </footer>
  );
}
