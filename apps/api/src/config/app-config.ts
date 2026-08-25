export const APP_CONFIG = 'APP_CONFIG';

export interface AppConfig {
  host: string;
  port: number;
  corsOrigins: string[] | boolean;
  storageDir: string | null;
  visionBaseUrl: string;
  maxUploadBytes: number;
  pollIntervalMs: number;
  jobTimeoutMs: number;
}

function intFromEnv(name: string, fallback: number): number {
  const raw = Number(process.env[name]);
  return Number.isFinite(raw) && raw > 0 ? raw : fallback;
}

export function loadAppConfig(): AppConfig {
  const maxUploadMb = intFromEnv('MAX_UPLOAD_MB', 200);
  const corsRaw = process.env.CORS_ORIGIN;

  return {
    host: process.env.API_HOST?.trim() || '127.0.0.1',
    port: intFromEnv('PORT', 4000),
    corsOrigins: corsRaw
      ? corsRaw.split(',').map((origin) => origin.trim()).filter(Boolean)
      : ['http://localhost:5173', 'http://127.0.0.1:5173'],
    storageDir: process.env.STORAGE_DIR?.trim() ? process.env.STORAGE_DIR.trim() : null,
    visionBaseUrl: process.env.VISION_SERVICE_URL?.trim() || 'http://127.0.0.1:8000',
    maxUploadBytes: maxUploadMb * 1024 * 1024,
    pollIntervalMs: intFromEnv('ANALYSIS_POLL_INTERVAL_MS', 1500),
    jobTimeoutMs: intFromEnv('ANALYSIS_JOB_TIMEOUT_MS', 15 * 60 * 1000),
  };
}
