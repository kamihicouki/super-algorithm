export type Game = [number, number, number, number]
export type Score = (...game: Game) => number
export interface Request {
  players: number
  courts: 1 | 2 | 3
  costs: readonly number[]
  budget?: number
  tighten?: boolean
}
export type Result = { checks: number } & (
  | { status: 'optimal' | 'feasible', cost: number, games: Game[] }
  | { status: 'unknown', cost: null, games: [] }
)
export function costTable(players: number, score: Score): number[]
export function solve(request: Request): Result
export function signature(games: readonly Readonly<Game>[], groups: readonly Readonly<Game>[]): string

export interface Column {
  name: string
  present: number
  missing: number
  nulls: number
  types: Partial<Record<string,number>>
}
export function profileRows(rows: Iterable<object> | AsyncIterable<object>, limit?: number):
  Promise<{ count: number, reachedLimit: boolean, columns: Column[] }>
export type Seats<T> = readonly [T | null, T | null, T | null, T | null]
export interface RoundInput {
  version: 1
  size: number
  slots: readonly { seats: Seats<number>, costs: readonly (number | null)[] }[]
}
export type RoundResult = Result | {
  status: 'idle' | 'infeasible', checks: number, games: [], cost: null
}
export function gamesFor(size: number, seats: Seats<number>): Generator<Game>
export function solveRound(input: RoundInput, budget?: number): RoundResult
export interface PlayerState { id: string, ready: boolean }
export interface CourtState { id: string, open: boolean, seats: Seats<string> }
export function compileRound<P,C,A extends PlayerState,B extends CourtState>(
  data: { players: readonly P[], courts: readonly C[] },
  rules: {
    player: (row:P) => A
    court: (row:C) => B
    score: (court:B, game:readonly [A,A,A,A]) => number | null
  }
): {
  input: RoundInput
  restore(result: RoundResult): { courtId:string, players:[string,string,string,string] }[]
}
export interface FieldUse {
  name: string
  type: 'string' | 'number' | 'boolean' | 'array' | 'object'
  role: string
}
export function checkFields(profile: {columns: readonly Column[]}, fields: readonly FieldUse[]): {
  issues: { name:string, role:string, reason:'absent'|'missing'|'null'|'type' }[]
  unused: string[]
}
