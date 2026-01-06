# Claude Code 開発ガイド

このファイルは、Claude Code が本プロジェクトを効率的に理解し、開発をサポートするためのガイドラインです。

## プロジェクト概要

Vertex AI (Gemini API) を使用した RAG チャットボットプロトタイプ。
React + TypeScript + Vite で構築されたシングルページアプリケーション。

## ビルドコマンド

```bash
# 開発サーバーの起動
npm run dev

# 本番用ビルド
npm run build

# ビルドしたアプリのプレビュー
npm run preview

# ESLint によるコードチェック
npm run lint
```

## テスト方法

現在、テストスクリプトは設定されていません。
今後、以下のようなテストフレームワークの導入を検討してください：

- **単体テスト**: Vitest または Jest
- **E2Eテスト**: Playwright または Cypress
- **コンポーネントテスト**: React Testing Library

## Vertex AI を使う上でのコーディング規約

### 1. ライブラリとモデル

- **使用ライブラリ**: `@google/genai`
- **使用モデル**: `gemini-2.5-flash`
- **API認証**: 環境変数 `process.env.API_KEY` に API キーを設定

### 2. GoogleGenAI インスタンスの初期化

```typescript
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({
  apiKey: process.env.API_KEY,
  vertexai: true  // 重要: Vertex AI を使用する場合は必須
});
```

### 3. チャット機能の実装パターン

```typescript
// チャットセッションの作成
const chat = ai.chats.create({
  model: 'gemini-2.5-flash',
  config: {
    systemInstruction: 'あなたは、企業の問い合わせ対応を行う優秀なAIアシスタントです。提供されたナレッジベースの情報を元に、丁寧かつ正確に回答してください。',
  },
});

// ストリーミングレスポンスの取得
const stream = await chat.sendMessageStream({ message: userMessage });

for await (const chunk of stream) {
  const chunkText = chunk.text;
  if (chunkText) {
    // チャンクごとに処理
    onChunk(chunkText);
  }
}
```

### 4. コンテンツ生成の実装パターン

```typescript
// 一度だけの生成リクエスト（要約など）
const response = await ai.models.generateContent({
  model: 'gemini-2.5-flash',
  contents: {
    role: 'user',
    parts: [{ text: prompt }]
  },
});

const result = response.text;
```

### 5. エラーハンドリング

```typescript
try {
  // Vertex AI の処理
} catch (error) {
  console.error("Error streaming chat response:", error);
  // 日本語でユーザーフレンドリーなエラーメッセージを表示
  onChunk("申し訳ありません、エラーが発生しました。しばらくしてからもう一度お試しください。");
}
```

### 6. モック環境のサポート

API キーが設定されていない場合でも動作するよう、モックレスポンスを実装してください：

```typescript
if (!process.env.API_KEY) {
  // モックレスポンスを返す
  console.warn("API_KEY environment variable not set. Using a mock response.");
  // ...モック処理
  return;
}
```

### 7. チャットセッションの管理

- シングルトンパターンでインスタンスを管理
- 新しいチャットを開始する際は `resetChatSession()` でセッションをリセット
- セッション状態は `getChat()` 関数でアクセス

## 回答の言語設定

### Claude Code への指示

**重要**: このプロジェクトでは、すべての回答、コメント、ドキュメント、UI テキストは**日本語**で記述してください。

### システムインストラクションの設定

Vertex AI のチャット機能には、以下のような日本語対応のシステムインストラクションを設定してください：

```typescript
systemInstruction: 'あなたは、企業の問い合わせ対応を行う優秀なAIアシスタントです。提供されたナレッジベースの情報を元に、丁寧かつ正確に回答してください。'
```

### UI とエラーメッセージ

- すべての UI テキストは日本語で記述
- エラーメッセージも日本語で表示
- ユーザー向けのメッセージは丁寧語を使用

## プロジェクト構造

```
.
├── services/
│   └── geminiService.ts    # Vertex AI (Gemini) との連携ロジック
├── App.tsx                 # メインアプリケーションコンポーネント
├── constants.tsx           # 定数、アイコン、初期データ
├── types.ts                # TypeScript 型定義
├── index.tsx               # エントリーポイント
├── index.css               # グローバルスタイル
└── vite.config.ts          # Vite 設定

```

## コーディング規約

### 1. TypeScript

- 厳格な型チェックを有効化
- `any` 型の使用は最小限に
- インターフェースは `types.ts` で一元管理

### 2. React

- 関数コンポーネントと Hooks を使用
- 状態管理には `useState`、`useCallback`、`useEffect` を使用
- ローカルストレージの永続化には `useLocalStorage` カスタムフックを使用

### 3. スタイリング

- Tailwind CSS を使用
- ダークモード対応（`dark:` プレフィックス）
- レスポンシブデザイン（`sm:`、`lg:` プレフィックス）

### 4. ファイル命名

- コンポーネントファイル: PascalCase (例: `ChatPage.tsx`)
- ユーティリティファイル: camelCase (例: `geminiService.ts`)
- 型定義ファイル: `types.ts`

## 開発時の注意事項

1. **API キーの管理**:
   - `.env` ファイルに `API_KEY` を設定
   - `.env` ファイルは `.gitignore` に追加してコミットしない

2. **ダークモード**:
   - すべての新しいコンポーネントでダークモード対応を考慮

3. **アクセシビリティ**:
   - ARIA 属性を適切に使用
   - キーボードナビゲーションをサポート

4. **エラーハンドリング**:
   - すべての非同期処理で try-catch を使用
   - ユーザーフレンドリーな日本語エラーメッセージを表示

## 参考リンク

- [Vertex AI (Gemini API) ドキュメント](https://cloud.google.com/vertex-ai/docs)
- [@google/genai ライブラリ](https://www.npmjs.com/package/@google/genai)
- [React ドキュメント](https://react.dev/)
- [Vite ドキュメント](https://vitejs.dev/)
- [Tailwind CSS ドキュメント](https://tailwindcss.com/)
