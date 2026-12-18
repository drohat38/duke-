"""Offline, disposable evidence index. Run python knowledge/engine.py build or search 'query'."""
import argparse, hashlib, json, re, sqlite3
from pathlib import Path
here=Path(__file__).resolve().parent
db=here/'private'/'evidence.sqlite'
def load(name):
    return json.loads((here/name).read_text(encoding='utf8'))
def build(c):
    c.executescript("""
    CREATE VIRTUAL TABLE docs USING fts5(id UNINDEXED,kind UNINDEXED,title,body,url UNINDEXED,as_of UNINDEXED,context UNINDEXED);
    CREATE TABLE links(a,b,relation,PRIMARY KEY(a,b,relation));
    CREATE INDEX inbound ON links(b);
    """)
    ids=set()
    def add(kind,key,title,body,url,date,context=''):
        uid=kind+'/'+str(key)
        if uid in ids: raise ValueError(uid)
        ids.add(uid)
        c.execute('INSERT INTO docs VALUES(?,?,?,?,?,?,?)',(uid,kind,title,body,url,str(date),context))
        return uid
    def link(a,b,relation):
        if b in ids: c.execute('INSERT OR IGNORE INTO links VALUES(?,?,?)',(a,b,relation))
    def digest(s):return hashlib.sha256(s.encode()).hexdigest()[:20]
    def data(n):return load('../src/data/'+n+'.json')
    cat=data('catalog')
    def bulletin(row,page):return cat['pdf']+'#page='+str(row[page])
    for r in cat['courses']:
        add('course',r[0],r[0]+' '+r[1],r[2],bulletin(r,12),cat['edition'],'Bulletin listing. Verify term availability.')
    for r in cat['courses']:
        for k,rel in [(7,'mentions prerequisite'),(8,'mentions corequisite'),(10,'cross-listed')]:
            for code in r[k]:link('course/'+r[0],'course/'+code,rel)
    for r in cat['programs']:
        uid=add('program',r[0],r[1],r[6]+' '+' '.join(x[1] for x in r[7]),bulletin(r,9),cat['edition'])
        for code in r[8]:link(uid,'course/'+code,'mentions')
    sec=data('sections')
    missing=0
    for code,rows in sec['byCourse'].items():
        if 'course/'+code not in ids:missing+=len(rows)
        for i,row in enumerate(rows):
            term=sec['terms'][row[0]]
            uid=add('section',code+'/'+str(i),code+' '+term,json.dumps(row,ensure_ascii=False),'https://dukehub.duke.edu/',sec['collected'],'Schedule snapshot. Recheck in DukeHub.')
            link(uid,'course/'+code,'section of')
    g=data('groups')
    for r in g['groups']:
        add('group',digest(r[0]+r[7]),r[0],' '.join([g['types'][r[1]],*r[2:6]]),r[7] or g['source'],g['checked'],'Directory listing. Verify eligibility and recruitment.')
    research=data('research')
    thesis=[]
    for r in research['theses']:
        thesis.append(add('thesis',digest(r[6]),r[0],r[2]+' '+' '.join(r[3])+' '+r[5],r[6],r[1]))
    f=data('faculty')
    for r in f['faculty']:
        uid=add('profile',r[0],r[1],r[2]+' '+r[3]+' '+r[4],'https://scholars.duke.edu/person/'+r[0],f['collected'],'Title at collection. No inference of open positions.')
        for code,terms,*_ in r[5]:link(uid,'course/'+code,'listed '+terms)
        for i in r[7]:link(uid,thesis[i],'possible advisor match')
    for topic,d in research['curated'].items():
        for item in d['items']:
            for i,fact in enumerate(item['facts']):
                add('claim',topic+'/'+item['id']+'/'+str(i),item['title'],fact['claim'],fact['url'],d['checked'],fact['status']+' / '+fact['applies'])
    for title,url,words,note,date,_ in load('index.json'):
        add('source',digest(url),title,note+' '+words,url,date,'Discovery record. Check source for current details.')
    students=load('students.json')
    for group in students['groups']:
        for item in group['items']:
            source=students['sources'][item['source']]
            add('account',digest(source['url']+item['body']),item['subject']+' · '+group['topic'],item['body'],source['url'],source['year'],item['account']+' / anecdotal / family '+source['family'])
    for topic,subject,account,body,year,kind,url in data('updates'):
        add('account',digest(url+body),subject+' · '+topic,body,url,year or 'undated',account+' / '+kind+' / family '+digest(url))
    for t in data('themes'):
        uid=add('theme',digest(t['url']),t['kind']+' · '+t['name'],t['question']+' '+ ' | '.join(t['courses']),t['url'],'2026–27','Historical options. Commentary is editorial.')
        link(uid,'source/'+digest(t['url']),'listed by')
        for course in t['courses']:
            for subject,num in re.findall(r'([A-Z]{2,}) +([0-9]{2,3} *[A-Z]+)',course):
                if subject!='WRITING':link(uid,'course/'+subject+' '+num.replace(' ',''),'historical code match')
    for key,topic,title,*parts in data('field'):
        uid=add('decision',key,title,' '.join(parts[:4]),parts[5],'2026-12-18','Editorial guidance. References: '+' '.join(parts[4:]))
        for url in parts[5::2]:link(uid,'source/'+digest(url),'reference')
        for (target,) in c.execute("SELECT id FROM docs WHERE kind='account' AND title LIKE ?",('% · '+topic,)):
            link(uid,target,'same topic')
        if key=='trinity':
            for t in data('themes'):link(uid,'theme/'+digest(t['url']),'previous cycle')
    print(dict(c.execute('SELECT kind,count(*) FROM docs GROUP BY kind')))
    print(len(ids),'documents,',c.execute('SELECT count(*) FROM links').fetchone()[0],'links,',missing,'sections without catalog match')
def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('action',choices=['build','search','get'])
    p.add_argument('query',nargs='?',default='')
    p.add_argument('--kind')
    p.add_argument('--limit',type=int,default=5)
    a=p.parse_args()
    if a.action=='build':
        db.parent.mkdir(exist_ok=True)
        tmp=db.with_suffix('.tmp')
        tmp.unlink(missing_ok=True)
        c=sqlite3.connect(tmp)
        with c:build(c)
        c.close()
        tmp.replace(db)
        return
    c=sqlite3.connect(db.as_uri()+'?mode=ro',uri=True)
    c.row_factory=sqlite3.Row
    if a.action=='get':
        rows=c.execute('SELECT * FROM docs WHERE id=?',(a.query,))
    else:
        words=re.findall(r'\w+',a.query)
        if not words:p.error('Enter search terms')
        rows=c.execute('SELECT * FROM docs WHERE docs MATCH ? AND (? IS NULL OR kind=?) ORDER BY bm25(docs,0,0,6,1),id LIMIT ?',(' AND '.join('"'+w+'"' for w in words),a.kind,a.kind,max(1,min(50,a.limit))))
    result=[]
    for row in rows:
        edges=c.execute('SELECT * FROM links WHERE a=? OR b=? ORDER BY relation,a,b',(row['id'],row['id']))
        result.append(dict(row,links=[dict(e) for e in edges]))
    print(json.dumps(result,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
