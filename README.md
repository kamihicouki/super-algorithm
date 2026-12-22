# Super Algorithm 0.1.0-rc.5

ダブルスの次の1ラウンドを、指定した合計費用が最小になるように編成するESMライブラリ。実行時依存なし。リリース候補。[GNU GPL v3.0 only](./LICENSE) の下で利用・改変・再配布できます。無保証です。

## 導入

GitHub からは `npm install github:kamihicouki/super-algorithm#main` でインストールできます。再現性が必要な場合は main をコミット SHA に置き換えてください。npm レジストリへの公開は無効にしています。

Node 22以降を推奨。ソース直下で `node examples/node.js` を実行できる。
別プロジェクトでは `npm install /path/to/kamihicouki-super-algorithm-0.1.0-rc.5.tgz` の後、.mjs から使う。

```js
import { costTable, solve } from '@kamihicouki/super-algorithm'
const costs = costTable(10, (a,b,c,d) => Math.abs(a+b-c-d))
const result = solve({ players: 10, courts: 2, costs })
if (result.status === 'optimal') console.log(result.games, result.cost)
```

この合成例は番号を仮の強さとし、費用0の2試合を返す。ブラウザではソース直下で
`python3 -m http.server 8000 --bind 127.0.0.1` を起動し
[導入例](http://127.0.0.1:8000/examples/browser.html)を開く。
直接利用時は index.js、adapter.js、parser.js、engine.js を同一オリジンに置き module スクリプトから相対パスで読み込む。

## 状態を使う編成ライブラリ

ブラウザと Node で同じモジュールを使う。データ取得、認証、更新、保存は呼び出し側で行う。ライブラリに通信処理はない。合成例は `node examples/run-round.js` と examples/browser.html で実行できる。

| 担当 | 入力 → 出力 |
|---|---|
| パーサー（parser.js） | 行ストリーム → 列名、型ごとの件数、欠損と null の件数。宣言した用途との不一致を報告 |
| アダプター（adapter.js） | その時点の選手・コート行と変換規則 → 局所番号の入力表と、結果を元のIDに戻す関数 |
| エンジン（engine.js） | 局所番号、固定席、面別の費用表 → 選手が重複しない同時編成と最小性の判定 |

### データの観測

`await profileRows(rows, limit)` は同期・非同期の行イテレーターを先頭から最大 limit 件（既定1000）読み、直下の列を最大256種類集計する。値の見本やID一覧は返さない。列名自体が機密の場合もあるためプロファイルはローカルで扱う。reachedLimit は上限に達した印で残件の有無は不明。データレイクには直接接続しない。ホストの読取処理で対象と列を絞り、選手・コートを別々に渡す。使い切りストリームは変換用に再取得する。

`checkFields(profile, fields)` は変換規則で必要な列の名前、型、用途を宣言し、未観測・一部欠損・null・型違いを調べる。unused は未宣言列。例では level を出場条件と実力差、waiting を待機優先に使う。実際の関数が読む列の自動追跡、意味の自動推定、深い構造の検査は行わない。標本外の値や範囲、時刻の単位は変換規則で全行検査する。

### 変換と探索

```js
import {compileRound, solveRound} from '@kamihicouki/super-algorithm'
const players = ['a','b','c','d','e'].map((key,i)=>({key, wait:i}))
const courts = [{key:'A', available:true}]
const plan = compileRound({players,courts}, {
  player: p=>({id:p.key, ready:true, wait:p.wait}),
  court: c=>({id:c.key, open:c.available, seats:['a',null,null,null]}),
  score: (court, game)=>-game.reduce((sum,p)=>sum+p.wait,0)
})
const result = solveRound(plan.input)
if (result.status === 'optimal') console.log(plan.restore(result))
```

- 1回の呼び出しは同時刻の1ラウンド。player と court は呼び出し側が与える純粋な変換関数。元IDは種類ごとに重複のない空でない文字列へ変換する。ready が真の選手は最大24人、open が真の面は最大3面。試合中・使用中の人はホストが ready=false とする。閉じた面の席は読まない。例の時刻判定は開始を含み終了を除く。試合終了までの空き時間の確認はホストの規則に含める。
- 各面は [味方1,味方2,相手1,相手2]。null が空席、文字列は予約済みの選手IDで位置を保持する。不在・出場不可・二重予約は入力エラー。4席固定の開いた面も採点対象。開いた面はすべて4人で満たす。
- gamesFor(size,seats) は固定席を守る局所番号の対戦を列挙する。自由に交換できるペア内順序と左右は同一視する。score はこの対称性を守り、禁止なら null、それ以外は絶対値1億以下の整数を返す。各面の点を足す。面間の連動は重複禁止のみ。
- compileRound はエンジンの列挙順に面別の表を作る。入力は version=1、size、slots（seats と costs）だけ。JSON 往復可能。属性・元ID・関数を含めないが費用表は匿名性を保証しない。復元には同じ plan の restore を使う。入力順で局所番号と同点解が決まるため、再現には行順・状態・採点規則を固定する。別スナップショットの結果はホストで破棄する。
- solveRound(input,budget) は各面を費用順にたどり、残りの面の最低費用の和を下限とする。禁止と重複を除外し、最初の同点解を残す。既定200万の予算は探索行数だけを制限し、変換・候補生成・ソートは含まない。同期処理のため重い入力はホスト側で Worker 等を検討する。
- optimal は最適、feasible は予算切れの暫定解。unknown は予算切れで解未発見、infeasible は全開放面を満たせないと確定、idle は対象面なし。後者3つは cost=null、games=[]。一部の面だけを自動的に埋める処理や、次の時刻への状態更新は行わない。

## RC.3互換の単純な入力（costTable / solve）



- players は 4 × courts 以上24以下の整数。courts は1〜3。番号は0から players−1。余った人は休み。
- costTable は昇順の4人組を辞書順に取り、abcd、acbd、adbc の順に採点する。先頭2人対後半2人。左右とペア内の交換に意味を持たせない。全員分の状態を固定し、各費用は絶対値1億以下の整数にする。通常の数値配列で長さは 3 × C(players,4)。配列だけでは番号対応や順序の誤りを検出できない。
- solve は全試合を最小選手番号ごとに分ける。各編成をこの番号の昇順で一度だけ調べる。同じ番号の中では費用順、同額なら表の順で、最初の最小解を保持する。tighten（既定true）は残りの異なる最小番号から必要数を選ぶ最小費用を動的計画法で求める。他の選手の競合を無視するので下限になる。false は全体の最小単価と残り面数の積を使う。
- RC.2 と同じ API を維持する。探索順と枝を省く条件が変わり、同点解、checks、同じ予算での到達状況は変わり得る。全候補を保持するためメモリ使用量にも注意する。
- budget は0以上の安全な整数（既定200万）。checks は探索で調べた行数。表の作成や検証、ソートは予算外で、時間保証はない。範囲や表長の違反は RangeError、tighten の型違反は TypeError。
- optimal は最小性確認済み、feasible は予算切れの暫定案。いずれも games と合計 cost を返す。unknown は予算内に案が見つからず games は空、cost は null。実行不能の証明には使えない。

## 研究用の分類

`signature([[0,1,2,3]], [[0,1,2,4]])` は `1110PO-O--`。各追跡組の出場4ビットに続き、組内の位置01,02,03,12,13,23について味方P、対戦O、その他-を記録する。複数組は / 区切り。ゲーム内外の選手重複は不可。

実行可能な編成集合と追跡組を固定し、同じキーなら費用の変化量も同じ場合に限り、各群の最安代表だけで更新後の最小値を保存できる。テストでは10人2面、12人2面、12人3面で81、86、39群、12人2面の既知の非重複2組・3組で5913、59805群を確認する。solve は毎回新規探索する。代表キャッシュ、未知の入退場への更新、複数ラウンドの最適化は未実装。

## 組み込みと検証

ホスト側で参加可能者と採点履歴を固定し、局所番号の対応表を管理する。大きい入力は専用Workerで実行し、要求IDと状態版を数値表に添え、古い結果を破棄する設計を推奨。Worker、取消、永続化、既存アプリの変換処理は含まない。RC.3互換の solve は全組合せが許される同質の面と加算費用を前提とする。この旧APIでは固定・禁止ペア、面別条件、試合間の連動、公平性の定義は対象外。大きい罰点でも禁止は保証できない。

- `npm test` で合成入力の全列挙比較と分類の回帰を実行する。
- 開発環境の再現には Node 24 と npm を使う。リポジトリ直下で次を実行する。

```sh
npm ci --ignore-scripts
npm test
npm run test:types
npm run test:pack
CHROMIUM=/usr/bin/chromium npm run test:browser
```

Chromium のパスは環境に合わせる。Playwright の Chromium を使う場合は
`npx playwright install chromium` の後に `npm run test:browser` を実行する。
ブラウザ試験は合成例のみをローカルで読み込み、Node と3種類の結果と分類キーを比較する。
パッケージ試験は一時フォルダで実梱包、オフライン導入、7ファイルのバイト比較、Node 例と型の検査を行う。
配布候補の tgz は `npm pack` で生成できる。テストと例はソースにのみ含む。

## 型とアプリ側の切り替え

```ts
import { solve, type Request, type Result } from '@kamihicouki/super-algorithm'

type Engine = (input: Request) => Result
const library: Engine = solve
function choose(useLibrary: boolean, builtIn: Engine): Engine {
  return useLibrary ? library : builtIn
}
```

これは同一契約に変換済みの関数を選ぶ例。既存方式の変換、設定画面、切り替え機能は含まない。
ブラウザ向けの TypeScript でもバンドラー経由なら同じ import を使用できる。
ブラウザに直接読み込ませる場合は examples/browser.html のように index.js を指定する。
実機速度、他ブラウザ、バンドラーごとの互換性、21人以上の全列挙比較は未検証。

## 公開デモと更新

[ブラウザでダブルス編成を試す](https://kamihicouki.github.io/super-algorithm/) · [候補の圧縮実験](./research/README.md)

GitHub Pages の公開元は main のルートです。.nojekyll を維持し、index.html と site/ を静的配信します。デモは同じコミットの index.js を読み込み、比較表は research/results.json を参照します。研究の日付・条件・件数を変更するときは index.html と research/README.md も一緒に更新してください。公開リポジトリには合成データだけを使用し、認証情報や実データは含めません。

1. 変更前後を比較する場合は node research/compare.js で再測定し、結果をレビューします。
2. npm ci 後、npm test と npm run test:pack を実行します。Playwright Chromium を用意し、node site/check.cjs でデモを確認します。既存の Chromium は環境変数 CHROMIUM にパスを指定できます。
3. main にマージまたは push すると Pages が自動配信します。テストは自動配信の必須条件に設定していないため、マージ前に確認してください。Actions の pages build and deployment と公開URLで反映を確認します。戻すときは対象コミットを revert して main に反映します。

SDW 等の固定コミット参照はサイトの公開では更新されません。
