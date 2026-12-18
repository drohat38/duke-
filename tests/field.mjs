import {chromium} from '@playwright/test';
import test from 'node:test';
import assert from 'node:assert/strict';
for(const width of [390,820,1180])test('Decisions, evidence and schedule margin at '+width,async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM});
 try{
 const p=await b.newPage({viewport:{width,height:900},hasTouch:true,offline:true});
 p.setDefaultTimeout(7000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(new URL('../dist/index.html#Decisions/0/orientation',import.meta.url).href);
 const f=p.locator('.field');
 await f.getByText('All 21 projects').waitFor();
 const choose=async(id,i)=>{if(width<=780)await f.getByLabel('Choose a decision').selectOption(id);else await f.locator('.topics button').nth(i).tap()};
 const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await fit();
 assert.equal(await f.locator('.projectRow').count(),21);
 await f.getByText('Phone-free',{exact:true}).tap();
 assert.equal(await f.locator('.projectRow').count(),2);
 await f.getByRole('checkbox',{name:'Waves',exact:true}).check();
 await f.getByText(/Compare marked/).tap();
 assert.equal(await f.locator('.projectRow').count(),1);
 await choose('trinity',1);
 await f.getByLabel('Find a theme or course').fill('STA 198CNL');
 assert.equal(await f.locator('details').count(),2);
 await fit();
 await f.getByLabel('All topics').check();
 assert.equal(await f.locator('.account').count(),113);
 await f.getByLabel('Firsthand only').check();
 await f.getByLabel('Search field notes').fill('Scheduling the tent');
 assert.equal(await f.locator('.account').count(),1);
 await choose('tent',2);
 await f.getByText('Short by 5 minutes').waitFor();
 await f.locator('input[type=range]').first().press('End');
 await f.getByText('105 minutes spare').waitFor();
 await fit();
 await p.goBack();await f.getByLabel('Find a theme or course').waitFor();
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
