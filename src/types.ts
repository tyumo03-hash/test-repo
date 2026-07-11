export type Platform = 'x' | 'threads' | 'instagram' | 'other';

export type BuzzTag =
  | '逆張り'
  | '共感・あるある'
  | '一次情報・実体験'
  | '強いフック'
  | '感情トリガー'
  | 'ノウハウ・実用';

export interface BuzzAnalysis {
  tags: BuzzTag[];
  reason: string;
  analyzedAt: string;
}

export interface Post {
  id: string;
  url: string;
  platform: Platform;
  author: string;
  text: string;
  likes: number;
  comments: number;
  createdAt: string; // when the user registered it (ISO)
  autoFetched: boolean;
  favorite: boolean;
  memo: string;
  analysis: BuzzAnalysis | null;
}

export type SortKey = 'likes' | 'comments' | 'newest';
export type FilterPlatform = 'all' | Platform;
