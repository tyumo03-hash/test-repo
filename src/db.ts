import type { Post } from './types';

const DB_NAME = 'sns-buzz-analyzer';
const STORE_NAME = 'posts';
const DB_VERSION = 1;

let memoryStore: Post[] = [];
let indexedDbAvailable = true;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('indexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadPosts(): Promise<Post[]> {
  try {
    const db = await openDb();
    return await new Promise<Post[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        memoryStore = req.result as Post[];
        resolve(memoryStore);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    indexedDbAvailable = false;
    return memoryStore;
  }
}

export async function savePosts(posts: Post[]): Promise<void> {
  memoryStore = posts;
  if (!indexedDbAvailable) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const post of posts) store.put(post);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    indexedDbAvailable = false;
  }
}

export function isPersistent(): boolean {
  return indexedDbAvailable;
}

export function exportJSON(posts: Post[]): string {
  return JSON.stringify(posts, null, 2);
}

export function parseImportJSON(text: string): Post[] {
  const data = JSON.parse(text);
  if (!Array.isArray(data)) throw new Error('不正なJSON形式です');
  return data as Post[];
}

const CSV_COLUMNS: (keyof Post)[] = [
  'id',
  'url',
  'platform',
  'author',
  'text',
  'likes',
  'comments',
  'createdAt',
  'autoFetched',
  'favorite',
  'memo',
];

function csvEscape(value: unknown): string {
  const s = String(value ?? '');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportCSV(posts: Post[]): string {
  const header = CSV_COLUMNS.join(',');
  const rows = posts.map((post) =>
    CSV_COLUMNS.map((col) => csvEscape(post[col])).join(','),
  );
  return [header, ...rows].join('\n');
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result;
}

export function parseImportCSV(text: string): Post[] {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0);
  if (lines.length < 2) return [];
  const header = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row: Record<string, string> = {};
    header.forEach((col, i) => {
      row[col] = values[i] ?? '';
    });
    return {
      id: row.id || crypto.randomUUID(),
      url: row.url || '',
      platform: (row.platform as Post['platform']) || 'other',
      author: row.author || '',
      text: row.text || '',
      likes: Number(row.likes) || 0,
      comments: Number(row.comments) || 0,
      createdAt: row.createdAt || new Date().toISOString(),
      autoFetched: row.autoFetched === 'true',
      favorite: row.favorite === 'true',
      memo: row.memo || '',
      analysis: null,
    };
  });
}
