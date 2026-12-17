"""Inventory every group in Duke's public DukeGroups (CampusGroups) directory.

Run from knowledge/: python orgs/dukegroups.py
One request to the public 'view all' listing (robots.txt allows /club_signup). The raw page
is cached in private/. Output: orgs/groups.json and orgs/report.json.

Published fields: name, DukeGroups type (Duke's own open / selective / competition / Greek
classification), category, mission, listed benefits, membership duration or dues text,
whether joining through DukeGroups is closed, and the group's own website. Officer names and
messaging links are deliberately dropped.
"""
import re, json, html, collections, hashlib, urllib.request, time
from pathlib import Path
from datetime import datetime, timezone

HERE = Path(__file__).parent
RAW = HERE.parent / "private" / "dukegroups-all.html"
URL = "https://duke.campusgroups.com/club_signup?view=all&"
if not RAW.exists() or time.time() - RAW.stat().st_mtime > 7 * 86400:
    req = urllib.request.Request(URL, headers={"User-Agent": "CampusGuideIndex/1.0"})
    RAW.write_bytes(urllib.request.urlopen(req, timeout=120).read())
page = RAW.read_text(errors="ignore")
checked = datetime.fromtimestamp(RAW.stat().st_mtime, timezone.utc).date().isoformat()

def text(s):
    s = re.sub(r"<br\s*/?>", "\n", s or "")
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"[ \t]+", " ", html.unescape(s)).strip()

# Duke's own type counts from the filter bar, to reconcile against.
declared = {}
for name, n in re.findall(r"group_type=\d+&category_tags=[^>]*>\s*(?:<[^>]+>\s*)*([^<]+?)\s*(?:<[^>]+>\s*)*?(\d+)\s*<", page):
    declared[html.unescape(name).strip()] = int(n)

# The 'view all' page omits some groups, so each type's own listing is fetched too.
TYPES = sorted(set(re.findall(r"club_signup\?group_type=(\d+)&category_tags=", page)))
pages = [page]
for t in TYPES:
    f = RAW.parent / "dukegroups" / f"type-{t}.html"
    if not f.exists() or time.time() - f.stat().st_mtime > 7 * 86400:
        f.parent.mkdir(exist_ok=True)
        req = urllib.request.Request(URL.replace("view=all&", f"group_type={t}&category_tags=&view=all"),
                                     headers={"User-Agent": "CampusGuideIndex/1.0"})
        f.write_bytes(urllib.request.urlopen(req, timeout=120).read())
        time.sleep(2)
    pages.append(f.read_text(errors="ignore"))
items = [x for pg in pages for x in re.findall(r'<li class="list-group-item".*?(?=<li class="list-group-item"|</ul>)', pg, re.S)]
groups = []
for it in items:
    it = re.sub(r"<script.*?</script>", "", it, flags=re.S)
    m = re.search(r'<h2 class="media-heading[^"]*">\s*(?:<a[^>]*href="\s*([^"]*?)\s*"[^>]*>)?\s*(.*?)\s*(?:</a>)?\s*</h2>', it, re.S)
    if not m:
        continue
    name = text(m.group(2))
    href = (m.group(1) or "").strip()
    meta = re.search(r'<p class="h5 media-heading grey-element">(.*?)</p>', it, re.S)
    meta = text(meta.group(1)) if meta else ""
    gtype, _, category = [x.strip() for x in meta.partition(" - ")]
    cid = re.search(r"club_(?:id=)?(\d+)|cb_club_(\d+)", it)
    cid = next((g for g in (cid.groups() if cid else []) if g), "")
    mission = re.search(r'id="club_\d+"[^>]*>\s*<strong>Mission</strong><br>(.*?)</p>', it, re.S)
    benefits = re.search(r'<strong>Membership Benefits</strong><br>(.*?)</p>', it, re.S)
    dues = re.search(r'<div class="desc-block[^"]*"[^>]*>(.*?)</div>', it, re.S)
    closed = "Membership Closed" in it or "membership is closed" in it
    site = re.search(r'aria-label="Website"[^>]*href="([^"]+)"', it)
    groups.append(dict(
        id=cid or hashlib.sha1(name.encode()).hexdigest()[:8], name=name, type=gtype, category=category,
        mission=text(mission.group(1)) if mission else "", benefits=text(benefits.group(1)) if benefits else "",
        membership=text(dues.group(1)) if dues else "", closed=closed,
        website=(site.group(1).strip() if site else href) or "",
    ))

# Collapse exact duplicates (a group can be listed once per type).
seen = {}
for g in groups:
    seen.setdefault(g["id"], g)
groups = sorted(seen.values(), key=lambda g: g["name"].lower())
by_type = collections.Counter(g["type"] for g in groups)
undergrad = [g for g in groups if g["type"].startswith("Undergraduate RSO") or g["type"] in ("Sport Clubs", "DUU", "Class Council", "House/Quad Council", "Living Learning Community", "Student Government")]
report = dict(
    source=URL, checked=checked, listedAcrossPages=len(items), parsed=len(groups), declaredTypeCounts=declared,
    parsedTypeCounts=dict(by_type.most_common()),
    categories=dict(collections.Counter(g["category"] or "(none)" for g in undergrad).most_common()),
    withMission=sum(1 for g in groups if g["mission"]), closedToDirectJoin=sum(1 for g in groups if g["closed"]),
    undergraduateFacing=len(undergrad),
    limits=[
        "Directory listing only: a listed group may be dormant; activity needs a recent event or post.",
        "'Open' and 'Selective' are Duke's registration types, not measured acceptance rates.",
        "Membership text is what the group entered (often 'Lifetime membership'); dues are rarely listed.",
    ],
)
(HERE / "groups.json").write_text(json.dumps(groups, ensure_ascii=False, separators=(",", ":")))
(HERE / "report.json").write_text(json.dumps(report, indent=1, ensure_ascii=False))
print({k: v for k, v in report.items() if k not in ("limits", "categories")})
