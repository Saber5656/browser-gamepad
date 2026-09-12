# MVP設計 · スマホのブラウザをWii U GamePadの代わりにする

## 1. 問題と成功の定義

既存DRC-Sim系と接続できるWebフロントエンドを作る。まず実機無線と独立したWebRTCの映像＋入力往復を検証する。

**ハードウェアMVP:** Wii U本体が出すGamePad向け画面をスマホで見て、スマホの操作がWii Uゲームへ届く。スマホが無線プロトコルを直接しゃべるのではなくPCブリッジを挟む。

**クラウド段階:** 実装済みのWebRTCブラウザ送受信、合成キャンバス/明示画面共有、DataChannelのタッチ/ボタン返送、ロール別認証、セッション更新、入力失効。ブラウザE2Eは環境制限で未検証。

この二つを別の到達段階として管理する。シミュレーター、偽HTTPサーバー、合成画像での成功を実機の成功として報告しない。

## 2. アーキテクチャ

```text
Wii U → [未接続: DRC-Sim/対応Wi-Fi] → PC上の受信映像
PCの送信ブラウザ → WebRTC映像 → スマホの受信ブラウザ
スマホtouch/buttons → DataChannel → PC入力契約
PC入力契約 → [未実装: DRC-Sim入力アダプター] → Wii U
```

## 3. 主な実装単位

`src/signaling.mjs`: セッションとoffer/answer/ICE。`public/app.mjs`: RTCPeerConnection、captureStream/getDisplayMedia、DataChannel。`adapters/README.md`: 無線アダプターの境界。

## 4. データ／API境界

GET/POST /api/session。GET/POST /api/signalsはロール別offer/answer/candidate。POST /api/inputはproducerのみ。入力は03と同じスナップショットだがMVP UIはA/B/方向キーとタッチ。sink=TEST_STATE_ONLY_NOT_WII_U。

スキーマの詳細は実コードとテストを最終的な契約とし、変更時には両方を更新する。外部SDKのcommitとヘッダーが異なる場合は推測で置換せず、取得版を記録して互換性を検証する。

## 5. MVPで含めないこと

- 実ブラウザ間の映像交換を成功させた検証証跡
- DRC-Simからの映像取り込み統合と実機への入力アダプター
- スマホSafari/Chrome・音声・実無線の検証

## 6. リスクと失敗の扱い

映像・音声・入力・無線ペアリングは別々の問題。DRC-SimがPCで動けばiPhoneでも直結できる、とはならない。マイク/カメラ/NFC/振動/全センサー再現はMVP外。Internet向けTURN、複数viewer、実GamePadとの同時利用も未対応。

失敗を一般化しない。SDKコンパイル失敗／実機環境不備／アプリの欠陥／端末非対応／未実施を分けて記録する。ログやテストを削除してPASSにしない。秘密情報をマスクした再現手順を残す。

## 7. 拡張はMVP後

フレーム遅延測定、現代的なネイティブDRC-Simブリッジ、画面回転に追随する操作配置。最初の独自部分はWeb化と責務分離。
