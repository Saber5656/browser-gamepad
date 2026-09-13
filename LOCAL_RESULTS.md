# ローカル検証記録

まだローカルCodex/実機では実行していない。ACCEPTANCE.mdの書式で追記する。


## 2026-09-12：ローカル取り込み・名称整理

元ZIPは `04-browser-gamepad.zip`。全33ファイルのSHA-256を展開後および初回コミット内で照合。元の内容は `65145e09af65c56db8476b4e25defd6739f3ba8c` に保存した。

フォルダ、README見出し、AGENTS見出し、Nodeパッケージ名から整理用の番号を外した。製品の意味を変えるブランド名は追加していない。

環境：macOS 26.6.2 / arm64 / Node v26.0.0 / Python 3.14.5 / Apple clang 21.0.0。

| 確認 | 結果 | 証跡 |
|---|---|---|
| node | PASS：15件 | [ログ](verification/local-baseline-node.txt) |
| ブラウザ確認CLIの起動 | `--help` PASS | [ログ](verification/local-browser-cli-help.txt) |

名称変更により旧フォルダ名の一覧検索がValueErrorになることを実行で確認。新しい一覧へ更新し、Playwrightのimportを引数処理後へ移動して、依存未導入でも`--help`を確認できるようにした。実行前の失敗と修正後の成功を比較済み。ブラウザ本体のテストは別であり、Python Playwright未導入のためNOT_RUN。

実機テストに向けて：まず同一PCの2ブラウザで合成WebRTC映像と入力返送を確認する。実Wii U側のDRC-Sim映像・入力アダプターとスマホ実機確認は別の未完了段階。

### レビューと記録

主担当の自己レビューを実施。取り込み範囲、元ファイルの保持、名称・lockfile整合、テスト範囲、個人パス・秘密値を確認した。命名の文書・メタデータ変更は新しい製品動作を追加しないため、TDDの対象外。ブラウザ確認CLIは実際の起動失敗を再現して修正後に再確認した。製品ソース・既存テストのバイト列は変更していないため、今回のベースライン結果を再利用した。

詳細の共有コンテキストは `$AGENTS_VAULT_ROOT/03-Contexts/2026-09-12-device-product-chat/README.md`。環境固有のVault実パスはGitへ記録しない。

## 2026-09-13：DataChannel入力ミラーの検証ロジックを分離してTDD追加（実行者: Claude sonnet, 副担当）

環境：macOS / arm64 / Node v26.0.0（最終確認は下記参照）。

### 経緯

依頼事項「WebRTC側のDataChannel終了/再接続や350ms失効で入力が解除されること、producer/viewer権限とsession切替を既存コードで検証」に対応するため、既存実装を精査した。

- 350ms失効での中立化: `src/input.mjs`の`InputBuffer.read()`が`ttl`超過時に`neutral()`を返す実装は既存どおりで、`tests/input.test.mjs`「input: タイムアウト時にボタンとタッチを必ず解放」で検証済み。不具合なし。
- DataChannel `onclose`時の中立化: `public/app.mjs`の`setupChannel`内`dc.onclose`で`received`をneutralへ戻す実装は既存どおりで、コード上正しい。ただし検証ロジック（`dc.onmessage`内の入力形式チェック）はDOM依存のグローバルスコープに直書きされており、Node上でユニットテストできない状態だった（`document.getElementById`等がトップレベルで実行される`public/common.mjs`をimportすると失敗するため）。
- producer/viewer権限とsession切替: `src/signaling.mjs`・`src/server.mjs`は`tests/integration.test.mjs`「役割別HTTPシグナリングと入力ミラーの認可」で、viewerの`/api/input`直接送信拒否・producerのセッション再作成による旧viewerトークン失効(401)を既存確認済み。不具合なし。

### 実装差分（TDD）

1. 失敗するテストを先に作成: `tests/mirror.test.mjs`は存在しない`public/mirror.mjs`をimportし、`node --test`で`ERR_MODULE_NOT_FOUND`により意図通り失敗することを確認した（`verification/local-20260913-node.txt`より前の実行で確認、ログは対話ログに保持）。
2. 最小実装: `public/mirror.mjs`を新規作成し、`neutralPad()`・`validateMirror(v,lastSeq)`・`ALLOWED_MIRROR_BUTTONS`を純粋関数として分離（DOM非依存、Node/ブラウザ両方でimport可能）。
3. `public/app.mjs`を`mirror.mjs`のエクスポートを使うようリファクタ。`received`/`pad`の中立値リテラルが4箇所に重複していたのを`neutralPad()`呼び出しへ統一し、DataChannelメッセージ検証を`validateMirror`へ委譲した。挙動は変更していない（許可ボタン一覧・axes範囲・touch範囲・seq単調性は既存条件のまま）。
4. `node --check public/app.mjs`と`node --check public/mirror.mjs`で構文検証、サーバーを一時起動し`GET /mirror.mjs`が200・正しいMIME(`text/javascript`)で配信されることを確認した。

