import {cases,kinds,oracle} from './fixture.js'
import assert from 'node:assert/strict'
function count(m){let n=0;while(m){m&=m-1;n++}return n}
// Relax identity within each block, keeping only its seat capacity.
function relax(rows,blocks){
  const groups=rows.map(list=>{
    const cells=new Map()
    for(const row of list){
      const usage=blocks.map(b=>count(row.mask&b))
      const key=usage.join(',')
      if(!cells.has(key))cells.set(key,{...row,usage})
    }
    return [...cells.values()]
  })
  const capacity=blocks.map(count)
  let value=Infinity,conflict=0
  function visit(i,used,cost,collision){
    if(i===3){value=cost;conflict=collision;return}
    for(const row of groups[i]){
      if(row.usage.some((n,k)=>n>capacity[k])) continue
      if(i===2&&cost+row.cost>=value) break
      row.usage.forEach((n,k)=>capacity[k]-=n)
      visit(i+1,used|row.mask,cost+row.cost,collision|(used&row.mask))
      row.usage.forEach((n,k)=>capacity[k]+=n)
    }
  }
  visit(0,0,0,0)
  return {value,conflict}
}
const report=[]
for(const kind of kinds){
  let tight=0,proved=0,maxSteps=0,impossible=0,example
  for(const item of cases().filter(t=>t.kind===kind)){
    const {rows}=item,exact=oracle(rows)
    if(exact===Infinity)impossible++
    const all=(1<<21)-1,focus=kind==='cluster11'?2047:7
    let blocks=[focus,all^focus],previous=-Infinity
    for(let step=0;step<=21;step++){
      const {value,conflict}=relax(rows,blocks)
      assert.ok(previous<=value&&value<=exact)
      if(!step){if(value===exact)tight++;example??=[String(value),String(exact)]}
      if(!conflict){assert.equal(value,exact);proved++;maxSteps=Math.max(maxSteps,step);break}
      previous=value
      const bit=conflict&-conflict
      blocks=blocks.map(b=>b&~bit).filter(Boolean).concat(bit)
    }
  }
  assert.equal(proved,40)
  report.push({kind,tight,proved,maxSteps,impossible,example})
}
console.log(JSON.stringify(report,null,2))
