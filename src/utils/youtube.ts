const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/**
 * Safely trims a raw video URL input.
 */
export function normalizeYouTubeUrl(rawUrl?: string | null): string {
  if (typeof rawUrl !== 'string') return '';
  return rawUrl.trim();
}

/**
 * Extracts a validated 11-character YouTube video ID from standard YouTube URLs:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 *
 * Rejects non-http(s) protocols (e.g. javascript:), non-YouTube domains, and malformed IDs.
 */
export function extractYouTubeVideoId(rawUrl?: string | null): string | null {
  const trimmed = normalizeYouTubeUrl(rawUrl);
  if (!trimmed) return null;

  // Accept direct 11-char ID only if explicitly clean; otherwise require valid YouTube URL
  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    if (/^(www\.|m\.|music\.)?(youtube\.com|youtu\.be|youtube-nocookie\.com)\//i.test(candidate)) {
      candidate = `https://${candidate}`;
    } else {
      return null;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (!ALLOWED_YOUTUBE_HOSTS.has(host)) {
    return null;
  }

  const pathSegments = parsed.pathname.split('/').filter(Boolean);

  // youtu.be/<id>
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    const id = pathSegments[0] || '';
    return YOUTUBE_ID_REGEX.test(id) ? id : null;
  }

  // youtube.com/watch?v=<id>
  if (parsed.pathname === '/watch' || parsed.pathname === '/watch/') {
    const v = parsed.searchParams.get('v') || '';
    return YOUTUBE_ID_REGEX.test(v) ? v : null;
  }

  // youtube.com/shorts/<id>, /embed/<id>, /live/<id>, /v/<id>
  if (
    pathSegments.length >= 2 &&
    ['shorts', 'embed', 'live', 'v'].includes(pathSegments[0].toLowerCase())
  ) {
    const id = pathSegments[1] || '';
    return YOUTUBE_ID_REGEX.test(id) ? id : null;
  }

  // Fallback query ?v=<id> on / attribution_link etc.
  const queryV = parsed.searchParams.get('v') || '';
  if (YOUTUBE_ID_REGEX.test(queryV)) {
    return queryV;
  }

  return null;
}

/**
 * Returns true if the input is blank (optional video) OR parses to a valid YouTube video ID.
 */
export function isValidYouTubeUrl(rawUrl?: string | null): boolean {
  const trimmed = normalizeYouTubeUrl(rawUrl);
  if (!trimmed) return true;
  return extractYouTubeVideoId(trimmed) !== null;
}

/**
 * Builds a clean, safe YouTube embed URL from any valid YouTube link.
 */
export function buildYouTubeEmbedUrl(rawUrl?: string | null): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  if (!id) return null;
  return `https://www.youtube.com/embed/${id}?rel=0`;
}

/**
 * Builds a clean YouTube thumbnail image URL (hqdefault) from any valid YouTube link.
 */
export function buildYouTubeThumbnailUrl(rawUrl?: string | null): string | null {
  const id = extractYouTubeVideoId(rawUrl);
  if (!id) return null;
  return `https://img.youtube.com/vi/${id}/hqdefault.jpg`;
}
