"""Parse the official Duke Undergraduate Instruction Bulletin PDF into structured records.

Run from knowledge/:  python catalog/bulletin.py
Inputs : private/bulletin-2026-27.pdf (downloaded from Duke's Coursedog bucket when missing)
Outputs: catalog/courses.json, catalog/programs.json, catalog/report.json

The bulletin is the published catalog. It says what *can* be offered and how often a course
is "typically offered". It is not a timetable: it cannot confirm that a course runs in a
particular term, who teaches it, or when it meets. Records keep that distinction.
"""
import json, re, subprocess, sys, collections, hashlib, urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from subjects import NAMES, ALIASES  # noqa: E402

PDF_URL = "https://coursedog-static-public.s3.us-east-2.amazonaws.com/duke_peoplesoft/2026-27-Undergraduate-Bulletin.pdf"
EDITION = "2026-27"
HERE = Path(__file__).parent
PDF = HERE.parent / "private" / "bulletin-2026-27.pdf"
TXT = PDF.with_suffix(".txt")

if not PDF.exists():
    PDF.parent.mkdir(parents=True, exist_ok=True)
    urllib.request.urlretrieve(PDF_URL, PDF)
if not TXT.exists() or TXT.stat().st_mtime < PDF.stat().st_mtime:
    subprocess.run(["pdftotext", "-layout", str(PDF), str(TXT)], check=True)
pdf_sha = hashlib.sha256(PDF.read_bytes()).hexdigest()[:16]
lines = TXT.read_text().split("\n")
# pdftotext separates pages with form feeds; remember the PDF page of every line.
page_of = []
_pg = 1
for _l in lines:
    page_of.append(_pg)
    _pg += _l.count("\f")
lines = [l.replace("\f", "") for l in lines]

# Drop running page furniture so it never leaks into descriptions.
def furniture(s):
    st = s.strip()
    return st == "Duke University" or re.fullmatch(r"\d+ / \d+", st) is not None

HDR = re.compile(r"^([A-Z][A-Z&]{1,12})(\d{1,3}[A-Z0-9]{0,4}(?:-\d+)?) - (.+)$")
heads = [i for i, l in enumerate(lines) if HDR.match(l) and i > 12000]
LABELS = {"Course Description", "Units", "General Education Curriculum Codes", "Crosslisted Courses",
          "Unattached Labs"}

NEW_CODES = {"CE": "Creating & Engaging with Art", "HI": "Humanistic Inquiry",
             "IJ": "Institutions, Justice & Power", "NW": "Investigating the Natural World",
             "QC": "Quantitative & Computational Reasoning", "SB": "Social & Behavioral Analysis",
             "LG": "Language", "WR": "Writing"}
OLD_CODES = {"ALP": "Arts, Literature & Performance", "CZ": "Civilizations", "NS": "Natural Sciences",
             "QS": "Quantitative Studies", "SS": "Social Sciences", "CCI": "Cross-Cultural Inquiry",
             "EI": "Ethical Inquiry", "STS": "Science, Technology & Society", "FL": "Foreign Language",
             "R": "Research", "W": "Writing"}

def norm_id(subject, number):
    return subject + " " + number

def sentences(text, word):
    out = []
    for m in re.finditer(word, text):
        start = m.start()
        end = len(text)
        for e in re.finditer(r"\.(?=\s+[A-Z(]|$)", text[start:]):
            seg = text[start:start + e.start()]
            if re.search(r"\b(e\.g|i\.e|approx|no|vs)$", seg, re.I):
                continue
            end = start + e.end()
            break
        out.append(text[start:end].strip())
    return out

NUM = r"\d{1,3}[A-Z]{0,3}(?:-\d+)?"
alias_keys = sorted(ALIASES, key=len, reverse=True)
alias_re = re.compile(r"\b(" + "|".join(re.escape(k) for k in alias_keys) + r")\b\.?\s*(?=" + NUM + r"\b)", re.I)

by_base = collections.defaultdict(list)

