"""Small public geometry extract. © OpenStreetMap contributors, ODbL 1.0.
https://www.openstreetmap.org/copyright • no user metadata or POI records.
Run from project root with a local OSM XML extract of the bounds below.
"""
import json,sys,xml.etree.ElementTree as ET
from pathlib import Path
bbox='-78.945,35.995,-78.933,36.004'
root=ET.parse(sys.argv[1]).getroot()
pts={n.get('id'):[round((float(n.get('lon'))+78.939)*90163,1),round((36-float(n.get('lat')))*110959,1)] for n in root.findall('node')}
out={'credit':'© OpenStreetMap contributors • https://www.openstreetmap.org/copyright • ODbL 1.0','bbox':bbox,'origin':[-78.939,36],'buildings':[],'paths':[]}
for w in root.findall('way'):
 d={t.get("k"):t.get("v") for t in w.findall("tag")}
 p=[pts[t.get('ref')]for t in w.findall('nd')]
 if d.get('access') in ('private','no') or not p:continue
 if 'building' in d and p[0]==p[-1] and len(p)>3:
  out['buildings'].append([d.get('name',''),int(d.get('building:levels','0')) if d.get('building:levels','').isdigit() else 0,p[:-1]])
 if d.get('highway') and len(p)>1:
  out['paths'].append([d['highway'],p])
assert all(any(b[0]==n for b in out['buildings']) for n in ('Duke Chapel','Cameron Indoor Stadium','Perkins Library'))
Path('src/data/west.json').write_text(json.dumps(out,separators=(',',':')))
print(len(out['buildings']),len(out['paths']))
