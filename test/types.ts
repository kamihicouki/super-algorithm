import { solve, costTable, signature, type Request } from '@kamihicouki/super-algorithm'
const request: Request = { players: 4, courts: 1, costs: costTable(4, () => 0) }
const result = solve(request)
if (result.status !== 'unknown') result.cost.toFixed()
else {
  // @ts-expect-error no solution yet
  result.cost.toFixed()
}
signature(result.games, [[0,1,2,3]])
// @ts-expect-error unsupported court count
solve({...request, courts: 4})

import type { Game, Score, Result } from '@kamihicouki/super-algorithm'
type Engine = (input: Request) => Result
const library: Engine = solve
function choose(useLibrary: boolean, builtIn: Engine): Engine {
  return useLibrary ? library : builtIn
}
const score: Score = (a,b,c,d) => a+b-c-d
const game: Game = [0,1,2,3]
score(...game)
choose(true, library)(request)

import { profileRows, compileRound, solveRound, gamesFor } from '@kamihicouki/super-algorithm'
const raw = [{code:'x', rating:4}]
profileRows(raw)
const plan = compileRound({players:raw, courts:[{key:'a'}]}, {
  player:p=>({id:p.code, ready:true, rating:p.rating}),
  court:c=>({id:c.key, open:true, seats:[null,null,null,null] as const, min:2}),
  score:(c,[a])=>a.rating<c.min ? null : 0
})
const solved = solveRound(plan.input)
plan.restore(solved)
if (solved.cost !== null) solved.cost.toFixed()
gamesFor(5,[null,1,null,null])
// @ts-expect-error four seats required
gamesFor(4,[null])
import {checkFields} from '@kamihicouki/super-algorithm'
profileRows(raw).then(profile=>checkFields(profile,[{name:'code',type:'string',role:'identity'}]))
