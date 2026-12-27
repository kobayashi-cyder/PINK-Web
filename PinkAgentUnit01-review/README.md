# PINK Agent Unit 01　試用手引き
Windows の既存 Node.js v26.13.1 で検証。追加パッケージ不要。ZIPの中を一緒に取り出し、app の Start.cmd で対話を開始。/reset で会話を消去し /exit で終了する。対話は1本。対話の回答は短縮表示なので、根拠や状態はJSONLで確認する。

## 端末での使い方
このファイルがある場所で実行する。単発は次のとおり。

    node app/agent.cjs "二点五kg+500g"

JSONLはUTF-8の1行に1要求を入れる。例はコマンドプロンプトで次を実行する。出力順は自由。id で照合する。

    node app/agent.cjs --jsonl --workers 2 < examples.jsonl

同じ仕事を2本で照合するときは次を実行し、続けて下のJSONを1行で入力する。

    node app/agent.cjs --jsonl --verify --workers 2

    {"id":"check","task":"math","text":"7*6"}

結果は42。agreement が true なら処理結果と根拠が一致したことを示す。保留同士が一致しても答えとして扱わない。同じエンジンが同じ誤りを返す可能性もある。終了は EOF。直ちに止める場合は {"id":"end","task":"stop"} を使う。未完了の仕事は打ち切る。

## JSONL 仕様 pink.agent/1
- id は毎回新しい英数字と _ . : - の1〜64字。照合モードでは60字以内。再試行にも新しいIDが必要。task は次のいずれか。未知フィールドは拒否する。
- chat は text と任意の lane、lang を受け取る。会話は同一 lane に固定。0始まりで既定0、別ユーザーには別レーンを割り当てる。出力言語の指定は ja または en、05の標準設定に合わせ既定 ja。入力言語も判定するため言語指定通りにならない場合がある。追問は前の応答を確認後に送る。
- math は式や換算、science は基礎科学、define は新しい文脈で意味と資料を調べる。いずれも text。advanced は topic と input で上級計算を指定する。catalog で13種類のモデルの項目・単位・仮定を取得する。これらは会話を継がず空いたワーカーに配る。--verify は math、science、define、advanced のみを1件ずつ全ワーカーに渡す。
- deadline は任意の絶対時刻で Unix ミリ秒の整数。受理から最長30秒。キュー待ちを含む。cancel は target に未完了IDを指定。reset は lane を指定して空きワーカーを作り直す。各制御要求にも別の id を付ける。処理中の取り消し・期限切れは該当ワーカーを破棄し、同じレーンの未着手の会話を context-lost とする。新しい epoch は以前の会話を引き継がない。自動再試行なし。独立した仕事は新しいIDで再投入できる。
- 通常出力は version、dataSHA、id、task、state、error、result、evidence、limits、実行時の lane、epoch を含む。制御・不正入力・照合の出力では一部省略。result.text が本文、数値があれば result.value、単位は result.unit または換算文字列内。evidence は資料、式、原文等で、空のときもある。candidate、hold、unknown、partial は確定回答として使わない。error は invalid、duplicate、deadline、busy、cancelled、stopped など。照合不一致は hold と conflict。
- プロセスごとに1〜9本、最大256件同時受付、ID履歴5万件、1行16384、本文4096 UTF-16単位。長期運用では履歴が満杯になる前に終了する。キューが一杯なら入力を減らす。自動再送はしない。コントローラーを直接使う場合は app/controller.cjs の create(n) が返す ready を await し、submit、verify を使い、最後は close する。
- 手元の利用者1人のタスク分担向け。レーンは認証や権限の境界を提供しない。ファイルパス、外部コマンド、外部AI、ブラウザーへの接続なし。調査用データの日付・URLは05内蔵の記録で、最新版の保証はない。入力内容をファイルに保存しない。端末履歴や呼出元の記録には注意する。

