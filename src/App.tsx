import { useEffect, useMemo, useState } from 'react';
import type { FilterPlatform, Post, SortKey } from './types';
import { detectPlatform, isValidUrl } from './urlParse';
import { tryFetchMeta } from './fetchMeta';
import { classifyPost } from './claudeApi';
import {
  exportCSV,
  exportJSON,
  isPersistent,
  loadPosts,
  parseImportCSV,
  parseImportJSON,
  savePosts,
} from './db';
import { PostForm, type DraftPost } from './components/PostForm';
import { PostCard } from './components/PostCard';
import { Toolbar } from './components/Toolbar';
import { SettingsModal } from './components/SettingsModal';

const API_KEY_STORAGE = 'sns-buzz-analyzer:claude-api-key';

const EMPTY_DRAFT: DraftPost = {
  url: '',
  platform: 'other',
  author: '',
  text: '',
  likes: '',
  comments: '',
  autoFetched: false,
};

function downloadFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [draft, setDraft] = useState<DraftPost | null>(null);
  const [fetching, setFetching] = useState(false);
  const [addError, setAddError] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('newest');
  const [filterPlatform, setFilterPlatform] = useState<FilterPlatform>('all');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    loadPosts().then((loadedPosts) => {
      setPosts(loadedPosts);
      setLoaded(true);
    });
    const savedKey = localStorage.getItem(API_KEY_STORAGE);
    if (savedKey) setApiKey(savedKey);
  }, []);

  useEffect(() => {
    if (loaded) savePosts(posts);
  }, [posts, loaded]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  const visiblePosts = useMemo(() => {
    let list = posts;
    if (filterPlatform !== 'all') {
      list = list.filter((p) => p.platform === filterPlatform);
    }
    const sorted = [...list];
    if (sortKey === 'likes') sorted.sort((a, b) => b.likes - a.likes);
    else if (sortKey === 'comments') sorted.sort((a, b) => b.comments - a.comments);
    else sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return sorted;
  }, [posts, filterPlatform, sortKey]);

  const handleAddUrl = async () => {
    setAddError('');
    if (!isValidUrl(urlInput)) {
      setAddError('正しいURLを入力してください（http:// または https:// から始まるもの）');
      return;
    }
    const platform = detectPlatform(urlInput);
    setFetching(true);
    setDraft({ ...EMPTY_DRAFT, url: urlInput, platform });
    const meta = await tryFetchMeta(platform, urlInput);
    setFetching(false);
    if (meta) {
      setDraft({
        url: urlInput,
        platform,
        author: meta.author,
        text: meta.text,
        likes: '',
        comments: '',
        autoFetched: true,
      });
    }
  };

  const handleSaveDraft = () => {
    if (!draft) return;
    const newPost: Post = {
      id: crypto.randomUUID(),
      url: draft.url,
      platform: draft.platform,
      author: draft.author.trim(),
      text: draft.text.trim(),
      likes: Number(draft.likes) || 0,
      comments: Number(draft.comments) || 0,
      createdAt: new Date().toISOString(),
      autoFetched: draft.autoFetched,
      favorite: false,
      memo: '',
      analysis: null,
    };
    setPosts((prev) => [newPost, ...prev]);
    setDraft(null);
    setUrlInput('');
    setNotice('投稿を登録しました');
  };

  const handleToggleFavorite = (id: string) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)),
    );
  };

  const handleMemoChange = (id: string, memo: string) => {
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, memo } : p)));
  };

  const handleDelete = (id: string) => {
    setPosts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleAnalyze = async (id: string) => {
    const post = posts.find((p) => p.id === id);
    if (!post) return;
    setAnalyzingId(id);
    try {
      const result = await classifyPost(apiKey, post.text);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                analysis: {
                  tags: result.tags,
                  reason: result.reason,
                  analyzedAt: new Date().toISOString(),
                },
              }
            : p,
        ),
      );
      setNotice('AI分析が完了しました');
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '分析に失敗しました');
    } finally {
      setAnalyzingId(null);
    }
  };

  const handleSaveApiKey = (key: string) => {
    setApiKey(key);
    if (key.trim()) localStorage.setItem(API_KEY_STORAGE, key.trim());
    else localStorage.removeItem(API_KEY_STORAGE);
    setNotice('設定を保存しました');
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const imported = file.name.endsWith('.csv')
        ? parseImportCSV(text)
        : parseImportJSON(text);
      setPosts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const merged = [...prev];
        for (const p of imported) {
          if (existingIds.has(p.id)) continue;
          merged.push(p);
        }
        return merged;
      });
      setNotice(`${imported.length}件を読み込みました`);
    } catch {
      setNotice('読み込みに失敗しました。ファイルの形式を確認してください');
    }
  };

  return (
    <div className="app">
      <header>
        <h1>SNSバズ投稿分析ツール</h1>
        <p className="subtitle">気になった投稿のURLを貼るだけで記録・分析できます</p>
      </header>

      <div className="add-bar card">
        <input
          type="text"
          placeholder="投稿のURLをここに貼り付け（X / Threads / Instagram）"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAddUrl();
          }}
        />
        <button className="primary" onClick={handleAddUrl} disabled={fetching || !!draft}>
          追加
        </button>
      </div>
      {addError && <p className="error">{addError}</p>}

      {draft && (
        <PostForm
          draft={draft}
          fetching={fetching}
          onChange={setDraft}
          onSave={handleSaveDraft}
          onCancel={() => setDraft(null)}
        />
      )}

      {notice && <div className="notice">{notice}</div>}

      <Toolbar
        sortKey={sortKey}
        filterPlatform={filterPlatform}
        onSortChange={setSortKey}
        onFilterChange={setFilterPlatform}
        onExportJSON={() => downloadFile('sns-buzz-posts.json', exportJSON(posts), 'application/json')}
        onExportCSV={() => downloadFile('sns-buzz-posts.csv', exportCSV(posts), 'text/csv')}
        onImportFile={handleImportFile}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {loaded && visiblePosts.length === 0 && (
        <p className="empty">まだ登録がありません。上のURL欄から投稿を追加してみましょう。</p>
      )}

      <div className="post-list">
        {visiblePosts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            hasApiKey={Boolean(apiKey.trim())}
            analyzing={analyzingId === post.id}
            onToggleFavorite={handleToggleFavorite}
            onMemoChange={handleMemoChange}
            onDelete={handleDelete}
            onAnalyze={handleAnalyze}
          />
        ))}
      </div>

      {settingsOpen && (
        <SettingsModal
          apiKey={apiKey}
          persistent={isPersistent()}
          onSave={handleSaveApiKey}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
