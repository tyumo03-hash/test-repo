export function reactionBadge(likes: number, comments: number): {
  label: string;
  level: 'high' | 'mid' | 'low';
} {
  const total = likes + comments;
  if (total >= 1000) return { label: '🔥 かなり伸びてる', level: 'high' };
  if (total >= 200) return { label: '👍 そこそこ', level: 'mid' };
  return { label: '普通', level: 'low' };
}

export const PLATFORM_LABEL: Record<string, string> = {
  x: 'X',
  threads: 'Threads',
  instagram: 'Instagram',
  other: 'その他',
};

export const PLATFORM_ICON: Record<string, string> = {
  x: '𝕏',
  threads: '@',
  instagram: '📷',
  other: '🔗',
};
