import { checkFields, profileRows, compileRound, solveRound } from '../index.js'

// Replace these two arrays with a local snapshot in the caller.
export async function example(at = 10) {
  const players = Array.from({length:10}, (_,i)=>({
    code:'p'+i, breakUntil:i===8 ? 12 : 0, level:i%5, waiting:i
  }))
  const courts = [
    {key:'north', state:'open', from:10, to:11, booked:['p0',null,null,null], min:0},
    {key:'south', state:'open', from:9, to:12, booked:[null,null,null,null], min:1},
    {key:'west', state:'closed', from:9, to:12, booked:[null,null,null,null], min:0}
  ]
  const profile = await profileRows(players)
  const fields = checkFields(profile, [
    {name:'code', type:'string', role:'identity'},
    {name:'breakUntil', type:'number', role:'availability'},
    {name:'level', type:'number', role:'eligibility and balance'},
    {name:'waiting', type:'number', role:'priority'}
  ])
  if (fields.issues.length) throw new TypeError('player schema')
  const {input,restore} = compileRound({players,courts}, {
    player: p=>({id:p.code, ready:p.breakUntil<=at, level:p.level, wait:p.waiting}),
    court: c=>({id:c.key, open:c.state==='open' && c.from<=at && at<c.to,
      seats:c.booked, min:c.min}),
    score(c,group) {
      if (group.some(p=>p.level<c.min)) return null
      const [a,b,d,e] = group
      return Math.abs(a.level+b.level-d.level-e.level)-group.reduce((n,p)=>n+p.wait,0)
    }
  })
  const result = solveRound(input)
  return {profile, status:result.status, cost:result.cost, assignments:restore(result)}
}
