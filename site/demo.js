import { costTable, solve } from '../index.js'

const byId = id => document.getElementById(id)
const players = byId('players'), courts = byId('courts'), mode = byId('mode')
const name = id => String.fromCharCode(65+id)
const pairKey = (a,b) => Math.min(a,b)*24+Math.max(a,b)
let appearances, partners, round
function reset() {
  appearances = Array(Number(players.value)).fill(0)
  partners = new Map()
  round = 0
  advance()
}
function advance() {
  const size = appearances.length
  const played = (a,b) => partners.get(pairKey(a,b)) ?? 0
  const turnsFirst = mode.value === 'turn'
  const start = performance.now()
  const costs = costTable(size,(a,b,c,d) => {
    const turns = appearances[a]+appearances[b]+appearances[c]+appearances[d]
    const repeats = played(a,b)+played(c,d)
    return turns*(turnsFirst ? 10 : 1) + repeats*(turnsFirst ? 1 : 10)
  })
  const plan = solve({players:size,courts:Number(courts.value),costs,budget:200000})
  const elapsed = performance.now()-start
  if (!plan.games.length) {
    byId('status').textContent = '探索上限・更新なし'
    return
  }
  let fresh = 0
  const active = new Set(plan.games.flat())
  for (const id of active) appearances[id]++
  for (const [a,b,c,d] of plan.games) {
    for (const [x,y] of [[a,b],[c,d]]) {
      if (!played(x,y)) fresh++
      partners.set(pairKey(x,y),played(x,y)+1)
    }
  }
  byId('round').textContent = 'ROUND '+String(++round).padStart(2,'0')
  byId('status').textContent = plan.status==='optimal' ? '最適解を確認' : '探索上限・暫定解'
  byId('games').innerHTML = plan.games.map((game,i) =>
    '<div class="court"><small>COURT 0'+(i+1)+'</small><div class="lines">'+
    game.map(id=>'<b>'+name(id)+'</b>').join('')+'</div></div>').join('')
  const waiting = appearances.flatMap((_,i)=>active.has(i)?[]:[name(i)])
  byId('bench').textContent = '休憩　'+(waiting.join('  ·  ') || 'なし')
  byId('fresh').textContent = fresh+' / '+plan.games.length*2
  byId('gap').textContent = Math.max(...appearances)-Math.min(...appearances)+' 回'
  byId('time').textContent = (elapsed<0.1?'<0.1':elapsed.toFixed(1))+' ms'
  byId('counts').textContent = appearances.map((n,i)=>name(i)+' '+n+'回').join('　')
}
function setCourts() {
  const desired = Number(courts.value)||2
  courts.replaceChildren()
  for(let i=1;i<=Math.min(3,Number(players.value)/4);i++) courts.add(new Option(i+'面',i))
  courts.value = Math.min(desired,courts.length)
  reset()
}
for(let i=4;i<=21;i++) players.add(new Option(i+'人',i))
players.value = '12'
players.onchange = setCourts
courts.onchange = mode.onchange = byId('reset').onclick = reset
byId('next').onclick = advance
setCourts()
fetch('./research/results.json').then(response=>response.json()).then(({results})=>{
  for(const row of results){
    const tr = byId('results').insertRow()
    for(const value of [row.size+'人 / '+row.courts+'面',row.count,row.dense[0],row.sparse[0]])
      tr.insertCell().textContent = value
  }
}).catch(()=>{byId('results').insertRow().insertCell().textContent='計測表を取得できませんでした'})
