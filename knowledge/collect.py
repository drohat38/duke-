import os,re,time,json,hashlib,subprocess,requests,sys
from concurrent.futures import ThreadPoolExecutor
from bs4 import BeautifulSoup
from urllib.parse import urljoin,urlsplit
from urllib.robotparser import RobotFileParser
from pathlib import Path
from datetime import datetime,timezone
from collections import defaultdict
cache=Path('private/cache')
cache.mkdir(parents=True,exist_ok=True)
def valid(u):
 try:
  p=urlsplit(u)
  return p.scheme=='https' and re.fullmatch(r'[a-z0-9.-]+\.duke\.edu',p.netloc) and not p.query and not re.search(r'@|[?{}]|/(?:wp-admin|login|user|node|tag|feed|people|directory|events/20|profiles?|search)(?:/|$)|\.(?!pdf$)\w+$',p.path,re.I)
 except ValueError:return False
def key(u):return hashlib.sha256(u.encode()).hexdigest()[:20]
def crawl(group):
 host,initial=group
 base='https://'+host
 session=requests.Session()
 agent='CampusGuideIndex'
 session.headers['User-Agent']=agent+'/1.0'
 last=0
 delay=.65
 def get(u):
  nonlocal last
  for i in range(5):
   time.sleep(max(0,last+delay-time.monotonic()))
   last=time.monotonic()
   r=session.get(u,timeout=(25,45),allow_redirects=False,stream=True)
   if r.is_redirect:
    u=urljoin(u,r.headers['Location'])
    if urlsplit(u).netloc!=host or not valid(u) or (rules and not rules.can_fetch(agent,u)):raise ValueError('redirect')
    continue
   if r.status_code!=200:raise ValueError(str(r.status_code))
   data=bytearray()
   for chunk in r.iter_content(65536):
    data.extend(chunk)
    if len(data)>8000000:raise ValueError('size')
   return u,bytes(data)
  raise ValueError('loop')
 rules=None
 try:
  raw=get(base+'/robots.txt')[1].decode(errors='ignore')
  rules=RobotFileParser()
  rules.parse(raw.splitlines())
  delay=max(delay,rules.crawl_delay(agent) or 0)
 except Exception as e:
  if str(e) not in ('404','410'):
   print(host,'robots',str(e)[:180],flush=True);return
 q=list(dict.fromkeys(initial+[base+'/']))
 done=set()
 limit=int(sys.argv[1]) if len(sys.argv)>1 else 12
 if host in ['students.duke.edu','focus.duke.edu','trinity.duke.edu']:limit=max(limit*3,len(initial))
 def add(links):
  for u in links:
   if u.startswith(base+'/') and valid(u) and u not in q:q.append(u)
 if os.getenv('DIRECT'):limit=len(initial)
 for i in range(limit):
  if i==1 and not os.getenv('DIRECT'):
   try:
    sm=(rules.site_maps() if rules else None) or [base+'/sitemap.xml']
    if sm[0].startswith(base+'/') and (not rules or rules.can_fetch(agent,sm[0])):
     xml=get(sm[0])[1].decode(errors='ignore')
     found=re.findall(r'<loc>\s*([^<]+?)\s*</loc>',xml)[:5000]
     (cache.parent/(host+'.map')).write_text('\n'.join(found))
     add(found)
     for child in [x for x in found if re.search(r'/(page|post)-sitemap[0-9]*[.]xml$',x)][:2]:
      if child.startswith(base+'/') and (not rules or rules.can_fetch(agent,child)):
       sub=get(child)[1].decode(errors='ignore')
       rows=re.findall(r'<loc>\s*([^<]+?)\s*</loc>',sub)[:5000]
       (cache.parent/(host+key(child)+'.map')).write_text('\n'.join(rows))
       add(rows)
   except Exception as e:print(host,'sitemap',str(e)[:30],flush=True)
  todo=[u for u in q if u not in done]
  if not todo:break
  def priority(u):
   if u in initial:return -100
   return -10*bool(re.search(r'first-year|undergrad|student|orientation|housing|dining|research|opportunit|audition|tradition|handbook|2027|clubs|financial-aid|shuttle|course|constellation|cluster|embark|volunteer|advising|internship|scholarship|blue-book|\.pdf',u)) + u.count('/')+int(bool(re.search('/news|/20[01]|/blog',u)))*15
  u=min(todo,key=priority);done.add(u)
  f=cache/(key(u)+'.json')
  if f.exists() and time.time()-f.stat().st_mtime<86400*int(os.getenv('DAYS','7')):
   old=json.loads(f.read_text())
   if 'text' in old:add(old['links']);continue
  rec=dict(url=u,checked=datetime.now(timezone.utc).isoformat()[:10])
  try:
   if rules and not rules.can_fetch(agent,u):raise ValueError('disallowed')
   dest,data=get(u)
   links=[]
   if data.startswith(b'%PDF'):
    body=subprocess.run(['pdftotext','-','-'],input=data,capture_output=True,timeout=12).stdout.decode(errors='ignore')
    title=dest.split('/')[-1]
   else:
    soup=BeautifulSoup(data,'lxml')
    for a in soup.select('a[href]'):
     v=urljoin(dest,a['href']).split('#')[0]
     if valid(v):links.append(v)
    links=list(dict.fromkeys(links))
    add(links)
    title=(soup.title or soup.h1 or soup).get_text(' ',strip=True)[:150]
    main=soup.select_one('main,[role=main],article,#content') or soup
    for t in main.select('script,style,footer,nav,form,iframe,svg,noscript'):t.decompose()
    body=main.get_text(' ',strip=True)
   body=' '.join(body.split())
   if len(body)<180 or re.search('access denied|page not found|just a moment|404 error|shibboleth',title,re.I):raise ValueError('short/error')
   rec.update(title=' '.join(title.split()),canonical=dest,text=body,links=links,hash=key(body))
  except Exception as e:rec['error']=str(e)[:100]
  tmp=f.with_suffix('.tmp')
  tmp.write_text(json.dumps(rec))
  tmp.replace(f)
  if rec.get('error')=='429':break
 print(host,len(done),len(q),flush=True)
groups=defaultdict(list)
for u in Path(os.getenv('SEEDS','seeds.txt')).read_text().split():
 if valid(u):groups[urlsplit(u).netloc].append(u)
with ThreadPoolExecutor(20) as pool:list(pool.map(crawl,groups.items()))
