# サークル戦集計アプリ（mahjong-circle）

麻雀サークルの対局結果を記録・集計する、iPhone向けのPWA。

- 仕様: @spec.md
- 実装計画と進捗: @plan.md

## 技術構成

- React + TypeScript + Vite
- データ保存: IndexedDB（Dexie.js 経由）。サーバーは使わない
- 公開先: GitHub Pages

## よく使うコマンド

- `npm run dev` — 開発用サーバーを起動（PCと同じWi-Fiの iPhone からも開ける）
- `npm run build` — 型チェックをして、公開用ファイルを `dist/` に作る
- `npm test` — ポイント計算などの自動テストを実行する
- `npm run icons` — `public/icon.svg` からアイコン画像を作り直す

## 公開

- main ブランチを GitHub に push すると、GitHub Actions（`.github/workflows/deploy.yml`）がテスト・ビルドして GitHub Pages に公開する
- 公開先のパスは `/mahjong-circle/`（`vite.config.ts` の `base`）。リポジトリ名を変えたらここも変える

## 作業のルール

- 段階ごとに作り、利用者の動作確認でOKが出たらコミットしてから次の段階へ進む
- 段階が終わったら plan.md の進捗にチェックを入れる
- 仕様で決まったことは spec.md に書き足す
- 画面はスマホ縦向きが前提。文字やボタンは片手で押しやすい大きさにする
- ポイントは保存せず、保存した素点と、保存時点のルールから毎回計算する
- ポイント計算は画面と切り離して `src/logic/` に置き、自動テストを付ける
