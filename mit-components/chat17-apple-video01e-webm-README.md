# PINK りんご精密WebM 01e（MIT・公開研究試用）

公開01dのユーザーから、低解像度無圧縮AVIがスマホで再生できないという報告と、以前の精密な品質との差の指摘があった。既存自作の精密Apple Rendererを同一チャットへ接続し、画質と実動画のブラウザ互換性を改善する限定研究版です。公開01d原本SHA5597ad05420d7be06f5134da432d43fc47ad9b33c7362ac89739817e5e5da710、精密renderer.js原本SHAa0e91a0ee0cd976e7898d7aa94fb3727d72025ab619c93a44529de224cae58a9。いずれも不変。MITの自作コード・自作幾何の理想化図だけ。個人Full、ユーザー添付AVI、外部素材・音楽・モデルは利用しない。

## 同じチャットでの操作
1. 「りんごの輪切り動画を作ってください」または “Create an apple slicing video”。現行01dのsemantic parserそのまま。単数/否定/引用/複合/未知条件を勝手に生成しない。
2. 生成カードの精密静止プレビュー（640×360）と部位情報。既定1280×720（標準 / HD）、最大高画質は選択欄の「1920×1080（時間がかかります / Full HD, slower）」。640×360（軽量 / Lite）も選択可。
3. 本人が「動画を生成 / Generate WebM」を押す。CPU手続き描画、native WebCodecs VP8 encode/decode support、2秒の実フレーム48枚または60枚を順次処理。自動開始なし。720p/1080pは30fps、640pは24fps。オフライン作成で端末により数分かかる。STOPで取消、古候補/ドラフト/言語/新規会話/作業/ページ非表示/Clearで失効。生成中は品質変更・旧AVIとの同時処理不可。
4. 完成VP8 chunksをnative VideoDecoderで全数・寸法・時刻確認後、実WebM bytesをBlob URLでvideo要素に表示する。controls/muted/playsinline、ローカルBlobのみpreload auto、自動再生なし。video loadedmetadataで解像度と2秒duration±50ms一致、canplay/readyState>=3を確認した時のみ「WebM保存 / Save WebM」が有効。動画プレイヤーで本人がPlayして確認可能。保存は明示ボタンのみ。保存要求成功は端末ファイル完了の証明とは別。
5. WebCodecs/VP8/WebMプレイヤー非対応・失敗・期限超過・壊れた候補なら理由を明示し、実動画/保存を捏造しない。折畳み内「旧AVIを作る / Generate legacy AVI」「旧AVI保存 / Save legacy AVI」のみ明示選択できる（旧320×240/8fps/3秒/無圧縮、スマホ再生保証なし、既定から外す）。旧AVIと旧部位JSONの元byteは維持。精密WebMの部位JSONは別の実際の精密renderer scene ID/anchor情報。
6. 新規固定名 pink-apple-slices.webm / video/webm、旧 pink-apple-slices.avi、部位JSON filename維持。16MiB、単job、native frame close、1frame queue、STOP/URL revoke、180秒overall・support5秒・flush15秒・browser再生準備15秒。CSP追加は media-src blob: のみ（connect-src none維持）。既存全制作/会話・既存機能を削らない。1080p作成可能性は端末性能とnative WebCodecs実対応次第。iOS/Androidファイル関連付け・MP4出力は未確認・未対応。

## 作者検証（native browserではない）
実CPU rendererの720p 60枚を既設FFmpeg/libvpx VP8へ投入、候補WebM muxに渡し実ffprobe/FFmpeg全60解読。1280×720/30fps/2秒、925188B SHA3dbe2d11f2492c471a9bde2f910f767a7e40a0772e644a876fd8f8cad4d9f856、1映像/audio0、48 unique source frames、maxPTS誤差333µs、0/30/59 RGB PSNR39.51dB。cloud約48秒。1080p 1920×1080/30fps/2秒、実60解読、1映像/audio0、1546122B SHA37158dce46a9e73a82cd15676b892e7f9ae581bfc2625807d8243e4c83633f3f、48 unique source frames、maxPTS誤差333µs、RGB PSNR37.40dB、約112秒。ローカル実decode末尾PNGを目視し皮の光沢・粒、厚みある5断面、ヘタ/葉、果肉模様・種が表示されたことを確認。板/輪郭の簡略化は残る、実写ではない。FFmpeg動画は公開HTML内ブラウザが出力したものではなく、テスト証拠だけ。ユーザーへブラウザ生成物として渡さない。
VM実same-composerのmock native VE/VD＋mock video要素に上記actual VP8 bytes投入：720/1080選択・metadata/canplay前保存拒否、通過後明示保存のbyte一致（mock API）、全60 frame/decoded close、STOP/古ドラフト/preview URL revoke、非対応・metadata不一致安全HOLD、旧AVI任意fallback元SHA一致、通常りんごSVG不変・旧parser拒否7・I/O0。旧702実author regression同値。これは実WebCodecs/実ブラウザ/Android再生や保存を検証したものではない。別担当の独立最終重大ゲートは合格しました。旧73/26試験、旧56の関節動作・Undo・Project・4出力はバイト一致。模擬native 720p/1080pのmetadata/canplay/明示保存/STOP/revokeと旧AVI任意保存を確認し、作者が別途生成したWebM2本も全60フレームずつ独立実decodeで確認しました。正規HTTPS環境での実WebCodecs生成・実動画再生・保存は未確認で、別途実機で検証する必要があります。過去のfile:// security block再試行なし。最大1080p実ブラウザ生成物は公開後の正規環境確認待ち。

ライセンス: 既存 [MIT LICENSE](LICENSE) の自作コード・自作図。チャット主導UI01b、旧01d、統合56など従来リンクは保持します。本版は別研究版であり、UI01b本流や個人用PINK Fullを置換するものではありません。
