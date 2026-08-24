import { BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomUUID } from 'node:crypto';
import * as os from 'node:os';

export const UPLOAD_FIELD_NAME = 'video';

export const UPLOAD_ALLOWED_EXTENSIONS = ['.mp4', '.webm', '.mov', '.avi', '.mkv'];

const MIME_EXTENSION_MAP: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-msvideo': '.avi',
  'video/x-matroska': '.mkv',
};

export function resolveExtension(originalName: string, mimeType: string): string | null {
  const ext = originalName.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? '';
  if ((UPLOAD_ALLOWED_EXTENSIONS as readonly string[]).includes(ext)) return ext;

  const mapped = MIME_EXTENSION_MAP[mimeType.toLowerCase()];
  if (mapped && (UPLOAD_ALLOWED_EXTENSIONS as readonly string[]).includes(mapped)) return mapped;

  return null;
}

export function createVideoUploadInterceptor() {
  const maxMbRaw = Number(process.env.MAX_UPLOAD_MB);
  const maxMb = Number.isFinite(maxMbRaw) && maxMbRaw >= 1 ? Math.min(maxMbRaw, 2048) : 200;

  return FileInterceptor(UPLOAD_FIELD_NAME, {
    storage: diskStorage({
      destination: os.tmpdir(),
      filename: (_req, file, callback) => {
        const ext = resolveExtension(file.originalname, file.mimetype);
        if (!ext) {
          callback(
            new BadRequestException(
              `Unsupported video format. Allowed: ${UPLOAD_ALLOWED_EXTENSIONS.join(', ')}`,
            ),
            '',
          );
          return;
        }
        callback(null, `${randomUUID()}${ext}`);
      },
    }),
    limits: { fileSize: maxMb * 1024 * 1024 },
  });
}
