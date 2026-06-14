import { spawn } from 'child_process'

// yt-dlp stderr: "[download]  42.3% of  3.50MiB at  1.23MiB/s ETA 00:02"
const PROGRESS_RE = /\[download\]\s+(\d+(?:\.\d+)?)%/

export interface SpawnOpts {
  timeout?: number
  onProgress?: (percent: number) => void
}

export function runYtdlp(args: string[], opts: SpawnOpts = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const { timeout = 300_000, onProgress } = opts

    let proc: ReturnType<typeof spawn>
    try {
      proc = spawn('yt-dlp', args)
    } catch (err) {
      return reject(new Error('yt-dlp not found. Install with: pip install yt-dlp'))
    }

    let stdout = ''
    let stderr = ''
    let lastPercent = -1
    let timer: ReturnType<typeof setTimeout> | undefined

    if (timeout > 0) {
      timer = setTimeout(() => {
        proc.kill('SIGKILL')
        reject(new Error(`yt-dlp timed out after ${timeout / 1000}s`))
      }, timeout)
    }

    proc.stdout?.on('data', (d: Buffer) => { stdout += d.toString() })

    proc.stderr?.on('data', (d: Buffer) => {
      const line = d.toString()
      stderr += line

      if (onProgress) {
        const m = line.match(PROGRESS_RE)
        if (m) {
          const pct = Math.floor(parseFloat(m[1]))
          // debounce — only fire on integer change
          if (pct !== lastPercent) {
            lastPercent = pct
            onProgress(pct)
          }
        }
      }
    })

    proc.on('close', (code) => {
      clearTimeout(timer)
      if (code === 0) resolve(stdout.trim())
      else reject(new Error(stderr.trim() || `yt-dlp exited with code ${code}`))
    })

    proc.on('error', (err: NodeJS.ErrnoException) => {
      clearTimeout(timer)
      if (err.code === 'ENOENT') {
        reject(new Error('yt-dlp not found. Install with: pip install yt-dlp'))
      } else {
        reject(err)
      }
    })
  })
}
