# Duke 2031 · Start here
## Pass 3 of 5 · 18 December 2026

Ask is the entry point of the owner-only hosted build. The repository build opens Journey by default. To reproduce Ask, use #Ask/0/ or the data-ask body attribute. Keep the existing hosted tablet map CSS when replacing the static build. Source files are on codex/duke-engine. No personal details or keys in public code.

- Ask.tsx keeps a conversation in React memory across tab changes. Selecting previous turns is reversible until asking from an earlier turn. New clears the thread. Date bookmarks use the existing local planner. Use in ChatGPT assembles a preview of the last four turns with source URLs. Nothing is automatically transmitted.
- answer.ts is a deterministic offline guide using intent rules, matched terms, authored cross-topic advice and source records. It does not call a model. It can miss paraphrases or misread a follow-up. It cannot verify current seats or openings. The local browser loads the public data directly. The Python SQLite database is independent and remains local. accounts.ts shares evidence with Decisions.
- All 22 Chromium tests passed. Keep the input height stable across focus changes to avoid lost taps. Check unfamiliar topics, wrong-year deadlines and topic switching alongside common prompts. Physical iPad Safari remains untested.
- Pass 4 should connect replies directly to editable schedules, side-by-side choices and place-specific walks. Keep editing and saving explicit. Improve the 3D study, especially the landmarks and views. Pass 5 should audit accessibility, outdated claims, navigation, retrieval quality, device performance and release paths. Defer personalization and any paid service.

## 18 December 2026 · Pass 2 of 5 · First-year decisions

Continue from this branch on pass 3, the conversational interface. No personal data, paid APIs or billing fallbacks. The owner-private hosted build opens Decisions using a data-decisions body attribute, preserving touch CSS and all existing tabs. The local build still opens Journey. Use #Decisions/0/trinity, #Decisions/0/tent or #Decisions/0/orientation to enter directly. All 18 Chromium tests passed, including 390, 820 and 1180px touch layouts. Physical iPad performance remains unverified.

- Field.tsx combines the original 107 notes with six additional records from updates.json. These include institutional guidance, student accounts, one parent and discussion. Distinguish publication date from experience year. Group by source family. Several projects have no firsthand accounts. Do not rank missing evidence as poor quality.
- themes.json has 216 course headings from 32 linked official 2026–27 pages with original editorial prompts. Headings include writing options, repeated courses, cross-listings and placeholders. Refresh every theme before using for 2027 selection. Search STA 198CNL to see two different companion course sets. Compare project details against the dedicated 2031 orientation page when overview pages conflict.
- field.json contains 11 decision guides in the order key, evidence topic, question, four editorial paragraphs, then label and URL pairs. Treat same-topic edges as discovery only. Bus and tent margin tools are scenarios. No live transit, current tent phase requirements or guaranteed class placements. Rebuild the local engine for 22,011 records and 32,111 links. Older standalone knowledge HTML retains its original snapshot.
- Next connect free-text questions and follow-ups to the relevant sources and working tools. Evaluate specificity, citation quality, ambiguous queries and refusal to invent unpublished dates. Keep campus and historical data reachable. The 3D study still needs substantial visual work.

## 18 December 2026 · Current direction · Pass 1 of 5

Continue on codex/duke-engine, based on Claude's 14a2ef0. Earlier notes below are historical. Keep the public repo free of personal details and private archives. Do not merge or publish automatically. Leave personalization until after all five passes. No paid keys, metered calls or billing fallback. Build an assistant that can explain Duke decisions in depth to someone who has never been on campus. Let the student turn advice into an editable comparison, calendar or campus walk. Keep plain source access and the planner usable independently.

### What works

