// Experimental, one round. Each court supplies allowed games, ordered by preference.
// Lower rank wins. Two games using the same four people block identical future choices.
export function selectRound(size, groups, budget = 100000) {
  if (!Number.isInteger(size) || size < 4 || size > 24 ||
      !Array.isArray(groups) || groups.length < 1 || groups.length > 3 ||
      !Number.isSafeInteger(budget) || budget < 0) throw new RangeError('round')
  const options = Array.from(groups, games => {
    if (!Array.isArray(games)) throw new TypeError('games')
    const unique = new Map()
    for (const [rank, game] of games.entries()) {
      if (!Array.isArray(game) || game.length !== 4) throw new RangeError('game')
      let mask = 0
      for (const id of game) {
        if (!Number.isInteger(id) || id < 0 || id >= size || (mask & (1 << id)))
          throw new RangeError('player')
        mask |= 1 << id
      }
      if (!unique.has(mask)) unique.set(mask, {mask, rank, game})
    }
    return [...unique.values()]
  })
  let checks = 0, cost = Infinity, games = []
  const path = []
  function visit(court, used, sum) {
    if (court === options.length) {
      cost = sum
      games = path.slice()
      return true
    }
    for (const row of options[court]) {
      if (sum + row.rank >= cost) break
      if (checks === budget) return false
      checks++
      if (used & row.mask) continue
      path[court] = row.game
      if (!visit(court + 1, used | row.mask, sum + row.rank)) return false
    }
    return true
  }
  const complete = visit(0, 0, 0)
  const status = games.length ? (complete ? 'optimal' : 'feasible') : (complete ? 'infeasible' : 'unknown')
  return {status, checks, cost: games.length ? cost : null, games}
}
