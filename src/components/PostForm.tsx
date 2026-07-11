import { useState } from 'react';
import type { Platform } from '../types';
import { PLATFORM_LABEL } from '../reaction';

export interface DraftPost {
  url: string;
  platform: Platform;
  author: string;
  text: string;
  likes: string;
  comments: string;
  autoFetched: boolean;
}

interface Props {
  draft: DraftPost;
  fetching: boolean;
  onChange: (draft: DraftPost) => void;
  onSave: () => void;
  onCancel: () => void;
}

export function PostForm({ draft, fetching, onChange, onSave, onCancel }: Props) {
  const [error, setError] = useState('');

  const handleSave = () => {
    if (!draft.author.trim() && !draft.text.trim()) {
      setError('投稿者名か本文のどちらかは入力してください');
      return;
    }
    setError('');
    onSave();
  };

  return (
    <div className="post-form card">
      <h3>投稿を登録</h3>
      <p className="hint">
        {fetching
          ? '情報を取得中です…少し待ってください'
          : draft.autoFetched
            ? '自動で情報を取得できました。内容を確認して、必要なら修正してください。'
            : '自動で情報を取得できませんでした。下の欄にコピペで入力してください。'}
      </p>

      <label>
        媒体
        <select
          value={draft.platform}
          onChange={(e) => onChange({ ...draft, platform: e.target.value as Platform })}
        >
          {Object.entries(PLATFORM_LABEL).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label>
        投稿者名
        <input
          type="text"
          placeholder="例：@example_user"
          value={draft.author}
          onChange={(e) => onChange({ ...draft, author: e.target.value })}
        />
      </label>

      <label>
        投稿の本文
        <textarea
          placeholder="投稿の文章をコピペしてください"
          rows={4}
          value={draft.text}
          onChange={(e) => onChange({ ...draft, text: e.target.value })}
        />
      </label>

      <div className="row">
        <label>
          いいね数
          <input
            type="number"
            min={0}
            placeholder="0"
            value={draft.likes}
            onChange={(e) => onChange({ ...draft, likes: e.target.value })}
          />
        </label>
        <label>
          コメント数
          <input
            type="number"
            min={0}
            placeholder="0"
            value={draft.comments}
            onChange={(e) => onChange({ ...draft, comments: e.target.value })}
          />
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      <div className="row">
        <button className="primary" onClick={handleSave} disabled={fetching}>
          この内容で登録する
        </button>
        <button className="secondary" onClick={onCancel}>
          キャンセル
        </button>
      </div>
    </div>
  );
}
