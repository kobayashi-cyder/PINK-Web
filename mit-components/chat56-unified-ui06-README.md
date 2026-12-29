# PINK MIT 統合チャットUI06（公開研究試用）

PINK = Probing Ideas, Navigating Knowledge。既存統合UI05bを基底に、複数の立体を明示して配置し、親子関係を保持した動きを制作する限定研究試用版です。一つのチャット欄のまま、既存の自然指示・2D/3D・関節組立・音声・図表・文書・精密りんご/一般構造動画・保存・Undo・Projectを維持します。新しい機能切替ボタンはありません。

## 同じチャットでの使用例

- `シーンを作って：青い箱「台」40x30x10mm XYZ(0,0,0)mm;赤い球「玉」直径20mm「台」の真上に接して`
- `Create a scene: green cylinder "stem" diameter 12mm height 30mm at (0,0,0)mm; red sphere "top" diameter 18mm directly above "stem" touching`
- `Create a scene with red sphere "珠" d12mm at(0,0,0)mm; blue box "台" 10x20x5mm relative to "珠" at (10,0,0)mm`
- 確定後、`シーンの部品「台」を右へ10mm 1200msで移動して`
- 確定後、`Move scene part "stem" by (5,-3,4)mm in 1200ms`

球・円柱・箱の2～12部品を対象に、形状・mm寸法・色・名前・XYZ位置を明示します。入力欄156文字以内でセミコロン区切り。上限を超える複数部品の一括指定は非対応であり、勝手な補完・切り詰めは行いません。色11種類または6桁hex、形状と数値に限定した日英の明示文法です。自然言語のあらゆる表記には対応しておらず、独立検証では「黄色い」が安全保留（「黄」は対応）となる例を確認しています。

親子位置は指定親部品からの相対XYZ、または「真上／右隣／左隣に接して」の限定表現。Z軸上、+X右。外接寸法に基づく接して配置であり、実物の接触、物理挙動、干渉解析、Boolean結合ではありません。不明対象、無効寸法、重複名、循環、曖昧関係などは保留。形状を自動推測しません。

## 確認・保存

- 実手続き描画プレビュー（非対応時は模式図）と部品表から、位置、寸法、色、親子関係を確認し、明示確定。移動は部品名や一意のID、移動量mmと時間msを指定し、再プレビュー後に確定。子部品は親の移動を継承し、無関係な部品は保持します。任意回転・拡大縮小・実物の運動は非対応。
- 動画は複数純幾何メッシュの無音WebM、640×360/24fpsまたはHD1280×720/30fps（最大720p、最長6秒の対応範囲）。WebCodecs/VP8対応端末が必要です。標準videoでメタデータ・寸法・時間・再生準備が一致した後だけ明示保存可能。端末の動画アプリで再生できない場合があります。MP4や無音以外、任意物体や写真品質は非対応。
- `pink-scene-motion.webm`、`pink-scene-project.json`（確定シーン）、`pink-scene.svg`（模式図）の明示保存。Scene JSONは再読込やProjectへの収納はまだ非対応です。新しいシーンは現作業の一時状態であり、旧Projectを変更しません。取消・次入力・作業変更・Clearなどで候補と動画が失効し、古い保存はできません。自動保存・再生なし。

## 検証結果・限界

作者の実ソース模擬DOMでは、日英指定、相対配置、右隣配置、親子移動、確定・取消・JSON/SVG保存・旧3D Project不変、実rendererからmock codecを使う保存ゲート、Apple移行/Clear失効、旧702ターン完全一致、外部I/O0を確認しました。旧fixtureからの模擬動画出力は、新しいシーンのnative実録画ではありません。別のレンダラー単体はオフラインFFmpegで32フレームの実出力を確認しています。

別担当の独立最終限定ゲート合格：新62 assertions（球・箱、日英配置と親子移動、模擬保存・相互失効等。円柱は既存一般構造試験・別renderer・作者hostで確認）、旧63/11/73+26、Apple63、一般構造実解析114、3D4ファイル全同、UI05bへの逆差分完全一致、両MIT原文・CSP・I/O0。新62の独立集計SHA-256：f235a89998366aaca2d4dce8b2c5641d33ef4e2715b52f981dd0850032c1d1cd。限定文法/幾何の検証であり、任意の自然言語・物体推測・製造保証ではありません。

先の単独公開01eの実native Full HD出力および旧UI05bの実native成果と、本UI06の実ブラウザ生成・再生・保存は別です。UI06の実native・Androidは未確認です。

## MIT・帰属

原公開版・精密apple等：Copyright (c) 2026 PINK Project (kobayashi-cyder)。既存構造engine/renderer/WebM、追加scene-compose01b/scene-render01b/scene host：Copyright (c) 2026 PINK contributors。双方の原MITライセンスの許諾・免責全文をHTML冒頭コメント内に収録し、元の著作権表示及び既存 [MIT LICENSE](LICENSE) を保持します。個人用PINK Full、個人データ、外部素材・モデル・保護音源・追加外部通信は含みません。過去の公開リンクは維持します。
