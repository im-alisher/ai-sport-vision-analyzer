import { PageShell } from '@/components/layout/page-shell';
import { UploadPanel } from '@/features/upload/upload-panel';

export default function UploadPage() {
  return (
    <PageShell>
      <section className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Upload a video</h1>
          <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 sm:text-base">
            Pick a sport, drop your footage and let the vision engine go to work.
          </p>
        </div>
        <div className="mt-10">
          <UploadPanel />
        </div>
      </section>
    </PageShell>
  );
}
