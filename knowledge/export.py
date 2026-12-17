"""Compile public research outputs into compact data files for the app (src/data/).

Run from knowledge/: python export.py
Reads catalog/*.json, orgs/groups.json, research/theses.json, research/curated/*.json and faculty/faculty.json.
Guards against accidental shrinkage: refuses to write if a source drops by more than 10%
compared with the last exported counts, unless ALLOW_SHRINK=1.
"""
import json, os, re, collections
from pathlib import Path

K = Path(__file__).parent
OUT = K.parent / "src" / "data"
OUT.mkdir(exist_ok=True)
load = lambda p: json.loads((K / p).read_text())

courses = load("catalog/courses.json")
programs = load("catalog/programs.json")
report = load("catalog/report.json")
sections = load("catalog/sections.json") if (K / "catalog/sections.json").exists() else []
sec_report = load("catalog/sections-report.json") if (K / "catalog/sections-report.json").exists() else {}
groups = load("orgs/groups.json")
greport = load("orgs/report.json")
theses = load("research/theses.json")
treport = load("research/theses-report.json")

import sys
sys.path.insert(0, str(K / "catalog"))
from subjects import NAMES  # noqa: E402
official = sec_report.get("subjectNames", {})
subjects = {s: (NAMES.get(s, s) if not NAMES.get(s, "").endswith("?") else official.get(s, NAMES[s].rstrip("?")))
            for s in sorted({c["subject"] for c in courses})}

offered = ["Fall and/or Spring", "Fall Only", "Spring Only", "Occasionally", "Summer Only", "Fall, Spring and Summer", ""]
prog_index = {p["id"]: i for i, p in enumerate(programs)}

def units(c):
    u = c.get("units") or [1, 1]
    return u[0] if u[0] == u[1] else f"{u[0]}-{u[1]}"

def flags(c):
    f = ""
    f += "S" if c["seminar"] else ""
    f += "L" if c["lab"] else ""
    f += "P" if c["consent"] else ""
    f += {"FOCUS": "F", "Constellations": "C", "CC": "Y"}.get(c["firstYear"], "")
    f += "U" if c.get("grading") == "Satisfactory/Unsatisfactory" else ""
    f += "R" if c.get("prereqRecommended") else ""
    return f

crs = [[c["id"], c["title"], c["description"], offered.index(c.get("offered", "")) if c.get("offered", "") in offered else 6,
        units(c), " ".join(c["codes"]), " ".join(c["legacyCodes"]), c["prereqs"], c["coreqs"], c["exclusions"],
        c["crosslisted"], flags(c), c["page"], [prog_index[p] for p in c.get("programs", []) if p in prog_index]]
       for c in courses]
progs = [[p["id"], p["name"], p["kind"], p["degree"], p["department"], p["website"], p["summary"], p["requirements"],
          p["courses"], p["page"]] for p in programs]

terms = sorted({(s["term"], s["termName"]) for s in sections})
term_index = {t: i for i, (t, _) in enumerate(terms)}
by_course = collections.defaultdict(list)
for s in sections:
    m = s["meetings"][0] if s["meetings"] else {}
    days = " ".join(sorted({x["days"] for x in s["meetings"] if x["days"]}))
    by_course[s["course"]].append([term_index[s["term"]], s["section"], s["component"], days, m.get("start", ""), m.get("end", ""),
                                   s["cap"], s["enrolled"], s["waitlist"], "; ".join(s["instructors"]), s["mode"], s["topic"],
                                   s["constellation"], " ".join(s["curriculum"])])

# Theses: keep what helps a student judge mentoring evidence. No student names.
ths = [[t["title"], t["year"], t["department"], t["advisors"], t["subjects"][:6], t["abstract"][:420], t["url"]] for t in theses]

curated = {}
for f in sorted((K / "research" / "curated").glob("*.json")):
    curated[f.stem] = json.loads(f.read_text())

gtypes = sorted({g["type"] for g in groups})
grp = [[g["name"], gtypes.index(g["type"]), g["category"], g["mission"], g["benefits"], g["membership"], g["closed"], g["website"]]
       for g in groups]

# Faculty (Scholars@Duke): only the derived fields faculty/scholars.py keeps. Terms are
# compressed to "F26 S26"; theses are indexes into the thesis list above.
fac_f = K / "faculty" / "faculty.json"
fac_raw = json.loads(fac_f.read_text()) if fac_f.exists() else []
freport = load("faculty/faculty-report.json") if fac_f.exists() else {}
def term_code(t):
    season, year = t.rsplit(" ", 1)
    return {"Fall": "F", "Spring": "S", "Winter": "W"}.get(season, "U") + year[-2:]
fac = [[f["slug"], f["name"], f["title"], f["unit"], f.get("school", ""),
        [[c[0], " ".join(term_code(t) for t in c[1]), c[2], c[3]] for c in f["courses"]],
        f["mentoring"], f["theses"], f["areas"], f["available"], f["pages"], f["grants"]] for f in fac_raw]

counts = dict(courses=len(crs), programs=len(progs), sections=len(sections), groups=len(grp), theses=len(ths), faculty=len(fac))
prev_f = OUT / "counts.json"
if prev_f.exists() and not os.getenv("ALLOW_SHRINK"):
    prev = json.loads(prev_f.read_text())
    for k, v in counts.items():
        if prev.get(k) and v < 0.9 * prev[k]:
            raise SystemExit(f"Refusing to export: {k} fell from {prev[k]} to {v}. Set ALLOW_SHRINK=1 if intended.")

def dump(name, obj):
    (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")))

dump("catalog.json", dict(edition=report["edition"], pdf=report["source"], subjects=subjects, offered=offered,
                          courses=crs, programs=progs))
dump("sections.json", dict(terms=[n for _, n in terms], collected=sec_report.get("collected", ""), byCourse=by_course))
dump("groups.json", dict(types=gtypes, groups=grp, checked=greport["checked"], source=greport["source"]))
dump("research.json", dict(theses=ths, curated=curated))
dump("faculty.json", dict(faculty=fac, collected=freport.get("collected", ""),
                          credit="Scholars@Duke, Duke University, https://scholars.duke.edu/"))
coverage = dict(
    catalog={k: report[k] for k in ("edition", "pdfPages", "courseHeadersFound", "distinctCourses", "subjects",
                                     "withPrereqText", "withResolvedPrereqs", "crosslisted", "newCurriculumCoded", "programs")},
    sections={k: sec_report.get(k) for k in ("collected", "terms", "sections", "distinctCourses", "instructorsHidden")},
    groups={k: greport[k] for k in ("checked", "parsed", "declaredTypeCounts", "withMission", "closedToDirectJoin")},
    theses={k: treport[k] for k in ("items", "withAdvisor", "distinctAdvisors")},
    curated={k: len(v.get("items", [])) for k, v in curated.items()},
    faculty={k: v for k, v in freport.items() if k != "limits"},
)
dump("coverage.json", coverage)
prev_f.write_text(json.dumps(counts))
print(counts, {k: round((OUT / k).stat().st_size / 1e6, 2) for k in ("catalog.json", "sections.json", "groups.json", "research.json", "faculty.json")})
