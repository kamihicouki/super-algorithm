// Observe column shapes only. Never collect example values.
export async function profileRows(rows, limit = 1000) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError('limit')
  const columns = new Map()
  let count = 0
  for await (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) throw new TypeError('row')
    for (const [name, value] of Object.entries(row)) {
      if (!columns.has(name)) {
        if (columns.size >= 256) throw new RangeError('columns')
        columns.set(name, { name, present: 0, nulls: 0, types: {} })
      }
      const column = columns.get(name)
      column.present++
      if (value === null) column.nulls++
      else {
        const type = Array.isArray(value) ? 'array' : typeof value
        column.types[type] = (column.types[type] ?? 0) + 1
      }
    }
    if (++count === limit) break
  }
  return { count, reachedLimit: count === limit, columns: Array.from(columns.values(),
    column => ({...column, missing: count - column.present})) }
}

// Compare observations with declared uses; do not infer policy from names.
export function checkFields(profile, fields) {
  const observed = new Map(profile.columns.map(c=>[c.name,c]))
  const declared = new Set()
  const issues = []
  for (const {name, type, role} of fields) {
    declared.add(name)
    const column = observed.get(name)
    if (!column) {
      issues.push({name,role,reason:'absent'})
      continue
    }
    if (column.missing) issues.push({name,role,reason:'missing'})
    if (column.nulls) issues.push({name,role,reason:'null'})
    if (Object.keys(column.types).some(t=>t!==type)) issues.push({name,role,reason:'type'})
  }
  const unused = [...observed.keys()].filter(key=>!declared.has(key))
  return {issues,unused}
}
