// Synthetic allowed games, three labelled courts. Pair order is fixed per quartet.
export const kinds=['random','hub','triangle','cluster11','impossible','late']
export function data(kind,trial) {
  let seed=20261225+trial+1000*kinds.indexOf(kind)
  function random(n) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed*n/4294967296)
  }
  return Array.from({length:3},(_,court)=>{
    const rows=[],seen=new Set()
    while(rows.length<50) {
      const set=new Set()
      while(set.size<4) set.add(random(21))
      const ids=[...set].sort((a,b)=>a-b)
      const mask=ids.reduce((m,x)=>m|1<<x,0)
      if(seen.has(mask)) continue
      const cheap=rows.length<45
      if(kind==='hub' && (set.has(0)!==cheap || set.has(1)||set.has(2))) continue
      if(kind==='triangle' && ids.filter(i=>i<3).length!==(cheap?2:0)) continue
      if(kind==='cluster11' && (ids[3]<11)!==cheap) continue
      if(kind==='impossible' && !set.has(0)) continue
      if(kind==='late' && set.has(0)!==(rows.length<49)) continue
      seen.add(mask)
      const cost=kind==='random'?random(201)-100:cheap?-100:0
      rows.push({ids,mask,cost})
    }
    return rows.sort((a,b)=>a.cost-b.cost)
  })
}
export const cases=()=>kinds.flatMap(kind=>Array.from({length:40},(_,trial)=>({kind,trial,rows:data(kind,trial)})))
// Reference uses only explicit IDs, independent of masks and search order.
export function oracle([a,b,c]){
  let best=Infinity
  for(const x of a) for(const y of b){
    if(y.ids.some(id=>x.ids.includes(id)))continue
    for(const z of c){
      if(z.ids.some(id=>x.ids.includes(id)||y.ids.includes(id)))continue
      best=Math.min(best,x.cost+y.cost+z.cost)
    }
  }
  return best
}
