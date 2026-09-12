# 一次資料と依存の来歴

確認基準日: 2026-09-12。URLは変わりうる。実装時は取得した版を固定して記録する。

## DRC-Sim

`https://github.com/opencma/drc-sim`

無線受信側をまず既存手順で確認する。

## DRC-Sim server

`https://github.com/opencma/drc-sim-c`

モバイルクライアントとの中継に関する上流。

## DRC-Sim client

`https://github.com/opencma/drc-sim-client`

モバイル/デスクトップクライアントという先行実装が存在する。

## 取得・同梱について

上流の説明と公開APIを参照したが、このクラウドのコード実行環境から依存リポジトリをcloneしてビルドはしていない。commit SHAは未固定であり、架空のSHAや依存ビルド成功ログを記載しない。上流本体・商用コンテンツ・ファームウェア・BIOS・モデル重みは同梱していない。

`upstreams.json`の`commit`はnullで、`vendored=false`。ローカルで取り込むとき、URL/版/commit/取得日/ライセンス/変更内容を追記する。公開配布する場合、依存ライセンスを個別に確認する。新規コード全体が上流の機能を置き換えたという主張をしない。
