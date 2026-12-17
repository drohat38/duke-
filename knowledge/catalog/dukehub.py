"""Collect actual term offerings from DukeHub's public class search (no login).

Run from knowledge/: python catalog/dukehub.py [term ...]
Default terms: whatever DukeHub currently lists for DUKEU (e.g. 2026 Fall, 2027 Spring).
Only undergraduate (UGRD) sections for subjects that appear in the bulletin are requested.
Requests are sequential with a pause; raw JSON is cached in private/dukehub/.
Output: catalog/sections.json and catalog/sections-report.json.

A section here is a published schedule record at collection time. Seats and wait lists
change by the hour during registration; treat them as a dated snapshot.
"""
import json, sys, time, urllib.request, urllib.parse, http.cookiejar, collections, re
from pathlib import Path
from datetime import datetime, timezone

HERE = Path(__file__).parent
CACHE = HERE.parent / "private" / "dukehub"
CACHE.mkdir(parents=True, exist_ok=True)
BASE = "https://dukehub.duke.edu/psc/CSPRD01/EMPLOYEE/SA/s/WEBLIB_HCX_CM.H_CLASS_SEARCH.FieldFormula."
jar = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
opener.addheaders = [("User-Agent", "CampusGuideIndex/1.0"), ("Accept", "application/json")]

def get(path, name, maxage=3 * 86400):
    f = CACHE / name
    if f.exists() and time.time() - f.stat().st_mtime < maxage:
        return json.loads(f.read_text())
    for attempt in range(3):
        try:
            data = opener.open(BASE + path, timeout=90).read()
            obj = json.loads(data)
            f.write_text(json.dumps(obj))
            time.sleep(1.2)
            return obj
        except Exception as e:  # network hiccup: back off and retry
            print("retry", name, e, flush=True)
            time.sleep(5 * (attempt + 1))
    raise RuntimeError(name)

opts = get("IScript_ClassSearchOptions?institution=DUKEU", "options.json")
terms = {t["strm"]: t["descr"] for t in opts["terms"] if "DUKEU" in t["institutions"]}
wanted = sys.argv[1:] or [s for s, d in terms.items() if re.search(r"(Fall|Spring) Term", d)][:2]
bulletin = {c["subject"] for c in json.load(open(HERE / "courses.json"))}
subjects = [s["subject"] for s in opts["subjects"] if s["subject"] in bulletin]
names = {s["subject"]: s["descr"].split(" - ", 1)[-1] for s in opts["subjects"]}

def hhmm(t):
    return t[:5].replace(".", ":") if t else ""

sections = []
for strm in wanted:
    for subj in subjects:
        page = 1
        while True:
            d = get(f"IScript_ClassSearch?institution=DUKEU&term={strm}&subject={urllib.parse.quote(subj)}&acad_career=UGRD&page={page}",
                    f"{strm}-{subj}-{page}.json")
            for c in d.get("classes", []):
                attrs = dict(x.split("-", 1) for x in (c.get("crse_attr_value") or "").split(",") if "-" in x)
                sections.append(dict(
                    term=strm, termName=terms.get(strm, strm), course=c["subject"] + " " + c["catalog_nbr"].strip(),
                    section=c["class_section"], component=c["component"], classNbr=c["class_nbr"],
                    title=c["descr"], topic=c.get("topic", ""), units=c.get("units", ""),
                    mode=c.get("instruction_mode_descr", ""), session=c.get("session_descr", ""),
                    status=c.get("enrl_stat_descr", ""), cap=c.get("class_capacity"), enrolled=c.get("enrollment_total"),
                    waitCap=c.get("wait_cap"), waitlist=c.get("wait_tot"),
                    instructors=[i.get("name", "") for i in c.get("instructors", []) if i.get("name") and i.get("name") != "***"],
                    meetings=[dict(days=m.get("days", ""), start=hhmm(m.get("start_time", "")), end=hhmm(m.get("end_time", "")),
                                   building=m.get("facility_descr") if m.get("facility_descr") != "***" else "")
                              for m in c.get("meetings", [])],
                    curriculum=[v for k, v in attrs.items() if k in ("TRIN",)],
                    constellation=attrs.get("CN", ""), combined=c.get("combined_section") == "Y",
                    start=c.get("start_dt", ""), end=c.get("end_dt", ""),
                ))
            if page >= d.get("pageCount", 1):
                break
            page += 1
        print(strm, subj, len(sections), flush=True)

catalog = {c["id"] for c in json.load(open(HERE / "courses.json"))}
in_catalog = sum(1 for s in sections if s["course"] in catalog)
report = dict(
    source=BASE + "IScript_ClassSearch", collected=datetime.now(timezone.utc).date().isoformat(),
    terms={t: terms.get(t, t) for t in wanted}, subjectsQueried=len(subjects), sections=len(sections),
    byTerm=dict(collections.Counter(s["termName"] for s in sections)),
    distinctCourses={terms.get(t, t): len({s["course"] for s in sections if s["term"] == t}) for t in wanted},
    sectionsMatchingBulletinIds=in_catalog,
    instructorsHidden=sum(1 for s in sections if not s["instructors"]),
    subjectNames=names,
    limits=["Seat counts are a snapshot on the collection date.",
            "Instructors and rooms are hidden ('***') in the public search for every section collected; they are left blank.",
            "Future terms appear in DukeHub only when the registrar publishes them (fall schedules usually in spring)."],
)
(HERE / "sections.json").write_text(json.dumps(sections, ensure_ascii=False, separators=(",", ":")))
(HERE / "sections-report.json").write_text(json.dumps(report, indent=1, ensure_ascii=False))
print({k: v for k, v in report.items() if k not in ("subjectNames", "limits")})
