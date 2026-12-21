import test from 'node:test'
import assert from 'node:assert/strict'
import { costTable, solve, signature } from '../index.js'

// Start with pairs, then combine teams and courts in increasing captain order.
function enumerate(n, k) {
  const matches = []
  const teams = []
  for (let id = 1; id < n; id++)
    for (let smaller = 0; smaller < id; smaller++) teams.push([smaller,id])
  for (const home of teams) {
    for (const away of teams) {
      if (home[0] >= away[0] || away.includes(home[1])) continue
      matches.push([...home, ...away])
    }
  }
  const schedules = []
  function build(ids, available) {
    if (ids.length === k) return schedules.push(ids)
    for (const i of available) {
      const game = matches[i]
      const rest = ids.length+1 === k ? [] : available.filter(j =>
        matches[j][0]>game[0] && matches[j].every(id => !game.includes(id)))
      build([...ids,i], rest)
    }
  }
  build([],matches.map((_,i)=>i))
  return { matches, schedules }
}

const groups = [[0,1,2,3],[4,5,6,7],[8,9,10,11]]
for (const [players,courts,trials,count,expected] of [
  [8,1,30,210,[]], [10,2,40,14175,[81]],
  [12,2,20,155925,[86,5913,59805]], [12,3,10,155925,[39]]
]) test(players+' players / '+courts+' courts', () => {
  const { matches, schedules } = enumerate(players,courts)
  assert.equal(schedules.length,count)
  const seen = new Set()
  costTable(players,(...game)=>seen.add(String(game)).size)
  assert.deepEqual(seen,new Set(matches.map(String)))
  for (let seed=1; seed<=trials; seed++) {
    const score = (a,b,c,d) => ((a+3)*(d+seed)+b*17+c*seed)%53-25-(a===0?seed:0)
    const values = matches.map(g=>score(...g))
    let min = Infinity
    for (const ids of schedules) min = Math.min(min,ids.reduce((v,i)=>v+values[i],0))
    const byGame = new Map(matches.map((game,i)=>[String(game),values[i]]))
    const costs = costTable(players,score)
    for (const tighten of [true,false]) {
      const r = solve({players,courts,costs,tighten})
      assert.equal(r.status,'optimal')
      assert.equal(r.cost,min)
      assert.equal(r.games.length,courts)
      const unused = new Set(Array.from({length:players},(_,i)=>i))
      let reconstructed = 0
      for (const game of r.games) {
        assert.ok(byGame.has(String(game)))
        for (const player of game) assert.ok(unused.delete(player))
        reconstructed += byGame.get(String(game))
      }
      assert.equal(reconstructed,min)
    }
  }
  expected.forEach((size,index)=>{
    const representatives = new Map()
    let full = Infinity
    schedules.forEach((ids,i)=>{
      const key = signature(ids.map(j=>matches[j]),groups.slice(0,index+1))
      const base = (i*137)%1000
      const delta = key.split('P').length*7-key.split('O').length*11
      full = Math.min(full,base+delta)
      if (!representatives.has(key) || representatives.get(key).base>base)
        representatives.set(key,{base,delta})
    })
    assert.equal(representatives.size,size)
    let reduced = Infinity
    for (const {base,delta} of representatives.values()) reduced = Math.min(reduced,base+delta)
    assert.equal(reduced,full)
  })
})

test('budget, ties, negative costs, bounds',()=>{
  const req = {players:4,courts:1,costs:[-1e8,-1e8,1e8]}
  assert.deepEqual(solve({...req,budget:0}),{status:'unknown',cost:null,games:[],checks:0})
  assert.deepEqual(solve(req).games,[[0,1,2,3]])
  const large = {players:24,courts:3,costs:costTable(24,()=>-1e8)}
  assert.equal(solve(large).cost,-3e8)
  assert.equal(solve({...large,budget:1}).status,'unknown')
  assert.equal(solve({players:5,courts:1,costs:Array(15).fill(0),budget:1}).status,'feasible')
  for (const patch of [{players:25},{courts:0},{courts:2},{budget:-1},{budget:1.2},
    {budget:Infinity},{costs:[]},{costs:[0,NaN,0]},{costs:[1e8+1,0,0]},{costs:[0,0,.2]}])
    assert.throws(()=>solve({...req,...patch}),RangeError)
  assert.equal(signature([[0,1,2,3]],[[0,1,2,4]]),'1110PO-O--')
  assert.throws(()=>signature([[0,0,1,2]],groups))
})

test('table order, deterministic ties, immutability and JSON round trip', () => {
  const calls = []
  const costs = costTable(4, (...ids) => {
    calls.push(ids)
    return -0
  })
  assert.deepEqual(calls, [[0,1,2,3], [0,2,1,3], [0,3,1,2]])
  assert.deepEqual(costs, [0,0,0])
  const input = Object.freeze({ players: 8, courts: 2,
    costs: Object.freeze(costTable(8, () => 1e8)) })
  const expected = solve(input)
  assert.deepEqual(expected.games, [[0,1,2,3],[4,5,6,7]])
  assert.equal(expected.cost, 2e8)
  assert.deepEqual(solve(JSON.parse(JSON.stringify(input))), expected)
  assert.deepEqual(JSON.parse(JSON.stringify(expected)), expected)
})

test('all budgets up to completion preserve feasibility and incumbent cost', () => {
  const players = 9
  const costs = costTable(players, (a,b,c,d) => (a*7+b*9+c+d*11)%13-6)
  const request = {players, courts:2, costs}
  const end = solve(request)
  assert.equal(end.status, 'optimal')
  let previous = Infinity
  for (let budget=0; budget<end.checks; budget++) {
    const result = solve({...request,budget})
    assert.equal(result.checks,budget)
    if (result.status === 'unknown') {
      assert.equal(previous,Infinity)
      assert.equal(result.cost,null)
      continue
    }
    assert.equal(result.status,'feasible')
    assert.equal(new Set(result.games.flat()).size,8)
    assert.ok(result.cost <= previous && result.cost >= end.cost)
    previous=result.cost
  }
  assert.deepEqual(solve({...request,budget:end.checks}),end)
})

test('invalid inputs and signature invariance', () => {
  const req = {players:4,courts:1,costs:[0,1,2]}
  for (const patch of [{players:4.5},{courts:4},{budget:2**53},{costs:[-100000001,0,0]},
    {costs:[0,,2]},{costs:[0,Infinity,2]},{tighten:1}])
    assert.throws(()=>solve({...req,...patch}))
  assert.throws(()=>costTable(4,()=>NaN),RangeError)
  for (const group of [[0,0,2,3],[0,1,2,24],[0,1,2], '0123'])
    assert.throws(()=>signature([], [group]))
  const watch = [[0,2,4,7],[0,1,2,3]]
  assert.equal(signature([[0,1,2,3],[4,5,6,7]],watch),
    signature([[7,6,5,4],[2,3,1,0]],watch))
})

test('late optimum and skipped players at the upper boundary', () => {
  const target = [[12,13,14,15],[16,17,18,19],[20,21,22,23]]
  const preferred = new Set(target.map(String))
  const costs = costTable(24,(...game)=>preferred.has(String(game)) ? -100 : 10)
  for (const tighten of [true,false]) {
    const result = solve({players:24,courts:3,costs,tighten})
    assert.equal(result.status,'optimal')
    assert.equal(result.cost,-300)
    assert.deepEqual(result.games,target)
  }
})
