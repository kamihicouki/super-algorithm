import test from 'node:test'
import assert from 'node:assert/strict'
import { checkFields, profileRows, compileRound, gamesFor, solveRound } from '../index.js'
import { example } from '../examples/round.js'

const blank = [null,null,null,null]
const roster = n=>Array.from({length:n},(_,i)=>({id:'p'+i,ready:true,index:i}))
const venue = (id,seats=blank)=>({id,open:true,seats})
function prepare(players,courts,score=()=>0) {
  return compileRound({players,courts},{player:p=>p,court:c=>c,score})
}

test('bounded stream profile separates missing, null, mixed types and values',async()=>{
  async function* source() {
    yield {name:'private-value',rating:3, note:null}
    yield {rating:'3',note:[]}
    throw Error('read past limit')
  }
  const p = await profileRows(source(),2)
  assert.equal(p.reachedLimit,true)
  assert.equal(p.columns[0].missing,1)
  assert.deepEqual(p.columns[1].types,{number:1,string:1})
  assert.equal(p.columns[2].nulls,1)
  assert.ok(!JSON.stringify(p).includes('private-value'))
  const report = checkFields(p, [
    {name:'rating',role:'score',type:'number'},
    {name:'note',role:'history',type:'array'},
    {name:'id',role:'identity',type:'string'}
  ])
  assert.deepEqual(report.issues.map(x=>x.reason),['type','null','absent'])
  assert.deepEqual(report.unused,['name'])
  await assert.rejects(profileRows([null]))
  await assert.rejects(profileRows([],0))
  await assert.rejects(profileRows([Object.fromEntries(Array.from({length:257},(_,i)=>[i,i]))]))
})

test('snapshot filters breaks, closed courts, time boundaries and court rules',async()=>{
  const r = await example()
  assert.equal(r.status,'optimal')
  assert.deepEqual(r.assignments.map(a=>a.courtId),['north','south'])
  assert.equal(r.assignments[0].players[0],'p0')
  assert.ok(!r.assignments[1].players.includes('p5'))
  const ids = r.assignments.flatMap(a=>a.players)
  assert.equal(new Set(ids).size,8)
  assert.ok(!ids.includes('p8'))
  assert.deepEqual((await example(11)).assignments.map(a=>a.courtId),['south'])
  assert.equal((await example(12)).status,'idle')
})

test('all 16 fixed-seat patterns vs independent ordered permutations',()=>{
  const ids = [0,1,2,3,4,5]
  const key = g=>[g.slice(0,2).sort().join(','),g.slice(2).sort().join(',')].sort().join('/')
  for(let mask=0;mask<16;mask++) {
    const seats=blank.map((_,i)=>mask & (1<<i) ? 5-i : null)
    const expected=new Set()
    for(const a of ids) for(const b of ids) for(const c of ids) for(const d of ids) {
      const g=[a,b,c,d]
      if(new Set(g).size===4 && seats.every((x,i)=>x===null || x===g[i])) expected.add(key(g))
    }
    const games=[...gamesFor(6,seats)]
    assert.equal(games.length,expected.size)
    assert.deepEqual(new Set(games.map(key)),expected)
    for(const g of games) assert.ok(seats.every((x,i)=>x===null || x===g[i]))
  }
})

test('two distinct courts vs exhaustive disjoint partitions, 32 synthetic cases',()=>{
  const players=roster(8)
  const pairings = ([a,b,c,d])=>[[a,b,c,d],[a,c,b,d],[a,d,b,c]]
  for(let seed=0;seed<32;seed++) {
    const fee=(court,[a,b,c,d])=>{
      if (court==='B' && (a+b+c+d+seed)%5===0) return null
      return (court==='A'?1:-1)*((a*b+c*d+seed*(a+b+c+d))%17)-7
    }
    let min=Infinity
    for(let mask=0;mask<256;mask++) {
      const left=[],right=[]
      for(let j=0;j<8;j++) (mask & (1<<j) ? left : right).push(j)
      if(left.length!==4) continue
      for(const a of pairings(left)) for(const b of pairings(right)) {
        const other=fee('B',b)
        if(other!==null) min=Math.min(min,fee('A',a)+other)
      }
    }
    const plan=prepare(players,[venue('A'),venue('B')],(c,g)=>fee(c.id,g.map(p=>p.index)))
    const json=JSON.stringify(plan.input)
    assert.ok(!json.includes('p0'))
    const result=solveRound(JSON.parse(json))
    assert.equal(result.status,'optimal')
    assert.equal(result.cost,min)
    assert.equal(new Set(result.games.flat()).size,8)
    assert.equal(fee('A',result.games[0])+fee('B',result.games[1]),min)
    assert.deepEqual(result,solveRound(plan.input))
  }
})

test('no solution, interrupted, provisional and completely fixed',()=>{
  const p=roster(8)
  const two=[venue('A'),venue('B')]
  const conflict=prepare(p,two,(_,g)=>g.includes(p[0])?0:null)
  assert.equal(solveRound(conflict.input).status,'infeasible')
  assert.equal(solveRound(conflict.input,0).status,'unknown')
  assert.equal(solveRound(prepare(p,two,()=>null).input).status,'infeasible')
  assert.equal(solveRound(prepare(roster(3),[venue('a')]).input).status,'infeasible')
  const input=prepare(p,[venue('a')]).input
  assert.equal(solveRound(input,1).status,'feasible')
  const full=prepare(p,[venue('fixed',['p3','p0','p1','p2'])])
  assert.deepEqual(solveRound(full.input).games,[[3,0,1,2]])
})

test('three courts, 24 players, negative lower bound and reserved seats',()=>{
  const plan=prepare(roster(24),[0,1,2].map(i=>venue(String(i),
    ['p'+(4*i),'p'+(4*i+1),'p'+(4*i+2),null])),()=>-1e8)
  const r=solveRound(plan.input)
  assert.equal(r.cost,-3e8)
  assert.equal(new Set(r.games.flat()).size,12)
})

test('invalid mapping, conflicting reservations and malformed engine tables',()=>{
  const p=roster(4), one=venue('a',['p0',null,null,null])
  assert.throws(()=>prepare([...p,p[0]],[one]))
  assert.throws(()=>prepare(p,[one,one]))
  assert.throws(()=>prepare(p,[one,venue('b',one.seats)]))
  assert.throws(()=>prepare(p,[one],()=>NaN))
  assert.throws(()=>prepare(roster(25),[]))
  assert.throws(()=>prepare(p,['a','b','c','d'].map(x=>venue(x))))
  const input=prepare(p,[one]).input
  assert.throws(()=>solveRound(input,-1))
  assert.throws(()=>solveRound({...input,version:2}))
  input.slots[0].costs.pop()
  assert.throws(()=>solveRound(input))
  p[0].ready=false
  assert.throws(()=>prepare(p,[one]))
})
