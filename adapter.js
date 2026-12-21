import {gamesFor} from './engine.js'

function unique(ids) {
  if (new Set(ids).size !== ids.length || ids.some(id=>typeof id !== 'string' || !id.trim()))
    throw new RangeError('invalid or duplicate id')
}

// Mapping callbacks select a single simultaneous round from host records.
export function compileRound({players, courts}, {player, court, score}) {
  const roster = Array.from(players, row=>player(row))
  const venues = Array.from(courts, row=>court(row))
  unique(roster.map(p=>p.id))
  unique(venues.map(c=>c.id))
  for (const p of roster)
    if (typeof p.ready !== 'boolean') throw new TypeError('ready')
  for (const c of venues)
    if (typeof c.open !== 'boolean') throw new TypeError('open')
  const active = roster.filter(p=>p.ready)
  const open = venues.filter(c=>c.open)
  if (active.length > 24 || open.length > 3) throw new RangeError('round size')
  const ids = active.map(p=>p.id)
  const reserved = new Set()
  const layouts = open.map(c=>{
    if (!Array.isArray(c.seats) || c.seats.length !== 4) throw new RangeError('seats')
    return Array.from(c.seats, id=>{
      if (id === null) return null
      const index = ids.indexOf(id)
      if (index < 0 || reserved.has(index)) throw new RangeError('unavailable or repeated reservation')
      reserved.add(index)
      return index
    })
  })
  const slots = layouts.map((seats,i)=>{
    const costs = []
    for (const game of gamesFor(ids.length,seats)) {
      const fee = score(open[i], game.map(index=>active[index]))
      if (fee !== null && (!Number.isInteger(fee) || Math.abs(fee)>1e8))
        throw new RangeError('score')
      costs.push(fee === 0 ? 0 : fee)
    }
    return {seats,costs}
  })
  const courtIds = open.map(c=>c.id)
  const input = {version:1,size:ids.length,slots}
  function restore(result) {
    if (result.games.length !== (result.cost === null ? 0 : slots.length))
      throw new RangeError('result length')
    return result.games.map((game,i)=>({
      courtId:courtIds[i],
      players:game.map(index=>{
        if (!Number.isInteger(index) || index<0 || index>=ids.length) throw new RangeError('index')
        return ids[index]
      })
    }))
  }
  return {input,restore}
}
