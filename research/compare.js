import { gamesFor, solveRound } from '../index.js'
import { selectRound } from './sparse.js'
import assert from 'node:assert/strict'

let seed = 20261222
function random(n) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return Math.floor(n * seed / 4294967296)
}
function generate(n,k) {
  const choices = []
  for (let i = 0; i < k; i++) {
    const ids = new Set()
    while (ids.size < 4) ids.add(random(n))
    choices.push([...ids])
  }
  return choices
}
function key([a,b,c,d]) {
  const l = Math.min(a,b)*24 + Math.max(a,b)
  const r = Math.min(c,d)*24 + Math.max(c,d)
  return Math.min(l,r)*576 + Math.max(l,r)
}
function dense(size, groups) {
  const tables = groups.map(games => {
    const ranks = new Map()
    games.forEach((game,i) => { if (!ranks.has(key(game))) ranks.set(key(game),i) })
    return ranks
  })
  const seats = [null,null,null,null]
  const slots = groups.map(() => ({ seats, costs:[] }))
  for (const game of gamesFor(size,seats)) {
    const id = key(game)
    slots.forEach((slot,i) => slot.costs.push(tables[i].get(id) ?? null))
  }
  return solveRound({size, version:1, slots},100000)
}
// Independent exhaustive reference, retaining all ranks and pairings.
function reference(groups) {
  let best = Infinity
  const used = new Set()
  function visit(i, cost) {
    if (i === groups.length) { best = Math.min(cost,best); return }
    groups[i].forEach((game,rank) => {
      if (game.some(id=>used.has(id))) return
      for (const id of game) used.add(id)
      visit(i+1,cost+rank)
      for (const id of game) used.delete(id)
    })
  }
  visit(0,0)
  return best === Infinity ? null : best
}
const results = []
for (const [size,courts,count] of [[8,2,8],[12,2,50],[12,3,12],[21,3,50],[24,3,50]]) {
  const times = [[],[]]
  let infeasible = 0, limited = 0
  for (let i=-5;i<100;i++) {
    const groups = Array.from({length:courts},()=>generate(size,count))
    const expected = reference(groups)
    if (i>=0 && expected===null) infeasible++
    for (const j of i%2 ? [0,1] : [1,0]) {
      const start = performance.now()
      const result = [dense,selectRound][j](size,groups)
      if (i>=0) times[j].push(performance.now()-start)
      if (result.status==='unknown'||result.status==='feasible') {
        assert.equal(j,0)
        if (i>=0) limited++
        continue
      }
      assert.equal(result.cost,expected)
      assert.equal(result.status,expected===null?'infeasible':'optimal')
      if (expected!==null) {
        assert.equal(new Set(result.games.flat()).size,4*courts)
        const ranks=result.games.map((game,i)=>groups[i].findIndex(row=>key(game)===key(row)))
        assert.ok(ranks.every(r=>r>=0))
        assert.equal(ranks.reduce((a,b)=>a+b,0),expected)
      }
    }
  }
  const summary=times.map(t=>{t.sort((a,b)=>a-b);return [t[49],t[94]].map(x=>Number(x.toFixed(4)))})
  results.push({size,courts,count,infeasible,limited,dense:summary[0],sparse:summary[1]})
}
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,results},null,2))
