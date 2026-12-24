import {readFileSync,writeFileSync} from 'node:fs'
import {records} from './records.js'
import assert from 'node:assert/strict'

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8')
const write = (path,html) => writeFileSync(new URL('../'+path,import.meta.url),html)
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const papers = [...records].reverse()
const seen = new Set()
for(const r of papers) {
  for(const field of ['title','date','summary','method','question','proof','formula','experiment','integration','limits','reproduce','topic','evidence']) assert.ok(r[field]?.trim(),field)
  assert.ok(/^\d{2,}$/.test(r.id)&&!seen.has(r.id))
  assert.ok(!r.source||r.source.startsWith('https://'))
  seen.add(r.id)
}
const table = (headers,rows) => '<table><thead><tr>'+headers.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const extras = {
 '09':table(['条件','下界と一致','編成不能','最多分割'],JSON.parse(read('research/dec25/bounds.json')).map((r,i)=>[['通常','A集中','3人中2人','11人集中','全てA必須','末尾のみA不要'][i],r.tight+' / 40',r.impossible,r.maxSteps])),
 '10':`<aside><h2>3面の小さな例</h2><p>各面に1人だけABCから選び、残りの3人は各面で別々に確保済みとします。Aを選ぶと100点引き、B・Cなら0点です。</p><p id="capacity">3人分の枠を誰でも使えると仮定。</p><p id="assignment">A −100　／　A −100　／　A −100</p><output id="score" aria-live="polite">下界 −300　Aが重複</output><br><button type="button" id="split" aria-pressed="false" style="margin-top:16px;background:#103d34;color:white;padding:10px 18px;border-radius:22px">Aさんを区別する</button></aside><script type="module" src="../site/split.js"></script>`,
 '12':table(['中央値 µs/件','1回目','2回目','3回目'],['JS 逐次','JS 集合','WASM 集合','準備込み JS','準備込み WASM'].map((label,i)=>[label,...[1,2,3].map(n=>JSON.parse(read('research/dec25/run'+n+'.json')).stats[i][0])])),
 '05':table(['人数 / 面','候補 / 面','全試合表','候補のみ'],JSON.parse(read('research/results.json')).results.map(r=>[r.size+'人 / '+r.courts+'面',r.count,r.dense[0],r.sparse[0]])),
 '06':table(['罰点 λ','最安のみの失敗','2λ の失敗','残した初回編成の平均'],JSON.parse(read('research/horizon.json')).results.map(r=>[r.lambda,r.failures+' / 100','0 / 100',r.meanFirstRounds+' / 315']))
}
const example = `<aside><h2>罰点を変えて試す</h2>
<p>次の試合は AB 対 CD と決まっています。今回は同じペアなら基本点0、組み替えると4点。次の試合の基本点は共通なので省きます。合計が小さい方が有利です。</p>
<label for="penalty">再ペア1組の罰点 λ ＝ <span id="weight">3</span> 点</label>
<input type="range" id="penalty" min="0" max="6" value="3">
今回 AB 対 CD　0 ＋ 2λ ＝ <b id="total">6</b> 点<span id="repeated" class="bar" style="width:50%"></span>
今回 AC 対 BD　4 ＋ 0 ＝ 4 点<span id="alternative" class="bar" style="width:33.333%"></span>
<output id="verdict" for="penalty">今回は AC・BD が有利。</output>
</aside><script type="module" src="../site/tradeoff.js"></script>`
function card(raw,latest=false) {
  const r=Object.fromEntries(Object.entries(raw).map(([key,value])=>[key,esc(value)]))
  return `<a class="record" href="./papers/${r.id}.html"><div class="${latest?'feature':'entry'}">
<div><small>${latest?'最新　':''}#${r.id}　${r.date}　/　${r.topic}</small><h3>${r.title}${latest?'':' ↗'}</h3></div>
<div><p>${r.summary}</p>${latest?'<span class="go">研究ノートを読む →</span>':''}</div></div></a>`
}
const archive = `<section id="research"><small>02　/　RESEARCH　・　${papers.length} REPORTS</small>
<h2>研究ノート</h2><p>組み合わせの仕組みを、身近な例から数式・証明・実験まで。各報に実装状況と残る課題を記しました。</p>
${card(papers[0],true)}<div id="archive">${papers.slice(1).map(r=>card(r)).join('\n')}</div>
<a href="https://doubles-algorithm-lab.slts.chatgpt.site/#log">旧研究室の記録と端末実験 ↗</a></section>`
const home=read('index.html')
assert.ok(home.includes('<!-- records -->')&&home.includes('<!-- end records -->'))
write('index.html',home.replace(/<!-- records -->[\s\S]*?<!-- end records -->/,()=>'<!-- records -->\n'+archive+'\n<!-- end records -->'))
papers.forEach((raw,i)=>{
  const r=Object.fromEntries(Object.entries(raw).map(([key,value])=>[key,esc(value)]))
  const link=(record,label)=>record?`<a href="./${record.id}.html">${label} #${record.id}</a>`:''
  write('papers/'+r.id+'.html',`<!doctype html>
<html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${r.title}｜Super Algorithm 第${r.id}報</title>
<meta name="description" content="${r.summary}">
<link rel="stylesheet" href="../site/style.css"><link rel="stylesheet" href="../site/papers.css">
<body class="paper"><header><a class="brand" href="../">Super Algorithm</a><nav><a href="../#research">研究一覧へ ↑</a></nav></header>
<main><article><small>RESEARCH　/　#${r.id}　·　${r.date}　·　${r.topic}</small>
<h1>${r.title}</h1><p class="abstract">${r.summary}</p>
<p class="note">Super Algorithm 研究ノート　｜　${r.evidence}　｜　査読前</p>
<nav><a href="#idea">概要</a><a href="#theory">数式・証明</a><a href="#test">実験と再現</a><a href="#sdk">実装と限界</a></nav>
<h2 id="idea">背景と問い</h2><p>${r.question}</p>
${r.id==='06'?example:''}<h2>手法</h2><p>${r.method}</p>
<h2 id="theory">数理モデルと根拠</h2><p class="formula">${r.formula}</p><p>${r.proof}</p>
${r.id==='06' ? '<h2>物理学との接点</h2><p>各編成を一つの状態とみなすと、基本点は各時刻のエネルギー、再ペアへの罰点は隣り合う時刻を結ぶ相互作用項に相当します。今回の交換で相互作用が増える上限は2λです。この上限より基本点の改善が大きければ、全体のエネルギーも必ず下がります。これは離散的な最小化問題としての対応で、実際の選手の運動や満足度を測った物理法則ではありません。</p>':''}
<h2 id="test">実験と結果</h2><p>${r.experiment}</p>${extras[r.id]??''}
<h2>再現手順と資料</h2><p>${r.reproduce}</p>
${r.source?'<a href="'+r.source+'">原資料・コードを確認する ↗</a>':''}
<h2 id="sdk">現在の実装との対応</h2><p>${r.integration}</p>
<h2>限界と次の問い</h2><p>${r.limits}</p>
<a href="../#demo">公開SDKで体験する →</a></article>
<nav class="pager">${link(papers[i+1],'← 前報')}<a href="../#research">研究一覧</a>${link(papers[i-1],'次報 →')}</nav></main>
<footer>Super Algorithm <a href="https://github.com/kamihicouki/super-algorithm">GitHub ↗</a></footer></body></html>\n`)
})
