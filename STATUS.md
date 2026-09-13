# 出荷時の状態 · スマホのブラウザをWii U GamePadの代わりにする

基準日: 2026-09-12。実機完成率のような根拠のない割合は使わない。

## 実装したもの

- 映像取得・SDP/ICE交換・DataChannel返送のブラウザコード
- producer/viewer別トークン、4時間のviewer有効期限、セッション破棄
- 切断時の中立化と不正入力拒否、実HTTPによるシグナリング契約のテスト

## 未実装または未検証

- 実ブラウザ間の映像交換を成功させた検証証跡
- DRC-Simからの映像取り込み統合と実機への入力アダプター
- スマホSafari/Chrome・音声・実無線の検証

## 検証した環境

Linux / Node v22.16.0 / Python 3.13.5。ホストCがあるものはGCC/Clang、WASMはclangのwasm32を使用。ランタイム第三者パッケージは取得していない。devkitPro SDK、Wii U、GamePad、XD-Y4800、Text Loader、実LLMモデルはこの環境にはない。

Node/Python/ホストCの結果は`verification/`のログを参照。完全な集計は一括パッケージの`VERIFICATION.md`。各個別ZIPはテストを単独実行できる。

ブラウザE2Eは成功を確認していない。プロジェクト01〜04で実ブラウザを起動して試したが、ページ遷移が`net::ERR_BLOCKED_BY_ADMINISTRATOR`で拒否された。05/06/08では同じ制約があるためブラウザE2Eを繰り返さなかった。管理設定を迂回していない。したがってUI操作・WebRTC映像・モバイル動作を検証済みとは呼ばない。

## 続きの記録

Codexは出荷時ログを残したまま、ローカルの実行結果を`LOCAL_RESULTS.md`と`verification/local-*`へ追加する。失敗は原因別に記録し、未検証部分をチェックリストのチェックだけで完成にしない。

## 最終出荷テストの集計

| 層 | 件数 | 結果 |
|---|---:|---|
| node | 15 | PASS |

`verification/cloud-summary.json`と各ログに記録。Cのassert数をNode/Pythonのテスト件数へ足していない。


## ローカル確認の追記（2026-09-12）

番号を外した独立リポジトリへ取り込み、既存のローカルテストを実行して合格。出荷時記録は維持した。詳細は[LOCAL_RESULTS.md](LOCAL_RESULTS.md)と[機械可読な結果](verification/local-summary.json)。ブラウザE2E・実機はNOT_RUN。

## ローカル確認の追記（2026-09-13）

DataChannel入力ミラーの検証ロジックを`public/mirror.mjs`へ分離しTDDで追加。node testはPASS：20件（既存15件＋新規5件）。350ms失効・producer/viewer権限・session切替は既存実装のまま不具合なしと確認。ブラウザE2E（実WebRTC映像交換）とWii U実機接続はPlaywright未導入・Linux無線ドライバー不在によりNOT_RUN。詳細は[LOCAL_RESULTS.md](LOCAL_RESULTS.md)。


## 今回の最終到達点（2026-09-13）

Node 20件PASS。今回はPCの自動検証・資料照合まで。Wii U/GamePad/XD-Y4800を使った実機動作はNOT_RUN。詳細と最終ログはLOCAL_RESULTS.md。
