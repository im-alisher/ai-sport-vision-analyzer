import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, Link2, Loader2, X } from 'lucide-react';
import type { SportType } from '@shared';
import { UPLOAD_ALLOWED_EXTENSIONS, UPLOAD_MAX_SIZE_BYTES } from '@shared';
import {
  uploadVideo,
  createUploadFromUrl,
  createAnalysis,
  getErrorMessage,
  ApiError,
  type UploadHandle,
} from '@/lib/api';
import { formatBytes } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Dropzone } from './dropzone';
import { SportSelector } from './sport-selector';

type PanelState =
  | { kind: 'idle' }
  | { kind: 'uploading'; progress: number }
  | { kind: 'fetching' }
  | { kind: 'creating' };

type InputMode = 'file' | 'url';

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
  const navigate = useNavigate();
  const [sport, setSport] = useState<SportType | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<InputMode>('file');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<PanelState>({ kind: 'idle' });
  const handleRef = useRef<UploadHandle | null>(null);

  const busy =
    state.kind === 'uploading' || state.kind === 'creating' || state.kind === 'fetching';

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

  async function startAnalysis(uploadId: string) {
    setState({ kind: 'creating' });
    try {
      const analysis = await createAnalysis({ uploadId, sport: sport! });
      navigate(`/analyses/${analysis.id}`);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 409 && caught.body?.existingId) {
        navigate(`/analyses/${caught.body.existingId}`);
        return;
      }
      setError(
        `${getErrorMessage(caught)} The video was uploaded successfully — try starting the analysis again.`,
      );
      setState({ kind: 'idle' });
    }
  }

  async function startUpload() {
    if (!file || !sport || busy) return;
    setState({ kind: 'uploading', progress: 0 });
    const handle = uploadVideo(file, (progress) => {
      setState((current) =>
        current.kind === 'uploading' ? { ...current, progress } : current,
      );
    });
    handleRef.current = handle;

    let uploadId: string;
    try {
      const upload = await handle.promise;
      uploadId = upload.id;
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') {
        setState({ kind: 'idle' });
        return;
      }
      setError(getErrorMessage(caught));
      setState({ kind: 'idle' });
      return;
    }

    await startAnalysis(uploadId);
  }

  async function startFromUrl() {
    if (!sport || busy) return;
    const trimmed = url.trim();
    if (!trimmed) {
      setError('Paste a video URL first.');
      return;
    }
    setError(null);
    setState({ kind: 'fetching' });
    try {
      const upload = await createUploadFromUrl(trimmed);
      await startAnalysis(upload.id);
    } catch (caught) {
      setError(getErrorMessage(caught));
      setState({ kind: 'idle' });
    }
  }

  function cancelUpload() {
    handleRef.current?.abort();
    handleRef.current = null;
  }

  return (
    <div className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-medium">Which sport are we analyzing?</label>
        <SportSelector value={sport} onChange={setSport} disabled={busy} />
      </div>

      {!busy && (
        <>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-zinc-200 bg-zinc-100/70 p-1 dark:border-zinc-800 dark:bg-zinc-900">
            {(
              [
                { key: 'file', label: 'Upload file', icon: Film },
                { key: 'url', label: 'From URL', icon: Link2 },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                disabled={busy}
                onClick={() => {
                  setMode(tab.key);
                  setError(null);
                  setState({ kind: 'idle' });
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  mode === tab.key
                    ? 'bg-white text-indigo-600 shadow-sm dark:bg-zinc-800 dark:text-indigo-300'
                    : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-300">
              {error}
            </div>
          )}

          {mode === 'file' ? (
            file ? (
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
            )
          ) : (
            <div className="space-y-2">
              <label htmlFor="video-url" className="block text-sm font-medium">
                Video URL
              </label>
              <input
                id="video-url"
                type="url"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://www.youtube.com/watch?v=… or a direct .mp4 link"
                spellCheck={false}
                autoComplete="off"
                className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm outline-none transition-colors placeholder:text-zinc-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:placeholder:text-zinc-500"
              />
              <p className="text-xs text-zinc-400 dark:text-zinc-500">
                Direct .mp4/.webm links work out of the box. YouTube and other platforms are
                fetched locally via yt-dlp (install once: <code>winget install yt-dlp.Yt-dlp</code>).
              </p>
            </div>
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

      {state.kind === 'fetching' && (
        <p className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Fetching the video from the URL — this can take a minute…
        </p>
      )}

      <Button
        className="w-full"
        size="lg"
        disabled={
          !sport ||
          busy ||
          Boolean(error) ||
          (mode === 'file' ? !file : !url.trim())
        }
        onClick={() => void (mode === 'file' ? startUpload() : startFromUrl())}
      >
        {state.kind === 'creating' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Starting analysis…
          </>
        ) : busy ? (
          mode === 'url' ? (
            'Fetching…'
          ) : (
            'Uploading…'
          )
        ) : mode === 'url' ? (
          'Fetch & analyze'
        ) : (
          'Upload & analyze'
        )}
      </Button>

      {!busy && (
        <p className="text-center text-xs text-zinc-400 dark:text-zinc-500">
          Videos never leave your machine — everything is processed locally.
        </p>
      )}
    </div>
  );
}
