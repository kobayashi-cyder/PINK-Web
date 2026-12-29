# PINK 3D Assembly Workshop 05 Import（組立＋設計JSON互換・限定研究試用版）

MIT License: [この実装のライセンス](workshop3d-assembly05-import-LICENSE.txt)。PINKの独立組立研究工房。個人用PINK Fullや完成CADではありません。前Assembly04 Languageの自然言語・親子関節/分解/XYZ/JSON/STL/OBJ/CSV等を保持し、公開Workshopの設計JSONを一方向で取り込む機能を追加しています。

対応する共通形状は箱・円柱・球・円すい。Workshopのv01/v02/v03/v04の厳格形式で対応4形状のみの場合、全て独立部品として取り込みます（位置・寸法mm・XYZ向き・順番維持、登録色hexへのマッピング）。角柱、回転体、未知・不正項目が1つでも含まれると全体拒否。プレビュー→明示確定→Undo。元の設計JSONに関節はなく、逆方向の関節保存・変換は未対応です。Assembly側のJSON保存・再読込は親子関節を保持。半角カナ・結合濁点・分かち書きの一部にも対応拡張しました。

[合成2部品の例JSON](workshop3d-assembly05-example.json) は青箱36×28×14、緑円柱24×35の教材です。公開Workshopで保存した対応4形のJSONでも試せます。読み込み前に内容を確認し、確定ボタンを押してください。

独立検証：新16(4版×4形)取り込み・寸法/中心/角/親0/行列144、19不正全拒否、独立接合中心、590姿勢旧04 geometry/inspect一致、OBJ/STL/CSV24対照一致、半角/NFD/分かち書き3件回復、否定引用拒否、実イベント模擬プレビュー非破壊・明示確定・UndoRedo・遅延取消、旧JSON保存、自動保存0、CSP/外部I/O0、MIT確認済。実ブラウザは別途確認。実ファイル保存、Android実機、製造/強度は未確認。

固定公開HTML SHA-256 `585c56c7756521c774807c99bd7b9997c05d2370fdffa9ddca465e911203afa7`、53143 bytes。
