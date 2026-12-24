import {Worker,isMainThread,parentPort} from 'node:worker_threads'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {cases,oracle} from './fixture.js'
import {pack,join} from './join.js'
if(!isMainThread) {
  parentPort.on('message',({revision,input})=>{
    parentPort.postMessage({revision,result:join(input)})
  })
} else {
  const inputs=cases().map(({rows})=>({input:pack(rows),expected:Math.min(2147483647,oracle(rows))}))
  const started=performance.now()
  const worker=new Worker(new URL(import.meta.url))
  try {
    const request=async revision=>{
      const {input,expected}=inputs[revision%inputs.length]
      const t=performance.now()
      worker.postMessage({revision,input})
      const [reply]=await once(worker,'message')
      const elapsed=performance.now()-t
      assert.deepEqual(reply,{revision,result:expected})
      return elapsed
    }
    await request(0)
    const first=performance.now()-started
    for(let i=0;i<100;i++) await request(i)
    const times=[]
    for(let i=0;i<960;i++)times.push(await request(i))
    times.sort((a,b)=>a-b)
    // A burst of ten revisions arrives before the next message event.
    let accepted=0,stale=0
    for(let burst=0;burst<24;burst++){
      const current=burst*10+9
      await new Promise(resolve=>{
        let count=0
        function receive({revision,result}){
          assert.equal(result,inputs[revision].expected)
          if(revision===current)accepted++
          else stale++
          if(++count===10){worker.off('message',receive);resolve()}
        }
        worker.on('message',receive)
        for(let revision=current-9;revision<=current;revision++)
          worker.postMessage({revision,input:inputs[revision].input})
      })
    }
    assert.equal(accepted,24)
    assert.equal(stale,216)
    console.log(JSON.stringify({firstMs:first,medianMs:times[479],p95Ms:times[911],bytes:inputs[0].input.byteLength,accepted,stale},null,2))
  }finally{await worker.terminate()}
}
