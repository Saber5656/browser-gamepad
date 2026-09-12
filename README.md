# スマホのブラウザをWii U GamePadの代わりにする

ローカル管理名：`browser-gamepad`。取り込み元・復元用コミットは[ORIGIN.json](ORIGIN.json)、現在の検証結果は[LOCAL_RESULTS.md](LOCAL_RESULTS.md)を参照。

作成日: 2026-09-12 / 対象: Saberの所有機器 / 状態: **実機MVP未検証**

既存DRC-Sim系と接続できるWebフロントエンドを作る。まず実機無線と独立したWebRTCの映像＋入力往復を検証する。

## 今回作ったものと完成条件

| 区分 | 内容 |
|---|---|
| クラウド実装 | 実装済みのWebRTCブラウザ送受信、合成キャンバス/明示画面共有、DataChannelのタッチ/ボタン返送、ロール別認証、セッション更新、入力失効。ブラウザE2Eは環境制限で未検証。 |
| 実機MVPの完成条件 | Wii U本体が出すGamePad向け画面をスマホで見て、スマホの操作がWii Uゲームへ届く。スマホが無線プロトコルを直接しゃべるのではなくPCブリッジを挟む。 |
| 実行の証跡 | `verification/node-tests.tap`。総合結果は`STATUS.md`と`ACCEPTANCE.md` |

## 最初に動かす

このフォルダをカレントディレクトリにする。Nodeは22系以上、Pythonは3.10以上を想定し、検証した正確な版は`STATUS.md`に記録している。Windowsで`python`がない場合は環境に応じて`py -3`を使う。Cテストには別途GCC/Clangが必要。

```sh
node --version
npm test
npm start
```

ブラウザはターミナルに表示された`http://127.0.0.1:4104/#token=...`を開く。起動コマンドは待機するため、追加テストは別ターミナルで実行する。停止はCtrl+C。

送信画面で表示されるviewer専用URLを別タブで開き、送信側で「合成映像」を開始する。再開始は「新しいセッション」で専用URLを再発行する。最初は2ページ・同一PCのlocalhostで試す。

## 読む順番

`AGENTS.md` → `MVP_DESIGN.md` → `CODEX_TASKS.md` → `ACCEPTANCE.md`。`STATUS.md`は検証範囲、`SOURCES.md`は外部根拠、`DECISIONS.md`は採用理由を記録する。

## 共通の実行・セキュリティ条件

初期状態は`127.0.0.1`のみ。`npm start`がランダムなトークン入りURLを印字するので、そのURLを自分のブラウザで開く。`npm install`は不要。Node実装のランタイム外部依存は0件。ポート競合は`.env`のPORTで変更する。サーバー状態はメモリ上だけで、終了すると消える。

LAN公開が必要になるまでHOSTは変更しない。`.env.example`を`.env`へコピーし、`node --env-file=.env src/server.mjs`で起動できる。`LAB_TOKEN`は`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`で生成する。16文字以上をサーバーが要求するが、実用ではこのランダム64桁を使う。トークン付きURL・`.env`・`native/config.h`・私的なログを公開しない。

同一オリジン、Bearer認証、本文64KiB上限、一定のリクエスト上限、静的ファイルのパス制限を実装している。OS全体を守るセキュリティ境界の保証ではない。複数利用者・Internet公開・本番運用は対象外。TLS_CERTとTLS_KEYを両方指定するとHTTPSで起動するが、証明書の作成/信頼設定は自動で行わない。スマホからの画面取得等には信頼できるHTTPSを前提とする。

実機ファーム更新、NAND/bootへの書込み、カーネル/ドライバー変更、ファイアウォール無効化、SD上書き、秘密情報の送信を自動実行しない。必要な場合は対象・差分・復旧方法を示して人間の承認を得る。
