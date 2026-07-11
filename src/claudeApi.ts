import type { BuzzTag } from './types';

// Latest Claude model at time of writing. Update here if a newer model
// should be used — this is the only place the model id is referenced.
const MODEL = 'claude-sonnet-5';

const VALID_TAGS: BuzzTag[] = [
  '逆張り',
  '共感・あるある',
  '一次情報・実体験',
  '強いフック',
  '感情トリガー',
  'ノウハウ・実用',
];

export interface ClassifyResult {
  tags: BuzzTag[];
  reason: string;
}

const SYSTEM_PROMPT = `あなたはSNSのバズ投稿を分析する専門家です。
与えられた投稿本文を読み、なぜ多くの反応を集めたと考えられるかを分析してください。

次の6つの「バズの型」から、当てはまるものを1〜3個選んでください（複数選択可）:
- 逆張り
- 共感・あるある
- 一次情報・実体験
- 強いフック
- 感情トリガー
- ノウハウ・実用

必ず次のJSON形式のみで回答してください。他の文章は一切含めないでください:
{"tags": ["型1", "型2"], "reason": "なぜ伸びたと考えられるかの説明（1〜2文、やさしい言葉で）"}`;

export async function classifyPost(
  apiKey: string,
  text: string,
): Promise<ClassifyResult> {
  if (!apiKey.trim()) throw new Error('Claude APIキーが設定されていません');
  if (!text.trim()) throw new Error('本文が空のため分析できません');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: `投稿本文:\n${text}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Claude APIの呼び出しに失敗しました (${res.status}) ${body}`.trim());
  }

  const data = await res.json();
  const rawText: string = data?.content?.[0]?.text ?? '';
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('分析結果の形式を解釈できませんでした');

  const parsed = JSON.parse(jsonMatch[0]);
  const tags: BuzzTag[] = Array.isArray(parsed.tags)
    ? parsed.tags.filter((t: unknown): t is BuzzTag =>
        VALID_TAGS.includes(t as BuzzTag),
      )
    : [];
  const reason: string = typeof parsed.reason === 'string' ? parsed.reason : '';

  if (tags.length === 0) throw new Error('バズの型を判定できませんでした');

  return { tags, reason };
}
