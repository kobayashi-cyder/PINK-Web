# PINK MIT Components — 2026-12-30

PINK (Probing Ideas, Navigating Knowledge) の独自ソースのうち、個人データを含まない4つの研究用モジュールを公開します。

- `basis.cjs` — Dialogue 54 の意味分解・再合成と恒等写像 ID。限定的な符号の往復検証であり、一般言語全体の逆変換を保証しません。
- `grammar.cjs` — Dialogue 56 の日英意味構造・適応粒度の符号化。呼出側から辞書と恒等写像を注入する部品です。辞書の個人データは配布しません。
- `dispatch.cjs` — Connectome 01 の疎グラフ型応答経路。単独実行では知識エンジンを呼ばず、回答を保留します。
- `sparse-transfer.cjs` — 既存の疎コネクトーム基底に、明示された構造座標を対応付けるデータ非同梱モジュール。係数1、対応しない残差、原順序の復元、逆照会と経路照合を扱います。

各ファイルは固定ソースの原バイトを維持。Node.js で構文確認および合成入力による恒等写像・符号器の生成・経路保留の簡易試験を実施しました。一般会話、Android、実ブラウザー、PINK全体の正式安定版の保証はありません。外部依存、個人用 Full、第三者の辞書・データ・モデル・素材・ロゴ・検証本文はこの配布に含めません。

## License

このディレクトリに置かれた上記の4ソースと本README・公開ページ・付随文書を MIT License（SPDX: MIT）で提供します。詳しくは LICENSE を参照。その他の PINK-Web ファイルや個人用 PINK のライセンス条件を変更するものではありません。

## Node.js での確認

```sh
node --check basis.cjs
node --check grammar.cjs
node --check sparse-transfer.cjs
node dispatch.cjs "sample"
```

`basis.ID(v) === v` は恒等操作です。これは行列の対角化そのものではありません。`grammar.create(db, aliases, ID)` は `db.people` と `db.fields` を Map として受け取ります。これらの呼出例は空の Map で実施し、実際の記憶は読み込んでいません。

## 固定ソース SHA-256

- `basis.cjs`: `44e815487d5e361f16e48a300c8e50fa1444a14ff4710088b7ae7a25d69ec7a8`
- `grammar.cjs`: `6e79b56ea46badbfb0e427de93d5f4c65b8ebca9beecf188bad64e4b8b4baa31`
- `dispatch.cjs`: `f03e7878ecf425b302781acfb5a9845aa7d55ce9dc7667d6364222ce62963452`
- `sparse-transfer.cjs`: `d38a3760356ff401aa9c4bcfcd7166435b61b717c2d0ff8789885ef2849d61cd`

## Sparse transfer — 研究用の構造対応

`basisDigest(def)` と `createSparseTransfer({basis, expectedBasisDigest, sourceEvidenceSha256, accepts})` は、呼出側が個別に確認した既存基底・出典・許容表を受け取ります。`project` は対応行と残差を分け、`restore` は元の順序と座標を復元し、`reverse` は対応元を照会します。`verifyTrace` は既存経路との対応を検査します。外部知識、個人用データ、モデル、実行機能は同梱しません。係数1は明示対応の印であり、固有値分解、線形独立性、意味同一性、根拠の真偽を証明しません。型・役割のラベルと出典・許可判断は呼出側で検証してください。実行権限や回答の採用は付与しません。

入力は不活性JSONに限り、共有参照の展開を含めて32,768件と4 MiBのUTF-8 JSONの合計、深さ8、コンテナ512件以内。Proxyは評価せず拒否します。呼出側が既に確保した入力メモリを制限するものではありません。作者の合成54試験と、別の独立31項目が合格しました（固定CJS、Node.js、合成データ。実モデル・Android・実GUI・完全な意味写像の検証ではありません）。
