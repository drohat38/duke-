import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--no-sandbox']})
try{
for(const width of [390,1280]){
const p=await browser.newPage({viewport:{width,height:844},offline:true})
await p.goto(pathToFileURL(process.cwd()+'/decisions.html').href)
let count=()=>p.locator('article').count()
assert.equal(await count(),107)
assert.equal(await p.locator('section').count(),9)
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await p.getByRole('button',{name:'Orientation'}).click()
assert.equal(await count(),15)
await p.getByLabel('Evidence',{exact:true}).selectOption('Firsthand')
await p.locator('input').fill('citizen')
assert.equal(await count(),3)
await p.locator('#when').selectOption('2026')
assert.equal(await count(),2)
assert.equal(await p.locator('article a').first().getAttribute('href'),await p.locator('article a').last().getAttribute('href'))
await p.locator('#clear').click()
await p.locator('input').fill('genetics')
assert.ok(await count()>=4)
await p.locator('input').fill('nonsensicalabcdef')
assert.equal(await count(),0)
await p.locator('#clear').click()
assert.ok(await p.evaluate(()=>Array.from(document.links).every(a=>a.protocol==='https:')))
console.log(width,await p.locator('output').innerText())
await p.close()
}
}finally{await browser.close()}
