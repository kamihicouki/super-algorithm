import { costTable, solve } from '@kamihicouki/super-algorithm'
const costs = costTable(10, (a,b,c,d) => Math.abs(a+b-c-d))
console.log(solve({ players: 10, courts: 2, costs }))
