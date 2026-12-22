import test from 'node:test'
import assert from 'node:assert/strict'
import {selectRound} from '../research/sparse.js'
const a=[0,1,2,3], b=[4,5,6,7]
test('compression preserves original ranks and never reuses a player',()=>{
  const result=selectRound(8,[[a,[0,2,1,3],b],[a]])
  assert.deepEqual(result.games,[b,a])
  assert.equal(result.cost,2)
  assert.equal(result.status,'optimal')
})
test('budget and impossible cases are distinct',()=>{
  assert.equal(selectRound(8,[[a],[b]],0).status,'unknown')
  assert.equal(selectRound(8,[[a],[a]]).status,'infeasible')
  assert.throws(()=>selectRound(8,[[[0,0,1,2]]]))
  assert.throws(()=>selectRound(8,[[[0,1,2,8]]]))
})
