# Vertex AI Search を使った RAG チャットボット実装ガイド

## 目次

1. [概要](#概要)
2. [Vertex AI Search とは](#vertex-ai-search-とは)
3. [アーキテクチャ設計](#アーキテクチャ設計)
4. [メリット](#メリット)
5. [実装方針](#実装方針)
6. [データ量への対応](#データ量への対応)
7. [コスト見積もり](#コスト見積もり)
8. [実装手順](#実装手順)
9. [運用・保守](#運用保守)
10. [FAQ](#faq)

---

## 概要

### 本ドキュメントの目的

本プロジェクトに **Google Vertex AI Search** を導入し、RAG（Retrieval-Augmented Generation）機能を実装するための包括的なガイドです。

### 対象読者

- プロジェクト責任者
- 技術責任者
- 開発エンジニア
- 意思決定者

### 前提条件

- ユーザーは非エンジニアのため、React の管理画面ですべての操作を完結させる
- データ量は将来的に大規模になる可能性がある
- すべての回答は日本語で行う

---

## Vertex AI Search とは

### 定義

**Vertex AI Search**（旧称: Discovery Engine）は、Google Cloud が提供するフルマネージドの検索・推薦エンジンです。Google Search と同じ技術基盤を使用しており、企業向けのデータ検索とRAGに最適化されています。

### 主な特徴

#### 1. フルマネージドサービス

```
【Google が自動で管理】
✅ インフラのプロビジョニング
✅ スケーリング
✅ パッチ適用
✅ セキュリティ更新
✅ バックアップ
✅ 障害対応
✅ パフォーマンス最適化

【開発者が管理するもの】
・データの登録（API 経由）
・検索クエリの実行
・アプリケーションロジック
```

#### 2. 自動ドキュメント処理

```
【アップロードしたファイルを自動で処理】

PDF, DOCX, TXT, HTML, CSV など
           ↓
    テキスト抽出
           ↓
   最適なチャンキング
           ↓
    埋め込み生成
           ↓
  ベクトルインデックス化
           ↓
     検索可能な状態
```

#### 3. Google Search レベルの検索品質

- **ハイブリッド検索**: ベクトル検索 + キーワード検索の組み合わせ
- **セマンティック検索**: 意味を理解した検索
- **スペル修正**: 自動でスペルミスを修正
- **クエリ拡張**: 類似表現を自動で補完
- **ランキング**: 検索結果の関連性スコアリング

#### 4. スケーラビリティ

| 項目 | 上限 |
|------|------|
| **ドキュメント数** | 10億件 |
| **総データ量** | ペタバイト級 |
| **クエリ/秒** | 10,000+ |
| **同時接続数** | 実質無制限 |

---

## アーキテクチャ設計

### 全体構成

```
┌─────────────────────────────────────────────────────────────┐
│                   エンドユーザー                              │
│              （ブラウザ / スマートフォン）                      │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTPS
                         ↓
┌─────────────────────────────────────────────────────────────┐
│              React フロントエンド（SPA）                       │
│              Vercel / Cloud Storage でホスティング             │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         Chat Page (一般ユーザー)                       │   │
│  │  ・チャット UI                                         │   │
│  │  ・ストリーミング表示                                    │   │
│  │  ・ソース引用表示                                       │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         Admin Page (管理者 - 非エンジニア)             │   │
│  │  ・ファイルアップロード                                 │   │
│  │  ・FAQ 手動登録                                        │   │
│  │  ・CSV 一括登録                                        │   │
│  │  ・ナレッジ一覧表示                                     │   │
│  │  ・削除機能                                            │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────┘
                         │ REST API（JSON）
                         ↓
┌─────────────────────────────────────────────────────────────┐
│              Backend API サーバー                             │
│              Cloud Run（コンテナ）でホスティング                │
│                                                               │
│  【言語・フレームワーク】                                       │
│  ・Node.js + Express（推奨）                                 │
│  ・または Python + FastAPI                                   │
│                                                               │
│  【主な責務】                                                  │
│  1. 認証・認可（JWT）                                         │
│  2. ファイルのバリデーション                                   │
│  3. Vertex AI Search API の呼び出し                          │
│  4. Gemini API の呼び出し                                     │
│  5. エラーハンドリング                                        │
│  6. ログ記録                                                 │
│                                                               │
│  【API エンドポイント】                                        │
│  POST   /api/auth/login                                      │
│  POST   /api/knowledge/upload                                │
│  POST   /api/knowledge/faq                                   │
│  POST   /api/knowledge/csv-import                            │
│  GET    /api/knowledge/list                                  │
│  DELETE /api/knowledge/:id                                   │
│  POST   /api/chat/message                                    │
│  GET    /api/chat/history                                    │
└───────────┬──────────────────────┬──────────────────────────┘
            │                      │
            │ Discovery Engine API │ Gemini API
            │                      │
            ↓                      ↓
┌──────────────────────────────────────────────────────────────┐
│               Google Vertex AI Platform                       │
│                                                                │
│  ┌────────────────────────────────────────────────────────┐  │
│  │          Vertex AI Search (Data Store)                 │  │
│  │                                                          │  │
│  │  【自動処理パイプライン】                                 │  │
│  │  ┌──────────────────────────────────────────────┐      │  │
│  │  │ 1. ドキュメント取り込み                        │      │  │
│  │  │    ・PDF, DOCX, TXT, HTML, CSV など           │      │  │
│  │  │    ・Cloud Storage からの自動取り込み          │      │  │
│  │  └──────────────────────────────────────────────┘      │  │
│  │  ┌──────────────────────────────────────────────┐      │  │
│  │  │ 2. テキスト抽出                               │      │  │
│  │  │    ・OCR（画像からテキスト）                    │      │  │
│  │  │    ・表の構造認識                              │      │  │
│  │  │    ・レイアウト解析                            │      │  │
│  │  └──────────────────────────────────────────────┘      │  │
│  │  ┌──────────────────────────────────────────────┐      │  │
│  │  │ 3. チャンキング（分割）                         │      │  │
│  │  │    ・セマンティック分割（意味単位）              │      │  │
│  │  │    ・オーバーラップ処理                         │      │  │
│  │  │    ・メタデータ付与                            │      │  │
│  │  └──────────────────────────────────────────────┘      │  │
│  │  ┌──────────────────────────────────────────────┐      │  │
│  │  │ 4. 埋め込み生成                               │      │  │
│  │  │    ・Google の埋め込みモデル使用               │      │  │
│  │  │    ・多言語対応（日本語最適化）                 │      │  │
│  │  └──────────────────────────────────────────────┘      │  │
│  │  ┌──────────────────────────────────────────────┐      │  │
│  │  │ 5. ベクトルインデックス化                       │      │  │
│  │  │    ・高速検索用インデックス構築                 │      │  │
│  │  │    ・自動最適化                               │      │  │
│  │  └──────────────────────────────────────────────┘      │  │
│  │                                                          │  │
│  │  【検索エンジン】                                         │  │
│  │  ・ベクトル検索（セマンティック）                         │  │
│  │  ・キーワード検索（従来型）                              │  │
│  │  ・ハイブリッド検索（両方の組み合わせ）                   │  │
│  │  ・フィルタリング（メタデータ基準）                       │  │
│  │  ・ランキング（関連性スコア）                            │  │
│  │                                                          │  │
│  │  【スケーリング】                                         │  │
│  │  ・自動スケールアウト                                    │  │
│  │  ・ロードバランシング                                    │  │
│  │  ・キャッシング                                         │  │
│  └────────────────────────────────────────────────────┘  │
│                                                                │
│  ┌────────────────────────────────────────────────────────┐  │
│  │          Vertex AI (Gemini API)                        │  │
│  │                                                          │  │
│  │  【使用モデル】                                           │  │
│  │  ・gemini-2.5-flash（現在）                              │  │
│  │  ・gemini-2.0-flash-exp（最新・高速）                    │  │
│  │  ・gemini-1.5-pro（高性能）                              │  │
│  │                                                          │  │
│  │  【機能】                                                 │  │
│  │  ・検索結果を元にした回答生成                             │  │
│  │  ・ストリーミング応答                                     │  │
│  │  ・システムインストラクション                             │  │
│  │  ・日本語最適化                                          │  │
│  └────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
                         │
                         ↓
┌──────────────────────────────────────────────────────────────┐
│                Cloud Storage（ファイル保存）                   │
│  ・アップロードされたファイルの永続化                          │
│  ・バックアップ                                               │
└──────────────────────────────────────────────────────────────┘
                         │
                         ↓
┌──────────────────────────────────────────────────────────────┐
│                Cloud SQL（メタデータ管理）                     │
│  ・ユーザー情報                                               │
│  ・チャット履歴                                               │
│  ・ナレッジソースのメタデータ                                  │
│  ・アクセスログ                                               │
└──────────────────────────────────────────────────────────────┘
```

### データフロー

#### 1. ナレッジ登録フロー

```
【管理者が PDF をアップロード】

React Admin Page
    ↓ FormData (multipart/form-data)
Backend API
    ↓ ファイルバリデーション（サイズ、形式）
    ↓ ウイルススキャン（Cloud Security Scanner）
Cloud Storage
    ↓ GCS URI を取得
Vertex AI Search API
    ↓ documentClient.importDocuments()

Vertex AI Search が自動実行：
    1. PDF を解析
    2. テキスト抽出（OCR 含む）
    3. 意味のある単位でチャンク分割
    4. 各チャンクの埋め込みベクトル生成
    5. インデックスに登録
    ↓
完了（検索可能状態）
    ↓
Backend API にステータス返却
    ↓
React Admin Page に表示（「同期済み」）
```

#### 2. チャット（RAG 検索）フロー

```
【ユーザーが質問】

React Chat Page
    ↓ POST /api/chat/message
Backend API
    ↓ 認証確認
    ↓ searchClient.search() を呼び出し
Vertex AI Search
    ↓ 検索実行：
       - クエリの埋め込みベクトル生成
       - ベクトル検索（セマンティック）
       - キーワード検索（補完）
       - ハイブリッドランキング
       - 上位5件を返却
    ↓ 検索結果（スニペット + メタデータ）
Backend API
    ↓ コンテキスト構築：
       [出典: 製品マニュアル.pdf]
       製品の保証期間は購入日から1年間です...

       [出典: FAQ_2024.csv]
       保証期間中の修理は無料です...
    ↓ Gemini API にプロンプト送信：
       「以下のナレッジベースの情報を元に、
        ユーザーの質問に回答してください」
Vertex AI Gemini
    ↓ ストリーミング応答生成
Backend API
    ↓ Server-Sent Events (SSE) でストリーミング
React Chat Page
    ↓ 逐次表示
ユーザーに回答表示 + ソース引用
```

---

## メリット

### 1. 圧倒的な開発工数削減

#### 実装不要なコンポーネント

```
【自分で実装すると必要なもの】

✅ ドキュメントパーサー
   - PDF: pdf-parse, pdf.js
   - DOCX: mammoth, docx
   - Excel: xlsx, exceljs
   - HTML: cheerio, jsdom
   → 約500〜1000行のコード

✅ テキスト処理
   - 特殊文字の除去
   - 改行・空白の正規化
   - 言語検出
   → 約200〜400行のコード

✅ チャンキングロジック
   - 固定長分割
   - セマンティック分割
   - オーバーラップ処理
   - メタデータ管理
   → 約300〜600行のコード

✅ 埋め込み生成
   - API 呼び出し
   - バッチ処理
   - レート制限対応
   - エラーハンドリング
   → 約400〜800行のコード

✅ ベクトル DB 管理
   - スキーマ設計
   - インデックス作成
   - CRUD 操作
   - 検索最適化
   → 約600〜1200行のコード

✅ 検索ロジック
   - ベクトル検索
   - ハイブリッド検索
   - ランキングアルゴリズム
   - フィルタリング
   → 約500〜1000行のコード

✅ インフラ管理
   - Docker 設定
   - Kubernetes マニフェスト
   - モニタリング
   - ログ集約
   → 約400〜800行の設定ファイル

合計: 約3,000〜5,800行のコード
開発工数: 約200〜300時間
```

#### Vertex AI Search を使うと

```
【実装するのは API 呼び出しのみ】

// ドキュメント追加
await documentClient.createDocument({
  parent: DATA_STORE_PATH,
  document: { jsonData: JSON.stringify(data) }
});

// 検索
const [results] = await searchClient.search({
  servingConfig: SERVING_CONFIG_PATH,
  query: userMessage,
  pageSize: 5
});

合計: 約500〜1,000行のコード
開発工数: 約50〜80時間

削減率: 約75%
```

### 2. 保守工数の大幅削減

| 作業 | 自前実装 | Vertex AI Search |
|------|---------|------------------|
| **インフラ監視** | 毎日 | 不要（Google が管理） |
| **スケーリング調整** | 週次 | 不要（自動） |
| **セキュリティパッチ** | 月次 | 不要（Google が自動適用） |
| **パフォーマンスチューニング** | 月次 | 不要（自動最適化） |
| **バックアップ** | 毎日 | 不要（自動） |
| **障害対応** | 随時 | 不要（99.9% SLA） |
| **ライブラリ更新** | 月次 | 不要 |
| **ドキュメント更新** | 随時 | 不要 |

**月間保守工数**: 20時間 → 5時間（75% 削減）

### 3. スケーラビリティ

#### データ量への対応

| データ量 | Vertex AI Search | 追加作業 |
|---------|------------------|---------|
| 1GB | ✅ 対応可能 | なし |
| 10GB | ✅ 対応可能 | なし |
| 100GB | ✅ 対応可能 | なし |
| 1TB | ✅ 対応可能 | なし |
| 10TB | ✅ 対応可能 | なし |
| 100TB | ✅ 対応可能 | なし |
| 1PB+ | ✅ 対応可能 | 要相談 |

**重要**: データ量が増えても、インフラの変更や設定調整は一切不要

#### クエリ数への対応

| クエリ/月 | Vertex AI Search | 追加作業 |
|----------|------------------|---------|
| 1万 | ✅ 対応可能 | なし |
| 10万 | ✅ 対応可能 | なし |
| 100万 | ✅ 対応可能 | なし |
| 1000万 | ✅ 対応可能 | なし |
| 1億+ | ✅ 対応可能 | 要相談 |

**重要**: クエリ数が増えても、自動でスケーリング

### 4. 検索品質

#### Google Search レベルの検索

```
【ユーザーの質問例】

入力: 「保証期間どれくらい？」

Vertex AI Search が自動で：
✅ スペル修正（不要）
✅ クエリ正規化
✅ 類似表現の展開:
   - 「保証期間」
   - 「保証の期間」
   - 「ワランティ期間」
   - 「warranty period」
✅ セマンティック検索:
   - 「保証について教えて」
   - 「どのくらい保証される」
   などの意味的に類似した表現も検索
✅ ランキング:
   - 関連性の高い順に並べ替え
```

#### ハイブリッド検索

```
【2つの検索方式を自動で組み合わせ】

1. ベクトル検索（セマンティック）
   → 意味が似ている文書を検索

2. キーワード検索（従来型）
   → 完全一致・部分一致を検索

3. ハイブリッドランキング
   → 両方のスコアを統合して最適な結果を返す
```

### 5. 非エンジニアでも操作可能

#### 管理画面での操作（すべて React の UI で完結）

```
【ファイルアップロード】
1. "ファイルを選択" をクリック
2. PDF/DOCX/Excel を選択
3. "アップロード" をクリック
→ 完了（Google が自動処理）

【FAQ 登録】
1. 質問を入力
2. 回答を入力
3. "登録" をクリック
→ 完了（即座に検索可能）

【CSV 一括登録】
1. CSV ファイルを選択
2. "一括登録" をクリック
→ 完了（全件が自動処理）

【削除】
1. 一覧から対象を選択
2. "削除" をクリック
→ 完了
```

**Google Cloud Console を触る必要は一切ありません**

### 6. 高可用性とセキュリティ

#### SLA（サービスレベル保証）

- **稼働率**: 99.9%（年間ダウンタイム: 約8.76時間）
- **バックアップ**: 自動（複数リージョン）
- **災害対策**: 自動フェイルオーバー

#### セキュリティ

```
【Google Cloud のセキュリティ基準】
✅ データ暗号化（保存時・転送時）
✅ アクセス制御（IAM）
✅ 監査ログ
✅ コンプライアンス（ISO 27001, SOC 2, GDPR など）
✅ 脆弱性スキャン
✅ DDoS 対策
```

### 7. 多言語対応

```
【サポートされる言語】
✅ 日本語（完全対応）
✅ 英語
✅ 中国語
✅ 韓国語
✅ その他100以上の言語

【自動言語検出】
・ドキュメントの言語を自動で認識
・検索クエリの言語を自動で判定
・多言語混在文書にも対応
```

---

## 実装方針

### フェーズ分け

#### フェーズ1: 基盤構築（2〜3週間）

```
【目標】
Backend API を構築し、Vertex AI Search と Gemini の基本連携を実現

【タスク】
1. Google Cloud プロジェクトのセットアップ
   - API 有効化
   - Data Store 作成
   - サービスアカウント作成
   工数: 4時間

2. Backend API の実装
   - Node.js + Express セットアップ
   - 認証実装（JWT）
   - ファイルアップロード API
   - FAQ 登録 API
   - 検索 API
   - チャット API（ストリーミング）
   工数: 30時間

3. Vertex AI Search 連携
   - Document API 実装
   - Search API 実装
   - エラーハンドリング
   工数: 10時間

4. Gemini API 連携
   - ストリーミング応答実装
   - プロンプト設計
   工数: 6時間

5. Cloud Run デプロイ
   - Dockerfile 作成
   - CI/CD パイプライン構築
   工数: 8時間

合計: 約58時間（2〜3週間）
```

#### フェーズ2: フロントエンド統合（1〜2週間）

```
【目標】
React フロントエンドから Backend API を呼び出し、RAG 機能を実現

【タスク】
1. API クライアントの実装
   - Fetch/Axios ラッパー
   - エラーハンドリング
   - ローディング状態管理
   工数: 8時間

2. Admin Page の修正
   - アップロード UI の Backend API 接続
   - FAQ 登録 UI の Backend API 接続
   - CSV 一括登録 UI の Backend API 接続
   - ナレッジ一覧の Backend API 接続
   工数: 12時間

3. Chat Page の修正
   - streamChat の Backend API 接続
   - ソース引用の表示
   - エラー表示
   工数: 8時間

4. テスト
   - E2E テスト
   - 統合テスト
   工数: 8時間

合計: 約36時間（1〜2週間）
```

#### フェーズ3: 最適化と本番準備（1週間）

```
【目標】
本番環境への移行準備

【タスク】
1. パフォーマンス最適化
   - キャッシング
   - レスポンス時間の測定
   工数: 6時間

2. セキュリティ強化
   - HTTPS の強制
   - CORS の適切な設定
   - レート制限
   工数: 6時間

3. モニタリング設定
   - Cloud Monitoring
   - アラート設定
   - ログ収集
   工数: 4時間

4. ドキュメント作成
   - 運用マニュアル
   - トラブルシューティングガイド
   工数: 8時間

合計: 約24時間（1週間）
```

### 技術スタック

#### Backend API

**推奨**: Node.js + Express

```typescript
【理由】
✅ TypeScript との親和性が高い
✅ Google Cloud SDK のサポートが充実
✅ ストリーミング応答の実装が容易
✅ 既存の React プロジェクトとの統一性

【主要ライブラリ】
- express: Web フレームワーク
- @google-cloud/discoveryengine: Vertex AI Search SDK
- @google/genai: Gemini SDK
- jsonwebtoken: JWT 認証
- formidable: ファイルアップロード
- cors: CORS 対応
- dotenv: 環境変数管理
```

代替案: Python + FastAPI

```python
【理由】
✅ AI/ML 系ライブラリが豊富
✅ 非同期処理が得意
✅ 型ヒントでコードが読みやすい

【主要ライブラリ】
- fastapi: Web フレームワーク
- google-cloud-discoveryengine: Vertex AI Search SDK
- google-generativeai: Gemini SDK
- python-jose: JWT 認証
- python-multipart: ファイルアップロード
```

#### ホスティング

| サービス | 用途 | 推奨 |
|---------|------|------|
| **Cloud Run** | Backend API | ✅ 推奨 |
| **Vercel** | React フロントエンド | ✅ 推奨 |
| **Cloud Storage** | ファイル保存 | ✅ 推奨 |
| **Cloud SQL** | メタデータ管理 | ✅ 推奨（PostgreSQL） |

---

## データ量への対応

### シナリオ別の具体例

#### シナリオ1: 小規模（スタートアップ）

```
【想定データ量】
・ドキュメント: 100件
・FAQ: 1,000件
・総データ量: 約1GB
・月間クエリ: 1万回

【Vertex AI Search の設定】
・特別な設定不要
・デフォルト設定で十分

【レスポンスタイム】
・検索: 50〜100ms
・回答生成: 2〜5秒（ストリーミング）

【月額コスト】
・Vertex AI Search: $3（$0.30/1000クエリ）
・Gemini API: $20〜50
・Cloud Run: $10〜20
・Cloud Storage: $1〜5
・Cloud SQL: $10〜20
合計: 約$44〜98
```

#### シナリオ2: 中規模（中小企業）

```
【想定データ量】
・ドキュメント: 10,000件
・FAQ: 50,000件
・総データ量: 約100GB
・月間クエリ: 10万回

【Vertex AI Search の設定】
・特別な設定不要
・自動でスケール

【レスポンスタイム】
・検索: 50〜150ms
・回答生成: 2〜5秒（ストリーミング）

【月額コスト】
・Vertex AI Search: $30（$0.30/1000クエリ）
・Gemini API: $100〜200
・Cloud Run: $50〜100
・Cloud Storage: $20〜50
・Cloud SQL: $50〜100
合計: 約$250〜480
```

#### シナリオ3: 大規模（大企業）

```
【想定データ量】
・ドキュメント: 100万件
・FAQ: 100万件
・総データ量: 約1TB
・月間クエリ: 100万回

【Vertex AI Search の設定】
・特別な設定不要
・自動でスケール

【レスポンスタイム】
・検索: 50〜150ms
・回答生成: 2〜5秒（ストリーミング）

【月額コスト】
・Vertex AI Search: $300（$0.30/1000クエリ）
・Gemini API: $1,000〜2,000
・Cloud Run: $100〜300
・Cloud Storage: $200〜500
・Cloud SQL: $200〜500
合計: 約$1,800〜3,600
```

#### シナリオ4: 超大規模（エンタープライズ）

```
【想定データ量】
・ドキュメント: 1億件
・FAQ: 1000万件
・総データ量: 約100TB
・月間クエリ: 1000万回

【Vertex AI Search の設定】
・Google のエンタープライズサポートと相談
・専用構成の検討

【レスポンスタイム】
・検索: 50〜150ms（変わらず）
・回答生成: 2〜5秒（ストリーミング）

【月額コスト】
・Vertex AI Search: $3,000（$0.30/1000クエリ）
・Gemini API: $10,000〜20,000
・Cloud Run: $500〜1,000
・Cloud Storage: $2,000〜5,000
・Cloud SQL: $1,000〜2,000
・エンタープライズサポート: $2,000〜5,000
合計: 約$18,500〜36,000

【備考】
・この規模では専用のエンタープライズ契約を推奨
・ボリュームディスカウントあり
```

### データ増加時の対応

```
【データ量が増えても何もしなくてOK】

1GB → 10GB → 100GB → 1TB
        ↓
    自動でスケール
        ↓
   レスポンスタイムは変わらず
        ↓
   追加の設定変更不要
```

---

## コスト見積もり

### コスト構造

#### 1. Vertex AI Search

```
【料金体系】
$0.30 / 1,000 クエリ

【計算例】
月10万クエリ: $30
月100万クエリ: $300
月1000万クエリ: $3,000

【無料枠】
・最初の1000クエリ/月は無料
```

#### 2. Gemini API

```
【料金体系（gemini-2.5-flash）】
入力: $0.075 / 100万トークン
出力: $0.30 / 100万トークン

【1クエリあたりの平均】
入力: 約2,000トークン（コンテキスト + 質問）
出力: 約500トークン（回答）

コスト/クエリ:
入力: $0.15 / 1,000
出力: $0.15 / 1,000
合計: 約$0.30 / 1,000クエリ

【計算例】
月10万クエリ: $30
月100万クエリ: $300
```

#### 3. Cloud Run（Backend API）

```
【料金体系】
CPU: $0.00002400 / vCPU秒
メモリ: $0.00000250 / GB秒
リクエスト: $0.40 / 100万リクエスト

【計算例（月10万クエリ）】
CPU: 約$20
メモリ: 約$10
リクエスト: $0.04
合計: 約$30

【計算例（月100万クエリ）】
CPU: 約$100
メモリ: 約$50
リクエスト: $0.40
合計: 約$150
```

#### 4. Cloud Storage

```
【料金体系】
ストレージ: $0.020 / GB/月
ダウンロード: $0.12 / GB

【計算例】
100GB保存: $2/月
1TB保存: $20/月
```

#### 5. Cloud SQL（PostgreSQL）

```
【料金体系】
db-f1-micro: $7.67/月
db-g1-small: $25.87/月
db-n1-standard-1: $76.92/月

【推奨】
小規模: db-f1-micro（$7.67/月）
中規模: db-g1-small（$25.87/月）
大規模: db-n1-standard-1（$76.92/月）
```

### 総コスト見積もり

#### 小規模（月1万クエリ、1GB データ）

| 項目 | 月額 |
|------|------|
| Vertex AI Search | $3 |
| Gemini API | $3 |
| Cloud Run | $10 |
| Cloud Storage | $1 |
| Cloud SQL | $8 |
| **合計** | **$25** |

#### 中規模（月10万クエリ、100GB データ）

| 項目 | 月額 |
|------|------|
| Vertex AI Search | $30 |
| Gemini API | $30 |
| Cloud Run | $30 |
| Cloud Storage | $20 |
| Cloud SQL | $26 |
| **合計** | **$136** |

#### 大規模（月100万クエリ、1TB データ）

| 項目 | 月額 |
|------|------|
| Vertex AI Search | $300 |
| Gemini API | $300 |
| Cloud Run | $150 |
| Cloud Storage | $200 |
| Cloud SQL | $77 |
| **合計** | **$1,027** |

### コスト最適化の方法

#### 1. キャッシング戦略

```typescript
// よくある質問をキャッシュ
const cache = new Map<string, CachedResponse>();

async function getCachedResponse(query: string) {
  const cacheKey = query.toLowerCase().trim();

  // キャッシュヒット
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  // キャッシュミス → Vertex AI Search + Gemini
  const response = await performRAGSearch(query);

  // キャッシュに保存（1時間）
  cache.set(cacheKey, { response, timestamp: Date.now() });

  return response;
}

// キャッシュヒット率が30%なら、コストも30%削減
```

#### 2. バッチ処理

```typescript
// ドキュメントを一括登録
async function batchImportDocuments(documents: Document[]) {
  // 100件ずつまとめて登録
  const batches = chunk(documents, 100);

  for (const batch of batches) {
    await documentClient.importDocuments({
      parent: DATA_STORE_PATH,
      documents: batch
    });
  }
}

// バッチ処理により API 呼び出し回数を削減
```

#### 3. 予算アラート設定

```bash
# Google Cloud Console で予算アラート設定
# 例: 月額$100を超えたらメール通知

gcloud billing budgets create \
  --billing-account=BILLING_ACCOUNT_ID \
  --display-name="RAG Chatbot Budget" \
  --budget-amount=100 \
  --threshold-rule=percent=80 \
  --threshold-rule=percent=100
```

---

## 実装手順

### ステップ1: Google Cloud のセットアップ

#### 1.1 プロジェクト作成

```bash
# Google Cloud Console にアクセス
https://console.cloud.google.com/

# 新しいプロジェクトを作成
プロジェクト名: vertex-ai-chatbot
プロジェクトID: chatbot-xxxxx（自動生成）

# 請求先アカウントをリンク
```

#### 1.2 API の有効化

```bash
# gcloud CLI を使用
gcloud config set project chatbot-xxxxx

# 必要な API を有効化
gcloud services enable discoveryengine.googleapis.com
gcloud services enable aiplatform.googleapis.com
gcloud services enable run.googleapis.com
gcloud services enable storage.googleapis.com
gcloud services enable sqladmin.googleapis.com
```

#### 1.3 Data Store の作成

```bash
# Vertex AI Search の Data Store を作成
gcloud alpha discovery-engine data-stores create chatbot-knowledge \
  --location=global \
  --collection=default_collection \
  --content-config=CONTENT_REQUIRED \
  --solution-type=SOLUTION_TYPE_CHAT
```

または Web Console から:
1. https://console.cloud.google.com/gen-app-builder
2. 「データストアを作成」
3. タイプ: 「非構造化ドキュメント」
4. 名前: 「chatbot-knowledge」
5. 「作成」

#### 1.4 サービスアカウントの作成

```bash
# サービスアカウント作成
gcloud iam service-accounts create chatbot-backend \
  --display-name="Chatbot Backend"

# 権限付与
gcloud projects add-iam-policy-binding chatbot-xxxxx \
  --member="serviceAccount:chatbot-backend@chatbot-xxxxx.iam.gserviceaccount.com" \
  --role="roles/discoveryengine.editor"

gcloud projects add-iam-policy-binding chatbot-xxxxx \
  --member="serviceAccount:chatbot-backend@chatbot-xxxxx.iam.gserviceaccount.com" \
  --role="roles/aiplatform.user"

# JSON キーをダウンロード
gcloud iam service-accounts keys create ./service-account-key.json \
  --iam-account=chatbot-backend@chatbot-xxxxx.iam.gserviceaccount.com
```

### ステップ2: Backend API の実装

#### 2.1 プロジェクトセットアップ

```bash
mkdir chatbot-backend
cd chatbot-backend
npm init -y

# 依存関係のインストール
npm install express @google-cloud/discoveryengine @google/genai \
  jsonwebtoken bcryptjs formidable cors dotenv

npm install -D typescript @types/node @types/express \
  @types/jsonwebtoken @types/bcryptjs @types/formidable \
  @types/cors ts-node nodemon
```

#### 2.2 実装コード例

詳細は `実装コード例.md` を参照（別ドキュメント）

### ステップ3: デプロイ

#### 3.1 Dockerfile

```dockerfile
FROM node:18-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 8080
CMD ["node", "dist/server.js"]
```

#### 3.2 Cloud Run へデプロイ

```bash
# ビルド
gcloud builds submit --tag gcr.io/chatbot-xxxxx/backend

# デプロイ
gcloud run deploy chatbot-backend \
  --image gcr.io/chatbot-xxxxx/backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GOOGLE_CLOUD_PROJECT=chatbot-xxxxx,DATA_STORE_ID=chatbot-knowledge
```

---

## 運用・保守

### モニタリング

#### 1. Cloud Monitoring

```
【監視項目】
✅ API レスポンスタイム
✅ エラーレート
✅ リクエスト数
✅ CPU/メモリ使用率
✅ Vertex AI Search のクエリ数
✅ Gemini API のトークン数
```

#### 2. ログ管理

```
【ログの種類】
✅ アクセスログ（誰が、いつ、何を）
✅ エラーログ（エラー内容、スタックトレース）
✅ 監査ログ（データの追加・削除）
✅ パフォーマンスログ（レスポンスタイム）
```

### バックアップ

```
【自動バックアップ】
✅ Vertex AI Search: Google が自動でバックアップ
✅ Cloud Storage: バージョニング有効化
✅ Cloud SQL: 毎日自動バックアップ
```

### アップデート

```
【Vertex AI Search】
✅ Google が自動でアップデート
✅ ダウンタイムなし

【Backend API】
・Cloud Run の Blue-Green デプロイ
・ダウンタイムゼロ
```

---

## FAQ

### Q1: Vertex AI Search は日本語に対応していますか？

**A**: はい、完全対応しています。日本語の検索精度は非常に高く、Google Search と同じ技術を使用しています。

### Q2: データの移行は必要ですか？

**A**: はい。現在 LocalStorage に保存されているデータを Vertex AI Search に移行するスクリプトを作成します。

### Q3: ダウンタイムはどれくらいですか？

**A**: Vertex AI Search は 99.9% の SLA があり、年間約8.76時間のダウンタイムを想定しています。実際にはこれより少ないことが多いです。

### Q4: セキュリティは大丈夫ですか？

**A**: Google Cloud のエンタープライズグレードのセキュリティが適用されます。ISO 27001、SOC 2、GDPR などに準拠しています。

### Q5: 他のクラウドに移行できますか？

**A**: Backend API を変更すれば、AWS の Amazon Kendra や Azure の Cognitive Search に移行可能です。フロントエンドは変更不要です。

---

## まとめ

### Vertex AI Search を使うべき理由

1. ✅ **開発工数 75% 削減**（200時間 → 50時間）
2. ✅ **保守工数 75% 削減**（月20時間 → 月5時間）
3. ✅ **実質無制限のデータ量**（ペタバイト級）
4. ✅ **Google Search レベルの検索品質**
5. ✅ **自動スケーリング**（設定変更不要）
6. ✅ **高可用性**（99.9% SLA）
7. ✅ **非エンジニアでも操作可能**

### 次のステップ

1. Google Cloud プロジェクトのセットアップ（4時間）
2. Backend API の実装（50時間）
3. React フロントエンドの修正（20時間）
4. テストとデプロイ（10時間）

**合計**: 約84時間（2〜3週間）

---

**作成日**: 2026-01-06
**バージョン**: 1.0.0
**管理者**: Vertex AI RAG Chatbot Development Team