- Run npm ci, npm run build, then npm test with Playwright Chromium installed or CHROMIUM set. All 14 tests passed in Chromium here, including phone-sized touch controls, unavailable WebGL, plan history and two required prior courses. Check on a real phone before promising mobile performance. Try Map → Explore in 3D → Walk here. The catalog and research tabs follow navigation history. Profile filters distinguish title categories. The planner checks explicit conjunctions and alternatives, highlights uncertain clauses and flags duplicate cross-listings. This is advisory. Audit exclusions, permission, placement, required labs, recitations, duplicate credit totals and complex prerequisite wording before relying on it.
- Run python knowledge/engine.py build from the root with Python 3 and SQLite FTS5. Keep knowledge/private/evidence.sqlite local. Use python knowledge/engine.py search tenting --kind account or python knowledge/engine.py get "course/BME 306L". Search returns JSON with source, date or edition, context and directed links. Rebuild after data changes. Section IDs depend on row order. Attach the dataset revision when saving results. A search miss means no matching indexed words. The index has no model or chat interface yet.
- 21,962 indexed records and 31,832 links. Counts are 7,467 courses, 156 programs, 7,569 section rows, 808 directory groups, 1,923 profiles, 1,088 theses, 484 individual claims, 2,360 discovery records and 107 student notes. These are overlapping records of different types. 280 section rows lack a catalog match. Never treat a cached section as evidence for Fall 2027, a listing as proof of recruitment or profile affiliation as willingness to mentor. Account year is publication year. Deduplicate by source family. Check originals before using dates or quoting.
- West Campus prototype uses Three.js with 121 mapped outlines and 663 paths or road segments in a local meter projection. Four camera starts, orbit, zoom, animated descent, drag, WASD, hold controls and footprint collision. Flat ground, estimated facades, vegetation and most heights. Accurate entrances, elevation, interiors, detailed architecture and East Campus remain open. No real-world navigation guarantee. Geometry in src/data/west.json © OpenStreetMap contributors under [ODbL 1.0](https://www.openstreetmap.org/copyright). To regenerate, save [OSM XML](https://api.openstreetmap.org/api/0.6/map?bbox=-78.945,35.995,-78.933,36.004) locally and run python scripts/west.py path/to/map.osm. Retain attribution. Do not commit raw XML.

### Remaining passes

2. Deepen evidence on orientation projects, FOCUS, Constellations, QuadEx, first-year social life, K-Ville, arts, research and student traditions. Verify 2031 applicability separately. Compare time, access, cost, recurring contact, opportunity cost, dissent and alternatives. Test with real decisions including tent shifts plus morning labs and a musical rehearsal plus the C1. Show when the sources cannot decide.
3. Build the conversational workspace and evidence retrieval in the app. Support follow-ups, citations, source dates, uncertainty and comparison across domains. Keep a working no-charge path. Test against ambiguous and outdated questions.
4. Connect answers to editable calendars, comparisons, course plans, visual journeys and 3D locations. Improve landmark detail and scale checks, investigate terrain and East Campus with reusable data. Keep unsupported features clearly labeled.
5. Verify the whole journey, refresh dates, test failure states, accessibility, mobile performance and offline behavior. Document real coverage and gaps. Deliver a tested build and updated handoff. No personal data in this phase.

---


**Handoff dated 17 December 2026, updated after session 4 the same day** · [Progress log](docs/PROGRESS.md) · [Public baseline at handoff](https://github.com/drohat38/duke-/tree/44f3205609ec8f2aea12910af6518d87336385f5) · [Research methods](knowledge/README.md) · [Read the first nine decisions](knowledge/Decisions.md) · [Coverage snapshot](knowledge/coverage.json)

This is the continuation brief for anyone finishing the project. Read the current branch and any later progress entries before acting. **There is no four-turn or sixteen-session deadline.** Those were earlier estimates. Work in substantial, independently useful increments until the guide works end to end. Preserve this history and update the status as the project evolves.

## The job

Build an unofficial, visual, interactive companion to a Duke undergraduate journey, beginning after admission in December 2026, through arrival in fall 2027, every semester and summer, graduation in 2031 and the transition out. It should work as a reference, a personal planner and a story about being a student. A new student should be able to open it on a phone, find what matters this week, discover something they never knew to ask about, compare real options, and save a plan they can change later.

Duke information lives in different places. The registrar can tell you when registration opens. A department can explain a prerequisite. A student can tell you why the walk from the bus, a lab meeting or tech week changed their plan. A mentor profile can reveal a route into research that never appears in an application guide. The value comes from connecting those facts at the moment someone needs to make a choice.

The project began as a roadmap. Early versions could open blank, and later summaries sounded promotional and offered little basis for deciding. A list of kayaking activities plus a claim that students loved Waves still leaves the real question unanswered. Would you prefer living away from campus with one group, or settling into your dorm and meeting people through an activity you can continue in September? Show what each choice costs in time, money, flexibility or opportunities, what participants actually experienced, and what remains uncertain.

The standard is a person who knows Duke well and shows their sources. Write in direct, specific language. Explain unfamiliar campus shorthand on first use. Put the conclusion and its most important exception first. Offer depth through expansion and comparison. Avoid generic inspiration, filler, prestige rankings and decorative scores. Keep ordinary life as visible as competitive programs.

## Where the work stands

| Milestone | What exists | What remains |
|---|---|---|
| [Public roadmap 42f9a19](https://github.com/drohat38/duke-/commit/42f9a19b985cf04812807dc0bb8924803264b615) | React, TypeScript, Vite, 37 guide entries at baseline, dated calendar, saved items, notes, backups, search, month filters, 21 orientation choices, schematic campus view, three story scenes, credited cover and script-free reader | The launch is much deeper than later years. The story is a single early branch. The schematic is unsuitable for directions. |
| [First institutional pass 8d88540](https://github.com/drohat38/duke-/commit/8d88540554270cec9fbb06a6c7c0b98877649948) | Collection scripts, local full-text search, public metadata, portable source finder. Initially 1,552 distinct texts on 69 hosts | Many subjects, archives, dynamic sites and student experiences were missed. |
| Session 4 (see [progress log](docs/PROGRESS.md)) | Scholars@Duke faculty inventory: 1,923 people who taught undergraduates or advised theses, 1,001 with undergraduate research supervision, 207 research-team leads, 308 lab pages, 467 theses linked to faculty, 4,442 catalog courses with a named instructor. Faculty & labs view, "Who has taught it" on course pages, instructor search | Labs that profiles do not link, student notes joined to faculty/courses/groups, recruiting calendars, Pratt rules and AP equivalents, Fall 2027 timetable, map, story, visual identity |
| Session 3 (see [progress log](docs/PROGRESS.md)) | Complete 2026–27 bulletin catalog (7,467 courses, 156 programs) with prerequisite links and exact PDF pages; Fall 2026 and Spring 2027 sections from DukeHub's public search; all 808 DukeGroups listings reconciled to Duke's type counts; 1,088 DukeSpace honors theses with advisors; 153 sourced notes on arrival, funding, clinical and arts. New Courses, four-year plan, Groups and Research views, a next-dates panel, backups that include the course plan, and catalog tests | Labs and faculty inventory, student notes joined to courses and groups, recruiting and audition calendars, Pratt rules and AP equivalents in the planner, Fall 2027 timetable when published, map, story and visual identity |
| [Second pass 44f3205](https://github.com/drohat38/duke-/commit/44f3205609ec8f2aea12910af6518d87336385f5) | Removed 21 staff vacancies, added 829 new text fingerprints, expanded advising and student life. Added a student guide with nine decision areas and 107 notes | The two research tools still run separately from the roadmap. There is no comprehensive course or club inventory, automatic refresh, or full four-year integration. |

**There are two editions.** This public repository contains generic reference content. A separate personalized working copy has existed outside it, with additional guide entries and dates. Its earlier source bundle, planning notes and Git history can contain personal details. Never push that history, copy the private tree over public main, or commit identifiable records, inbox content, backups or raw crawls. Start from the remote public branch. If private materials are available and authorized, compare individual features and port only generic improvements. Keep personal plans in local state or a separate private export. If the private copy is unavailable, continue the public work. Do not assume the previous machine or its credentials are available.

## First hour in a new environment

1. Check the current date and remote head, read recent commits and inspect working changes. Preserve existing edits. Read [README](README.md), [knowledge/README](knowledge/README.md), [the decision guide](knowledge/Decisions.md), and the tests. Search for newer progress notes before following this snapshot.
2. Run the existing public app and both research tools **before regenerating data**. Take a quick inventory of what renders on a phone and desktop. Confirm the saved-plan and script-free paths work. Record baseline failures.
3. Choose a measurable goal and implement it. A strong first increment is a reproducible undergraduate catalog inventory with one working path from a real course to its prerequisites, likely term, student evidence, relevant mentor or arts opportunity, and a saved semester plan. Start collecting the broader inventory in parallel where practical. Show what remains missing.
4. Save tested work and a short continuation record with what changed, sources, tests, gaps, next action and exact paths. Verify the remote files. Continue without waiting for routine decisions. Ask only for a material preference, required access or authorization when genuinely needed.

### Build and test

Use Node 22.12 or later, Python 3.11 or later with SQLite FTS5, and Poppler for PDF extraction. Commands assume a fresh checkout. Use a virtual environment for Python. Set CHROMIUM to a working executable if Playwright's own browser is unavailable. The previous workspace used a temporary Chromium binary. That path is disposable.

```sh
git status --short --branch
git log -5 --oneline
npm ci
npx playwright install chromium
npm run build
npm test
```

Run the two knowledge tests **from their own directory** because they resolve HTML from the working directory. The complete sequence for those tests is below.

```sh
cd knowledge
node test.mjs
node check-students.mjs
python -m venv private/venv
. private/venv/bin/activate
python -m pip install -r requirements.txt
```

The root build type-checks, bundles and runs [portable.mjs](portable.mjs). Open the resulting dist/index.html directly as well as running the development server. The portable build inserts the React-rendered reading edition before interactive JavaScript. Retain the reader until the app mounts successfully. An empty screen in a file preview was an actual regression. The standalone knowledge HTML tools require JavaScript. The Markdown decision guide is their current readable alternative.

### File map and fragile assumptions

- Session 4 faculty pipeline, run from knowledge/: `python faculty/scholars_fetch.py sitemaps`, `python faculty/scholars_fetch.py teaching` (about 90 minutes, cached in private/scholars), `python faculty/scholars.py`, `python faculty/scholars_fetch.py api` (about 60 minutes), `python faculty/scholars.py`, then `python export.py`. Scholars@Duke terms forbid bulk redistribution and require credit: keep the export to the fields scholars.py documents, never export mentoring text (it names students), and keep the credit line in every view.
- Session 3 data pipeline, run from knowledge/: `python catalog/bulletin.py` (downloads and parses the bulletin PDF into catalog/courses.json, programs.json, report.json), `python catalog/dukehub.py 1980 1990` (term codes from DukeHub's options; about 15 minutes, cached in private/dukehub), `python orgs/dukegroups.py`, `python research/dukespace.py`, then `python export.py` to write src/data/*.json. export.py refuses to shrink any dataset by more than 10% unless ALLOW_SHRINK=1. Curated research notes live in knowledge/research/curated/*.json and must be grepped for personal details before commit.
- src/data.ts loads the data lazily; src/Courses.tsx, src/coursePlan.ts, src/Groups.tsx, src/Research.tsx and src/Upcoming.tsx are the new views. Routes are `#Mode/chapter/encodedId` (e.g. `#Courses/0/CHEM%20201DL`, `#Courses/0/program:U-BIO-BS`, `#Groups/0/hoof-n-horn`, `#Research/0/clinical:...`). The course plan uses localStorage key duke.courses.v1.

- [src/main.tsx](src/main.tsx) handles navigation, search and application state. [src/guide.ts](src/guide.ts) uses tuples containing id, chapter, when, title, body and optional source key. Preserve IDs while migrating to richer records. The review date is currently global.
- [src/Plan.tsx](src/Plan.tsx) holds the date table, local planner, calendar and backup logic. Preserve the duke.atlas.v2 storage key and v1 migration. Add schema migrations, restore preview, duplicate handling and recovery tests before large changes. JSON exports can contain private text. Keep calendar exports minimal.
- [src/projects.ts](src/projects.ts) and [src/Compare.tsx](src/Compare.tsx) support comparing up to three orientation projects. Add direct evidence links and specific tradeoffs there. [src/Atlas.tsx](src/Atlas.tsx), [src/story.ts](src/story.ts), [src/Reader.tsx](src/Reader.tsx), [src/Cover.tsx](src/Cover.tsx), [src/Sky.tsx](src/Sky.tsx) and [src/style.css](src/style.css) are the visual starting points.
- [tests/ui.mjs](tests/ui.mjs) covers phone and desktop, the reader without scripts, plans, restore, calendar, routes and orientation comparisons. Some assertions use exact fixture counts. When changing inventory, replace obsolete counts with independently derived checks and known examples. Preserve the behavior being tested.
- [knowledge/index.json](knowledge/index.json) contains compact rows of title, canonical URL, keywords, editorial note, UTC check date and text fingerprint. [knowledge/notes.json](knowledge/notes.json) is editorial input. The public file has no full source bodies. A changed fingerprint means the extracted text changed, not necessarily a change in policy.
- [knowledge/students.json](knowledge/students.json) is the manually curated student evidence input. [knowledge/assemble.py](knowledge/assemble.py) joins it to official links by URL suffix and topic position. Reordering topics or adding one requires updating the parallel links list. Move to stable topic and source IDs. Edit the templates and inputs, then regenerate the outputs. The two HTML files embed their data.

## How the research was done and how to continue it

### Institutional material

Used existing references, targeted web searches, department roots, outgoing links, robots rules, XML sitemaps and selected follow-up URL lists. The Python collector uses Requests, Beautiful Soup, lxml and pdftotext. It groups by host, throttles requests within each host, follows limited same-host redirects, prioritizes relevant paths, skips many dynamic and profile URLs, rejects very short or error pages, and limits downloads to 8 MB. It caches JSON privately with a default seven-day lifetime. Direct mode can use an explicit seed list. Read [collect.py](knowledge/collect.py) before scaling. Cross-domain redirects, larger PDFs, JavaScript catalogs and nested sitemaps need separate review. Respect access controls, site rules, reasonable request rates and content rights.

[build.py](knowledge/build.py) rebuilds the local SQLite FTS5 table, deduplicates by extracted body fingerprint, computes keyword summaries and emits the public index, coverage report and HTML. The current snapshot has 2,684 cached URL outcomes, 2,448 extractions, 21 excluded jobs, 67 duplicates, **2,360 distinct texts across 74 hosts including 21 PDFs**, and 236 failures. Of the failures, 166 were short or error pages, 32 redirects, 30 missing, five forbidden, two oversized and one robots exclusion. 59,201 candidate addresses include duplicates, stale links, unrelated items and attempted URLs. There is no defensible percentage of all Duke information collected.

**Rebuild hazard.** The private cache, database, error list and frontier were intentionally left out of Git. Running build.py against an empty or partial cache can replace good public files with an empty or incomplete index. A default crawl also misses earlier targeted passes. Back up the published snapshot, use an isolated staging copy, validate counts and diff by URL and fingerprint before promotion. Add a guard against unexpected shrinkage. Generated files may contain page titles and keywords that need review. The previous pass caught unrelated hiring listings this way.

From knowledge/ in a staging copy, use the exact published URLs for a refresh. This is a new crawl, not a byte-identical reconstruction. To inspect the existing public snapshot, simply open search.html.

```sh
mkdir -p private
python -c "import json; print(*[r[1] for r in json.load(open('index.json'))],sep=chr(10))" > private/refresh.txt
DAYS=0 SEEDS=private/refresh.txt DIRECT=1 python collect.py
python build.py
python build.py '"incoming first-year undergraduate students"'
python assemble.py
node test.mjs
node check-students.mjs
```

Inspect private/errors.json, private/frontier.txt and the run log. A host blocked at the robots check may have no page error record. Preserve a safe manifest of future acquisition batches and review outcomes. Use official exports and documented public interfaces when available. Use a browser for interactive public listings, complete discussions, expandable pages and visual inspection if search misses material. Another AI session is unnecessary. A browser cannot guarantee exhaustive access.

### Lived experience

The student layer came from manual research, public r/duke discussions retrieved through search, College Confidential, Duke profiles and interviews, a public student post and a companion video link. The Duke crawler does not scrape Reddit. Direct Chronicle access returned 403. No full Chronicle survey was established. Some comments were available only as excerpts. No transcript was verified for the linked video. Revisit accessible archives, student media, transcripts, campus blogs, club sites and published survey methodology. Never report headlines as measured satisfaction or treat a recruiting post as a neutral review.

The 107 notes come from 90 URLs in 89 source families, including 57 Reddit threads and 23 research profiles. Of these notes, 74 summarize self-described experiences. Counts are not unique people or votes. Unknown dates remain unknown. Published success profiles cannot estimate admission rates. Separate historical pre-orientation from current orientation, old housing from QuadEx and curriculum before fall 2025 from the new first-year system. Keep both sides when students disagree.

For each claim store the original URL, publisher, publication and experience dates, relevant class or term, date checked, next review, evidence type, uncertainty, source family and links to the affected entities. Give competing interpretations where warranted. Use firsthand experience for practical consequences, official current pages for rules, and explicit editorial reasoning for recommendations. Compare satisfaction, friendship continuity, academic workload, access, cost and personal fit separately. Leave thin evidence unranked. Do not invent daily itineraries, grade distributions, dorm assignments or student quotes.

Examples worth preserving include the two Citizen participants who disagreed over leaving for Washington immediately after move-in, the student who missed other clubs’ deadlines while trying two selective groups, the two very different hospital volunteer assignments, and the chemistry faculty lunch that led to a research mentor. Each has a source in [Decisions.md](knowledge/Decisions.md). Make it possible to move directly from the account to a practical action and the governing Duke page.

## Remaining work, in recommended order

These are workstreams, not turn limits. Integrate small working pieces as you go so the evidence changes what a student can do in the app.

### 1. Academic choices and complete obtainable undergraduate catalog

- Start from the [Registrar](https://registrar.duke.edu/), [undergraduate bulletin](https://undergraduate.bulletins.duke.edu/), [Trinity](https://trinity.duke.edu/), [Pratt](https://pratt.duke.edu/) and department directories. Inventory every subject and compare source totals with imported rows. Separate active catalog, historical courses and actual term offerings. Record missing and gated fields. Capture cross-lists, title changes, descriptions, units, prerequisites, corequisites, curricular codes and restrictions. Where published, connect instructor, section times, location, grading basis, enrollment caps, labs and discussions to the correct term.
- Build a semester planner that can explain an apparent conflict, a prerequisite chain and the consequences of changing direction. Account for first-year writing, placement, transfer review, AP, language, major declaration, study away, professional prerequisites and summer alternatives. Distinguish Duke policy from individual graduate school requirements. Never award credit automatically where approval is required.
- Recheck all first-year pathways. The baseline collected all 16 published FOCUS cluster pages and 16 Constellation pages from the 2026 offerings. The 2027 list must be verified separately. Check Embark, housing, orientation and application commitments for the actual cohort. Review [Summer Engagement](https://students.duke.edu/info-for/students/incoming-students/summer-engagement/) for the Class of 2031 Blue Book. At handoff its release was still pending. Recheck near-term deadlines first, including the previously reported January 22, 2027 ED Embark preference deadline and binding consequence. Never carry a deadline forward by changing its year.

### 2. Research, clinical work and funded opportunities

- Connect questions and skills to labs, faculty, day-to-day mentors, publications, undergraduate projects, applications and funding. Cover cancer biology and immunotherapy, public health, health equity, statistics, implementation, engineering and humanities. Distinguish evidence a lab hosted an undergraduate from an open position. Report dates and actual contributions where documented. Never promise authorship or infer a mentor’s availability from a paper.
- Cover Muser, JobX, Bass Connections teams versus courses, summer research, assistantships, Data+, Code+, Story+, grants, DukeEngage, study away, innovation, fellowships and opportunities outside Durham. For each, answer who can apply, when they could start, time required, costs, stipends, transport, selection process and a realistic fallback.
- Compare volunteering, direct patient contact, shadowing, observer rules, paid clinical roles and EMS training. Verify hospital-specific restrictions. The [prehealth page](https://advising.duke.edu/prehealth/shadowing/) described a 2026–27 program hiatus. A later year needs fresh evidence. Provide options for a student with no car and an uncertain class schedule.

### 3. Student life and the full timeline

- Cover every month from admission through the first summer, then every semester, break and summer to graduation. Include registration windows, housing transitions, exams, recruiting, internships, study away, changing majors, senior deadlines, last traditions and alumni connections. Use separate fields for event, application, result and review dates. Use America/New_York for Durham and date-only values for all-day milestones.
- Compare every incoming orientation option, FOCUS seminar and Constellation path by actual activities, likely time away, accessibility, social structure, evidence quality and opportunity costs. For sparse reviews, show the gap and a question to ask. Do the same for East houses, West quad connections, room variation, dining, transportation, study spots, wellness and costs.
- Inventory obtainable student groups and distinguish active, dormant and uncertain. Include open-entry alternatives during selective recruiting, cultural and faith groups, community service, student media, independent social life, recreation, lifting, dance, athletics, basketball ticket rules, tenting, LDOC and lesser-known traditions. Include how to join, fees, audition windows, training, meeting rhythm and typical time conflicts.
- Give arts and ideas equal depth. Include Hoof ’n’ Horn, Duke Players, mainstage, stage crew and technical work, music ensembles, galleries, film, creative writing, drawing and ceramics, philosophy, faculty meals, reading groups and Durham venues. Follow a student from attending a show to working on one. Distinguish confirmed productions from past examples. Include free and low-cost days away from campus.

### 4. Bring the tools together

- One coherent experience should connect the journey, calendar, campus, search, comparisons, course plan, story, saved places and personal memories. Make a detail page addressable by URL and preserve filters and scroll when returning. A deadline should appear wherever its opportunity appears. A saved item should survive a content refresh. Add an exportable personal layer with migration and conflict recovery. Keep private data out of analytics, commits and public previews.
- Design for a phone first and a generous desktop layout. Preserve Newsreader, DM Sans, warm paper, deep blue and restrained brass accents where they work. Use deliberate editorial typography, photography, archival details and original illustrations. Give sections distinct visual identities. Avoid repetitive cards, generic slogans, emoji grids and motion without purpose. Keep asset creator, source, permission, license, modifications and alt text. The root README credits the Chapel cover.
- Replace the schematic with verified locations, accessible list navigation, route estimates with assumptions, campus layers and nearby activities. Distinguish a stylized illustration from a real route. Use animation to show changes in place, season and time. Support native scrolling, keyboard controls, reduced motion, low-power fallback and lazy loading. Consider MapLibre, SVG, WebGL or a search worker only where they solve a measured problem.
- Expand Four Years at Duke into an explicitly fictional recurring student whose world changes. Preserve the blue jacket, sketchbook, desk and first dinner choice. Explore a missed audition, rejection, a low-energy Friday, a research decision, friendships, homesickness, money, a changed major and the final walk. Let choices alter later scenes, converge and replay without scoring the person. A desk object can open a real opportunity or place. Give every scene a text equivalent and keep sound off by default. Never pass fiction off as student testimony.

## What counts as complete

A polished screenshot, a large page count and a passing build are each insufficient alone. Test these tasks on the running product.

1. An admitted student can see the next confirmed action, its source, who it applies to, what is pending and what changes if they choose a coastal first semester.
2. Compare three orientation programs, inspect conflicting participant accounts, return without losing choices, save one and export a reminder. A user can tell where evidence is weak.
3. Build a realistic first term combining a linked academic program, science lab, humanities interest, rehearsal and East–West travel. Identify an impossible combination and repair it. Include a slower alternative.
4. Find a cross-listed course, a lab course, a philosophy seminar and a course missing from the current timetable. Reconcile imported totals by subject and demonstrate that unavailable sections cannot masquerade as confirmed.
5. Find a plausible research mentor, evidence of undergraduate involvement, a separate funding route, the earliest eligible term and a fallback after no response. Explain how two superficially similar hospital roles differ.
6. Plan an ordinary car-free Saturday on a stated budget. Find an open group after rejection, a backstage role, a free workshop, a student tradition and an accessible route.
7. Navigate every year and summer, replay a story branch, save and restore notes, test with scripts disabled, test the portable file offline and confirm a source refresh does not erase personal history.
8. Audit links, outdated cohort labels, source rights, duplicates, privacy, accessibility, empty states and speed. Verify both clean install and migration. Publish a coverage table with denominators wherever obtainable. Explicitly identify access-limited data and remaining uncertainty.

## Maintenance and return review

The current repo does not run scheduled updates. Design a repeatable staged refresh with a change report. Review urgent dates frequently in season, offerings each registration cycle, organizations each semester and historical material periodically. Keep old IDs resolvable. Flag disappearing pages for review. Avoid changing dates or opening statuses from a keyword alone. Do not send messages, submit applications, deploy personal material or create background services without authorization.

Before ending each substantial increment, record the goal, files, evidence added, sources checked, tests, limitations and next step in a dated progress log. Give the user a short update with something they can open. Make progress between decisions. Do not hide real gaps behind high totals or continue collecting irrelevant material to inflate the count.

At completion, provide the exact review commit, links to the usable build and source, reproducible commands, screenshots on phone and desktop, coverage and exceptions, important product decisions, and a short list of the highest-risk remaining assumptions. The original reviewer should be able to inspect the diff from the baseline above and run the acceptance tasks without needing this conversation. A future review begins when the user returns with the work ready.

