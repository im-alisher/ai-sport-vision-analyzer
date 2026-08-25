import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { execFile } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { Transform } from 'node:stream';
import { APP_CONFIG } from '../config/app-config';
import type { AppConfig } from '../config/app-config';
import { StorageService } from '../storage/storage.service';
import { JsonStore } from '../storage/json-store.service';
import { resolveExtension, UPLOAD_ALLOWED_EXTENSIONS } from './uploads.constants';
import type { UploadMetadata } from '../common/interfaces/domain';

const URL_DOWNLOAD_TIMEOUT_MS = 15 * 60 * 1000;
const YTDLP_TIMEOUT_MS = 20 * 60 * 1000;
const MAX_REDIRECTS = 5;

export interface UploadRecord extends UploadMetadata {
  storedPath: string;
}

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);

  constructor(
    private readonly storage: StorageService,
    private readonly jsonStore: JsonStore,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async createFromMulterFile(file: Express.Multer.File | undefined): Promise<UploadMetadata> {
    if (!file) {
      throw new BadRequestException('No video file received. Attach it to the "video" form field.');
    }
    if (file.size <= 0) {
      throw new BadRequestException('The uploaded file is empty.');
    }

    const extension = resolveExtension(file.originalname, file.mimetype);
    if (!extension) {
      throw new BadRequestException(
        'Unsupported video format. Allowed: .mp4, .webm, .mov, .avi, .mkv',
      );
    }

    return this.persist(
      path.basename(file.originalname).slice(0, 180) || `upload${extension}`,
      extension,
      file.mimetype || 'video/mp4',
      file.path,
    );
  }

  async createFromUrl(rawUrl: string): Promise<UploadMetadata> {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      throw new BadRequestException('Provide a valid http(s) video URL.');
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new BadRequestException('Only http(s) URLs are supported.');
    }
    if (parsed.username || parsed.password) {
      throw new BadRequestException('URLs containing credentials are not supported.');
    }
    await assertPublicUrl(parsed);

    const urlName = decodeURIComponent(path.basename(parsed.pathname));
    const directExt = urlName.toLowerCase().match(/\.(mp4|webm|mov|avi|mkv)$/)?.[0];

    if (!directExt && !isSupportedPlatformHost(parsed.hostname)) {
      throw new BadRequestException(
        'Platform page imports currently support YouTube URLs only. Use a direct video URL for other hosts.',
      );
    }

    const source = directExt
      ? await this.downloadDirect(parsed, path.join(os.tmpdir(), `${randomUUID()}${directExt}`))
      : await this.downloadWithYtDlp(rawUrl);

    try {
      return await this.persist(source.originalName, source.extension, source.mimeType, source.filePath);
    } finally {
      await fsp.rm(source.filePath, { force: true });
    }
  }

  private async downloadDirect(
    parsed: URL,
    targetPath: string,
  ): Promise<{ filePath: string; originalName: string; extension: string; mimeType: string }> {
    let response: Response;
    try {
      response = await fetchPublicUrl(parsed);
    } catch {
      throw new BadRequestException('Could not reach the video URL.');
    }
    if (!response.ok || !response.body) {
      throw new BadRequestException(`The video URL responded with HTTP ${response.status}.`);
    }

    const declaredSize = Number(response.headers.get('content-length') ?? 0);
    if (declaredSize > this.config.maxUploadBytes) {
      throw new BadRequestException('The remote video exceeds the upload size limit.');
    }

    try {
      await pipeline(
        Readable.fromWeb(response.body as never),
        new ByteLimitTransform(this.config.maxUploadBytes),
        fs.createWriteStream(targetPath, { flags: 'wx' }),
      );
    } catch (caught) {
      await fsp.rm(targetPath, { force: true });
      if (caught instanceof DownloadTooLargeError) {
        throw new BadRequestException('The remote video exceeds the upload size limit.');
      }
      throw new BadRequestException('The remote video download failed.');
    }

    const stat = await fsp.stat(targetPath);
    if (stat.size <= 0) {
      throw new BadRequestException('The remote video is empty.');
    }
    if (stat.size > this.config.maxUploadBytes) {
      throw new BadRequestException('The remote video exceeds the upload size limit.');
    }

    const extension = path.extname(targetPath).toLowerCase();
    return {
      filePath: targetPath,
      originalName: decodeURIComponent(path.basename(parsed.pathname)) || `video${extension}`,
      extension,
      mimeType: response.headers.get('content-type')?.split(';')[0] || 'video/mp4',
    };
  }

  private async downloadWithYtDlp(
    rawUrl: string,
  ): Promise<{ filePath: string; originalName: string; extension: string; mimeType: string }> {
    const ytDlp = resolveYtDlp();
    const template = path.join(os.tmpdir(), `${randomUUID()}.%(ext)s`);
    const args = [
      '--no-playlist',
      '--no-warnings',
      '--no-progress',
      '--max-filesize',
      String(this.config.maxUploadBytes),
      '-f',
      'bv*[ext=mp4]+ba[ext=m4a]/b[ext=mp4]/b',
      '--merge-output-format',
      'mp4',
      '-o',
      template,
    ];

    const ffmpegDir = resolveFfmpegDir();
    if (ffmpegDir) {
      args.unshift('--ffmpeg-location', ffmpegDir);
    }

    // yt-dlp >= 2025.05 needs a JS runtime for YouTube extraction; winget's
    // yt-dlp package installs Deno as a dependency but it is usually not on
    // PATH yet, so hand yt-dlp the absolute path.
    // Default clients (android vr etc.) currently serve metadata but 403 on
    // media bytes; mweb still downloads reliably.
    args.unshift('--extractor-args', 'youtube:player_client=mweb');

    const denoPath = resolveDeno();
    if (denoPath) {
      args.unshift('--js-runtimes', `deno:${denoPath}`);
    }

    args.push(rawUrl);

    try {
      const { stderr } = await execFileAsync(ytDlp.command, [...ytDlp.prefix, ...args], {
        timeout: YTDLP_TIMEOUT_MS,
        maxBuffer: 8 * 1024 * 1024,
        windowsHide: true,
      });
      if (stderr.trim()) {
        this.logger.warn(`yt-dlp stderr: ${stderr.trim().slice(-2000)}`);
      }
    } catch (caught) {
      await this.cleanupTemplate(template);
      const code = (caught as { code?: string }).code;
      const stderr = ((caught as { stderr?: string }).stderr ?? '').slice(-2000);
      if (stderr) {
        this.logger.error(`yt-dlp failed: ${stderr}`);
      }
      if (code === 'ENOENT') {
        throw new BadRequestException(
          'This URL needs yt-dlp for platform pages. Install it once with: winget install yt-dlp.Yt-dlp',
        );
      }
      if (/sign in|bot|cookies/i.test(stderr)) {
        throw new BadRequestException(
          'YouTube is requiring sign-in for this video (bot detection). Try a different clip, or a direct .mp4 link.',
        );
      }
      throw new BadRequestException(
        `Could not fetch the video from that URL. Check the link, size limit (${Math.round(this.config.maxUploadBytes / 1024 / 1024)} MB), or your connection.`,
      );
    }

    const stem = path.basename(template).split('.')[0];
    let downloaded: string | undefined;
    try {
      const entries = await fsp.readdir(path.dirname(template));
      downloaded = entries
        .filter((entry) => entry.startsWith(stem))
        .map((entry) => path.join(path.dirname(template), entry))[0];
    } catch {
      downloaded = undefined;
    }

    if (!downloaded) {
      throw new BadRequestException(
        'yt-dlp did not produce a file. The clip may exceed the size limit or the URL may be unsupported.',
      );
    }

    const extension = path.extname(downloaded).toLowerCase() || '.mp4';
    if (!(UPLOAD_ALLOWED_EXTENSIONS as readonly string[]).includes(extension)) {
      await fsp.rm(downloaded, { force: true });
      throw new BadRequestException(`The fetched file format (${extension}) is not supported.`);
    }

    return {
      filePath: downloaded,
      originalName: `${path.basename(downloaded)}`,
      extension,
      mimeType: 'video/mp4',
    };
  }

  private async cleanupTemplate(template: string): Promise<void> {
    const dir = path.dirname(template);
    try {
      const prefix = path.basename(template).split('%')[0];
      for (const entry of await fsp.readdir(dir)) {
        if (prefix && entry.startsWith(prefix)) {
          await fsp.rm(path.join(dir, entry), { force: true });
        }
      }
    } catch {
      // best effort
    }
  }

  private async persist(
    originalName: string,
    extension: string,
    mimeType: string,
    sourcePath: string,
  ): Promise<UploadMetadata> {
    const id = randomUUID();
    const { storedPath, sizeBytes } = await this.storage.moveIntoUploadDir(
      id,
      extension,
      sourcePath,
    );

    const record: UploadRecord = {
      id,
      originalName,
      extension,
      mimeType,
      sizeBytes,
      url: this.storage.uploadUrl(id, extension),
      createdAt: new Date().toISOString(),
      storedPath,
    };

    await this.jsonStore.writeCollection<UploadRecord>('uploads', {
      ...(await this.jsonStore.readCollection<UploadRecord>('uploads')),
      [id]: record,
    });

    return this.toMetadata(record);
  }

  async findById(uploadId: string): Promise<UploadRecord | undefined> {
    const collection = await this.jsonStore.readCollection<UploadRecord>('uploads');
    return collection[uploadId];
  }

  async getRequired(uploadId: string): Promise<UploadRecord> {
    const record = await this.findById(uploadId);
    if (!record) {
      throw new NotFoundException(`Upload ${uploadId} was not found.`);
    }
    return record;
  }

  toMetadata(record: UploadRecord): UploadMetadata {
    return {
      id: record.id,
      originalName: record.originalName,
      extension: record.extension,
      mimeType: record.mimeType,
      sizeBytes: record.sizeBytes,
      url: record.url,
      createdAt: record.createdAt,
    };
  }
}

