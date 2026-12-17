"""Parse cached Scholars@Duke pages into faculty records joined to courses and theses.

Run from knowledge/ after faculty/scholars_fetch.py:
    python faculty/scholars.py          # parse teaching pages; write api-todo.json and outputs
    python faculty/scholars_fetch.py api
    python faculty/scholars.py          # again, now including API fields

What is kept (faculty/faculty.json, public): name, profile link, title, primary unit,
undergraduate courses taught with terms, whether they supervise undergraduate research or
independent study, whether their mentoring summary mentions undergraduates (a yes/no, never the
text or mentee names), honors theses they advised (name match, labelled), and from the API only short
self-described fields: research areas, mentoring availability, school, lab or personal web pages,
and the number of active grants on which they are principal investigator (a count, not the list).

What is NOT kept: email, phone, address, photos, biographies, publication and grant lists,
mentee names. Raw pages stay in private/scholars/. This keeps the export to the facts a student
needs to find a person and stays within the Scholars@Duke terms (no bulk redistribution).
Credit: Scholars@Duke, Duke University, https://scholars.duke.edu/
"""
import json, re, html, collections, urllib.parse
from pathlib import Path
from datetime import date
from bs4 import BeautifulSoup

HERE = Path(__file__).parent
ROOT = HERE.parent
CACHE = ROOT / "private" / "scholars"
import sys
sys.path.insert(0, str(HERE))
from scholars_fetch import profiles, slugfile  # noqa: E402

catalog = {c["id"]: c for c in json.loads((ROOT / "catalog" / "courses.json").read_text())}
SUBJECTS = {c.split(" ")[0] for c in catalog}
BY_DIGITS = collections.defaultdict(list)
for _c in catalog:
    _m = re.match(r"(\S+) (\d+)", _c)
    if _m and "-" not in _c:
        BY_DIGITS[(_m.group(1), _m.group(2))].append(_c)
theses = json.loads((ROOT / "research" / "theses.json").read_text())
theses = theses if isinstance(theses, list) else theses["theses"]

# Kind of undergraduate course, from its title: 1 = one-on-one research or thesis supervision,
# 2 = a faculty-led research team (Bass Connections and similar), 0 = a regular course.
RESEARCH = re.compile(r"(?i)independent study|independent research|independent (scholarship|project)|individual project|"
                      r"research (in|tutorial|practicum|experience|capstone)|\bthesis\b|distinction|honors research|"
                      r"research independent|senior project|capstone research|research capstone|honors project|"
                      r"projects in (biomedical|electrical|mechanical|civil|engineering)|special projects in|"
                      r"undergraduate projects in|research projects in engineering|fellows projects")
TEAM = re.compile(r"(?i)bass connections|research team|interdisciplinary team projects|year-long project team")


def kind(*titles):
    t = " ".join(titles)
    return 2 if TEAM.search(t) else 1 if RESEARCH.search(t) else 0


TERM = re.compile(r"(Fall|Spring|Summer\s*\d?|Winter)\s+(\d{4})")


def resolve(code):
    """Scholars course code -> catalog id (exact, else without topic suffix, else None)."""
    if code in catalog:
        return code
    base = re.sub(r"-\d+$", "", code)
    if base in catalog:
        return base
    # Renumbered with a new suffix (STA 199L -> STA 199CCL): accept only if exactly one bulletin
    # course shares the subject and digits.
    m = re.match(r"(\S+) (\d+)", base)
    same = BY_DIGITS.get((m.group(1), m.group(2)), []) if m else []
    return same[0] if len(same) == 1 else None


def parse_teaching(slug):
    f = CACHE / "teaching" / slugfile(slug)
    if not f.exists() or not f.stat().st_size:
        return None
    s = BeautifulSoup(f.read_text(errors="replace"), "lxml")
    h1 = s.select_one("h1 span.leading-d1") or s.find("h1")
    if not h1:
        return None
    rec = {
        "slug": slug,
        "name": h1.get_text(" ", strip=True),
        "title": (s.select_one("div.sub-h1") or h1).get_text(" ", strip=True),
        "unit": "",
        "unitId": "",
        "uri": "",
        "courses": [],
        "mentoring": [],
    }
    org = s.select_one("a.primary-org")
    if org:
        rec["unit"] = org.get_text(" ", strip=True)
        rec["unitId"] = org["href"].rsplit("/", 1)[-1]
    m = re.search(r"individual/(per\d+)", str(s))
    if m:
        rec["uri"] = "https://scholars.duke.edu/individual/" + m.group(1)
    for box in s.select("div.course .box"):
        h = box.select_one("h5")
        if not h:
            continue
        txt = h.get_text(" ", strip=True)
        mm = re.match(r"([A-Z][A-Z&]+)\s+(\S+?):\s*(.*)$", txt)
        if not mm:
            continue
        code = f"{mm.group(1)} {mm.group(2)}"
        terms = [re.sub(r"\s+", " ", a) + " " + b for a, b in TERM.findall((box.select_one("i") or box).get_text(" ", strip=True))]
        rec["courses"].append({"code": code, "title": mm.group(3), "terms": terms})
    sec = s.find(id="advising-mentoring-summary")
    if sec:
        body = sec.find_parent("div").get_text("\n", strip=True)
        # The summary is free text full of mentee names. Export one fact only: whether it
        # mentions undergraduates. The text itself never leaves private/.
        if re.search(r"(?i)undergrad|senior thesis|honors thesis|graduation with distinction", body):
            rec["mentoring"] = ["undergraduates"]
    return rec


