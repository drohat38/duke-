# Progress log

Newest first. Each entry records the goal, what changed, evidence, tests, limits and the next step, so another session can resume without this conversation.

## 2026-12-17 · Session 3: catalog, timetable, groups, theses and sourced research notes

**Goal.** Replace sampled pages with complete, reconcilable inventories for the academic catalog and student groups. Connect courses to prerequisites, programs and real sections. Add sourced notes on the topics HANDOFF.md ranked next (arrival, funding, clinical, arts). Integrate all of it into the app and test it.

**Audit before work.** The baseline matched HANDOFF.md: 2,360 indexed documents on 74 hosts, 59,201 candidate URLs, 107 student notes from 90 URLs, 37 guide entries. `npm run build`, the 5 UI tests and both knowledge tests passed.

### What was added

| Dataset | Source | Count | Reconciliation |
|---|---|---|---|
| Courses | Official 2026–27 Undergraduate Bulletin PDF (3,546 pages, Coursedog bucket) | 7,467 distinct courses in 120 subjects | 7,469 course headers, 2 duplicates merged. Per-subject counts are checked in tests. 16 topics courses have no description in the bulletin. |
| Programs | Same PDF | 72 majors, 63 minors, 21 certificates | 26 programs (mostly minors) state requirements only in prose or the degree audit, so they name no course numbers. |
| Prerequisite links | Prerequisite sentences in course descriptions | 1,094 courses have prerequisite text; 893 resolve to catalog numbers | 237 of them only *recommend* the earlier course ("Recommended prerequisite: …"); the planner shows those as advice, not a missing requirement. The other 201 name things like "introductory biology". The and/or logic stays in the text. Renumbered courses (e.g. STA 199L in requirements vs STA 199CCL in the course list) are resolved by the bulletin's own suffix rules. |
| Sections | DukeHub public class search (no login), Fall 2026 and Spring 2027, undergraduate career | 7,569 sections from 107 subjects: Fall 2026 3,828 sections of 1,864 courses; Spring 2027 3,741 sections of 1,962 courses | 7,289 sections match a 2026–27 bulletin course number. The other 280 sections (257 course numbers) are undergraduate-numbered but not in the bulletin: 36 share a number with a bulletin course under a different suffix (e.g. MATH 219D), and 221 numbers are absent, likely special topics or courses added after publication. They are kept in the data but have no course page yet. Seats, wait lists and meeting times are a snapshot from 17 December 2026. The public search hides the instructor and room for every section. Fall 2027 is not published yet. |
| Student groups | DukeGroups (CampusGroups) public directory, every type page | 808 groups | Matches Duke's own type counts exactly: 343 open, 86 selective, 12 competition, 12 Greek undergraduate groups, plus 355 others. Officer names are dropped. |
| Undergraduate theses | DukeSpace DSpace 7 REST API, "Undergraduate Honors Theses and Student papers" | 1,088 theses, 608 with advisors, 519 distinct advisors | DukeSpace says 1,090; 2 did not return. Deposit is voluntary, so departments and years are undercounted. Student names are not published. |
| Sourced notes | Four research passes with a quote and URL per fact | arrival 34 items, funding 42, clinical 35, arts 42 | Facts are labelled verified-current, historical (earlier cycle), student-opinion or unverified. The Embark deadline was re-verified by hand against the live FAQ. |

### App changes

