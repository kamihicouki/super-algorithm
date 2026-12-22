// Eight players, two interchangeable courts, two rounds. Each pair uses one bit.
import assert from 'node:assert/strict'
import {gamesFor} from '../index.js'

const games = [...gamesFor(8, [null,null,null,null])]
const pair = (a,b) => 1 << (b*(b-1)/2+a) // gamesFor orders each team
const members = games.map(game => game.reduce((m,id)=>m|(1<<id),0))
const pairs = games.map(([a,b,c,d]) => pair(a,b)|pair(c,d))
const rounds = []
for (let i=0;i<games.length;i++)
  for (let j=i+1;j<games.length;j++)
    if (!(members[i]&members[j])) rounds.push([i,j])
assert.equal(rounds.length,315)
let seed = 20261222
function draw() {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0
  return Math.floor(seed*21/4294967296)
}
const fees = () => games.map(draw)
function survivors(costs,margin) {
  const minimum = new Map()
  members.forEach((m,i)=>minimum.set(m,Math.min(minimum.get(m)??Infinity,costs[i])))
  return rounds.filter(row=>row.every(i=>costs[i]<=minimum.get(members[i])+margin))
}
function solve(first,second,lambda,margin) {
  let best = Infinity
  const initial = survivors(first,margin)
  for (const [i,j] of initial) {
    const used = pairs[i]|pairs[j]
    for (const [k,l] of rounds) {
      let repeat = used & (pairs[k]|pairs[l])
      let cost = first[i]+first[j]+second[k]+second[l]
      while(repeat){cost+=lambda;repeat&=repeat-1}
      best = Math.min(best,cost)
    }
  }
  return {best,count:initial.length}
}
// Reference scores all 315² ordered round pairs using explicit partner lists.
const teams = rounds.map(row=>row.flatMap(i=>[games[i].slice(0,2).join('-'),games[i].slice(2).join('-')]))
const overlap = teams.map(a=>teams.map(b=>a.filter(p=>b.includes(p)).length))
function reference(first,second,lambda) {
  const total = costs => rounds.map(([a,b])=>costs[a]+costs[b])
  const x=total(first), y=total(second)
  let best=Infinity
  for(let i=0;i<x.length;i++)
    for(let j=0;j<y.length;j++)
      best=Math.min(best,x[i]+y[j]+lambda*overlap[i][j])
  return best
}
const results = []
for(const lambda of [0,1,3,5,10]){
  let failures=0,kept=0,worst=0
  for(let n=0;n<100;n++){
    const first=fees(),second=fees()
    const exact=reference(first,second,lambda)
    const naive=solve(first,second,lambda,0)
    const safe=solve(first,second,lambda,2*lambda)
    assert.equal(safe.best,exact)
    if(naive.best!==exact) failures++
    worst=Math.max(worst,naive.best-exact)
    kept+=safe.count
  }
  results.push({lambda,failures,worst,meanFirstRounds:kept/100})
}
console.log(JSON.stringify({seed:20261222,trialsPerSetting:100,results},null,2))

// Tightness: two repeated pairs vs an alternative costing exactly 2λ−1.
// The second round favors AB/CD and EF/GH (other choices cost 100 each).
for(let lambda=1;lambda<=10;lambda++) {
  const first=games.map(()=>100), second=games.map(()=>100)
  for(const row of ['0123','4567']) {
    const id=games.findIndex(g=>g.join('')===row)
    first[id]=second[id]=0
  }
  first[games.findIndex(g=>g.join('')==='0213')]=2*lambda-1
  const exact=reference(first,second,lambda)
  assert.equal(exact,4*lambda-1)
  assert.equal(solve(first,second,lambda,2*lambda-2).best,exact+1)
  assert.equal(solve(first,second,lambda,2*lambda).best,exact)
}
