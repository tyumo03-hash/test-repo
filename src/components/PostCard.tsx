import { useState } from 'react';
import type { Post } from '../types';
import { PLATFORM_ICON, PLATFORM_LABEL, reactionBadge } from '../reaction';

interface Props {
  post: Post;
  hasApiKey: boolean;
  analyzing: boolean;
  onToggleFavorite: (id: string) => void;
  onMemoChange: (id: string, memo: string) => void;
  onDelete: (id: string) => void;
  onAnalyze: (id: string) => void;
}

export function PostCard({
  post,
  hasApiKey,
  analyzing,
  onToggleFavorite,
  onMemoChange,
  onDelete,
  onAnalyze,
}: Props) {
  const [memoOpen, setMemoOpen] = useState(Boolean(post.memo));
  const badge = reactionBadge(post.likes, post.comments);

  return (
    <div className="card post-card">
      <div className="post-card-header">
        <span className={`platform-badge platform-${post.platform}`}>
          {PLATFORM_ICON[post.platform]} {PLATFORM_LABEL[post.platform]}
        </span>
        <button
          className={`star ${post.favorite ? 'active' : ''}`}
          onClick={() => onToggleFavorite(post.id)}
          title="お気に入り"
        >
          {post.favorite ? '★' : '☆'}
        </button>
      </div>

      <p className="author">{post.author || '（投稿者名なし）'}</p>
      <p className="text">{post.text || '（本文なし）'}</p>

      <div className="row metrics">
        <span>❤️ {post.likes.toLocaleString()}</span>
        <span>💬 {post.comments.toLocaleString()}</span>
        <span className={`reaction-badge reaction-${badge.level}`}>{badge.label}</span>
      </div>

      {post.analysis && post.analysis.tags.length > 0 && (
        <div className="tags">
          {post.analysis.tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
          <p className="reason">{post.analysis.reason}</p>
        </div>
      )}

      <div className="row">
        <a href={post.url} target="_blank" rel="noreferrer">
          元の投稿を見る →
        </a>
        <button
          className="link-button"
          onClick={() => onAnalyze(post.id)}
          disabled={!hasApiKey || analyzing || !post.text.trim()}
          title={!hasApiKey ? 'Claude APIキーが未設定です（設定から追加できます）' : ''}
        >
          {analyzing ? '分析中…' : '🔍 バズの型を分析'}
        </button>
        <button className="link-button" onClick={() => setMemoOpen((v) => !v)}>
          📝 メモ
        </button>
        <button className="link-button danger" onClick={() => onDelete(post.id)}>
          削除
        </button>
      </div>

      {memoOpen && (
        <textarea
          className="memo"
          placeholder="気づいたことをメモできます"
          value={post.memo}
          onChange={(e) => onMemoChange(post.id, e.target.value)}
          rows={2}
        />
      )}
    </div>
  );
}
