import {useState} from 'react';
import updates from './data/updates.json';
import evidence from '../knowledge/students.json';
import themes from './data/themes.json';
import field from './data/field.json';
import {projects} from './projects';
import './field.css';

type Item=typeof evidence.groups[number]['items'][number];
const sources:Record<string,{url:string,year:number|string|null,kind:string,family:string}>=evidence.sources;
const groups=evidence.groups.map(g=>({...g,items:[...g.items]}));
updates.forEach(([topic,subject,account,body,year,kind,url],i)=>{
 const source='update'+i;
 sources[source]={year,kind:String(kind),url:String(url),family:String(url)};
 groups.find(g=>g.topic===topic)!.items.push({source,subject:String(subject),account:String(account),body:String(body),experienceYear:null,sentiment:'Mixed'});
});
const all=groups.flatMap(g=>g.items);
function Accounts({rows}:{rows:Item[]}){
 return <>{rows.map(i=>{const s=sources[i.source];return <div className="account" key={i.source+i.body}>
 <b>{i.subject}</b> · {i.account} · {s.year??'undated'}<p>{i.body}</p>
 <a href={s.url} target="_blank" rel="noreferrer">{s.kind} ↗</a>{i.experienceYear?' · Experience in '+i.experienceYear:''}</div>})}</>
}
const nights:Record<string,number>={Citizen:1,Lead:1,Waves:5,WILD:4};
function Matches(){
 const [away,A]=useState('All'),[picked,P]=useState<string[]>([]),[only,O]=useState(false);
 const list=projects.filter(([n])=>(!only||picked.includes(n))&&(away==='All'||away==='Overnight'&&nights[n]||away==='Stay local'&&!nights[n]||away==='Phone-free'&&nights[n]>1));
 return <div><h3>All 21 projects</h3><div className="switches">{['All','Stay local','Overnight','Phone-free'].map(t=><button key={t} aria-pressed={t===away} onClick={()=>{A(t);O(false)}}>{t}</button>)}</div>
 <p>Stay local means Duke lists no overnight. A day trip can still take you off campus. Mark up to three to read together.</p>
 <button className="action" disabled={!picked.length} onClick={()=>{A('All');O(!only)}}>{only?'See all projects':'Compare marked ('+picked.length+')'}</button>
 {picked.length>0&&<button onClick={()=>{P([]);O(false)}}>Clear</button>}
 {list.map(([name,,body])=>{
 const rows=groups[0].items.filter(i=>i.subject===name||i.subject==='Play and Discover'&&['Play','Discover'].includes(name)||i.subject.startsWith('Edge,')&&['Edge','Farm to Table','Research','Identity and Culture'].includes(name));
 const marked=picked.includes(name);
 return <div className="projectRow" key={name}><label><input type="checkbox" checked={marked} disabled={!marked&&picked.length>=3} onChange={()=>{P(marked?picked.filter(x=>x!==name):[...picked,name]);if(marked&&picked.length===1)O(false)}}/> {name}</label>
 {nights[name]?<span> · {nights[name]} night{nights[name]>1?'s away · phone-free':' away'}</span>:null}
 <p>{body}</p>
 {rows.length?<details open={only}><summary>{rows.length} {rows.length===1?'note':'notes'} · {rows.some(x=>x.account==='Firsthand')?'includes firsthand experience':'indirect evidence only'}</summary><Accounts rows={rows}/></details>:<em>No project-specific student report in this collection.</em>}</div>})}</div>
}
function Themes(){
 const [q,Q]=useState(''),[type,T]=useState('Both');
 const found=themes.filter(t=>(type==='Both'||t.kind===type)&&[t.name,...t.courses].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 return <div><h3>What else would I take?</h3>
 <p>2026–27 archive · 16 clusters and 16 Constellations. Course headings include writing options and provisional entries. A listing does not guarantee a seat or a particular pairing in 2027.</p>
 <input type="search" aria-label="Find a theme or course" placeholder="Try STA 198CNL, ethics or music" value={q} onChange={e=>Q(e.target.value)}/>
 <div className="switches">{['Both','FOCUS','Constellations'].map(k=><button key={k} aria-pressed={type===k} onClick={()=>T(k)}>{k}</button>)}</div>
 <p aria-live="polite">{found.length} themes · <button onClick={()=>{Q('');T('Both')}}>Reset</button></p>
 {found.map(t=><details key={t.url+q+type} open={found.length<=3}><summary><small>{t.kind}</small> {t.name}</summary><p>{t.question}</p><ul>{t.courses.map((c,i)=><li key={i}>{c}</li>)}</ul><a href={t.url} target="_blank" rel="noreferrer">Duke course descriptions ↗</a></details>)}</div>
}
function Margin({tent}:{tent:boolean}){
 const captions=tent?['Minutes from relief to class','Walk to class','Expected delay','Extra handoff time']:['Gap between classes','Walking at both ends','Bus wait and ride','Delay if you miss one'];
 const [v,V]=useState(tent?[10,8,5,2]:[30,12,14,10]);
 const base=v[0]-v[1]-v[2],left=base-v[3];
 return <div className="marginTest"><h3>{tent?'Test one handoff':'Test the commute'}</h3><p>Change these example minutes to match your route. These are hypothetical times.</p>
 {v.map((n,i)=><label key={i}>{captions[i]} <b>{n} min</b><input type="range" min="0" max={i===0?120:60} value={n} onChange={e=>V(v.map((x,j)=>i===j?Number(e.target.value):x))}/></label>)}
 <output aria-live="polite">{left<0?'Short by '+(-left)+' minutes':left===0?'No margin':left+' minutes spare'}</output><p>{left<=0?(tent?'Move relief earlier or find a second person already on West.':'Move a section or plan an earlier departure.'):'Keep this margin free until you have tried the route.'} {tent?'This tests your arrival, not the tent’s compliance.':'Without the extra delay you have '+base+' minutes of margin.'}</p></div>
}
export function Field({open,setOpen}:{open:string,setOpen:(v:string)=>void}){
 const row=field.find(x=>x[0]===open)||field[0], [id,topic,title,fact,trade,example,action,...refs]=row;
 const [q,Q]=useState(''),[first,F]=useState(false),[scope,S]=useState(false);
 const rows=(scope?all:groups.find(g=>g.topic===topic)!.items).filter(i=>(!first||i.account==='Firsthand')&&[i.subject,i.body,sources[i.source].year,i.account].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
 return <div className="field"><small>DUKE　 /　 CLASS OF 2031　 /　 18 DEC 2026</small><h2>First-year decisions</h2>
 <select className="chooseTopic" aria-label="Choose a decision" value={id} onChange={e=>{setOpen(e.target.value);Q('');S(false);F(false)}}>{field.map(([k,,name])=><option key={k} value={k}>{name}</option>)}</select>
 <div className="desk"><div className="topics">{field.map(([key,,label],i)=><button key={key} aria-pressed={id===key} onClick={()=>{setOpen(key);Q('');F(false);S(false);window.scrollTo(0,0)}}><b>{String(i+1).padStart(2,'0')}</b>{label}</button>)}</div>
 <div key={id} className="column"><h3>{title}</h3><p>{fact}</p><p>{trade}</p><p>{example}</p><blockquote>{action}</blockquote>
 <div className="fieldlinks">{refs.map((v,i)=>i%2?null:<a key={v} href={refs[i+1]} target="_blank" rel="noreferrer">{v} ↗</a>)}</div>
 <a href="#reports" onClick={e=>{e.preventDefault();document.getElementById('reports')?.scrollIntoView()}}>Read the student evidence ↓</a>
 {id==='orientation'?<Matches/>:id==='trinity'?<Themes/>:['tent','bus'].includes(id)?<Margin tent={id==='tent'}/>:null}
 <div id="reports"><h3>{scope?'All field notes':topic}</h3><p>Paraphrased accounts and reporting. Dates refer to publication. Replies in one thread share a source. The collection cannot tell us what percentage of students agree.</p>
 <input type="search" aria-label="Search field notes" placeholder="Search reports by subject, word or year" value={q} onChange={e=>Q(e.target.value)}/>
 <label><input type="checkbox" checked={scope} onChange={e=>S(e.target.checked)}/> All topics</label> <label><input type="checkbox" checked={first} onChange={e=>F(e.target.checked)}/> Firsthand only</label>
 <p aria-live="polite">{rows.length} notes from {new Set(rows.map(i=>sources[i.source].family)).size} source groups</p>
 <Accounts rows={rows}/></div></div></div></div>
}
