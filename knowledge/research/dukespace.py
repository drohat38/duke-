"""Undergraduate honors theses in DukeSpace, used as documented evidence that a faculty
member advised undergraduate research, in which department, and on what.

Run from knowledge/: python research/dukespace.py
Uses DukeSpace's public DSpace 7 REST API (robots.txt disallows the /search UI, not the API).
Output: research/theses.json (title, year, department collection, advisors, subjects, abstract
excerpt, handle URL) and research/theses-report.json. Student names are not published.
"""
import json, time, urllib.request, collections, re
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE.parent / "private" / "dukespace"
CACHE.mkdir(parents=True, exist_ok=True)
SCOPE = "257cf9c9-4f35-4147-9f27-49978c1f108a"  # Undergraduate Honors Theses and Student papers
API = "https://dukespace.lib.duke.edu/server/api"

def get(url, name):
    f = CACHE / name
    if f.exists() and time.time() - f.stat().st_mtime < 14 * 86400:
        return json.loads(f.read_text())
    req = urllib.request.Request(url, headers={"User-Agent": "CampusGuideIndex/1.0", "Accept": "application/json"})
    data = json.loads(urllib.request.urlopen(req, timeout=60).read())
    f.write_text(json.dumps(data))
    time.sleep(1.5)
    return data

# The thesis set is a single collection; department lives in item metadata.
cols = [dict(uuid=SCOPE, name="Undergraduate Honors Theses and Student papers")]
items = []
for c in cols:
    page = 0
    while True:
        d = get(f"{API}/discover/search/objects?scope={c['uuid']}&dsoType=ITEM&size=100&sort=dc.date.accessioned,ASC&page={page}", f"{c['uuid']}-{page}.json")
        res = d["_embedded"]["searchResult"]
        for o in res["_embedded"]["objects"]:
            x = o["_embedded"]["indexableObject"]
            md = x.get("metadata", {})
            val = lambda k: [v["value"] for v in md.get(k, [])]
            date = (val("dc.date.issued") or val("dc.date.accessioned") or [""])[0]
            abstract = " ".join((val("dc.description.abstract") or [""])[0].split())
            items.append(dict(
                title=" ".join((val("dc.title") or [x.get("name", "")])[0].split()),
                year=int(date[:4]) if re.match(r"\d{4}", date) else None,
                collection=c["name"],
                advisors=[a for a in val("dc.contributor.advisor")],
                department=(val("dc.department") or val("duke.department") or [""])[0],
                subjects=val("dc.subject")[:8],
                type=(val("dc.type") or [""])[0],
                abstract=abstract[:600] + ("…" if len(abstract) > 600 else ""),
                url=(val("dc.identifier.uri") or [f"https://dukespace.lib.duke.edu/items/{x['uuid']}"])[0],
            ))
        if page + 1 >= res["page"]["totalPages"]:
            break
        page += 1

items = list({t["url"]: t for t in items}.values())
items.sort(key=lambda t: (-(t["year"] or 0), t["collection"], t["title"]))
advisors = collections.Counter(a for t in items for a in t["advisors"])
report = dict(
    source=f"{API} (community {SCOPE})", collections=len(cols), items=len(items),
    withAdvisor=sum(1 for t in items if t["advisors"]),
    byDepartment=dict(collections.Counter(t["department"] or "(none)" for t in items).most_common()),
    byYear=dict(sorted(collections.Counter(t["year"] for t in items if t["year"]).items())),
    distinctAdvisors=len(advisors),
    limits=["DukeSpace holds theses students chose to deposit; many departments and years are missing.",
            "An advisor here shows that a faculty member mentored a thesis, not that they take new students."],
)
(HERE / "theses.json").write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")))
(HERE / "theses-report.json").write_text(json.dumps(report, indent=1, ensure_ascii=False))
print({k: v for k, v in report.items() if k not in ("byDepartment", "byYear", "limits")})
print(list(report["byDepartment"].items())[:40])
print(report["byYear"])