class DownloadTooLargeError extends Error {}

class ByteLimitTransform extends Transform {
  private received = 0;

  constructor(private readonly limit: number) {
    super();
  }

  override _transform(
    chunk: Buffer,
    _encoding: BufferEncoding,
    callback: (error?: Error | null, data?: Buffer) => void,
  ): void {
    this.received += chunk.length;
    if (this.received > this.limit) {
      callback(new DownloadTooLargeError());
      return;
    }
    callback(null, chunk);
  }
}

async function fetchPublicUrl(initialUrl: URL): Promise<Response> {
  let current = initialUrl;
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects += 1) {
    await assertPublicUrl(current);
    const response = await fetch(current, {
      signal: AbortSignal.timeout(URL_DOWNLOAD_TIMEOUT_MS),
      redirect: 'manual',
    });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;

    const location = response.headers.get('location');
    if (!location || redirects === MAX_REDIRECTS) {
      throw new Error('Too many redirects');
    }
    current = new URL(location, current);
    if (current.protocol !== 'http:' && current.protocol !== 'https:') {
      throw new Error('Unsafe redirect protocol');
    }
  }
  throw new Error('Too many redirects');
}

async function assertPublicUrl(url: URL): Promise<void> {
  const hostname = url.hostname.toLowerCase().replace(/\.$/, '');
  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    throw new BadRequestException('Private or local network URLs are not allowed.');
  }

  let addresses: string[];
  if (isIP(hostname)) {
    addresses = [hostname];
  } else {
    try {
      addresses = (await lookup(hostname, { all: true, verbatim: true })).map(
        (entry) => entry.address,
      );
    } catch {
      throw new BadRequestException('The video URL hostname could not be resolved.');
    }
  }
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw new BadRequestException('Private or local network URLs are not allowed.');
  }
}

