import { statSync } from 'fs'
import { join } from 'path'
import { tmpdir } from 'os'
import { runYtdlp } from './spawn.js'
import type {
  DownloadOptions,
  YtdlpResult,
  VideoInfo,
  AudioQuality,
  VideoQuality,
} from './types.js'

// ─── constants (mirror savetube) ─────────────────────────────────────────────

export const AUDIO_QUALITIES: AudioQuality[] = [92, 128, 256, 320]
export const VIDEO_QUALITIES: VideoQuality[] = [144, 360, 480, 720, 1080]

// ─── helpers ─────────────────────────────────────────────────────────────────

/** Strip characters that are invalid in filenames */
function sanitize(name: string) {
  return name.replace(/[/\\:*?"<>|]/g, '').trim().slice(0, 180)
}

/** Pick the yt-dlp format string for audio */
function audioFormat() {
  // prefer m4a (aac) if available — better quality at same bitrate
  // ffmpeg will transcode to mp3 at the requested bitrate
  return 'bestaudio[ext=m4a]/bestaudio/best'
}

/** Pick the yt-dlp format string for video */
function videoFormat(quality: number) {
  // merge best video at or below quality with best audio, fallback to single file
  return (
    `bestvideo[height<=${quality}][ext=mp4]+bestaudio[ext=m4a]` +
    `/bestvideo[height<=${quality}]+bestaudio` +
    `/best[height<=${quality}]`
  )
}

// ─── public API ──────────────────────────────────────────────────────────────

/**
 * Fetch metadata for a video without downloading.
 * Mirrors: `savetube()` info step
 */
export async function getInfo(url: string): Promise<VideoInfo> {
  const json = await runYtdlp(['--dump-json', '--no-playlist', url])
  const raw = JSON.parse(json)
  return {
    id: raw.id,
    title: raw.title,
    thumbnail: raw.thumbnail,
    duration: raw.duration,
    uploader: raw.uploader ?? raw.channel ?? 'Unknown',
    view_count: raw.view_count ?? 0,
    description: raw.description ?? '',
  }
}

/**
 * Download audio or video from a URL with quality selection.
 *
 * API mirrors savetube():
 * ```ts
 * const res = await download(url, { type: 'audio', quality: 320 })
 * if (res.status) console.log(res.filePath) // '/tmp/Title (320kbps).mp3'
 * ```
 *
 * Requires: yt-dlp + ffmpeg installed on the system.
 */
export async function download(url: string, opts: DownloadOptions): Promise<YtdlpResult> {
  const {
    type,
    quality,
    outputDir = tmpdir(),
    onProgress,
    timeout = 300_000,
  } = opts

  try {
    const info = await getInfo(url)

    const ext = type === 'audio' ? 'mp3' : 'mp4'
    const qualityLabel = `${quality}${type === 'audio' ? 'kbps' : 'p'}`
    const filename = opts.filename ?? `${sanitize(info.title)} (${qualityLabel}).${ext}`
    const outputPath = join(outputDir, filename)

    const args: string[] = [
      '--no-playlist',
      '--no-warnings',
      '-o', outputPath,
    ]

    if (type === 'audio') {
      args.push(
        '-f', audioFormat(),
        '-x',
        '--audio-format', 'mp3',
        // Pass bitrate directly to ffmpeg
        '--postprocessor-args', `ffmpeg:-b:a ${quality}k -ar 44100`,
      )
    } else {
      args.push(
        '-f', videoFormat(quality as number),
        '--merge-output-format', 'mp4',
        '--remux-video', 'mp4',
      )
    }

    args.push(url)

    await runYtdlp(args, { timeout, onProgress })

    const { size } = statSync(outputPath)

    return {
      status: true,
      quality: qualityLabel,
      availableQuality: type === 'audio' ? AUDIO_QUALITIES : VIDEO_QUALITIES,
      filePath: outputPath,
      filename,
      title: info.title,
      thumbnail: info.thumbnail,
      duration: info.duration,
      fileSize: size,
    }
  } catch (error) {
    return {
      status: false,
      message: (error as Error).message,
    }
  }
}

export type {
  DownloadOptions,
  YtdlpResult,
  VideoInfo,
  AudioQuality,
  VideoQuality,
} from './types.js'
