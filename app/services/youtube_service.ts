import VexoraException from '#exceptions/vexora_exception'
import type { VideoFormat } from '../types/vexora.js'

export interface ParsedYoutubeLink {
  videoId: string
  canonicalUrl: string
  embedUrl: string
  thumbnailUrl: string
  detectedFormat: VideoFormat
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/
const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])

/**
 * Strict, SSRF/XSS-safe YouTube URL parser.
 * Accepts standard watch URLs, short `youtu.be` links, `/embed/` URLs, and `/shorts/` links.
 * Always reconstructs the embed URL on `https://www.youtube-nocookie.com/embed/<11-char-id>`.
 */
export function parseYoutubeUrl(rawUrl: string): ParsedYoutubeLink {
  let parsed: URL
  try {
    parsed = new URL(rawUrl.trim())
  } catch {
    throw new VexoraException('messages.media.invalid_youtube_url', {
      status: 422,
      code: 'E_INVALID_YOUTUBE_URL',
    })
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new VexoraException('messages.media.invalid_youtube_url', {
      status: 422,
      code: 'E_INVALID_YOUTUBE_URL',
    })
  }

  const hostname = parsed.hostname.toLowerCase()
  if (!ALLOWED_YOUTUBE_HOSTS.has(hostname)) {
    throw new VexoraException('messages.media.invalid_youtube_url', {
      status: 422,
      code: 'E_INVALID_YOUTUBE_URL',
    })
  }

  const segments = parsed.pathname.split('/').filter(Boolean)
  let videoId: string | null = null
  let detectedFormat: VideoFormat = 'standard'

  if (hostname === 'youtu.be' || hostname === 'www.youtu.be') {
    videoId = segments[0] ?? null
  } else if (segments[0] === 'shorts' && segments[1]) {
    videoId = segments[1]
    detectedFormat = 'reel'
  } else if (segments[0] === 'embed' && segments[1]) {
    videoId = segments[1]
  } else if (segments[0] === 'live' && segments[1]) {
    videoId = segments[1]
  } else if (parsed.searchParams.get('v')) {
    videoId = parsed.searchParams.get('v')
  }

  if (!videoId || !YOUTUBE_ID_REGEX.test(videoId)) {
    throw new VexoraException('messages.media.invalid_youtube_url', {
      status: 422,
      code: 'E_INVALID_YOUTUBE_URL',
    })
  }

  const canonicalUrl =
    detectedFormat === 'reel'
      ? `https://www.youtube.com/shorts/${videoId}`
      : `https://www.youtube.com/watch?v=${videoId}`

  return {
    videoId,
    canonicalUrl,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    detectedFormat,
  }
}
