const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 try {
 for(const width of [1440,390,320]){
  const page=await browser.newPage({viewport:{width,height:950}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.origin!=='http://localhost'||!url.pathname.startsWith('/super-algorithm/'))return route.abort()
    const file=url.pathname.slice('/super-algorithm/'.length)||'index.html'
    return route.fulfill({path:path.join(__dirname,'..',file)})
  })
  await page.goto('http://localhost/super-algorithm/')
  await page.waitForSelector('#results tr',{timeout:4000})
  assert.equal(await page.locator('#results tr').count(),5)
  if(process.env.SHOT)await page.screenshot({path:'/tmp/sa'+width+'.png'})
  for(const n of [12,21,4,8,16]){
    await page.selectOption('#players',String(n))
    const c=Math.min(3,Math.floor(n/4))
    await page.selectOption('#courts',String(c))
    await page.selectOption('#mode',n===21?'pair':'turn')
    for(let i=0;i<4;i++){
      await page.click('#next')
      const people=await page.locator('.lines b').allTextContents()
      assert.equal(new Set(people).size,4*c)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    }
    assert.equal(await page.textContent('#round'),'ROUND 05')
    await page.click('#reset')
    assert.equal(await page.textContent('#round'),'ROUND 01')
  }
  assert.deepEqual(errors,[])
  console.log(width,'passed')
  await page.close()
 }
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
