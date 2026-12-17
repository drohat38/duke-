# Duke source finder · 17 December 2026

Download search.html and open it in a browser. It works offline and links back to Duke. The public index includes titles, URL paths, extracted search terms and 12 editorial notes. Search for faculty lunch, Waves, K Ville, Bass Connections, roommates or Duke Players. The FOCUS and Constellations buttons isolate each program's 16 current topic pages. The guide itself is unchanged.

## What was measured

1,732 page attempts produced 1,599 usable extractions. Removing 47 exact body duplicates left 1,552 documents across 69 Duke hosts, including 17 PDFs. The 57,192 candidate addresses include sitemap entries, links and attempted URLs. They include outdated, duplicate, inaccessible and unrelated material. They are neither a census nor a count of pages read. The collector sampled links by topic and site and ran targeted follow-ups.

Of 133 exclusions, 98 had short text or error indicators, 15 were redirects outside the allowed path or looped, 15 returned 404, two were oversized, two returned 403 and one was excluded by robots rules. Another 48 seed candidates had no page record, including guessed hosts that did not resolve or redirected at robots checks. See coverage.json for details. Extraction checks are automated. Some pages have menus or older dates. A check date is not a publication date. Institutional coverage is uneven. Student discussions are a separate future collection.

## Rebuild or expand

Use Python 3.11+ with SQLite FTS5, Poppler pdftotext and the dependencies below. Run here.

```sh
python -m pip install -r requirements.txt
python collect.py 23
python build.py
python build.py '"incoming first-year undergraduate students"'
CHROMIUM=/path/to/chromium node test.mjs
```

The browser tests use the repository's Playwright dependency. collect.py takes a per-host request budget with larger allowances for three first-year hubs. To refresh the current index from its exact URLs, use the following before rebuilding. Live content and redirects may change.

```sh
python -c "import json; print(*[r[1] for r in json.load(open('index.json'))],sep=chr(10))" > refresh.local
DAYS=0 SEEDS=refresh.local DIRECT=1 python collect.py
python build.py
```

The default cache lifetime is seven days. The local database retains previously crawled pages outside the current run. Rebuild in a fresh directory for an independent snapshot. Inspect private/errors.json and private/frontier.txt for follow-up. Never upload private/ or raw text. Only publish reviewed public metadata. HTML search uses a compact keyword subset. Local SQLite queries search extracted text. No automatic scheduled runs.

index.json rows are [title, canonical URL, keywords, editorial note, UTC check date, text fingerprint]. Join on canonical URL and compare fingerprints across snapshots. Notes require human review after updates. The generated search.html embeds this data without external dependencies.

## Next passes

2. Collect student accounts with topic, original URL, date of experience, publication date, firsthand status, conflicts and source independence. Prioritize orientation, East Campus routines, student organizations, traditions, social life and course experiences. Keep identifying details out of the public dataset. Separate leader recruiting, reviews and secondhand impressions. Test whether a piece of evidence changes a real decision.

3. Connect course records, labs, openings, prerequisites, mentors, arts groups, funding and deadlines. Verify current cycle and first-year eligibility separately. Resolve redirects, dynamic catalog gaps and weak coverage in clinical volunteering and student groups.

4. Connect sources to the roadmap, compare options and audit uncertain recommendations. Test class-year changes, offline search, mobile layouts and links.