- **Courses** (`src/Courses.tsx`): search across all 7,467 courses; filters for subject, A&S curriculum code, timetable presence (latest term, either term, catalog only), seminar, lab, 100-level, no prerequisites, cross-listed, FOCUS and Constellations. Each course has an addressable URL (`#Courses/0/CHEM%20201DL`), bulletin facts, a link to the exact PDF page, a two-level prerequisite map and every course that names it, cross-listings, programs whose requirements name it, and every section in the two terms with seat fill. A panel linking a course's instructors to the theses they advised is built but stays hidden, because the public search withholds instructor names; it will appear if a source with instructors is added. Returning to the list keeps the search, filters and scroll position.
- **Program pages** with the published requirement tree; course numbers inside requirements are links.
- **Four-year plan** (`src/coursePlan.ts`): eleven terms from Fall 2027 to Spring 2031. Checks quote the bulletin: first-semester 4.5 cap, 5.5 without dean approval, 6.0 hard cap, 4.0 minimum, 2.5 in summer; typical offering season; prerequisites named in the bulletin and not planned earlier or marked as credit (worded as advice where the bulletin only recommends them); First-Year Experience courses outside first year; and time conflicts judged from the last schedule of the same season, with a repair suggestion. A tracker shows the six liberal arts categories (2.0 each, Century courses counted twice up to two), Writing 120, WR and LG courses, and credits toward 34. It is labelled "planned, not earned".
- **Groups** (`src/Groups.tsx`): all 808 groups, Duke's open/selective labels explained, category filter, graduate groups hidden by default, and for any non-open group the open-membership groups in the same category.
- **Research** (`src/Research.tsx`): thesis search with advisor pages, and the four sourced note sets with evidence badges, source links and an explicit "still unknown" line.
- **Journey**: four new dated entries (Embark ED preference Jan 22, 2027; orientation questionnaire May 31; scores and final report June 14; immunization forms June 15, flagged as an undated page). A "Next confirmed dates" panel shows the next three. All four also appear in the calendar export.
- **Backups** now include the course plan; restore validates it.
- **Portable build fix**: the inline bundle is now emitted as a module script because the lazy data chunks use `import.meta`.

### Personal information

The four research passes were briefed generically. Two outputs still contained a reference to the user's high school or first name; both were rewritten to generic wording before saving, and a grep for the name, school, city and organization runs clean on `knowledge/research/curated/`. Keep running that check on new research.

### Tests

At the end of the session `npm test` passed 10 of 10 (5 original UI tests, 5 catalog tests) and both knowledge checks passed (`knowledge/test.mjs`, `knowledge/check-students.mjs`, run with `CHROMIUM=/opt/pw-browsers/chromium`). `npm test` runs `tests/ui.mjs` (updated to derive counts from source) and the new `tests/catalog.mjs`: catalog reconciliation by subject; search, detail, cross-list, prerequisite navigation and return; a lab and philosophy seminar via filters and a catalog-only course; the planner's required and recommended prerequisite notes, both cleared by marking credit, a real time conflict found from the spring timetable and repaired by moving a course; backup carrying the plan; a selective group leading to open alternatives; thesis advisor pages and labelled evidence.

### Known limits

- Bulletin = catalog, not timetable. Future terms will differ. Seats are a snapshot.
- Prerequisite links are mentions, not boolean logic. AP equivalents are not mapped.
- Group listings do not prove activity this year; recruiting calendars are not captured.
- DukeHub's public search hides instructors and rooms, so courses are not yet linked to faculty or thesis advisors. Faculty need another source (department course pages or Scholars@Duke teaching lists). Any future match by name is surname + initial and must be labelled as such.
- Muser's robots.txt disallows all crawling, so Muser projects were not collected (three pages were opened while checking structure, then the site was left alone). Link to it instead.
- Reddit and the Chronicle refused direct requests from this environment.

### Next steps

1. Collect labs and faculty, including who teaches what: Scholars@Duke profiles, OpenAlex works for Duke authors in priority areas, and lab rosters that list undergraduates; join them to theses and courses.
2. Add the student notes (`knowledge/students.json`) to course, group and research pages by stable topic IDs.
3. Recruiting calendars and audition windows for selective groups and performing arts; tie them into the calendar.
4. Pratt requirements in the planner and an AP/IB equivalence table from the registrar.
5. Re-run `catalog/dukehub.py` when Fall 2027 appears (usually March) and replace same-season conflict estimates with the real schedule.
6. Campus map with verified coordinates; the story; visual identity per section.
