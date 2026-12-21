function integer(value, min, max, label) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError(label)
}

// Enumerate each quartet once, in lexicographic order.
function* quartets(n, prefix = [], next = 0) {
  if (prefix.length === 4) {
    yield prefix
    return
  }
  for (let i = next; i <= n - 4 + prefix.length; i++)
    yield* quartets(n, [...prefix, i], i + 1)
}

export function costTable(players, score) {
  integer(players, 4, 24, 'players')
  const costs = []
  for (const [a,b,c,d] of quartets(players)) {
    for (const game of [[a,b,c,d], [a,c,b,d], [a,d,b,c]]) {
      const cost = score(...game)
      integer(cost, -1e8, 1e8, 'cost')
      costs.push(cost === 0 ? 0 : cost)
    }
  }
  return costs
}

export function solve({ players, courts, costs, budget = 2000000, tighten = true }) {
  integer(courts, 1, 3, 'courts')
  integer(players, courts * 4, 24, 'players')
  integer(budget, 0, Number.MAX_SAFE_INTEGER, 'budget')
  if (typeof tighten !== 'boolean') throw new TypeError('tighten')
  const length = players * (players-1) * (players-2) * (players-3) / 8
  if (!Array.isArray(costs) || costs.length !== length) throw new RangeError('costs')
  // Each match belongs to the bucket of its smallest participant.
  const buckets = Array.from({length: players}, () => [])
  let cursor = 0
  for (const ids of quartets(players)) {
    const [lead, ...others] = ids
    for (const mate of others) {
      const fee = costs[cursor++]
      integer(fee, -1e8, 1e8, 'cost')
      const game = [lead, mate, ...others.filter(id => id !== mate)]
      buckets[lead].push({ game, fee })
    }
  }
  for (const bucket of buckets) bucket.sort((a,b) => a.fee - b.fee)

  // Relax player conflicts. Distinct leads are still mandatory.
  // lower[i][r] is the cheapest choice of r buckets starting at i.
  const lower = Array.from({length: players + 1}, () =>
    [0, ...Array(courts).fill(Infinity)])
  for (let i = players - 4; i >= 0; i--) {
    for (let r = 1; r <= courts; r++) {
      lower[i][r] = Math.min(lower[i+1][r], buckets[i][0].fee + lower[i+1][r-1])
    }
  }
  const minimum = lower[0][1]
  const frames = [{ lead: 0, pos: 0, games: [], cost: 0, used: new Set() }]
  let checks = 0
  let answer
  while (frames.length) {
    const frame = frames.at(-1)
    const remaining = courts - frame.games.length
    const i = frame.lead
    if (players - i < remaining * 4) {
      frames.pop()
      continue
    }
    const row = buckets[i][frame.pos]
    if (!row || frame.used.has(i)) {
      frame.lead++
      frame.pos = 0
      continue
    }
    if (checks === budget) break
    checks++
    const cost = frame.cost + row.fee
    const tail = tighten ? lower[i+1][remaining-1] : minimum * (remaining-1)
    if (answer && cost + tail >= answer.cost) {
      // Subsequent rows in this bucket cannot improve this bound.
      frame.lead++
      frame.pos = 0
      continue
    }
    frame.pos++
    if (row.game.some(id => frame.used.has(id))) continue
    const games = frame.games.concat([row.game])
    if (remaining === 1) {
      answer = { games, cost }
    } else {
      const used = new Set(frame.used)
      for (const id of row.game) used.add(id)
      frames.push({ lead:i+1, pos:0, games, cost, used })
    }
  }
  if (!answer) return { status: 'unknown', cost: null, games: [], checks }
  return { ...answer, checks, status: frames.length ? 'feasible' : 'optimal' }
}

// Record attendance and the six pair relations per tracked quartet.
export function signature(games, groups) {
  if (!Array.isArray(games) || !Array.isArray(groups)) throw new TypeError('arrays')
  const seats = new Map()
  for (const game of games) {
    if (!Array.isArray(game) || game.length !== 4) throw new RangeError('game')
    for (const id of game) {
      integer(id, 0, 23, 'id')
      if (seats.has(id)) throw new RangeError('duplicate player')
      seats.set(id, seats.size)
    }
  }
  return groups.map(group => {
    if (!Array.isArray(group) || group.length !== 4 || new Set(group).size !== 4) throw new RangeError('group')
    let key = ''
    for (const id of group) {
      integer(id, 0, 23, 'id')
      key += Number(seats.has(id))
    }
    for (let i = 0; i < 3; i++) {
      for (let j = i + 1; j < 4; j++) {
        const x = seats.get(group[i]), y = seats.get(group[j])
        if (x === undefined || y === undefined || (x >> 2) !== (y >> 2)) key += '-'
        else key += (x >> 1) === (y >> 1) ? 'P' : 'O'
      }
    }
    return key
  }).join('/')
}

export { profileRows, checkFields } from './parser.js'
export { compileRound } from './adapter.js'
export { gamesFor, solveRound } from './engine.js'