def resolve(subj, num, known):
    """Map a mentioned number to a catalog id. Exact match first; otherwise the bulletin's
    own renumbering (e.g. STA 199L in requirements vs STA 199CCL in the course list, where
    CC/CN/FS mark first-year program versions) or a D/L variant of the same base number."""
    cand = norm_id(subj, num)
    if cand in known:
        return cand
    m = re.match(r"(\d+)([A-Z]*)$", num)
    if not m:
        return None
    base, suf = m.groups()
    opts = sorted(by_base.get((subj, base), []), key=lambda o: (bool(re.search(r"\d$", o)), len(o)))
    strip = lambda x: re.sub(r"^(CC|CN|FS)", "", x)
    for o in opts:
        if strip(o.split()[1][len(base):]) == suf:
            return o
    for o in opts:
        if o.split()[1][len(base):].replace("D", "") == suf.replace("D", ""):
            return o
    return None

def course_refs(text, known, default_subject=None):
    """Find course references such as 'Chemistry 21, 21L, or 101DL' or 'MATH 111L'.

    Numbers inherit the most recent department named before them. Only references that
    resolve to a course in this bulletin are returned, in order of appearance."""
    refs = []
    pos = 0
    subj = default_subject
    tokens = re.finditer(r"(?P<alias>" + alias_re.pattern + r")|(?P<num>\b" + NUM + r"\b)", text, re.I)
    for t in tokens:
        if t.group("alias"):
            subj = ALIASES[re.sub(r"\.?\s*$", "", t.group("alias")).strip().lower()]
            continue
        n = t.group("num").upper()
        if subj is None:
            continue
        cand = resolve(subj, n, known)
        if cand and cand not in refs:
            refs.append(cand)
    return refs

courses = {}
order = []
for k, i in enumerate(heads):
    end = heads[k + 1] if k + 1 < len(heads) else len(lines)
    block = [l for l in lines[i:end] if not furniture(l)]
    m = HDR.match(block[0])
    subject, number, title = m.group(1), m.group(2), m.group(3).strip()
    j = 1
    while j < len(block) and block[j].strip() and block[j].strip() not in LABELS:
        title += " " + block[j].strip()
        j += 1
    rec = dict(id=norm_id(subject, number), subject=subject, number=number, title=title, page=page_of[i])
    section = None
    col = -1
    buf = collections.defaultdict(list)
    for l in block[j:]:
        st = l.strip()
        if st in LABELS:
            section = st
            continue
        if re.match(r"^\s*(Transfer )?Grading Basis", l):
            section = "grading"
            col = l.find("Course Typically Offered")
            continue
        if re.match(r"^\s*Min Units:", l):
            section = "unitvals"
            continue
        if section:
            buf[section].append(l)
    desc = " ".join(" ".join(x.split()) for x in buf["Course Description"]).strip()
    rec["description"] = desc
    g = [x for x in buf["grading"] if x.strip()]
    if g:
        v = g[0]
        if col > 0:
            cut = max(col - 6, 1)
            rec["grading"] = " ".join(v[:cut].split())
            rec["offered"] = " ".join(v[cut:].split())
        else:
            rec["grading"] = " ".join(v.split())
    uv = [x for x in buf["unitvals"] if x.strip()]
    if uv:
        nums = re.findall(r"\d+(?:\.\d+)?", uv[0])
        if nums:
            rec["units"] = [float(nums[0]), float(nums[-1])]
    xl = " ".join(" ".join(x.split()) for x in buf["Crosslisted Courses"])
    rec["crosslisted"] = [norm_id(a, b) for a, b in re.findall(r"\b([A-Z][A-Z&]{1,12})(\d{1,3}[A-Z0-9]{0,4}(?:-\d+)?)\b", xl)]
    codes_text = " ".join(" ".join(x.split()) for x in buf["General Education Curriculum Codes"])
    found = re.findall(r"\b([A-Z]{1,3}) - \(\1\)", codes_text)
    rec["codes"] = [c for c in found if c in NEW_CODES]
    rec["legacyCodes"] = [c for c in found if c in OLD_CODES]
    if rec["id"] in courses:
        # A handful of entries repeat across the PDF; keep the longer description.
        if len(desc) <= len(courses[rec["id"]]["description"]):
            continue
    else:
        order.append(rec["id"])
    courses[rec["id"]] = rec

