import { chromium } from "@playwright/test";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const url = new URL("../dist/index.html", import.meta.url).href;
const data = async (f) => JSON.parse(await readFile(new URL("../src/data/" + f, import.meta.url), "utf8"));
async function open(width = 1280) {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
  const p = await b.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  return { b, p, errors };
}
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
test("Plan history and a two-course prerequisite on a phone",async()=>{
 const {b,p,errors}=await open(390);
 try{
  await p.goto(url+"#Courses/0/BME%20306L");
  await p.getByLabel("Plan term").selectOption("F27");
  await p.getByRole("button",{name:"Add to plan"}).click();
  for(const [id,remaining] of [["244L",1],["260L",0]]){
   await p.goto(url+"#Courses/0/BME%20"+id);
   await p.getByLabel("I already have credit or placement").check();
   await p.goto(url+"#Courses/0/");
   await p.getByRole("tab",{name:/Four-year plan/}).click();
   const fall=p.getByRole("group",{name:"Fall 2027"});
   await fall.getByText("BME 306L",{exact:false}).first().waitFor();
   assert.equal(await fall.getByText(/BME 260L as prerequisites/).count(),remaining);
   await p.goBack();
   await p.locator('[role=tab][aria-selected=false]').filter({hasText:'Four-year plan'}).waitFor();
  }
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
for(const gl of [true,false])test("Map on phone with WebGL "+gl,async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:gl?['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']:['--disable-webgl']});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true});
  p.setDefaultTimeout(10000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'#Map/0/');
  await p.getByText(/Explore in 3D/).tap();
  if(gl){
   await p.getByText('Walk here',{exact:true}).tap();
   await p.getByRole('button',{name:'Cameron',exact:true}).tap();
   await p.getByText(/west of Card Gym/).waitFor();
   await p.getByText('View miniature',{exact:true}).tap();
   await p.getByRole('button',{name:'Zoom in',exact:true}).tap();
   assert.ok(await p.locator('.west canvas').evaluate(c=>c.width>100&&!!c.getContext('webgl2')));
  }else await p.getByText(/3D is unavailable/).waitFor();
  assert.ok(await wide(p));
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
});
test("Direct map download includes a readable map without scripts",async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-webgl']});
 try{
  for(const javaScriptEnabled of [false,true]){
   const p=await b.newPage({javaScriptEnabled,viewport:{width:360,height:800}});
   await p.goto(new URL('../dist/DukeMap.html',import.meta.url).href);
   const area=p.locator(javaScriptEnabled?'.west':'#reader');
   await area.getByRole('img',{name:/West Campus street map/}).waitFor({timeout:5000});
   if(javaScriptEnabled)await area.getByText(/3D is unavailable/).waitFor({timeout:5000});
   assert.ok(await wide(p));
  }
 }finally{await b.close()}
});