function isPrivateAddress(address: string): boolean {
  const normalized = address.toLowerCase().split('%')[0];
  if (normalized === '::' || normalized === '::1') return true;
  if (
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe8') ||
    normalized.startsWith('fe9') ||
    normalized.startsWith('fea') ||
    normalized.startsWith('feb')
  ) {
    return true;
  }
  if (normalized.startsWith('::ffff:')) return isPrivateAddress(normalized.slice(7));
  if (isIP(normalized) !== 4) return false;

  const [a, b] = normalized.split('.').map(Number);
  return (
    a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isSupportedPlatformHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, '');
  return (
    normalized === 'youtu.be' ||
    normalized === 'youtube.com' ||
    normalized.endsWith('.youtube.com') ||
    normalized === 'youtube-nocookie.com' ||
    normalized.endsWith('.youtube-nocookie.com')
  );
}

function execFileAsync(
  command: string,
  args: string[],
  options: { timeout: number; maxBuffer: number; windowsHide: boolean },
): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    execFile(command, args, options, (error, stdout, stderr) => {
      if (error) {
        (error as NodeJS.ErrnoException & { stderr?: string }).stderr = stderr;
        reject(error);
        return;
      }
      resolve({ stdout, stderr });
    });
  });
}

function resolveYtDlp(): { command: string; prefix: string[] } {
  const localAppData = process.env.LOCALAPPDATA;
  const candidates: string[] = ['yt-dlp'];

  if (localAppData) {
    candidates.unshift(
      path.join(localAppData, 'Microsoft', 'WinGet', 'Links', 'yt-dlp.exe'),
    );
    // winget portable packages sometimes skip creating Links aliases;
    // look straight into the package folder.
    const packagesDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
    try {
      for (const packageDir of fs.readdirSync(packagesDir)) {
        if (packageDir.toLowerCase().startsWith('yt-dlp.yt-dlp')) {
          candidates.unshift(path.join(packagesDir, packageDir, 'yt-dlp.exe'));
        }
      }
    } catch {
      // Packages dir unreadable — fall through to remaining candidates.
    }
  }

  const venvScripts = path.resolve(process.cwd(), '..', '..', 'services', 'vision', '.venv');
  candidates.push(path.join(venvScripts, 'Scripts', 'yt-dlp.exe'));

  for (const candidate of candidates) {
    if (candidate === 'yt-dlp' || fs.existsSync(candidate)) {
      return { command: candidate, prefix: [] };
    }
  }
  return { command: 'yt-dlp', prefix: [] };
}

function resolveDeno(): string | null {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return null;
  const packagesDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
  try {
    for (const packageDir of fs.readdirSync(packagesDir)) {
      if (!packageDir.toLowerCase().startsWith('denoland.deno')) continue;
      const candidate = path.join(packagesDir, packageDir, 'deno.exe');
      if (fs.existsSync(candidate)) return candidate;
    }
  } catch {
    return null;
  }
  return null;
}

function resolveFfmpegDir(): string | null {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return null;
  const packagesDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
  try {
    for (const packageDir of fs.readdirSync(packagesDir)) {
      if (!/^(Gyan|yt-dlp)\.FFmpeg/i.test(packageDir)) continue;
      const packagePath = path.join(packagesDir, packageDir);
      for (const build of fs.readdirSync(packagePath)) {
        const binDir = path.join(packagePath, build, 'bin');
        if (fs.existsSync(path.join(binDir, 'ffmpeg.exe'))) return binDir;
        if (fs.existsSync(path.join(binDir, 'ffmpeg'))) return binDir;
      }
    }
  } catch {
    return null;
  }
  return null;
}
