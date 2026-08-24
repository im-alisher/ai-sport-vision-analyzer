export const UPLOAD_MAX_SIZE_BYTES = 200 * 1024 * 1024;

export const UPLOAD_ALLOWED_EXTENSIONS = ['.mp4', '.webm', '.mov', '.avi', '.mkv'] as const;

export interface UploadMetadata {
  id: string;
  originalName: string;
  extension: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
}
