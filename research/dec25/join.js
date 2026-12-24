// Each first/second game carries two 32-bit words of compatible third games.
export function pack(rows){
  const v=new Int32Array(500)
  rows.forEach((list,i)=>{
    if(list.length!==50)throw Error('50 sorted options per court required')
    list.forEach(({mask,cost},j)=>{
      if(j&&cost<list[j-1].cost)throw Error('order')
      v[50*i+j]=cost
      v[150+50*i+j]=mask
    })
  })
  const banned=new Int32Array(42)
  rows[2].forEach(({ids},i)=>{
    for(const id of ids)banned[2*id+(i>>>5)]|=1<<(i&31)
  })
  for(let i=0;i<100;i++){
    let lo=-1,hi=0x3ffff
    for(const id of rows[i>=50?1:0][i%50].ids){
      lo&=~banned[2*id]
      hi&=~banned[2*id+1]
    }
    v[300+i]=lo
    v[400+i]=hi
  }
  return v
}
export function join(v){
  let best=2147483647
  for(let a=0;a<50;a++)for(let b=50;b<100;b++){
    if(v[150+a]&v[150+b])continue
    const lo=v[300+a]&v[300+b],hi=v[400+a]&v[400+b]
    if(!(lo|hi))continue
    const k=lo?31-Math.clz32(lo&-lo):63-Math.clz32(hi&-hi)
    best=Math.min(best,v[a]+v[b]+v[100+k])
  }
  return best
}
export function scan(v){
  let best=2147483647
  for(let a=0;a<50;a++)for(let b=50;b<100;b++){
    if(v[150+a]&v[150+b])continue
    const used=v[150+a]|v[150+b]
    for(let c=100;c<150;c++){
      if(used&v[150+c])continue
      best=Math.min(best,v[a]+v[b]+v[c])
      break
    }
  }
  return best
}
