function validate(size, seats) {
  if (!Number.isInteger(size) || size < 0 || size > 24) throw new RangeError('size')
  if (!Array.isArray(seats) || seats.length !== 4) throw new RangeError('seats')
  const seen = new Set()
  for (const id of seats) {
    if (id === null) continue
    if (!Number.isInteger(id) || id < 0 || id >= size || seen.has(id))
      throw new RangeError('seat')
    seen.add(id)
  }
}

// Enumerate only one representative per unordered pair of teams.
// A fixed seat breaks the symmetry of its team and of the two sides.
export function* gamesFor(size, seats) {
  validate(size, seats)
  const fixed = new Set(seats.filter(x => x !== null))
  const game = seats.slice()
  function* fill(i) {
    if (i === 4) {
      yield game.slice()
      return
    }
    if (seats[i] !== null) {
      yield* fill(i+1)
      return
    }
    for (let id = 0; id < size; id++) {
      if (fixed.has(id) || game.includes(id)) continue
      if (i % 2 && seats[i-1] === null && id < game[i-1]) continue
      if (i === 2 && !fixed.size && id < game[0]) continue
      game[i] = id
      yield* fill(i+1)
      game[i] = null
    }
  }
  yield* fill(0)
}

export function solveRound({version, size, slots}, budget = 2000000) {
  if (version !== 1 || !Array.isArray(slots) || slots.length > 3) throw new RangeError('round')
  validate(size, [null,null,null,null])
  if (!Number.isSafeInteger(budget) || budget < 0) throw new RangeError('budget')
  const options = Array.from(slots, ({seats,costs}) => {
    if (!Array.isArray(costs)) throw new TypeError('costs')
    const rows = []
    let index = 0
    for (const game of gamesFor(size,seats)) {
      const cost = costs[index++]
      if (cost === null) continue
      if (!Number.isInteger(cost) || Math.abs(cost) > 1e8) throw new RangeError('cost')
      rows.push({game,cost,mask:game.reduce((mask,id)=>mask | (1 << id),0)})
    }
    if (costs.length !== index) throw new RangeError('table length')
    return rows.sort((a,b)=>a.cost-b.cost)
  })
  let checks = 0
  const empty = status => ({status,checks,games:[],cost:null})
  if (!slots.length) return empty('idle')
  if (options.some(rows=>!rows.length) || size < slots.length*4) return empty('infeasible')
  // Ignoring collisions between courts gives a lower bound even for negative fees.
  const suffix = Array(slots.length+1).fill(0)
  for (let i=slots.length-1; i>=0; i--) suffix[i] = suffix[i+1]+options[i][0].cost
  let best
  const path = []
  function visit(i, used, total) {
    if (i === options.length) {
      best = { games:path.slice(), cost:total }
      return true
    }
    for (const row of options[i]) {
      if (checks === budget) return false
      checks++
      if (best && total+row.cost+suffix[i+1] >= best.cost) break
      if (row.mask & used) continue
      path[i] = row.game
      if (!visit(i+1,used | row.mask,total+row.cost)) return false
    }
    return true
  }
  const complete = visit(0,0,0)
  if (!best) return empty(complete ? 'infeasible' : 'unknown')
  return {...best,checks,status:complete ? 'optimal' : 'feasible'}
}
