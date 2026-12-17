import { useMemo, useState, useEffect, Fragment } from "react";
import { loadCatalog, loadFaculty, useData, termName, termSort, CODE_NAMES, type Person, type Taught } from "./data";
import { facultyHref } from "./Faculty";
import type { Catalog, Course, Program, Section } from "./data";
import { TERMS, useCoursePlan, checkPlan, progress, units, type TermKey } from "./coursePlan";

type Nav = { open: string; setOpen: (id: string) => void };
const PAGE = 40;

function pdfLink(cat: Catalog, page: number) {
  return cat.pdf + "#page=" + page;
}
function seats(rows: Section[]) {
  const main = rows.filter((s) => !["LAB", "DIS", "REC"].includes(s.component));
  const use = main.length ? main : rows;
  const cap = use.reduce((a, s) => a + (s.cap || 0), 0);
  const enrolled = use.reduce((a, s) => a + (s.enrolled || 0), 0);
  const wait = use.reduce((a, s) => a + (s.waitlist || 0), 0);
  return { cap, enrolled, wait, n: use.length };
}
function Fill({ cap, enrolled, wait }: { cap: number; enrolled: number; wait: number }) {
  if (!cap) return null;
  const pct = Math.min(100, Math.round((enrolled / cap) * 100));
  return (
    <span className="fill" title={`${enrolled} of ${cap} seats${wait ? `, ${wait} waiting` : ""}`}>
      <span style={{ width: pct + "%" }} data-full={enrolled >= cap || undefined} />
    </span>
  );
}
function CourseLink({ id, cat, go }: { id: string; cat: Catalog; go: (id: string) => void }) {
  const c = cat.byId.get(id);
  return (
    <button className="clink" onClick={() => go(id)} title={c?.title}>
      <span>{id}</span> {c && <em>{c.title}</em>}
    </button>
  );
}

