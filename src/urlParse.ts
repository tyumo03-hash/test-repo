import type { Platform } from './types';

export function detectPlatform(url: string): Platform {
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return 'other';
  }

  if (host.includes('x.com') || host.includes('twitter.com')) return 'x';
  if (host.includes('threads.net') || host.includes('threads.com')) return 'threads';
  if (host.includes('instagram.com')) return 'instagram';
  return 'other';
}

export function isValidUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}
