/**
 * The address that plays a playlist inside the page, or null if it can only be opened on its own site.
 * GUARANTEE: the result is always on open.spotify.com or www.youtube-nocookie.com, whatever was typed.
 */
export function playlistFrame(link: string): string | null {
  if (!URL.canParse(link)) return null;
  const url = new URL(link);
  const host = url.hostname.replace(/^(www|music|m)\./, "");
  const spotify = /^\/(?:intl-[a-z]+\/)?(playlist|album|artist)\/([A-Za-z0-9]+)\/?$/.exec(url.pathname);
  if (host === "open.spotify.com" && spotify) return `https://open.spotify.com/embed/${spotify[1]}/${spotify[2]}`;
  const list = url.searchParams.get("list");
  if (host === "youtube.com" && list && /^[\w-]+$/.test(list)) return `https://www.youtube-nocookie.com/embed/videoseries?list=${list}`;
  return null;
}
