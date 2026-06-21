import fs from 'fs';
import path from 'path';
import archiver from 'archiver';
import { env } from '../config/env';

export function ensureDirectories(): void {
  [env.UPLOAD_DIR, env.OUTPUT_DIR].forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
}

export function getFilePath(...parts: string[]): string {
  return path.join(env.OUTPUT_DIR, ...parts);
}

export function getUploadPath(...parts: string[]): string {
  return path.join(env.UPLOAD_DIR, ...parts);
}

export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

export function getFileSize(filePath: string): number {
  if (!fs.existsSync(filePath)) return 0;
  return fs.statSync(filePath).size;
}

export function deleteFile(filePath: string): void {
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

export function createZipArchive(files: { name: string; path: string }[], outputPath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outputPath);
    const archive = archiver('zip', { zlib: { level: 9 } });
    output.on('close', () => resolve(outputPath));
    archive.on('error', reject);
    archive.pipe(output);
    files.forEach(f => {
      archive.file(f.path, { name: f.name });
    });
    archive.finalize();
  });
}

export function getStorageUsage(): number {
  let total = 0;
  [env.UPLOAD_DIR, env.OUTPUT_DIR].forEach(dir => {
    if (fs.existsSync(dir)) {
      const files = fs.readdirSync(dir).map(f => path.join(dir, f));
      total += files.reduce((sum, f) => {
        try { return sum + fs.statSync(f).size; } catch { return sum; }
      }, 0);
    }
  });
  return total;
}
