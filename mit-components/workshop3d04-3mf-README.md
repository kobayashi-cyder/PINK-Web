# PINK 3D Workshop 04 — 3MF出力（限定研究試用）

MIT License、独自端末内の幾何設計試作品。修正済み03cの回転・寸法・体積・距離・断面・JSON・単体STLに加え、最大6部品の位置・姿勢を世界座標で保持する3MF Coreの最小構成を明示出力します。出力に物理的な結合・材料や加工条件は含まれません。

3MFはZIP STORE（CRC32）/標準OPC部品 `[Content_Types].xml`、`_rels/.rels`、`3D/3dmodel.model`、mm単位、独立三角メッシュと表示色を含みます。表示色は実材質の指定ではありません。負座標や重なりを勝手に変更しません。ボタンで明示保存、自動保存なし。

独立検証：6部品の145516B実出力を独立Python zipfile/CRC/XML/namespace/参照/各頂点と全三角面/閉鎖・外向法線で照合、全断面独立79/79旧03c完全一致、6部品の旧JSON/STL完全一致、Clear/無効状態拒否、CSP/外部I/O0。仕様参照：[3MF Consortium Core Specification](https://github.com/3MFConsortium/spec_core/blob/master/3MF%20Core%20Specification.md)。公式XSD、実ブラウザで保存、スライサー対応・Android実機は未確認。STEP、真のCAD、Boolean、製造、材質や強度、安全性保証は非対応。

固定候補 SHA-256 `788847e5ed2d667b8397a054ec088f282cb02fd594e85d3843544607c7ba4951`、公開表示のみ変更 `eb2f154ee4bd5b5883e1d2ad638987f4876de78fc2a00bf440feb709393ee072`。
