const VIDEO_EXT = /\.(mp4|mov|webm|m4v|ogv)(\?|#|$)/i

/**
 * Whether a media URL is a video.
 *
 * Buffer's assets take `{ image: { url } }` or `{ video: { url } }`, and the preview has
 * to render the right element, so one place decides from the URL.
 */
export function isVideoUrl(url?: string | null): boolean {
  return !!url && VIDEO_EXT.test(url)
}
