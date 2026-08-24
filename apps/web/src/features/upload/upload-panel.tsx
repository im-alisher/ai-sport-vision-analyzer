import { useCallback, useRef, useState } from 'react';
import { CheckCircle2, Film, Loader2, X } from 'lucide-react';
import type { SportType, UploadMetadata } from '@shared';
import { UPLOAD_ALLOWED_EXTENSIONS, UPLOAD_MAX_SIZE_BYTES } from '@shared';
import { uploadVideo, getErrorMessage, type UploadHandle } from '@/lib/api';
import { formatBytes } from '@/lib/format';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Dropzone } from './dropzone';
import { SportSelector } from './sport-selector';

type PanelState =
  | { kind: 'idle' }
  | { kind: 'uploading'; progress: number }
  | { kind: 'success'; upload: UploadMetadata };

const ACCEPT = UPLOAD_ALLOWED_EXTENSIONS.join(',');
const HINT = `${UPLOAD_ALLOWED_EXTENSIONS.map((e) => e.replace('.', '').toUpperCase()).join(' · ')} up to ${formatBytes(UPLOAD_MAX_SIZE_BYTES)}`;

function validateFile(file: File): string | null {
  const extension = `.${file.name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? ''}`;
  if (!(UPLOAD_ALLOWED_EXTENSIONS as readonly string[]).includes(extension)) {
    return `“${file.name}” is not a supported video file. Allowed: ${HINT}.`;
  }
  if (file.size <= 0) return 'The selected file is empty.';
  if (file.size > UPLOAD_MAX_SIZE_BYTES) {
    return `File is too large (${formatBytes(file.size)}). The limit is ${formatBytes(UPLOAD_MAX_SIZE_BYTES)}.`;
  }
  return null;
}

export function UploadPanel() {
  const [sport, setSport] = useState<SportType | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<PanelState>({ kind: 'idle' });
  const handleRef = useRef<UploadHandle | null>(null);

  const busy = state.kind === 'uploading';

  const selectFile = useCallback((selected: File) => {
    setError(validateFile(selected));
    setFile(selected);
    setState({ kind: 'idle' });
  }, []);

  const reset = useCallback(() => {
    setFile(null);
    setError(null);
    setState({ kind: 'idle' });
  }, []);

  async function startUpload() {
    if (!file || !sport || busy) return;
    setState({ kind: 'uploading', progress: 0 });
    const handle = uploadVideo(file, (progress) => {
      setState((current) =>
        current.kind === 'uploading' ? { ...current, progress } : current,
      );
    });
    handleRef.current = handle;

    try {
      const upload = await handle.promise;
      setState({ kind: 'success', upload });
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') {
        setState({ kind: 'idle' });
        return;
      }
      setError(getErrorMessage(caught));
      setState({ kind: 'idle' });
    }
  }

  function cancelUpload() {
    handleRef.current?.abort();
    handleRef.current = null;
  }

  if (state.kind === 'success') {
    return (
      <Card>
        <CardContent className="p-8 text-center sm:p-10">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
          <h2 className="mt-4 text-lg font-semibold tracking-tight">Upload complete</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Your video is stored safely on the server.
          </p>
          <dl className="mx-auto mt-6 max-w-sm space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-left text-sm dark:border-zinc-800 dark:bg-zinc-800/40">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500 dark:text-zinc-400">File</dt>
              <dd className="truncate font-medium">{state.upload.originalName}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500 dark:text-zinc-400">Size</dt>
              <dd className="font-medium">{formatBytes(state.upload.sizeBytes)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-zinc-500 dark:text-zinc-400">Sport</dt>
              <dd>
                <Badge tone="accent" className="capitalize">
                  {sport}
                </Badge>
              </dd>
            </div>
          </dl>
          <p className="mt-6 text-xs text-zinc-400 dark:text-zinc-500">
            Automatic analysis arrives with the processing pipeline in the next release.
          </p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={reset}>
            Analyze another video
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-medium">Which sport are we analyzing?</label>
        <SportSelector value={sport} onChange={setSport} disabled={busy} />
      </div>

      {!busy && (
        <>
          {error && (
            <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          {file ? (
            <div className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-300">
                <Film className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">{formatBytes(file.size)}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Remove selected file"
                onClick={reset}
                disabled={busy}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Dropzone
              onFile={selectFile}
              accept={ACCEPT}
              hint={HINT}
              title="Drag & drop your video here"
              subtitle="or click to browse your files"
            />
          )}
        </>
      )}

      {state.kind === 'uploading' && (
        <div className="space-y-2">
          <ProgressBar value={state.progress} label={`Uploading ${state.progress}%`} />
          <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Uploading {file?.name}…
            </span>
            <button type="button" onClick={cancelUpload} className="font-medium hover:text-zinc-900 dark:hover:text-zinc-200">
              Cancel
            </button>
          </div>
        </div>
      )}

      <Button
        className="w-full"
        size="lg"
        disabled={!file || !sport || busy || Boolean(error)}
        onClick={() => void startUpload()}
      >
        {busy ? 'Uploading…' : 'Upload video'}
      </Button>

      {!busy && (
        <p className="text-center text-xs text-zinc-400 dark:text-zinc-500">
          Videos never leave your machine — everything is processed locally.
        </p>
      )}
    </div>
  );
}
