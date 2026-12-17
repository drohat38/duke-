import sqlite3,json,re,glob,collections,sys,math,hashlib
from pathlib import Path
from urllib.parse import urlsplit,unquote
def dump(f,d):Path(f).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
def host(u):return urlsplit(u).netloc
def query(q):
 db=sqlite3.connect('private/duke.db')
 for t,u,s in db.execute("select title,url,snippet(pages,2,'[',']','…',30) from pages where pages match ? order by bm25(pages,6,2,1,7) limit 8",(q,)):print(t,u,s,sep='\n')
if len(sys.argv)>1:query(' '.join(sys.argv[1:]));quit()
notes=json.load(open('notes.json'))
db=sqlite3.connect('private/duke.db')
db.executescript('drop table if exists pages;create virtual table pages using fts5(title,url,body,note);')
allrows=[json.load(open(f)) for f in sorted(glob.glob('private/cache/*.json'))]
excluded=[];fail={};unique={};incoming=collections.Counter();discovered=set()
for f in glob.glob('private/*.map'):discovered.update(Path(f).read_text().splitlines())
for a in sorted(allrows,key=lambda x:(x.get('canonical')!=x['url'],len(x['url']))):
 u=a['url']
 if 'error'in a:fail[u]=a['error'];continue
 if a['canonical'].startswith('https://careers.duke.edu/job/'):
  excluded.append(u);continue
 incoming.update(a['links']);discovered.update(a['links'])
 unique.setdefault(a['hash'],a)
freq=collections.Counter()
for a in unique.values():
 words=re.findall(r"[a-z]{4,20}",a['text'].lower())
 a['words']=collections.Counter(words);freq.update(set(words))
rows=[];counts=collections.Counter()
for h,a in unique.items():
 u=a['canonical'];domain=host(u);t=a['title']
 path=unquote(urlsplit(u).path).rstrip('/').split('/')[-1].replace('-',' ').replace('_',' ')
 if t in ('Duke Student Affairs','Student Affairs') or t.endswith('.pdf'):t=path.capitalize() or domain
 if u.endswith('/summer-engagement/'):t='Blue Book and summer engagement'
 if u.endswith('/experiential-orientation/first-year-students/'):t='First-year orientation projects'
 note=next((v for k,v in notes.items() if u.endswith(k)),'')
 db.execute('insert into pages values(?,?,?,?)',(t,u,a['text'],note))
 keys=sorted(a['words'],key=lambda w:(1+math.log(a['words'][w]))*math.log(len(unique)/freq[w]),reverse=True)
 tags=' '.join(w for w in keys[:32] if freq[w]>=3 and w not in u.lower()+t.lower())[:150].rsplit(' ',1)[0]
 rows.append([t,u,tags,note,a['checked'],h])
 counts[domain]+=1
db.commit()
rows.sort(key=lambda r:(not r[3],r[0].lower()))
seeds=set(Path('seeds.txt').read_text().split())
seen=set(a['url'] for a in allrows)
stats=dict(indexed=len(rows),hosts=len(counts),pdf=sum('.pdf' in r[1].lower() for r in rows),fetched=len(allrows)-len(fail),excludedStaffListings=len(excluded),duplicates=len(allrows)-len(fail)-len(rows)-len(excluded),failed=len(fail),discovered=len(discovered|seen),linkedHosts=len({host(x) for x in discovered if x.startswith('https://') and host(x).endswith('.duke.edu')}),unattemptedSeeds=sorted(seeds-seen),byHost=dict(counts.most_common()),errors=collections.Counter(fail.values()))
dump('coverage.json',stats);dump('index.json',rows);dump('private/errors.json',fail)
Path('private/frontier.txt').write_text('\n'.join(sorted(discovered-seen,key=lambda x:(-incoming[x],x))))
print(list(stats.items())[:8],sum(bool(r[3]) for r in rows),'notes')
if Path('template.html').exists():
 Path('search.html').write_text(Path('template.html').read_text().replace('/*DATA*/[]',Path('index.json').read_text().replace('<','\\u003c')))
