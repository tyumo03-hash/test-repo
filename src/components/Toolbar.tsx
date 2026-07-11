import type { FilterPlatform, SortKey } from '../types';

interface Props {
  sortKey: SortKey;
  filterPlatform: FilterPlatform;
  onSortChange: (key: SortKey) => void;
  onFilterChange: (platform: FilterPlatform) => void;
  onExportJSON: () => void;
  onExportCSV: () => void;
  onImportFile: (file: File) => void;
  onOpenSettings: () => void;
}

export function Toolbar({
  sortKey,
  filterPlatform,
  onSortChange,
  onFilterChange,
  onExportJSON,
  onExportCSV,
  onImportFile,
  onOpenSettings,
}: Props) {
  return (
    <div className="toolbar">
      <label>
        並べ替え
        <select value={sortKey} onChange={(e) => onSortChange(e.target.value as SortKey)}>
          <option value="newest">新しい順</option>
          <option value="likes">いいね数順</option>
          <option value="comments">コメント数順</option>
        </select>
      </label>

      <label>
        媒体
        <select
          value={filterPlatform}
          onChange={(e) => onFilterChange(e.target.value as FilterPlatform)}
        >
          <option value="all">すべて</option>
          <option value="x">X</option>
          <option value="threads">Threads</option>
          <option value="instagram">Instagram</option>
        </select>
      </label>

      <div className="spacer" />

      <button className="secondary" onClick={onExportJSON}>
        JSONで書き出し
      </button>
      <button className="secondary" onClick={onExportCSV}>
        CSVで書き出し
      </button>
      <label className="secondary file-label">
        読み込み
        <input
          type="file"
          accept=".json,.csv"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportFile(file);
            e.target.value = '';
          }}
        />
      </label>
      <button className="secondary" onClick={onOpenSettings} title="設定">
        ⚙️ 設定
      </button>
    </div>
  );
}
