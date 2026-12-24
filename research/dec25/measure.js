import {cases,oracle} from './fixture.js'
import {pack,scan,join} from './join.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const inputs=cases()
for(const item of inputs){
  item.v=pack(item.rows)
  item.expected=Math.min(2147483647,oracle(item.rows))
  assert.equal(scan(item.v),item.expected)
  assert.equal(join(item.v),item.expected)
}
const start=performance.now()
const {instance}=await WebAssembly.instantiate(readFileSync(process.argv[2]))
const wasm=instance.exports, buffer=new Int32Array(wasm.memory.buffer)
const cold=performance.now()-start
// Target the signed bit, word boundary and final significant bit.
for(const k of [0,31,32,49]){
  const row=(ids,cost)=>({ids,cost,mask:ids.reduce((m,x)=>m|1<<x,0)})
  const copies=ids=>Array.from({length:50},()=>row(ids,0))
  const v=pack([copies([0,1,2,3]),copies([4,5,6,7]),
    Array.from({length:50},(_,i)=>row(i===k?[8,9,10,11]:[0,1,2,3],i))])
  buffer.set(v)
  for(const cost of [scan(v),join(v),wasm.join()])assert.equal(cost,k)
}
const functions=[
  item=>scan(item.v),item=>join(item.v),
  item=>{buffer.set(item.v);return wasm.join()},
  item=>join(pack(item.rows)),
  item=>{buffer.set(pack(item.rows));return wasm.join()}
]
const times=functions.map(()=>[])
let checksum=0
for(let r=-8;r<40;r++)for(let j=0;j<functions.length;j++){
  const index=(j+r+10)%functions.length
  const run=functions[index]
  const t=performance.now()
  let sum=0
  for(const item of inputs)sum+=run(item)
  const duration=(performance.now()-t)*1000/inputs.length
  checksum+=sum
  if(r>=0)times[index].push(duration)
  if(r===-8)for(const item of inputs)assert.equal(run(item),item.expected)
}
const stats=times.map(list=>{
  list.sort((a,b)=>a-b)
  return [list[19],list[37]].map(t=>Number(t.toFixed(3)))
})
console.log(JSON.stringify({node:process.version,arch:process.arch,cold,checksum,unit:'microseconds per case, batch averages',stats},null,2))