def level(code):
    m = re.search(r"\s(\d+)", code)
    return int(m.group(1)) if m else 999


def name_key(name):
    n = re.sub(r"\b(Jr|Sr|II|III|IV|PhD|MD|MPH|MS)\b\.?", "", name).strip(" ,")
    if "," in n:
        last, first = [x.strip() for x in n.split(",", 1)]
    else:
        parts = n.split()
        last, first = parts[-1], " ".join(parts[:-1])
    first = first.split()[0] if first.split() else ""
    return last.lower(), first.lower().strip(".")


def compatible(a, b):
    return a and b and (a.startswith(b) or b.startswith(a) or a[0] == b[0] and (len(a) == 1 or len(b) == 1))


def main():
    prof = profiles()
    recs = [r for r in (parse_teaching(s) for s, v in sorted(prof.items()) if "teaching-mentoring" in v) if r]
    print("parsed", len(recs), "teaching pages")

    # Undergraduate teaching (course level < 500) and research supervision evidence.
    for r in recs:
        ug = []
        for c in r["courses"]:
            # Undergraduate = numbered below 500 in a subject the undergraduate bulletin lists.
            if level(c["code"]) >= 500 or c["code"].split(" ")[0] not in SUBJECTS:
                continue
            cid = resolve(c["code"])
            k = kind(c["title"], catalog.get(cid or "", {}).get("title", ""))
            ug.append({"code": c["code"], "id": cid, "title": c["title"], "terms": c["terms"], "research": k})
        # One row per course: an old and a new number for the same bulletin course merge, terms combined.
        merged = {}
        for c in ug:
            key = c["id"] or c["code"]
            if key in merged:
                m = merged[key]
                m["terms"] = m["terms"] + [t for t in c["terms"] if t not in m["terms"]]
                m["research"] = max(m["research"], c["research"])
            else:
                merged[key] = dict(c)
        r["ug"] = list(merged.values())
        r["gradOnly"] = bool(r["courses"]) and not ug

    # Thesis advising by name (surname + compatible first name), disambiguated by unit when needed.
    by_last = collections.defaultdict(list)
    for r in recs:
        last, first = name_key(r["name"])
        by_last[last].append((first, r))
    adv_hits = collections.defaultdict(list)
    ambiguous = 0
    for i, t in enumerate(theses):
        for a in t["advisors"]:
            last, first = name_key(a)
            cands = [r for f, r in by_last.get(last, []) if compatible(f, first)]
            if len(cands) > 1:
                dep = (t.get("department") or "").lower()
                narrowed = [r for r in cands if r["unit"] and (r["unit"].lower() in dep or dep in r["unit"].lower())]
                cands = narrowed if len(narrowed) == 1 else []
                ambiguous += not cands
            if len(cands) == 1:
                adv_hits[cands[0]["slug"]].append(i)
    for r in recs:
        r["theses"] = adv_hits.get(r["slug"], [])

    # Choose who gets an API record: anyone teaching undergraduates or matched as a thesis advisor.
    chosen = [r["uri"] for r in recs if r["uri"] and (r["ug"] or r["theses"])]
    (CACHE / "api-todo.json").write_text(json.dumps(chosen))

    # Merge API fields where fetched.
    api_n = 0
    for r in recs:
        r.update({"areas": [], "available": "", "pages": [], "orcid": "", "grants": None, "school": ""})
        if not r["uri"]:
            continue
        f = CACHE / "api" / (r["uri"].rsplit("/", 1)[1] + ".json")
        if not f.exists() or not f.stat().st_size:
            continue
        try:
            d = json.loads(f.read_text())
        except Exception:
            continue
        api_n += 1
        at = d.get("attributes", {})
        r["areas"] = sorted({x.get("label", "") for x in d.get("researchAreas", []) if x.get("label")})[:12]
        av = html.unescape(re.sub(r"<[^>]+>", " ", at.get("mentorshipAvailabilities") or "")).strip()
        r["available"] = re.sub(r"\s+", " ", av)[:400]
        pages = []
        for w in d.get("webpages", []):
            url = (w.get("attributes") or {}).get("linkURI") or w.get("uri") or ""
            label = w.get("label") or (w.get("attributes") or {}).get("linkAnchorText") or ""
            cat = (w.get("attributes") or {}).get("category") or ""
            if url.startswith("http") and "scholars.duke.edu" not in url:
                pages.append([label[:80], url, cat])
        # Lab pages first: they are what a student looking for research needs.
        pages.sort(key=lambda p: p[2] != "Lab Page")
        r["pages"] = pages[:6]
        r["orcid"] = at.get("orcid") or ""
        today = date.today().isoformat()
        active = [g for g in d.get("grants", []) if ((g.get("attributes") or {}).get("endDate") or "") >= today]
        r["grants"] = sum(1 for g in active if (g.get("attributes") or {}).get("piUri") == r["uri"])
        pos = sorted(d.get("positions", []), key=lambda p: int((p.get("attributes") or {}).get("rank") or 9))
        r["school"] = ((pos[0].get("attributes") or {}).get("schoolLabel") or "") if pos else ""

    keep = [r for r in recs if r["ug"] or r["theses"]]
    out = []
    for r in keep:
        out.append({
            "slug": r["slug"], "name": r["name"], "title": r["title"], "unit": r["unit"],
            "courses": [[c["id"] or c["code"], c["terms"], c["research"], int(bool(c["id"]))] for c in r["ug"]],
            "mentoring": r["mentoring"], "theses": r["theses"], "areas": r["areas"],
            "available": r["available"], "pages": r["pages"], "grants": r["grants"], "school": r["school"],
        })
    (HERE / "faculty.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))

    terms = collections.Counter(t for r in keep for c in r["ug"] for t in c["terms"])
    report = {
        "source": "Scholars@Duke, Duke University, https://scholars.duke.edu/ (profile sitemap, Teaching & Mentoring pages, widgets API)",
        "collected": date.today().isoformat(),
        "profilesInSitemap": len(prof),
        "profilesWithTeachingPage": sum("teaching-mentoring" in v for v in prof.values()),
        "teachingPagesParsed": len(recs),
        "withAnyCourse": sum(bool(r["courses"]) for r in recs),
        "teachUndergraduates": sum(bool(r["ug"]) for r in recs),
        "graduateOnly": sum(r["gradOnly"] for r in recs),
        "superviseUndergraduateResearch": sum(any(c["research"] == 1 for c in r["ug"]) for r in recs),
        "leadResearchTeams": sum(any(c["research"] == 2 for c in r["ug"]) for r in recs),
        "undergraduateCourseRows": sum(len(r["ug"]) for r in recs),
        "undergraduateCoursesResolvedToCatalog": len({c["id"] for r in recs for c in r["ug"] if c["id"]}),
        "undergraduateCodesNotInCatalog": len({c["code"] for r in recs for c in r["ug"] if not c["id"]}),
        "catalogCoursesWithAKnownInstructor": len({c["id"] for r in recs for c in r["ug"] if c["id"]}),
        "termsCovered": dict(sorted(terms.items(), key=lambda x: (x[0][-4:], x[0]))),
        "thesesWithMatchedAdvisor": len({i for r in recs for i in r["theses"]}),
        "thesesTotal": len(theses),
        "advisorNamesAmbiguous": ambiguous,
        "apiRecordsMerged": api_n,
        "withMentoringAvailability": sum(bool(r["available"]) for r in keep),
        "mentoringSummaryMentionsUndergraduates": sum(bool(r["mentoring"]) for r in keep),
        "withExternalPages": sum(bool(r["pages"]) for r in keep),
        "withLabPage": sum(any(p[2] == "Lab Page" for p in r["pages"]) for r in keep),
        "withActiveGrantAsPI": sum((r["grants"] or 0) > 0 for r in keep),
        "exported": len(out),
        "limits": [
            "Teaching pages list recent courses only (the earliest terms seen are listed under termsCovered); older teaching is not shown.",
            "Profiles exist for faculty and some staff; adjuncts, visiting instructors and graduate instructors are often missing.",
            "Research supervision is inferred from course titles such as 'Research Independent Study', 'Projects in Biomedical Engineering' or 'Graduation with Distinction'; research teams from titles such as 'Bass Connections ... Research Team'. Either shows a faculty member has supervised undergraduates, not that they have an opening.",
            "Thesis advisor links are name matches (surname and compatible first name), disambiguated by department when needed.",
            "Mentoring availability is the faculty member's own profile statement and may be out of date.",
        ],
    }
    (HERE / "faculty-report.json").write_text(json.dumps(report, indent=1))
    print(json.dumps({k: v for k, v in report.items() if k not in ("limits", "termsCovered")}, indent=1))


if __name__ == "__main__":
    main()
