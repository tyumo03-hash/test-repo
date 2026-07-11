import { useState } from 'react';

interface Props {
  apiKey: string;
  persistent: boolean;
  onSave: (apiKey: string) => void;
  onClose: () => void;
}

export function SettingsModal({ apiKey, persistent, onSave, onClose }: Props) {
  const [value, setValue] = useState(apiKey);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()}>
        <h3>設定</h3>

        <label>
          Claude APIキー（AI分析機能を使う場合のみ）
          <input
            type="password"
            placeholder="sk-ant-..."
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
        <p className="hint">
          このキーはお使いのブラウザ内にのみ保存され、外部には送信されません
          （分析実行時にClaude APIへ直接送信されます）。未設定でも、URL登録や一覧・並べ替えなど他の機能はすべて使えます。
        </p>

        <p className="hint">
          データ保存状態：{persistent ? '✅ このブラウザに自動保存されます' : '⚠️ 自動保存が使えない環境です。作業内容はこまめにJSONで書き出してください'}
        </p>

        <div className="row">
          <button
            className="primary"
            onClick={() => {
              onSave(value);
              onClose();
            }}
          >
            保存
          </button>
          <button className="secondary" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
}
