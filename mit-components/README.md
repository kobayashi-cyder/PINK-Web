# PINK MIT Components — 2026-12-29

PINK (Probing Ideas, Navigating Knowledge) の独自ソースのうち、個人データを含まない3つの研究用モジュールを公開します。

- `basis.cjs` — Dialogue 54 の意味分解・再合成と恒等写像 ID。限定的な符号の往復検証であり、一般言語全体の逆変換を保証しません。
- `grammar.cjs` — Dialogue 56 の日英意味構造・適応粒度の符号化。呼出側から辞書と恒等写像を注入する部品です。辞書の個人データは配布しません。
- `dispatch.cjs` — Connectome 01 の疎グラフ型応答経路。単独実行では知識エンジンを呼ばず、回答を保留します。

各ファイルは固定ソースの原バイトを維持。Node.js で構文確認および合成入力による恒等写像・符号器の生成・経路保留の簡易試験を実施しました。一般会話、Android、実ブラウザー、PINK全体の正式安定版の保証はありません。外部依存、個人用 Full、第三者の辞書・データ・モデル・素材・ロゴ・検証本文はこの配布に含めません。

## License

このディレクトリに置かれた上記の3ソースと本README・公開ページ・付随文書を MIT License（SPDX: MIT）で提供します。詳しくは LICENSE を参照。その他の PINK-Web ファイルや個人用 PINK のライセンス条件を変更するものではありません。

## Node.js での確認

```sh
node --check basis.cjs
node --check grammar.cjs
node dispatch.cjs "sample"
```

`basis.ID(v) === v` は恒等操作です。これは行列の対角化そのものではありません。`grammar.create(db, aliases, ID)` は `db.people` と `db.fields` を Map として受け取ります。これらの呼出例は空の Map で実施し、実際の記憶は読み込んでいません。

## 固定ソース SHA-256

- `basis.cjs`: `44e815487d5e361f16e48a300c8e50fa1444a14ff4710088b7ae7a25d69ec7a8`
- `grammar.cjs`: `6e79b56ea46badbfb0e427de93d5f4c65b8ebca9beecf188bad64e4b8b4baa31`
- `dispatch.cjs`: `f03e7878ecf425b302781acfb5a9845aa7d55ce9dc7667d6364222ce62963452`
