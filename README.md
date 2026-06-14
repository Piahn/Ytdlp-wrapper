# ytdlp-wrapper

yt-dlp wrapper untuk Bun/Node.js dengan audio/video quality selection.
API mirip `savetube()` — drop-in replacement yang lebih reliable.

## Requirements

```bash
# System dependencies
pip install yt-dlp      # atau: pip3 install yt-dlp
apt install ffmpeg      # untuk audio transcoding (mp3, bitrate selection)
```

## Install

```bash
bun add ytdlp-wrapper
# atau
npm install ytdlp-wrapper
```

## Usage

```ts
import { download, getInfo, AUDIO_QUALITIES, VIDEO_QUALITIES } from 'ytdlp-wrapper'

// ── Audio download ────────────────────────────────────────────────────────────
const res = await download('https://youtu.be/xxxxx', {
  type: 'audio',
  quality: 320,          // 92 | 128 | 256 | 320 (kbps)
  onProgress: (pct) => console.log(`⬇ ${pct}%`)
})

if (res.status) {
  console.log(res.filePath)   // '/tmp/Title (320kbps).mp3'
  console.log(res.title)      // 'Song Title'
  console.log(res.duration)   // 213 (seconds)
  console.log(res.fileSize)   // bytes
}

// ── Video download ────────────────────────────────────────────────────────────
const vid = await download('https://youtu.be/xxxxx', {
  type: 'video',
  quality: 720,          // 144 | 360 | 480 | 720 | 1080
  outputDir: './downloads'
})

// ── Info only (no download) ───────────────────────────────────────────────────
const info = await getInfo('https://youtu.be/xxxxx')
console.log(info.title, info.thumbnail, info.duration)
```

## WhatsApp Bot Example

```ts
// handler: .yta 320 <url>  /  .ytv 720 <url>
import { download } from 'ytdlp-wrapper'
import { unlinkSync } from 'fs'

bot.cmd('yta', async (msg, [qualityStr, url]) => {
  const quality = parseInt(qualityStr) || 128

  await msg.reply('⏳ Sedang download...')

  const res = await download(url, {
    type: 'audio',
    quality: quality as any,
    onProgress: async (pct) => {
      if (pct % 25 === 0) await msg.reply(`⬇ ${pct}%`)
    }
  })

  if (!res.status) return msg.reply(`❌ Gagal: ${res.message}`)

  await bot.sendAudio(msg.jid, res.filePath, res.filename)
  unlinkSync(res.filePath) // cleanup temp file
})

bot.cmd('ytv', async (msg, [qualityStr, url]) => {
  const quality = parseInt(qualityStr) || 720

  await msg.reply('⏳ Sedang download...')
  const res = await download(url, { type: 'video', quality: quality as any })

  if (!res.status) return msg.reply(`❌ Gagal: ${res.message}`)

  await bot.sendVideo(msg.jid, res.filePath, res.filename)
  unlinkSync(res.filePath)
})
```

## Result shape

```ts
// Success
{
  status: true,
  quality: '320kbps',          // atau '720p'
  availableQuality: [92, 128, 256, 320],
  filePath: '/tmp/Title (320kbps).mp3',
  filename: 'Title (320kbps).mp3',
  title: 'Song Title',
  thumbnail: 'https://...',
  duration: 213,
  fileSize: 8_123_456
}

// Error
{
  status: false,
  message: 'ERROR: ...'
}
```

## Notes

- **ffmpeg wajib** untuk audio quality selection (bitrate transcoding)
- Tanpa ffmpeg, audio tetap bisa download tapi quality flag diabaikan (dapat format asli YouTube ~128kbps)
- Video tidak butuh ffmpeg jika sudah format mp4, tapi butuh untuk merge bestvideo+bestaudio
- URL YouTube Shorts, Playlists (item pertama), dan live streams juga support
