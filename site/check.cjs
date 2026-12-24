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
  await page.waitForSelector('#games .court',{timeout:4000})
  assert.ok(await page.locator('.record').count()>=6)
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
  await page.goto('http://localhost/super-algorithm/#research')
  if(process.env.SHOT) await page.screenshot({path:'/tmp/list'+width+'.png'})
  const links = await page.locator('.record').evaluateAll(nodes=>nodes.map(node=>node.href))
  for(const url of links){
    await page.goto(url)
    assert.ok(await page.locator('.formula').textContent())
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,url)
    if(url.endsWith('/10.html')){
      await page.click('#split')
      assert.match(await page.textContent('#score'),/成立/)
      await page.click('#split')
      assert.match(await page.textContent('#score'),/重複/)
    }
    if(url.endsWith('/06.html')){
      await page.locator('#penalty').press('Home')
      assert.match(await page.textContent('#verdict'),/AB・CD/)
      await page.locator('#penalty').press('ArrowRight')
      await page.locator('#penalty').press('ArrowRight')
      assert.match(await page.textContent('#verdict'),/同点/)
      await page.locator('#penalty').press('End')
      assert.match(await page.textContent('#verdict'),/AC・BD/)
      if(process.env.SHOT) await page.screenshot({path:'/tmp/paper'+width+'.png'})
    }
    await page.click('header nav a')
    await page.waitForSelector('#research')
  }
  assert.deepEqual(errors,[])
  console.log(width,'passed')
  await page.close()
 }
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
