import type { Platform } from './types';

export interface FetchedMeta {
  author: string;
  text: string;
}

function stripHtml(html: string): string {
  const div = document.createElement('div');
  div.innerHTML = html;
  return (div.textContent || '').replace(/\s+/g, ' ').trim();
}

// X (Twitter) publishes a public, CORS-enabled oEmbed endpoint. It only
// returns the author name and post text/HTML — no like/comment counts,
// since X does not expose engagement metrics publicly.
async function fetchXMeta(url: string): Promise<FetchedMeta | null> {
  try {
    const endpoint = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&omit_script=true`;
    const res = await fetch(endpoint);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.html) return null;
    return {
      author: data.author_name || '',
      text: stripHtml(data.html),
    };
  } catch {
    return null;
  }
}

// Threads and Instagram don't offer a public, CORS-enabled oEmbed endpoint
// without an app-authenticated API token, so automatic fetching isn't
// possible here. The caller falls back to manual entry.
export async function tryFetchMeta(
  platform: Platform,
  url: string,
): Promise<FetchedMeta | null> {
  if (platform === 'x') return fetchXMeta(url);
  return null;
}
