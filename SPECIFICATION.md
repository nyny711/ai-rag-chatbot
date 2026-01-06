# RAG Chatbot プロトタイプ - 仕様・設計書

## 目次

1. [プロジェクト概要](#プロジェクト概要)
2. [技術スタック](#技術スタック)
3. [システム構成](#システム構成)
4. [データモデル](#データモデル)
5. [主要機能](#主要機能)
6. [コンポーネント設計](#コンポーネント設計)
7. [状態管理](#状態管理)
8. [API 連携](#api-連携)
9. [ユーザーフロー](#ユーザーフロー)
10. [セキュリティ](#セキュリティ)

---

## プロジェクト概要

### 目的
企業の問い合わせ対応を自動化する RAG（Retrieval-Augmented Generation）チャットボットのプロトタイプ。
Vertex AI の Gemini API を活用し、ナレッジベースに基づいた正確な回答を提供する。

### 主な特徴
- ✅ リアルタイムストリーミング応答
- ✅ ナレッジベース管理（FAQ、ファイル、外部連携）
- ✅ 階層的な見積もりフロー（カテゴリ → 製品 → 修理内容）
- ✅ チャット履歴の分析と FAQ 昇格機能
- ✅ ダークモード対応
- ✅ ローカルストレージによるデータ永続化
- ✅ 管理者認証機能

---

## 技術スタック

### フロントエンド
| 技術 | バージョン | 用途 |
|------|-----------|------|
| React | 18.2.0 | UI フレームワーク |
| TypeScript | 5.2.2 | 型安全性 |
| Vite | 5.2.0 | ビルドツール |
| Tailwind CSS | 3.4.3 | スタイリング |
| PostCSS | 8.4.38 | CSS 処理 |
| Autoprefixer | 10.4.19 | CSS ベンダープレフィックス |

### AI / API
| 技術 | バージョン | 用途 |
|------|-----------|------|
| @google/genai | 1.34.0 | Vertex AI (Gemini API) 連携 |
| Gemini 2.5 Flash | - | LLM モデル |

### 開発ツール
| 技術 | バージョン | 用途 |
|------|-----------|------|
| ESLint | - | コード品質チェック |
| TypeScript Compiler | 5.2.2 | 型チェック・トランスパイル |

---

## システム構成

### アーキテクチャ図

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (SPA)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  Chat Page   │  │  Admin Page  │  │ Analysis Page│      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │               │
│         └──────────────────┴──────────────────┘               │
│                          │                                    │
│                  ┌───────▼────────┐                          │
│                  │   App.tsx      │                          │
│                  │  (Main State)  │                          │
│                  └───────┬────────┘                          │
│                          │                                    │
│         ┌────────────────┼────────────────┐                 │
│         │                │                │                  │
│  ┌──────▼──────┐  ┌─────▼──────┐  ┌─────▼──────┐          │
│  │LocalStorage │  │geminiService│  │  Constants │          │
│  │   (Persist) │  │  (AI API)   │  │  (Initial) │          │
│  └─────────────┘  └──────┬──────┘  └────────────┘          │
└────────────────────────────┼──────────────────────────────────┘
                             │
                    ┌────────▼────────┐
                    │  Vertex AI      │
                    │  (Gemini API)   │
                    └─────────────────┘
```

### ディレクトリ構造

```
vertex-ai-rag-chatbot-prototype/
├── services/
│   └── geminiService.ts       # Vertex AI 連携ロジック
├── App.tsx                    # メインアプリケーション
├── types.ts                   # TypeScript 型定義
├── constants.tsx              # 定数・初期データ
├── index.tsx                  # エントリーポイント
├── index.css                  # グローバルスタイル
├── index.html                 # HTML テンプレート
├── vite.config.ts             # Vite 設定
├── tsconfig.json              # TypeScript 設定
├── tailwind.config.js         # Tailwind CSS 設定
├── postcss.config.js          # PostCSS 設定
├── package.json               # 依存関係
├── CLAUDE.md                  # Claude Code ガイド
└── SPECIFICATION.md           # 本ドキュメント
```

---

## データモデル

### 型定義（types.ts）

#### Page
```typescript
type Page = 'chat' | 'admin' | 'analysis';
```
アプリケーションのページ識別子。

#### Message
```typescript
interface Message {
  id: string;                    // 一意識別子
  text: string;                  // メッセージ本文
  sender: 'user' | 'bot';        // 送信者
  isQuoteStep?: boolean;         // 見積もりフローの一部か
  quoteOptions?: QuoteOption[];  // 見積もり選択肢
  finalQuote?: {                 // 最終見積もり結果
    cost: string;                // 費用
    remarks: string;             // 備考
  };
}
```
チャットメッセージのデータ構造。

#### QuoteOption
```typescript
interface QuoteOption {
  label: string;  // 表示ラベル
  value: string;  // 選択値
}
```
見積もりフローの選択肢。

#### QuoteState
```typescript
interface QuoteState {
  isActive: boolean;     // 見積もりフローが有効か
  step: number;          // 現在のステップ (0-3)
  selections: string[];  // 選択履歴
}
```
見積もりフローの状態管理。

#### KnowledgeSource
```typescript
interface KnowledgeSource {
  id: string;                                // 一意識別子
  type: 'file' | 'url' | 'gdrive' | 'faq';  // ソースタイプ
  name: string;                              // ソース名
  status: 'Synced' | 'Pending';              // 同期状態
  createdAt: string;                         // 作成日（YYYY-MM-DD）
}
```
ナレッジベースのソース情報。

#### ChatSession
```typescript
interface ChatSession {
  id: string;          // セッション ID
  startTime: string;   // 開始時刻
  messages: Message[]; // メッセージ履歴
}
```
チャットセッションの履歴データ。

#### QuoteDataRow
```typescript
interface QuoteDataRow {
  category: string;  // カテゴリ（層1）
  product: string;   // 製品・品目（層2）
  repair: string;    // 修理内容（層3）
  cost: string;      // 概算費用
  remarks: string;   // 備考
}
```
階層的な見積もりデータ。

---

## 主要機能

### 1. チャット機能（Chat Page）

#### 1.1 リアルタイム会話
- **ストリーミング応答**: Vertex AI からのレスポンスをリアルタイムで表示
- **メッセージ履歴**: ユーザーとボットの会話履歴を表示
- **自動スクロール**: 新しいメッセージに自動スクロール
- **ローディング表示**: ボット応答中のアニメーション表示

#### 1.2 見積もりフロー
- **階層的な選択**: カテゴリ → 製品 → 修理内容の3段階選択
- **動的な選択肢**: 前の選択に基づいて次の選択肢を動的生成
- **最終見積もり表示**: 費用と備考を含む見積もり結果の表示
- **トリガー**: 「見積もり」キーワードでフロー開始

#### 1.3 新規チャット
- **セッションアーカイブ**: 現在のチャットを履歴に保存
- **チャットリセット**: 新しいチャットセッションを開始
- **AI セッションリセット**: Vertex AI のチャットセッションをリセット

### 2. 管理機能（Admin Page）

#### 2.1 ナレッジ管理タブ

**ファイルアップロード**
- ファイル選択によるナレッジ追加
- アップロード後、ステータスは「Pending」

**外部連携設定**
- URL、Google Drive などの外部ソース連携（モック実装）

**FAQ 手動登録**
- 質問と回答のテキストエリア入力
- 登録後、ナレッジソースとして追加

**FAQ CSV 一括登録**
- CSV ファイル（質問,回答 形式）のアップロード
- ヘッダー行の自動検出
- 一括登録処理

**ナレッジソース一覧**
- テーブル形式での表示（名前、タイプ、ステータス、登録日）
- ステータスバッジ（Synced: 緑、Pending: 黄）

#### 2.2 シナリオ管理タブ

**CSV データ同期**
- スプレッドシートからコピーした CSV データの貼り付け
- パース処理による QuoteDataRow 配列への変換
- 同期ボタンでデータ更新

**階層プレビュー**
- ツリービュー形式での階層表示
- カテゴリ → 製品 → 修理内容の階層構造

### 3. 分析機能（Analysis Page）

#### 3.1 問い合わせ履歴

**履歴一覧**
- テーブル形式での表示（開始時刻、最初の問い合わせ）
- 最新のセッションを上に表示（逆順）

**セッション詳細表示**
- モーダルでのチャット履歴表示
- 行クリックで詳細表示

**CSV エクスポート**
- 全履歴を CSV 形式でダウンロード
- 形式: セッション ID, 開始時刻, 発言者, メッセージ
- UTF-8 エンコーディング

#### 3.2 FAQ 昇格機能

**AI 要約**
- Gemini API による対話の自動要約
- 「質問：」「回答：」形式での生成
- ローディング表示

**編集と登録**
- テキストエリアでの要約編集
- FAQ としてナレッジベースに登録
- 正規表現による質問・回答の抽出

### 4. 認証機能（Login Page）

**簡易パスワード認証**
- ハードコードされたパスワード（`vertexai`）
- 管理ページと分析ページへのアクセス制限
- ローカルストレージによる認証状態の永続化
- ログアウト機能

### 5. UI 機能

**ダークモード**
- トグルボタンによる切り替え
- ローカルストレージによる設定永続化
- Tailwind の `dark:` クラスによる実装

**レスポンシブデザイン**
- モバイル、タブレット、デスクトップ対応
- Tailwind のブレークポイント（sm:, lg:）活用

**アクセシビリティ**
- ARIA 属性の適切な使用
- セマンティックな HTML 構造
- キーボードナビゲーション対応

---

## コンポーネント設計

### コンポーネント階層

```
App
├── Header
│   ├── Navigation (chat, admin, analysis)
│   ├── Dark Mode Toggle
│   └── Logout Button
├── LoginPage (if not authenticated)
├── ChatPage
│   ├── ChatMessage (multiple)
│   └── ChatInput
│       ├── New Chat Button
│       ├── Text Input
│       └── Send Button
├── AdminPage
│   ├── Tab Navigation (knowledge, scenario)
│   ├── KnowledgeManager
│   │   ├── File Upload
│   │   ├── FAQ Form
│   │   ├── CSV Upload
│   │   └── Source Table
│   └── ScenarioManager
│       ├── CSV Text Area
│       ├── Sync Button
│       └── Tree View
├── AnalysisPage
│   ├── Download CSV Button
│   └── History Table
├── FaqModal
│   ├── Summary Text Area
│   ├── Save Button
│   └── Cancel Button
└── ChatHistoryViewModal
    └── ChatMessage (multiple)
```

### 汎用コンポーネント

#### Card
```typescript
Card({ children, className }: {
  children: React.ReactNode;
  className?: string
})
```
白背景のカードコンテナ。シャドウと角丸を適用。

#### Button
```typescript
Button({ onClick, children, className, disabled }: {
  onClick: (e?: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean
})
```
青色の標準ボタン。ホバー効果と無効化状態をサポート。

#### Modal
```typescript
Modal({ isOpen, onClose, title, children, size }: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'md' | 'lg' | 'xl' | '2xl'
})
```
モーダルダイアログ。サイズ調整可能。

### カスタムフック

#### useLocalStorage
```typescript
function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((val: T) => T)) => void]
```
ローカルストレージと同期する状態管理フック。

#### useDarkMode
```typescript
function useDarkMode(): [
  boolean,
  React.Dispatch<React.SetStateAction<boolean>>
]
```
ダークモードの状態管理と HTML クラスの切り替え。

---

## 状態管理

### グローバル状態（App.tsx）

| 状態 | 型 | 永続化 | 説明 |
|------|-----|--------|------|
| `currentPage` | `Page` | ❌ | 現在表示中のページ |
| `messages` | `Message[]` | ✅ | チャットメッセージ履歴 |
| `isLoading` | `boolean` | ❌ | AI 応答のローディング状態 |
| `quoteState` | `QuoteState` | ❌ | 見積もりフローの状態 |
| `knowledgeSources` | `KnowledgeSource[]` | ✅ | ナレッジソース一覧 |
| `chatHistory` | `ChatSession[]` | ✅ | チャットセッション履歴 |
| `quoteData` | `QuoteDataRow[]` | ✅ | 見積もりマスターデータ |
| `sessionToPromote` | `ChatSession \| null` | ❌ | FAQ 昇格対象のセッション |
| `viewingSession` | `ChatSession \| null` | ❌ | 詳細表示中のセッション |
| `isDarkMode` | `boolean` | ✅ | ダークモード設定 |
| `isAuthenticated` | `boolean` | ✅ | 管理者認証状態 |

### ローカルストレージキー

| キー | 型 | 説明 |
|------|-----|------|
| `chat-messages` | `Message[]` | 現在のチャットメッセージ |
| `knowledge-sources` | `KnowledgeSource[]` | ナレッジソース一覧 |
| `chat-history` | `ChatSession[]` | チャットセッション履歴 |
| `quote-data` | `QuoteDataRow[]` | 見積もりマスターデータ |
| `darkMode` | `boolean` | ダークモード設定 |
| `isAdminAuthenticated` | `boolean` | 認証状態 |

---

## API 連携

### Vertex AI (Gemini API) 連携

#### geminiService.ts

**初期化**
```typescript
const ai = new GoogleGenAI({
  apiKey: process.env.API_KEY,
  vertexai: true
});
```

**チャットセッション作成**
```typescript
const chat = ai.chats.create({
  model: 'gemini-2.5-flash',
  config: {
    systemInstruction: 'あなたは、企業の問い合わせ対応を行う優秀なAIアシスタントです。提供されたナレッジベースの情報を元に、丁寧かつ正確に回答してください。',
  },
});
```

**主要関数**

##### streamChatResponse
```typescript
async function streamChatResponse(
  history: Message[],
  newMessage: string,
  onChunk: (text: string) => void
): Promise<void>
```
- **目的**: ストリーミング応答の取得
- **パラメータ**:
  - `history`: チャット履歴（現在未使用）
  - `newMessage`: ユーザーの新しいメッセージ
  - `onChunk`: チャンクごとのコールバック
- **処理フロー**:
  1. API キーの確認（なければモックレスポンス）
  2. `chat.sendMessageStream()` でストリーミング開始
  3. 各チャンクを `onChunk` に渡す
  4. エラー時は日本語エラーメッセージを表示

##### summarizeForFaq
```typescript
async function summarizeForFaq(
  conversation: string
): Promise<string>
```
- **目的**: 対話の要約（FAQ 昇格用）
- **パラメータ**:
  - `conversation`: 対話履歴（テキスト形式）
- **処理フロー**:
  1. API キーの確認（なければモック要約）
  2. プロンプト生成（FAQ 形式で要約するよう指示）
  3. `ai.models.generateContent()` で一度だけ生成
  4. 「質問：」「回答：」形式のテキストを返す

##### resetChatSession
```typescript
function resetChatSession(): void
```
- **目的**: チャットセッションのリセット
- **処理**: グローバル変数 `chat` を `null` に設定

**モック対応**
- `process.env.API_KEY` が未設定の場合、モックレスポンスを返す
- 開発・デモ環境での動作確認に便利

---

## ユーザーフロー

### 1. チャットフロー

```
[ユーザー] メッセージ入力
    ↓
[システム] メッセージを messages に追加
    ↓
[判定] 「見積もり」キーワード含む?
    ├─ YES → 見積もりフロー開始
    │         ↓
    │    カテゴリ選択 → 製品選択 → 修理内容選択 → 見積もり表示
    │
    └─ NO → Vertex AI にリクエスト
              ↓
         ストリーミング応答受信
              ↓
         メッセージを逐次更新
```

### 2. 見積もりフロー

```
[ステップ1] カテゴリ選択
   ↓ (ユーザー選択)
[ステップ2] 製品選択（カテゴリでフィルタ）
   ↓ (ユーザー選択)
[ステップ3] 修理内容選択（カテゴリ & 製品でフィルタ）
   ↓ (ユーザー選択)
[ステップ4] 見積もり表示（費用 & 備考）
   ↓
[終了] quoteState をリセット
```

### 3. FAQ 昇格フロー

```
[分析ページ] セッション一覧
    ↓ (FAQ 昇格ボタンクリック)
[モーダル表示] ローディング
    ↓
[Gemini API] 対話の要約生成
    ↓
[モーダル表示] 編集可能なテキストエリア
    ↓ (保存ボタンクリック)
[正規表現] 質問と回答を抽出
    ↓
[ナレッジソース] FAQ として追加
    ↓
[完了] モーダルを閉じる
```

### 4. 認証フロー

```
[アクセス] 管理ページまたは分析ページ
    ↓
[判定] 認証済み?
    ├─ YES → ページ表示
    └─ NO → ログインページ表示
              ↓ (パスワード入力)
         [判定] パスワード正しい?
              ├─ YES → 認証状態を保存 → ページ表示
              └─ NO → エラーメッセージ表示
```

---

## セキュリティ

### 現在の実装

#### ⚠️ プロトタイプレベルの実装（本番環境では使用不可）

1. **認証**
   - ハードコードされたパスワード（`vertexai`）
   - ローカルストレージでの認証状態管理
   - **問題**: 実際のユーザー管理なし、セッション管理なし

2. **API キー管理**
   - 環境変数 `process.env.API_KEY` での管理
   - **問題**: クライアントサイドでの露出リスク

3. **データ管理**
   - ローカルストレージでのデータ保存
   - **問題**: クライアントサイドのみ、バックエンドなし

### 本番環境への移行時の推奨事項

#### 認証・認可
- [ ] バックエンド API の実装
- [ ] JWT または セッションベースの認証
- [ ] ロールベースのアクセス制御（RBAC）
- [ ] パスワードのハッシュ化（bcrypt など）
- [ ] OAuth 2.0 / OpenID Connect の導入検討

#### API セキュリティ
- [ ] API キーをバックエンドで管理
- [ ] CORS の適切な設定
- [ ] レート制限の実装
- [ ] HTTPS の強制
- [ ] API リクエストの検証

#### データ保護
- [ ] バックエンドデータベースの導入
- [ ] データの暗号化（保存時・転送時）
- [ ] 個人情報の適切な取り扱い
- [ ] バックアップとリカバリー戦略
- [ ] ログ記録と監査

#### 入力検証
- [ ] XSS 対策（サニタイゼーション）
- [ ] SQL インジェクション対策（現在は該当なし）
- [ ] CSV インジェクション対策
- [ ] ファイルアップロードの検証
- [ ] 入力サイズの制限

---

## 拡張性と今後の改善提案

### 短期的な改善（1-2ヶ月）

1. **テストの追加**
   - 単体テスト（Vitest）
   - E2E テスト（Playwright）
   - コンポーネントテスト（React Testing Library）

2. **エラーハンドリングの強化**
   - エラーバウンダリーの実装
   - トースト通知システム
   - より詳細なエラーメッセージ

3. **パフォーマンス最適化**
   - React.memo の活用
   - 仮想スクロール（長い履歴用）
   - バンドルサイズの最適化

### 中期的な改善（3-6ヶ月）

1. **バックエンドの実装**
   - Node.js / Express または FastAPI
   - PostgreSQL / MongoDB データベース
   - ユーザー管理システム
   - セッション管理

2. **RAG 機能の実装**
   - ベクトルデータベース（Pinecone, Weaviate）
   - エンベディング生成
   - セマンティック検索
   - ドキュメントチャンキング

3. **高度な分析機能**
   - ダッシュボード（問い合わせ統計）
   - 感情分析
   - トピッククラスタリング
   - レポート生成

### 長期的な改善（6ヶ月以上）

1. **マルチテナント対応**
   - 組織ごとのナレッジベース分離
   - カスタムブランディング
   - 使用量制限

2. **高度な AI 機能**
   - ファインチューニング
   - マルチモーダル対応（画像、音声）
   - プラグインシステム
   - ワークフロー自動化

3. **エンタープライズ機能**
   - SSO 統合
   - 監査ログ
   - コンプライアンス対応
   - SLA 保証

---

## まとめ

本プロトタイプは、Vertex AI を活用した RAG チャットボットの基本機能を実装しています。
現在はフロントエンドのみの実装ですが、モジュラーな設計により、将来的なバックエンド統合が容易です。

### 主な達成事項
✅ Vertex AI (Gemini 2.5 Flash) との連携
✅ ストリーミング応答による快適な UX
✅ ナレッジベース管理機能
✅ 階層的な見積もりフロー
✅ チャット履歴分析と FAQ 昇格
✅ ダークモード対応
✅ レスポンシブデザイン
✅ ローカルストレージによる永続化

### 次のステップ
本仕様書を基に、以下の優先順位で開発を進めることを推奨します：
1. テストの追加（品質保証）
2. バックエンドの実装（セキュリティと拡張性）
3. RAG 機能の実装（コア機能強化）
4. 高度な分析機能（ビジネス価値向上）

---

**作成日**: 2026-01-06
**バージョン**: 1.0.0
**管理者**: Vertex AI RAG Chatbot Development Team
