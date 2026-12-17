# Duke source finder · 17 December 2026

[Read the nine first-year decisions](Decisions.md) · [Get the offline student guide](decisions.html) · [Get the institutional index](search.html) · [Coverage report](coverage.json)

Download either HTML file and open it in a browser with JavaScript enabled. Both files search offline. Source links need an internet connection. The roadmap is unchanged.

## Student accounts

107 notes from 90 URLs in 89 source groups, including 57 r/duke threads and 23 undergraduate research profiles. The video and article about the same three first-years share a source group. Counts refer to entries, never distinct students. Of the 107 notes, 74 summarize self-described experiences. Others cover discussion, leader perspectives, secondhand claims, reported examples and a video pointer. The public file contains original paraphrases and links. Reddit coverage uses available search excerpts and accessible discussion text. Complete comments, author identities, representativeness and continuity of individual usernames could not be established. Chronicle direct requests returned 403. No Chronicle survey statistics were inferred from headlines. A student newspaper contributor’s public post is included. No video transcript was available for the linked clip.

students.json records the source family, publication or discussion year when known, separate experience year when established, topic, perspective and editorial sentiment. A missing year stays unknown. Unrated material is excluded from sentiment comparisons. Dates on multi-year threads may identify the relevant reply. Publication date filters exclude undated records. Duke profiles select for people who found a research opportunity. They describe routes and cannot establish the success rates of emailing or Muser.

Run python assemble.py after building index.json, then CHROMIUM=/path/to/chromium node check-students.mjs. Each section cross-links a primary official page plus supporting resources. The Markdown and offline versions use the same underlying records.

## Institutional coverage

The first pass contained 1,552 documents. Reviewing the old fingerprints found 21 staff job listings, now excluded. The second pass added 829 new fingerprints, yielding 2,360 distinct texts from 74 Duke hosts including 21 PDFs. Titles or URLs mentioning housing rose from 17 to 39, QuadEx from 1 to 24 and prehealth (without punctuation) from 0 to 36. Search metadata is approximate. Blue Book information lives on Summer Engagement and is now labeled explicitly. The index includes 17 short editorial notes.

Of 2,684 cached URL results, 2,448 yielded text. After staff job exclusions and 67 exact duplicate texts, 2,360 remained. The 236 extraction failures include 166 short or error pages, 32 redirects or loops, 30 missing pages, five forbidden responses, two size limits and one robots exclusion. Coverage includes 59,201 candidate addresses harvested from links, sitemaps and attempts. Candidates include irrelevant, broken, duplicated and historical material. This is a sample. Unattempted seeds in coverage.json include guessed names. The local backlog and error map stay outside Git. A crawl date cannot establish that the information applies to a particular cohort.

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

## Session 3 inventories (17 December 2026)

- catalog/ parses the official 2026–27 Undergraduate Bulletin PDF: 7,467 courses in 120 subjects and 156 programs, with descriptions, typical offering pattern, units, A&S and legacy curriculum codes, cross-lists, prerequisite and exclusion references, and the PDF page of every record. report.json holds the reconciliation and limits. dukehub.py adds every undergraduate section from DukeHub's public class search for Fall 2026 and Spring 2027.
- orgs/ inventories all 808 DukeGroups listings; counts match Duke's own filter totals by type.
- research/dukespace.py collects 1,088 undergraduate honors theses with advisors through the DukeSpace REST API. research/curated/ holds four sourced note sets (arrival, funding, clinical, arts) with a quote and URL for every fact and a status label.
- Muser (muser.duke.edu) disallows all robots, so it is linked, not collected. See ../docs/PROGRESS.md for counts, tests and limits.

## Next passes

3. Connect course records, labs, openings, prerequisites, mentors, arts groups, funding and deadlines. Verify current cycle and first-year eligibility separately. Resolve redirects, dynamic catalog gaps and weak coverage in clinical volunteering and student groups.

4. Connect sources to the roadmap, compare options and audit uncertain recommendations. Test class-year changes, offline search, mobile layouts and links.

## Session 4 faculty inventory (17 December 2026)

- faculty/scholars_fetch.py and faculty/scholars.py read Scholars@Duke (sitemap, 3,649 Teaching & Mentoring pages, 1,923 widgets API records) and write faculty/faculty.json and faculty/faculty-report.json: 1,923 people, their undergraduate courses with terms (Summer 2023 to Fall 2026), research supervision and research teams inferred from course titles, honors theses advised (name match), research areas, lab pages and a count of active grants as PI.
- Raw pages stay in private/scholars/. The export omits contact details, biographies, publications, grants lists and mentoring text, per the Scholars@Duke terms and because mentoring summaries name students. Credit: Scholars@Duke, Duke University, https://scholars.duke.edu/
