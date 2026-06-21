import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';
import { env } from '../config/env';

const execAsync = promisify(exec);

interface VideoInfo {
  title: string;
  description: string;
  duration: number;
  thumbnail: string;
  channel: string;
  platform: string;
}

function getBrowserCookieExport(): string {
  const browsers = ['chrome', 'edge', 'firefox', 'brave', 'opera'];
  const userDir = process.env.USERPROFILE || '';
  for (const browser of browsers) {
    const nsPath = path.join(userDir, 'AppData', 'Local', browser.charAt(0).toUpperCase() + browser.slice(1), 'User Data', 'Default', 'Cookies');
    if (fs.existsSync(nsPath)) {
      return `--cookies-from-browser ${browser}`;
    }
    const nsPathOld = path.join(userDir, 'AppData', 'Roaming', browser.charAt(0).toUpperCase() + browser.slice(1), 'Default', 'Cookies');
    if (fs.existsSync(nsPathOld)) {
      return `--cookies-from-browser ${browser}`;
    }
  }
  const cookiesPath = path.join(env.UPLOAD_DIR, 'cookies.txt');
  if (fs.existsSync(cookiesPath)) {
    return `--cookies "${cookiesPath}"`;
  }
  return '';
}

function getExtractorArgs(url: string): string {
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    return '--remote-components ejs:github --no-check-certificates';
  }
  return '';
}

async function tryCommand(cmd: string, url: string): Promise<string> {
  try {
    const { stdout } = await execAsync(cmd, { maxBuffer: 50 * 1024 * 1024, timeout: 300000 });
    return stdout;
  } catch (err: any) {
    if (err.stderr?.includes('HTTP Error 429') || err.stderr?.includes('Sign in to confirm')) {
      throw new Error('YOUTUBE_BLOCKED: YouTube is rate-limiting requests. Export cookies from your browser:\n' +
        '1. Install "Get cookies.txt LOCALLY" Chrome extension\n' +
        '2. Log into YouTube in Chrome\n' +
        '3. Export cookies to backend/uploads/cookies.txt\n' +
        'Or run: yt-dlp --cookies-from-browser chrome "' + url + '"');
    }
    throw err;
  }
}

export async function getVideoInfo(url: string): Promise<VideoInfo> {
  const browserCookie = getBrowserCookieExport();
  const extractorArgs = getExtractorArgs(url);
  const cmd = `yt-dlp --dump-json --no-download ${browserCookie} ${extractorArgs} "${url}"`;
  const stdout = await tryCommand(cmd.trim(), url);
  const data = JSON.parse(stdout);
  return {
    title: data.title || 'Untitled',
    description: data.description || '',
    duration: data.duration || 0,
    thumbnail: data.thumbnail || '',
    channel: data.channel || data.uploader || '',
    platform: data.extractor || 'unknown',
  };
}

export async function downloadVideo(url: string, outputName: string): Promise<string> {
  const outputDir = env.UPLOAD_DIR;
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }
  const outputTemplate = path.join(outputDir, `${outputName}.%(ext)s`);
  const browserCookie = getBrowserCookieExport();
  const extractorArgs = getExtractorArgs(url);
  const cmd = `yt-dlp -f "bestvideo[height<=1080]+bestaudio/best[height<=1080]" ${browserCookie} ${extractorArgs} -o "${outputTemplate}" "${url}"`;
  await tryCommand(cmd.trim(), url);
  const files = fs.readdirSync(outputDir).filter(f => f.startsWith(outputName));
  if (files.length === 0) throw new Error('Download failed - no output file found');
  return path.join(outputDir, files[0]);
}
