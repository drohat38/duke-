from pathlib import Path
import json,collections
d=json.load(open('students.json'))
rows=json.load(open('index.json'))
sources=d['sources']
assert len({s['url'] for s in sources.values()})==len(sources)
assert all(s['url'].startswith('https://') for s in sources.values())
assert len(set(r[1] for r in rows))==len(rows)
extra=[
['/first-year-housing/roommates/'],
['/academics/duke-players','/news/2025-dukengineer-tenting-engineers/'],
['/first-year-housing/east-campus-houses/','/living/housing/quadex/'],
['/plans-points/','/service/dukecard/'],
['/constellations','/clusters-courses','/embark'],
['/prehealth/prepare/course/','/flunch/'],
['/muser/','/students/student-faq/','/flunch/','/resources-work-study'],
['/part-time-student-employment/','/resources-work-study'],
['/duke-arts-create/','/academics/duke-players','/news/2025-dukengineer-tenting-engineers/']]
report=['# Duke • First-year decisions','17 December 2026 · Selected accounts, with official sources for cross-checking.','Each section opens with editorial advice. Dates refer to publication or discussion unless a separate experience year is shown. Anonymous posters are self-described. Several notes can come from the same thread. These are examples, not votes or a survey. Older schedules and offerings can change.']
counts=collections.Counter()
for g,paths in zip(d['groups'],extra,strict=True):
 g['links']=[]
 for path in [g['path']]+paths:
  r=next((x for x in rows if x[1].endswith(path)),None)
  if not r: print('missing',path);continue
  g['links'].append([r[0].split(' | ')[0],r[1]])
 assert g['links'] and g['links'][0][1].endswith(g['path'])
 report.extend(['## '+g['question'],g['advice'],' · '.join('[%s](%s)'%tuple(x) for x in g['links'])])
 for i in g['items']:
  s=sources[i['source']]
  counts[i['account']]+=1
  label=s['kind']+' · '+str(s['year'] or 'undated')
  if i['experienceYear']:label+=' · experience '+str(i['experienceYear'])
  report.append('**'+i['subject']+'**  \n'+i['body']+'  \n['+label+']('+s['url']+') · '+i['account']+' · '+i['sentiment'])
print(counts,len(sources),len(set(s['family'] for s in sources.values())),collections.Counter(s['kind'] for s in sources.values()))
Path('Decisions.md').write_text('\n\n'.join(report)+'\n')
Path('decisions.html').write_text(Path('decisions.template.html').read_text().replace('/*STUDENTS*/{}',json.dumps(d,ensure_ascii=False).replace('<','\\u003c')))