export function Courses({ open, setOpen }: Nav) {
  const { data: cat, error } = useData(loadCatalog);
  const [tab, T] = useState<"catalog" | "plan">(open === "plan" ? "plan" : "catalog");
  const [q, Q] = useState("");
  const [subject, S] = useState("");
  const [code, K] = useState("");
  const [when, W] = useState("");
  const [chips, setChips] = useState<string[]>([]);
  const [shown, More] = useState(PAGE);
  const [scroll, setScroll] = useState(0);
  const planner = useCoursePlan();
  const { data: fac } = useData(loadFaculty);
  // Instructor names per course (Scholars@Duke), so a search for a person finds what they teach.
  const taughtNames = useMemo(() => {
    const m = new Map<string, string>();
    if (fac) for (const [id, rows] of fac.byCourse) m.set(id, rows.map((r) => r.p.name).join(" "));
    return m;
  }, [fac]);
  useEffect(() => More(PAGE), [q, subject, code, when, chips]);
  useEffect(() => {
    if (open === "plan") T("plan");
  }, [open]);
  const results = useMemo(() => {
    if (!cat) return [];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const latest = cat.terms[cat.terms.length - 1];
    return cat.courses.filter((c) => {
      if (subject && c.subject !== subject) return false;
      if (code && !c.codes.includes(code)) return false;
      const secs = cat.sections.get(c.id) || [];
      if (when === "latest" && !secs.some((s) => s.term === latest)) return false;
      if (when === "either" && !secs.length) return false;
      if (when === "none" && secs.length) return false;
      if (chips.includes("Seminar") && !c.flags.includes("S")) return false;
      if (chips.includes("Lab") && !c.flags.includes("L")) return false;
      if (chips.includes("FOCUS") && !c.flags.includes("F")) return false;
      if (chips.includes("Constellations") && !c.flags.includes("C")) return false;
      if (chips.includes("No prerequisites") && (c.prereqs.length || /prerequisite/i.test(c.description))) return false;
      if (chips.includes("100-level") && (c.level < 100 || c.level > 199)) return false;
      if (chips.includes("Cross-listed") && !c.cross.length) return false;
      if (!words.length) return true;
      const hay = (
        c.id + " " + c.id.replace(" ", "") + " " + c.title + " " + c.description + " " + cat.subjects[c.subject] + " " +
        [c.id, ...c.cross].map((x) => taughtNames.get(x) || "").join(" ")
      ).toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [cat, q, subject, code, when, chips, taughtNames]);

  if (error) return <p role="alert">The catalog could not be loaded.</p>;
  if (!cat) return <p className="loading">Opening the 2026–27 catalog…</p>;
  const go = (id: string) => {
    if (!open) setScroll(window.scrollY);
    setOpen(id);
    window.scrollTo(0, 0);
  };
  const back = () => {
    setOpen("");
    requestAnimationFrame(() => window.scrollTo(0, scroll));
  };
  if (open.startsWith("program:")) {
    const p = cat.programs.find((x) => "program:" + x.id === open);
    if (p) return <ProgramView p={p} cat={cat} go={go} back={back} />;
  }
  if (open && open !== "plan" && cat.byId.has(open))
    return <CourseView c={cat.byId.get(open)!} cat={cat} go={go} back={back} planner={planner} />;

  const latest = cat.terms[cat.terms.length - 1];
  return (
    <div className="courses">
      <div className="lede">
        <small>THE CATALOG　/　{cat.edition} BULLETIN</small>
        <h2>Every undergraduate course Duke lists</h2>
        <p>
          {cat.courses.length.toLocaleString()} courses across {Object.keys(cat.subjects).length} subjects, taken from the
          official bulletin, plus every undergraduate section DukeHub published for {cat.terms.join(" and ")} (seats as of{" "}
          {cat.collected}). The bulletin says what can run. The timetable says what did.
        </p>
      </div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === "catalog"} onClick={() => T("catalog")}>
          Catalog
        </button>
        <button role="tab" aria-selected={tab === "plan"} onClick={() => T("plan")}>
          Four-year plan · {Object.values(planner.plan.terms).flat().length}
        </button>
      </div>
      {tab === "plan" ? (
        <Planner cat={cat} planner={planner} go={go} />
      ) : (
        <>
          <input
            type="search"
            placeholder="Search titles, descriptions, numbers or instructors (e.g. 'cancer', 'PHIL 103S')"
            aria-label="Search courses"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
          <div className="selects">
            <label>
              Subject
              <select value={subject} onChange={(e) => S(e.target.value)}>
                <option value="">All subjects</option>
                {Object.entries(cat.subjects)
                  .sort((a, b) => a[1].localeCompare(b[1]))
                  .map(([k, v]) => (
                    <option key={k} value={k}>
                      {v} ({k})
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Curriculum code
              <select value={code} onChange={(e) => K(e.target.value)}>
                <option value="">Any</option>
                {Object.entries(CODE_NAMES).map(([k, v]) => (
                  <option key={k} value={k}>
                    {k} · {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Timetable
              <select value={when} onChange={(e) => W(e.target.value)}>
                <option value="">Catalog and timetable</option>
                <option value="latest">Has a {latest} section</option>
                <option value="either">Ran in {cat.terms.join(" or ")}</option>
                <option value="none">Catalog only, no recent section</option>
              </select>
            </label>
          </div>
          <div className="filters">
            {["Seminar", "Lab", "100-level", "No prerequisites", "Cross-listed", "FOCUS", "Constellations"].map((k) => (
              <button
                key={k}
                aria-pressed={chips.includes(k)}
                onClick={() => setChips(chips.includes(k) ? chips.filter((x) => x !== k) : [...chips, k])}
              >
                {k}
              </button>
            ))}
          </div>
          <p className="count" aria-live="polite">
            {results.length.toLocaleString()} {results.length === 1 ? "course" : "courses"}
          </p>
          <ol className="results">
            {results.slice(0, shown).map((c) => {
              const secs = cat.sections.get(c.id) || [];
              const now = secs.filter((s) => s.term === latest);
              const st = seats(now);
              return (
                <li key={c.id}>
                  <button onClick={() => go(c.id)}>
                    <span className="cid">{c.id}</span>
                    <b>{c.title}</b>
                    <span className="meta">
                      {c.offered || "Offering pattern not stated"}
                      {c.codes.length ? " · " + c.codes.join(" ") : ""}
                      {now.length
                        ? ` · ${latest}: ${st.n} section${st.n === 1 ? "" : "s"}`
                        : secs.length
                          ? ` · ran ${secs[0].term}`
                          : " · no recent section"}
                    </span>
                    {now.length > 0 && <Fill {...st} />}
                  </button>
                </li>
              );
            })}
          </ol>
          {results.length > shown && (
            <button className="more" onClick={() => More(shown + PAGE * 2)}>
              Show more ({(results.length - shown).toLocaleString()} left)
            </button>
          )}
          {!results.length && <p>No course matches. Try fewer words or clear a filter.</p>}
        </>
      )}
    </div>
  );
}

function PrereqMap({ c, cat, go }: { c: Course; cat: Catalog; go: (id: string) => void }) {
  const up = c.prereqs;
  const up2 = [...new Set(up.flatMap((p) => cat.byId.get(p)?.prereqs || []))].filter((x) => !up.includes(x)).slice(0, 8);
  const down = c.leadsTo.slice(0, 14);
  if (!up.length && !down.length) return null;
  return (
    <div className="chain" aria-label="Prerequisite map" style={{ ["--cols" as string]: up2.length ? 4 : 3 }}>
      {up2.length > 0 && (
        <div>
          <small>BEFORE THAT</small>
          {up2.map((id) => (
            <CourseLink key={id} id={id} cat={cat} go={go} />
          ))}
        </div>
      )}
      <div>
        <small>{c.flags.includes("R") ? "RECOMMENDED BEFOREHAND" : "NAMED AS PREREQUISITES"}</small>
        {up.length ? up.map((id) => <CourseLink key={id} id={id} cat={cat} go={go} />) : <p>None named.</p>}
      </div>
      <div className="here">
        <small>THIS COURSE</small>
        <span>{c.id}</span>
      </div>
      <div>
        <small>COURSES THAT NAME IT ({c.leadsTo.length})</small>
        {down.length ? down.map((id) => <CourseLink key={id} id={id} cat={cat} go={go} />) : <p>None found.</p>}
        {c.leadsTo.length > down.length && <p>+ {c.leadsTo.length - down.length} more</p>}
      </div>
    </div>
  );
}

function CourseView({
  c,
  cat,
  go,
  back,
  planner,
}: {
  c: Course;
  cat: Catalog;
  go: (id: string) => void;
  back: () => void;
  planner: ReturnType<typeof useCoursePlan>;
}) {
  const { data: fac } = useData(loadFaculty);
  const secs = cat.sections.get(c.id) || [];
  const [term, setTerm] = useState<TermKey>(planner.termOf(c.id) || "F27");
  const planned = planner.termOf(c.id);
  const taughtBy = useMemo(() => {
    if (!fac) return [];
    // Instructors of this number and of its cross-listings, newest teaching first.
    const by = new Map<string, { p: Person; t: Taught; via: string }>();
    for (const id of [c.id, ...c.cross])
      for (const { p, t } of fac.byCourse.get(id) || []) {
        const old = by.get(p.slug);
        if (!old || termSort(t.terms[0] || "S00") > termSort(old.t.terms[0] || "S00")) by.set(p.slug, { p, t, via: id });
      }
    return [...by.values()].sort((a, b) => termSort(b.t.terms[0] || "S00") - termSort(a.t.terms[0] || "S00"));
  }, [fac, c]);
  const progs = c.programs.map((i) => cat.programs[i]);
  return (
    <div className="detail">
      <button className="back" onClick={back}>
        ← All courses
      </button>
      <small>
        {cat.subjects[c.subject]?.toUpperCase()}　/　{c.id}
      </small>
      <h2>{c.title}</h2>
      <dl className="facts">
        <div>
          <dt>Credits</dt>
          <dd>{c.units}</dd>
        </div>
        <div>
          <dt>Typically offered</dt>
          <dd>{c.offered || "Not stated"}</dd>
        </div>
        <div>
          <dt>Curriculum</dt>
          <dd>{c.codes.length ? c.codes.map((k) => `${k} (${CODE_NAMES[k]})`).join(", ") : "No A&S codes"}</dd>
        </div>
        <div>
          <dt>Format</dt>
          <dd>
            {[
              c.flags.includes("S") && "Seminar",
              c.flags.includes("L") && "Lab",
              c.flags.includes("F") && "FOCUS cohort",
              c.flags.includes("C") && "Constellation cohort",
              c.flags.includes("Y") && "Century course",
              c.flags.includes("P") && "Consent or application mentioned",
              c.flags.includes("U") && "Pass/fail grading",
            ]
              .filter(Boolean)
              .join(" · ") || "Standard course"}
          </dd>
        </div>
      </dl>
      <p className="desc">{c.description || "The bulletin gives no description; topics vary by term."}</p>
      <p className="source">
        <a href={pdfLink(cat, c.page)} target="_blank" rel="noreferrer">
          Bulletin {cat.edition}, page {c.page} ↗
        </a>
        {c.legacy.length > 0 && <span> · Older Trinity codes: {c.legacy.join(", ")}</span>}
      </p>

      <div className="planbox">
        {planned ? (
          <p>
            In your plan for <b>{TERMS.find(([k]) => k === planned)![1]}</b>.
          </p>
        ) : (
          <p>Not in your plan.</p>
        )}
        <label>
          Term{" "}
          <select aria-label="Plan term" value={term} onChange={(e) => setTerm(e.target.value as TermKey)}>
            {TERMS.map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <button onClick={() => planner.add(term, c.id)}>{planned ? "Move" : "Add to plan"}</button>
        {planned && (
          <button className="quiet" onClick={() => planner.remove(c.id)}>
            Remove
          </button>
        )}
        <label className="check">
          <input type="checkbox" checked={planner.plan.credit.includes(c.id)} onChange={() => planner.toggleCredit(c.id)} /> I
          already have credit or placement
        </label>
      </div>

      <h3>Before and after</h3>
      <PrereqMap c={c} cat={cat} go={go} />
      {!c.prereqs.length && !c.leadsTo.length && <p>The bulletin names no prerequisite and no later course names this one.</p>}
      {c.coreqs.length > 0 && (
        <p>
          Corequisites mentioned:{" "}
          {c.coreqs.map((id) => (
            <CourseLink key={id} id={id} cat={cat} go={go} />
          ))}
        </p>
      )}
      {c.exclusions.length > 0 && (
        <p>
          Not open if you have taken:{" "}
          {c.exclusions.map((id) => (
            <CourseLink key={id} id={id} cat={cat} go={go} />
          ))}
        </p>
      )}
      <p className="note">
        Links come from course numbers in the bulletin's prerequisite sentence. Whether they are alternatives (or) or all
        required (and) is in the description text above.
      </p>

      {c.cross.length > 0 && (
        <>
          <h3>Also listed as</h3>
          <p>
            {c.cross.map((id) => (
              <CourseLink key={id} id={id} cat={cat} go={go} />
            ))}
          </p>
          <p className="note">Cross-listed numbers are the same class. Choose the number that counts toward your program.</p>
        </>
      )}

      <h3>On the timetable</h3>
      {secs.length ? (
        cat.terms.map((t) => {
          const rows = secs.filter((s) => s.term === t);
          if (!rows.length)
            return (
              <p key={t}>
                <b className="term">{t}</b> No section.
              </p>
            );
          return (
            <Fragment key={t}>
              <p>
                <b className="term">{t}</b> {rows.length} section{rows.length === 1 ? "" : "s"}. Seats as of {cat.collected}.
              </p>
              <div className="table" role="table" aria-label={t + " sections"}>
                {rows.map((s) => (
                  <div role="row" key={s.section + s.component}>
                    <span role="cell">
                      {s.component} {s.section}
                    </span>
                    <span role="cell">{s.days ? `${s.days} ${s.start}–${s.end}` : "Time not listed"}</span>
                    <span role="cell">{s.instructors || "Instructor not shown"}</span>
                    <span role="cell">
                      {s.cap ? `${s.enrolled}/${s.cap}` : "—"}
                      {s.waitlist ? ` · ${s.waitlist} waiting` : ""}
                      <Fill cap={s.cap} enrolled={s.enrolled} wait={s.waitlist} />
                    </span>
                    {s.topic && <span role="cell" className="topic">Topic: {s.topic}</span>}
                  </div>
                ))}
              </div>
            </Fragment>
          );
        })
      ) : (
        <p>
          No undergraduate section in {cat.terms.join(" or ")}. Treat this as a catalog listing until it appears on a
          published timetable.
        </p>
      )}

      {fac && (
        <>
          <h3>Who has taught it</h3>
          {taughtBy.length ? (
            <>
              <ul className="taught">
                {taughtBy.map(({ p, t, via }) => (
                  <li key={p.slug}>
                    <a href={facultyHref(p.slug)}>
                      <b>{p.name}</b>
                    </a>{" "}
                    <span className="meta">
                      {p.unit} · {t.terms.slice(0, 3).map(termName).join(", ")}
                      {t.terms.length > 3 ? ` and ${t.terms.length - 3} earlier` : ""}
                      {via !== c.id ? ` · as ${via}` : ""}
                      {p.research && " · has supervised undergraduate research"}
                      {p.theses.length > 0 && ` · ${p.theses.length} honors ${p.theses.length === 1 ? "thesis" : "theses"} advised`}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="note">
                From Scholars@Duke teaching lists ({fac.collected}). DukeHub's public search hides instructors, so who teaches a
                future section is not known until registration.
              </p>
            </>
          ) : (
            <p className="note">
              No Scholars@Duke profile lists this course in recent terms. Graduate students, visiting and adjunct instructors
              often have no profile.
            </p>
          )}
        </>
      )}

      {progs.length > 0 && (
        <>
          <h3>Programs whose requirements name it</h3>
          <div className="plist">
            {progs.map((p) => (
              <button key={p.id} onClick={() => go("program:" + p.id)}>
                {p.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function linkify(text: string, cat: Catalog, go: (id: string) => void) {
  const parts = text.split(/\b([A-Z][A-Z&]{1,12} \d{1,3}[A-Z]{0,4})\b/g);
  return parts.map((p, i) =>
    i % 2 && cat.byId.has(p) ? (
      <button key={i} className="inline" onClick={() => go(p)}>
        {p}
      </button>
    ) : (
      p
    ),
  );
}

function ProgramView({ p, cat, go, back }: { p: Program; cat: Catalog; go: (id: string) => void; back: () => void }) {
  return (
    <div className="detail">
      <button className="back" onClick={back}>
        ← Back
      </button>
      <small>
        {p.kind.toUpperCase()}　/　{p.degree || p.kind}　/　{p.id}
      </small>
      <h2>{p.name}</h2>
      <p className="desc">{p.summary}</p>
      <p className="source">
        <a href={pdfLink(cat, p.page)} target="_blank" rel="noreferrer">
          Bulletin page {p.page} ↗
        </a>
        {p.website && (
          <>
            {" · "}
            <a href={"https://" + p.website.replace(/^https?:\/\//, "")} target="_blank" rel="noreferrer">
              Department page ↗
            </a>
          </>
        )}
      </p>
      <h3>Requirements as published</h3>
      <ul className="reqs">
        {p.requirements.map(([depth, text], i) => (
          <li key={i} style={{ marginLeft: depth * 18 }}>
            {linkify(text, cat, go)}
          </li>
        ))}
      </ul>
      <p className="note">
        Some programs list electives only in the degree audit. Use this to plan, then confirm with the director of
        undergraduate studies.
      </p>
    </div>
  );
}

function Planner({
  cat,
  planner,
  go,
}: {
  cat: Catalog;
  planner: ReturnType<typeof useCoursePlan>;
  go: (id: string) => void;
}) {
  const { plan } = planner;
  const { issues, termIssues } = useMemo(() => checkPlan(cat, plan), [cat, plan]);
  const prog = useMemo(() => progress(cat, plan), [cat, plan]);
  const [adding, A] = useState("");
  const [to, To] = useState<TermKey>("F27");
  const match = adding.trim().toUpperCase().replace(/^([A-Z&]+)\s*(\d)/, "$1 $2");
  const suggestions = adding.length > 1 ? cat.courses.filter((c) => c.id.startsWith(match) || c.title.toLowerCase().includes(adding.toLowerCase())).slice(0, 6) : [];
  const count = Object.values(plan.terms).flat().length;
  return (
    <div className="planner">
      <p>
        Plan by term. Checks use the 2026–27 bulletin: course-load limits, typical offering season, prerequisites named in the
        bulletin, First-Year Experience rules, and meeting times from the most recent schedule of the same season. Future
        timetables will differ. Your degree audit in DukeHub decides what counts.
      </p>
      {planner.warn && <p role="alert">Storage unavailable. This plan lasts until you close the page.</p>}
      <div className="adder">
        <label>
          Add a course
          <input value={adding} onChange={(e) => A(e.target.value)} placeholder="Number or title, e.g. CHEM 101DL" />
        </label>
        <label>
          to{" "}
          <select value={to} onChange={(e) => To(e.target.value as TermKey)}>
            {TERMS.map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      {suggestions.length > 0 && (
        <div className="plist">
          {suggestions.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                planner.add(to, c.id);
                A("");
              }}
            >
              + {c.id} {c.title}
            </button>
          ))}
        </div>
      )}
      <Progress prog={prog} />
      <div className="terms">
        {TERMS.map(([k, label]) => {
          const ids = plan.terms[k] || [];
          const total = ids.reduce((s, id) => s + (cat.byId.get(id) ? units(cat.byId.get(id)!) : 0), 0);
          if (!ids.length && k[0] === "U") return null;
          return (
            <div key={k} className="term-col" role="group" aria-label={label}>
              <div className="th">
                <b>{label}</b>
                <span>{total ? total + " cr" : ""}</span>
              </div>
              {termIssues[k]?.map((x, i) => (
                <p key={i} className={"issue " + x.kind}>
                  {x.text}
                  {x.fix && <span> {x.fix}</span>}
                </p>
              ))}
              {ids.map((id) => {
                const c = cat.byId.get(id);
                return (
                  <div key={id} className="pc">
                    <button onClick={() => go(id)}>
                      <span className="cid">{id}</span> {c?.title}
                    </button>
                    <button aria-label={"Remove " + id} className="x" onClick={() => planner.remove(id)}>
                      ×
                    </button>
                    {issues[id]?.map((x, i) => (
                      <p key={i} className={"issue " + x.kind}>
                        {x.text}
                        {x.fix && <span> {x.fix}</span>}
                      </p>
                    ))}
                  </div>
                );
              })}
              {!ids.length && <p className="empty">Nothing planned.</p>}
            </div>
          );
        })}
      </div>
      {count > 0 && (
        <button className="quiet" onClick={() => confirm("Clear every course from the plan?") && planner.clear()}>
          Clear the course plan
        </button>
      )}
    </div>
  );
}

function Progress({ prog }: { prog: ReturnType<typeof progress> }) {
  return (
    <div className="progress" aria-label="Arts & Sciences Curriculum progress">
      <small>TRINITY ARTS &amp; SCIENCES CURRICULUM · PLANNED, NOT EARNED</small>
      <div className="bars">
        {Object.entries(prog.have).map(([k, v]) => (
          <div key={k} title={CODE_NAMES[k]}>
            <span>{k}</span>
            <span className="fill">
              <span style={{ width: Math.min(100, (v / 2) * 100) + "%" }} data-full={v >= 2 || undefined} />
            </span>
            <span>{v}/2</span>
          </div>
        ))}
      </div>
      <p>
        {prog.total} of 34 credits planned · Writing 120 {prog.writing120 ? "planned" : "not planned"} · {prog.wr} of 2 WR
        courses{prog.wr && !prog.wrLater ? " (one must come after first year)" : ""} · {prog.lg} LG course
        {prog.lg === 1 ? "" : "s"} (2–3 needed, depending on level)
        {prog.century ? ` · ${prog.century} Century course${prog.century === 1 ? "" : "s"} counted twice` : ""}. AP and
        transfer credit cannot meet these categories.
      </p>
    </div>
  );
}
