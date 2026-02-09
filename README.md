# LinkSnap

ページタイトル+URLをリッチテキスト（HTMLリンク + プレーンテキスト）としてクリップボードにコピーするChrome拡張。

## 機能

- **全ページ対応**: 任意のWebページでタイトルとURLをリッチテキストコピー
- **GitHub PR**: `#123 PRタイトル (+114 / -4)` 形式でコピー（diff統計はオプション）
- **GitHub Issue**: `#123 Issueタイトル` 形式でコピー
- **GitHub UI統合**: PR/Issueページのタイトル横にコピーボタンを表示

## コピー形式

| ページ | プレーンテキスト | リッチテキスト（HTML） |
|--------|----------------|----------------------|
| 一般ページ | `ページタイトル` | `<a href="URL">ページタイトル</a>` |
| GitHub PR | `#123 タイトル (+X / -Y)` | `<a href="URL">#123 タイトル (+X / -Y)</a>` |
| GitHub Issue | `#123 タイトル` | `<a href="URL">#123 タイトル</a>` |

Slack、Notion、Google Docsなどのリッチテキストエディタにペーストするとクリック可能なリンクになる。

## 使い方

### キーボードショートカット

- **Windows/Linux**: `Ctrl+Shift+L`
- **macOS**: `Ctrl+Shift+L`

ショートカットは `chrome://extensions/shortcuts` で変更可能。

### Popupボタン

拡張アイコンをクリック → 「コピー」ボタンを押す。

### GitHub コピーボタン

GitHub PR/Issueページのタイトル横に自動表示されるコピーボタンをクリック。

## 設定

Popup内で以下を設定可能:

- **diff統計を含める**: GitHub PRのコピーに `(+X / -Y)` を含めるかどうか

## インストール

### 開発版

1. リポジトリをクローン
2. `npm install`
3. `chrome://extensions` を開く
4. 「デベロッパーモード」を有効化
5. 「パッケージ化されていない拡張機能を読み込む」→ `linksnap/` ディレクトリを選択

### ビルド

```bash
npm run build    # linksnap.zip を生成
```

## 開発

```bash
npm run check    # lint + format チェック
npm run fix      # lint + format 自動修正
npm run format   # format のみ自動修正
```
