export type AudioQuality = 92 | 128 | 256 | 320
export type VideoQuality = 144 | 360 | 480 | 720 | 1080

export type DownloadType = 'audio' | 'video'

export interface DownloadOptions {
  type: DownloadType
  quality: AudioQuality | VideoQuality
  /** Default: os.tmpdir() */
  outputDir?: string
  /** Override generated filename */
  filename?: string
  /** Progress callback (0–100) */
  onProgress?: (percent: number) => void
  /** Timeout in ms. Default: 300_000 (5 min) */
  timeout?: number
}

export interface DownloadResult {
  status: true
  quality: string
  availableQuality: number[]
  filePath: string
  filename: string
  title: string
  thumbnail: string
  duration: number
  fileSize: number
}

export interface DownloadError {
  status: false
  message: string
}

export type YtdlpResult = DownloadResult | DownloadError

export interface VideoInfo {
  id: string
  title: string
  thumbnail: string
  duration: number
  uploader: string
  view_count: number
  description: string
}