known = set(courses)
for cid in courses:
    sj, nb = cid.split(" ", 1)
    mb = re.match(r"(\d+)", nb)
    if mb and "-" not in nb:
        by_base[(sj, mb.group(1))].append(cid)
for c in courses.values():
    d = c["description"]
    pre = sentences(d, r"(?:[Rr]ecommended )?(?:[Pp]re-?requisites?:|Pre-?requisites? (?=[A-Z0-9(]|or|is|are|for))")
    co = sentences(d, r"(?:[Cc]o-?requisites?:|Co-?requisites? (?=[A-Z0-9(]))")
    excl = sentences(d, r"(?i)not open to students who")
    c["prereqText"] = " ".join(pre)
    c["prereqs"] = course_refs(" ".join(pre), known, c["subject"]) if pre else []
    # "Recommended prerequisite" is advice, not a rule; keep the distinction for the planner.
    c["prereqRecommended"] = bool(pre) and all(
        re.search(r"(?i)^\W*(strongly )?recommended|recommended:?\s+pre-?requisite", x) for x in pre)
    c["coreqs"] = course_refs(" ".join(co), known, c["subject"]) if co else []
    c["exclusions"] = course_refs(" ".join(excl), known, c["subject"]) if excl else []
    c["consent"] = bool(re.search(r"(?i)(consent|permission) of (the )?instructor|instructor consent|by application|permission required", d))
    c["level"] = int(re.match(r"\d+", c["number"]).group()) if re.match(r"\d+", c["number"]) else None
    c["seminar"] = bool(re.match(r"\d+[A-Z]*S", c["number"])) or c["title"].lower().startswith("seminar")
    sfx = re.match(r"\d+([A-Z]*)", c["number"]).group(1) if re.match(r"\d+", c["number"]) else ""
    c["firstYear"] = "FOCUS" if sfx.startswith("FS") else "Constellations" if sfx.startswith("CN") else "CC" if sfx.startswith("CC") else ""
    c["lab"] = "L" in re.sub(r"^\d+", "", c["number"]).split("-")[0]

# Cross-lists in the bulletin are not always symmetric. Close the relation in both directions.
for c in courses.values():
    for x in c["crosslisted"]:
        if x in courses and c["id"] not in courses[x]["crosslisted"]:
            courses[x]["crosslisted"].append(c["id"])
for c in courses.values():
    c["crosslisted"] = [x for x in c["crosslisted"] if x != c["id"]]

# Reverse edges: which courses mention this one as a prerequisite.
leads = collections.defaultdict(list)
for c in courses.values():
    for p in c["prereqs"]:
        leads[p].append(c["id"])
for cid, lst in leads.items():
    courses[cid]["leadsTo"] = sorted(set(lst))

# ---------- Programs (majors, minors, certificates) ----------
prog_starts = [i for i, l in enumerate(lines[:12000]) if l.startswith("Program Code: ")]
programs = []
for k, i in enumerate(prog_starts):
    name = lines[i - 1].strip()
    end = prog_starts[k + 1] - 1 if k + 1 < len(prog_starts) else heads[0]
    body = [l for l in lines[i:end] if not furniture(l)]
    meta = {}
    for l in body[:8]:
        mm = re.match(r"^(Program Code|Degree Designation|Department|Website): (.*)$", l.strip())
        if mm:
            meta[mm.group(1)] = mm.group(2).strip()
    text = "\n".join(body)
    def section(title):
        m = re.search(r"\n" + re.escape(title) + r"\n(.*?)(?=\n[A-Z][A-Za-z ,&'()-]{3,60}\n(?!\s)|\Z)", text, re.S)
        return m.group(1).strip() if m else ""
    summary = " ".join(section("Program Summary").split())
    req_lines = []
    for l in section("Academic Requirements").split("\n"):
        if not l.strip():
            continue
        depth = 0 if not l.startswith(" ") else (1 if "•" in l else (2 if "◦" in l else 3))
        clean = l.strip().lstrip("•◦▪ ").strip()
        if depth == 3 and req_lines:
            req_lines[-1][1] += " " + clean
        else:
            req_lines.append([depth, clean])
    req_text = " ".join(x[1] for x in req_lines)
    refs = []
    for a, b in re.findall(r"\b([A-Z][A-Z&]{1,12}) (\d{1,3}[A-Z]{0,3})\b", req_text):
        cid = resolve(a, b, known)
        if cid and cid not in refs:
            refs.append(cid)
    kind = "certificate" if name.endswith("Certificate") else "minor" if "Minor" in name else "major"
    programs.append(dict(id=meta.get("Program Code", name), name=name, kind=kind, page=page_of[i],
                         degree=meta.get("Degree Designation", ""), department=meta.get("Department", ""),
                         website=meta.get("Website", ""), summary=summary, requirements=req_lines,
                         courses=refs))