### テスト結果

| 確認 | コマンド | 結果 | 証跡 |
|---|---|---|---|
| mirror.mjs追加前（意図した失敗） | `npm test` | 1件FAIL（`ERR_MODULE_NOT_FOUND`）、他15件PASS | 対話ログに保持、ファイル未保存 |
| mirror.mjs実装後 | `npm test` | PASS：20件（既存15件＋新規mirror 5件） | [ログ](verification/local-20260913-node.txt) |
| 静的配信確認 | ローカルサーバー起動→`curl /mirror.mjs` | HTTP 200、内容が期待どおり | 対話ログに保持（一時ポート4194、トークンは使い捨て） |

### 未実装・未検証（NOT_RUN）

- 実ブラウザでのWebRTC映像交換・DataChannel実接続: 本ホストではPlaywright未導入（`python3 -c "import playwright"`が`ModuleNotFoundError`）。導入には追加パッケージとブラウザバイナリの大容量ダウンロードが必要であり、「Mac空き約3.8GBのため大容量ダウンロードなし」の方針によりNOT_RUN。過去の管理ブロック（`ERR_BLOCKED_BY_ADMINISTRATOR`）も未解消。
- DRC-Simからの実映像取り込み・実Wii U入力アダプター: `adapters/README.md`記載どおり本版に未実装。`opencma/drc-sim`（最新commit `c32586c8fa5803b50d94d4dae5b6284967d4c6eb`）は`drc-hostap`という改造版wpa_supplicant（Linux Wi-Fi AP機能パッチ）と`drc-sim-client`（最新commit `5594b9e840b53893115eb5bdffa923b632182445`、`drc-sim-c`は`3aade2fee07fe50aac0ead2d129158e88f036b4a`）を要求すると一次資料（readme.md、2026-09-13取得）で確認した。macOSでは対象外（Linux専用Wi-Fiドライバー改造が必要）。
- スマホ実機Safari/Chromeでの動作確認: 実機なし・LAN全走査/ペアリング不可の方針によりNOT_RUN。

### 再開条件

- ブラウザE2E（同一PC2ページ）: Playwrightと対応Chromiumの導入をユーザーに承認いただければ`tools/browser_smoke.py`のp4シナリオで検証可能。導入容量の見積りをユーザーに確認する必要がある。
- Wii U実機接続: `drc-hostap`のWi-Fiチップ対応表を満たすLinux機、Wii U本体、既存ペアリング済みGamePadが揃った時点で、`adapters/README.md`のインターフェース契約に沿ったネイティブブリッジ実装に進める。

### レビュー

自己レビュー実施（実行者と同一）。TDDの意図した失敗→最小実装→リファクタの順を確認し、既存テスト15件の退行がないこと、新規5件が実際の受理/拒否条件を検証していること、個人パス・秘密値の混入がないことを確認した。出荷時ログ（`verification/local-baseline-node.txt`等）は上書きしていない。


### レビュー反映（2026-09-13）

レビュー補足: リファクタ時に配列長上限は旧17から許可ボタン数6へ狭めている。送信UIはSetで重複を除き最大6件なので通常の送信挙動は維持するが、受理する不正/重複配列まで完全同一という意味ではない。


### 最終検証・レビュー（2026-09-13）

Node 20件PASS。主担当のホストはmacOS 26.6.2 / arm64、Node v26.0.0、Python 3.14.5。過去の出荷環境の記載は履歴として維持。

主担当が差分・既存仕様・検証範囲・個人パス/秘密値を自己レビューした。Claudeの独立レビューは原報告と採否をVaultへ保存。初回3分担のレビューは出力形式不備によりreview_incompleteであり、自動承認取得済みとは扱わない。文書・検証証跡のみの変更は製品の実行動作を変えないためTDD対象外とし、参照・差分の整合を確認した。
