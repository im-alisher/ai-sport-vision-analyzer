import type {
  AnalysisDetail,
  ApiErrorBody,
  CreateAnalysisPayload,
  ListAnalysesParams,
  Paginated,
  AnalysisSummary,
  UploadMetadata,
} from '@shared';

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: ApiErrorBody,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}

async function parseError(response: Response): Promise<ApiError> {
  let body: unknown = undefined;
  try {
    body = await response.json();
  } catch {
    // response had no JSON body
  }
  const message =
    body && typeof body === 'object' && 'message' in body
      ? ((body as ApiErrorBody).message as string | string[])
      : `Request failed with status ${response.status}`;
  const text = Array.isArray(message) ? message.join(', ') : message;
  return new ApiError(response.status, text || `Request failed with status ${response.status}`, body as ApiErrorBody);
}

export interface UploadHandle {
  promise: Promise<UploadMetadata>;
  abort: () => void;
}

export function uploadVideo(file: File, onProgress?: (percent: number) => void): UploadHandle {
  const xhr = new XMLHttpRequest();

    const promise = new Promise<UploadMetadata>((resolve, reject) => {
      xhr.open('POST', `${API_URL}/uploads`);
      xhr.responseType = 'json';

    xhr.onload = () => {
      const body = xhr.response as UploadMetadata | ApiErrorBody | null;
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(body as UploadMetadata);
      } else {
        reject(new ApiError(xhr.status, extractStatusMessage(body, xhr.status), body as ApiErrorBody));
      }
    };
    xhr.onerror = () => reject(new Error('Network error — is the API server running?'));
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'));
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.round((event.loaded / event.total) * 100));
      }
    };

    const formData = new FormData();
    formData.append('video', file);
    xhr.send(formData);
  });

  function extractStatusMessage(body: unknown, status: number): string {
    if (body && typeof body === 'object' && 'message' in body) {
      const message = (body as ApiErrorBody).message;
      if (Array.isArray(message)) return message.join(', ');
      if (typeof message === 'string') return message;
    }
    return `Upload failed with status ${status}`;
  }

  return { promise, abort: () => xhr.abort() };
}

export async function createUploadFromUrl(url: string): Promise<UploadMetadata> {
  const response = await fetch(`${API_URL}/uploads/from-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as UploadMetadata;
}

export async function createAnalysis(payload: CreateAnalysisPayload): Promise<AnalysisDetail> {
  const response = await fetch(`${API_URL}/analyses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as AnalysisDetail;
}

export async function getAnalysis(analysisId: string): Promise<AnalysisDetail> {
  const response = await fetch(`${API_URL}/analyses/${analysisId}`);
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as AnalysisDetail;
}

export async function listAnalyses(
  params: ListAnalysesParams = {},
): Promise<Paginated<AnalysisSummary>> {
  const search = new URLSearchParams();
  if (params.sport) search.set('sport', params.sport);
  if (params.status) search.set('status', params.status);
  if (params.page) search.set('page', String(params.page));
  if (params.pageSize) search.set('pageSize', String(params.pageSize));
  if (params.search) search.set('search', params.search);

  const query = search.toString();
  const response = await fetch(`${API_URL}/analyses${query ? `?${query}` : ''}`);
  if (!response.ok) throw await parseError(response);
  return (await response.json()) as Paginated<AnalysisSummary>;
}
