const { chromium } = require('playwright')
const assert = require('node:assert/strict')

async function check() {
  const { solve, costTable, signature } = await import('../index.js')
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  try {
    const page = await browser.newPage()
    const origin = 'http://localhost'
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === origin && ['/examples/browser.html','/index.js','/adapter.js','/engine.js','/parser.js','/examples/round.js'].includes(url.pathname))
        return route.fulfill({ path: '.' + url.pathname })
      return route.abort()
    })
    await page.goto(origin + '/examples/browser.html')
    const costs = costTable(10, (a,b,c,d) => Math.abs(a+b-c-d))
    const req = { players:10, courts:2, costs }
    assert.deepEqual(JSON.parse(await page.textContent('pre')), solve(req))
    const {example} = await import('../examples/round.js')
    await page.waitForFunction(()=>document.querySelector('#round').textContent.length > 0)
    assert.deepEqual(JSON.parse(await page.textContent('#round')),await example())
    for (const at of [9,10,11,12]) {
      const value = await page.evaluate(async t=>(await import('/examples/round.js')).example(t),at)
      assert.deepEqual(value,await example(at))
      console.log('round',at,value.status,value.cost,value.assignments.length)
    }
    const statuses = new Set()
    for (const budget of [0,2,solve(req).checks,2000000]) {
      const input = {...req,budget}
      const actual = await page.evaluate(async input => {
        const library = await import('/index.js')
        const result = library.solve(input)
        return { result, key: library.signature(result.games, [[0,1,2,3]]) }
      }, input)
      const result = solve(input)
      assert.deepEqual(actual, { result, key:signature(result.games, [[0,1,2,3]]) })
      statuses.add(result.status)
      console.log(browser.version(), budget, result.status, result.cost, actual.key)
    }
    assert.deepEqual(statuses,new Set(['unknown','feasible','optimal']))
  } finally {
    await browser.close()
  }
}
check().catch(error => {
  console.error(error)
  process.exitCode = 1
})