for p in programs:
    for cid in p["courses"]:
        courses[cid].setdefault("programs", []).append(p["id"])

# ---------- Reconciliation report ----------
by_subject = collections.Counter(c["subject"] for c in courses.values())
raw_headers = collections.Counter(HDR.match(lines[i]).group(1) for i in heads)
desc_lines = sum(1 for l in lines[12000:] if l.strip() == "Course Description")
report = dict(
    edition=EDITION, source=PDF_URL, pdfSha256_16=pdf_sha,
    pdfPages=int(re.search(r"/ (\d+)", next(l for l in reversed(lines) if re.search(r"\d+ / \d+", l))).group(1)),
    courseHeadersFound=len(heads), courseDescriptionLabels=desc_lines, distinctCourses=len(courses),
    duplicateHeadersMerged=len(heads) - len(courses), subjects=len(by_subject),
    unnamedSubjects=sorted(s for s in by_subject if s not in NAMES or NAMES[s].endswith("?")),
    bySubject=dict(sorted(by_subject.items())),
    withPrereqText=sum(1 for c in courses.values() if c["prereqText"]),
    withResolvedPrereqs=sum(1 for c in courses.values() if c["prereqs"]),
    prereqsRecommendedOnly=sum(1 for c in courses.values() if c["prereqRecommended"]),
    prereqTextUnresolved=sum(1 for c in courses.values() if c["prereqText"] and not c["prereqs"]),
    crosslisted=sum(1 for c in courses.values() if c["crosslisted"]),
    newCurriculumCoded=sum(1 for c in courses.values() if c["codes"]),
    offered=dict(collections.Counter(c.get("offered", "") for c in courses.values()).most_common()),
    grading=dict(collections.Counter(c.get("grading", "") for c in courses.values()).most_common()),
    programs=dict(collections.Counter(p["kind"] for p in programs)),
    programsWithoutCourseRefs=[p["name"] for p in programs if not p["courses"]],
    limits=[
        "The bulletin lists the catalog, not a term schedule: no instructors, meeting times, rooms or enrollment.",
        "'Course Typically Offered' is the department's expectation, not a guarantee for a given term.",
        "Prerequisite links are course numbers mentioned in prerequisite sentences; and/or logic is kept only as text.",
        "Some programs point to the degree audit for full elective lists; those lists are not public in the bulletin.",
    ],
)
no_desc = [c for c in courses.values() if not c["description"]]
report["withoutDescription"] = [c["id"] for c in no_desc]
assert desc_lines + len(no_desc) >= len(heads) - report["duplicateHeadersMerged"], (desc_lines, len(no_desc), len(heads))
assert len(courses) > 7000, len(courses)

def dump(name, data):
    (HERE / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))

dump("courses.json", [courses[c] for c in sorted(courses, key=lambda x: (x.split()[0], int(re.match(r"\d+", x.split()[1]).group()), x))])
dump("programs.json", programs)
(HERE / "report.json").write_text(json.dumps(report, indent=1, ensure_ascii=False))
print({k: v for k, v in report.items() if not isinstance(v, (dict, list))})
print("programs", report["programs"], "unnamed", report["unnamedSubjects"])
