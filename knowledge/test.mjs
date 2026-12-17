import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || undefined,args:['--no-sandbox']})
try{
for(const width of [390,1280]){
const p=await browser.newPage({viewport:{width,height:844}})
await p.goto(pathToFileURL(process.cwd()+'/search.html').href)
for(const name of ['FOCUS','Constellations','Guide notes','PDFs']){
const b=p.getByRole('button',{name,exact:true})
await b.click()
let n=await p.locator('article').count()
console.log(width,name,n)
if(['FOCUS','Constellations'].includes(name))assert.equal(n,16)
else assert.ok(n>=12)
await b.click()
}
for(const [term,url] of [['bass connections','student-faq'],['faculty lunch','flunch'],['duke players','duke-players'],['roommates','roommates'],['waves','orientation'],['k ville','ville'],['arts create','arts-create'],['c1 east west','east-west']]){
await p.locator('input').fill(term)
const result=await p.locator('article a').first().getAttribute('href',{timeout:1500})
console.log(term,result.slice(0,55))
assert.ok(result.includes(url))
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}
await p.close()
}
}finally{await browser.close()}
