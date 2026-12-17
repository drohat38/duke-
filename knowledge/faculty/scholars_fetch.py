"""Fetch Scholars@Duke pages needed to connect faculty to undergraduate teaching and research.

Run from knowledge/:
    python faculty/scholars_fetch.py sitemaps     # profile list (4 requests)
    python faculty/scholars_fetch.py teaching     # every profile that has a Teaching & Mentoring page
    python faculty/scholars_fetch.py api          # API record for people chosen by faculty/scholars.py

Everything raw stays in private/scholars/ (gitignored). Only derived facts are exported;
see faculty/scholars.py for what is kept and why.

Scholars@Duke terms (https://help.scholars.duke.edu/about/terms-use/) allow personal and
scholarly use, forbid burdening the site and redistributing a significant portion of its
content as a database, and require the credit "Scholars@Duke, Duke University,
https://scholars.duke.edu/". robots.txt disallows /organization(s)/ and /vivo_admin/ only;
this script requests neither. Requests are sequential with a 1.2 s pause and cached, so a
rerun resumes instead of refetching.
"""
import json, re, sys, time, urllib.parse
from pathlib import Path
import requests

HERE = Path(__file__).parent
CACHE = HERE.parent / "private" / "scholars"
UA = {"User-Agent": "duke-guide-research/0.1 (personal scholarly index; sequential, cached)"}
SESSION = requests.Session()  # one kept-alive connection instead of a new handshake per page
SESSION.headers.update(UA)
BASE = "https://scholars.duke.edu"


def fetch(url, path: Path, pause=1.2, maxage=30 * 86400):
    if path.exists() and time.time() - path.stat().st_mtime < maxage:
        return path.read_bytes()
    path.parent.mkdir(parents=True, exist_ok=True)
    for attempt in range(4):
        try:
            r = SESSION.get(url, timeout=90)
            if r.status_code == 404:
                path.write_bytes(b"")
                time.sleep(pause)
                return b""
            r.raise_for_status()
            path.write_bytes(r.content)
            time.sleep(pause)
            return r.content
        except Exception as e:
            print("retry", url, e, flush=True)
        time.sleep(5 * (attempt + 1))
    print("FAILED", url, flush=True)
    return None


def profiles():
    """Profile slug -> list of sections the sitemap lists for it."""
    out = {}
    for part in ("a-h", "i-p", "q-z"):
        xml = (CACHE / f"profiles-{part}.xml").read_text()
        for loc in re.findall(r"<loc>([^<]+)</loc>", xml):
            m = re.match(re.escape(BASE) + r"/person/([^/]+)(?:/([^/]+))?$", loc)
            if m:
                out.setdefault(m.group(1), [])
                if m.group(2):
                    out[m.group(1)].append(m.group(2))
    return out


def slugfile(slug):
    return urllib.parse.quote(slug, safe="") + ".html"


if __name__ == "__main__":
    step = sys.argv[1] if len(sys.argv) > 1 else "teaching"
    if step == "sitemaps":
        fetch(BASE + "/sitemap.xml", CACHE / "sitemap.xml", maxage=0)
        for part in ("a-h", "i-p", "q-z"):
            fetch(f"{BASE}/sitemaps/profiles-{part}.xml", CACHE / f"profiles-{part}.xml", maxage=0)
        p = profiles()
        print(len(p), "profiles;", sum("teaching-mentoring" in v for v in p.values()), "with teaching pages")
    elif step == "teaching":
        p = profiles()
        todo = sorted(s for s, v in p.items() if "teaching-mentoring" in v)
        for i, slug in enumerate(todo):
            fetch(f"{BASE}/person/{urllib.parse.quote(slug)}/teaching-mentoring", CACHE / "teaching" / slugfile(slug))
            if i % 200 == 0:
                print(i, "/", len(todo), flush=True)
        print("done", len(todo))
    elif step == "api":
        uris = json.loads((CACHE / "api-todo.json").read_text())
        for i, uri in enumerate(uris):
            q = urllib.parse.urlencode({"uri": uri})
            fetch(f"{BASE}/widgets/api/v0.9/people/complete/all.json?{q}", CACHE / "api" / (uri.rsplit("/", 1)[1] + ".json"))
            if i % 200 == 0:
                print(i, "/", len(uris), flush=True)
        print("done", len(uris))
