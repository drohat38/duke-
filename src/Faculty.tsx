import { useEffect, useMemo, useState } from "react";
import {
  loadCatalog,
  loadFaculty,
  loadResearch,
  latestTerm,
  termName,
  termSort,
  useData,
  type Faculty as FacultyData,
  type Person,
} from "./data";

const PAGE = 30;
// Starting points across the university; each is just a search.
const TRY = ["cancer", "immunology", "global health", "health policy", "statistics", "biomedical engineering", "neuroscience", "economics", "philosophy", "theater", "entrepreneurship"];
const earliest = (p: Person) => p.courses.flatMap((t) => t.terms).sort((a, b) => termSort(a) - termSort(b))[0];
const role = (p: Person) => /\bstudent\b/i.test(p.title) ? "Student title" : /\bpostdoctoral|postdoc/i.test(p.title) ? "Postdoctoral" : /professor/i.test(p.title) ? "Professor title" : /lecturer|instructor|lecturing/i.test(p.title) ? "Other instructor" : "Other or unclear";
const CHIPS: [string, string, (p: Person) => boolean][] = [
  ["Supervised research", "Listed as instructor of an undergraduate independent study, research or thesis course", (p) => p.research],
  ["Research teams", "Has led a Bass Connections or similar undergraduate research team", (p) => p.team],
  ["Thesis advisor", "Named as advisor on an honors thesis in DukeSpace", (p) => p.theses.length > 0],
  ["Lab page", "Profile links a lab page", (p) => p.pages.some((x) => x[2] === "Lab Page")],
  ["Mentoring statement", "Profile says whom they mentor", (p) => !!p.available],
  ["Teaches seminars", "Has taught an undergraduate seminar (S suffix)", (p) => p.courses.some((t) => /^\S+ \d+[A-Z]*S/.test(t.id))],
  ["Active grant as PI", "Principal investigator on a grant that has not ended", (p) => (p.grants ?? 0) > 0],
];
const courseHref = (id: string) => "#Courses/0/" + encodeURIComponent(id);
export const facultyHref = (slug: string) => "#Research/0/" + encodeURIComponent("faculty:" + slug);

function evidence(p: Person) {
  const r = latestTerm(p, true);
  return [
    r && `research course ${termName(r)}`,
    p.team && "research team",
    p.theses.length && `${p.theses.length} ${p.theses.length === 1 ? "thesis" : "theses"} advised`,
    p.pages.some((x) => x[2] === "Lab Page") && "lab page",
    p.grants && `${p.grants} active grant${p.grants === 1 ? "" : "s"} as PI`,
  ].filter(Boolean) as string[];
}

export function Faculty({ open, setOpen }: { open: string; setOpen: (s: string) => void }) {
  const { data, error } = useData(loadFaculty);
  const slug = open.startsWith("faculty:") ? open.slice(8) : "";
  if (error) return <p role="alert">The faculty index could not be loaded.</p>;
  if (!data) return <p className="loading">Opening the faculty index…</p>;
  const p = slug && data.bySlug.get(slug);
  return <><div hidden={!!p}><FacultyList f={data} setOpen={setOpen}/></div>
    {p && <PersonView p={p} f={data} back={()=>setOpen("faculty")}/>}</>;
}

function FacultyList({ f, setOpen }: { f: FacultyData; setOpen: (s: string) => void }) {
  const [q, Q] = useState("");
  const [school, S] = useState("");
  const [title, setTitle] = useState("");
  const [unit, U] = useState("");
  const [chips, setChips] = useState<string[]>([]);
  const [shown, More] = useState(PAGE);
  useEffect(() => More(PAGE), [q, school, unit, chips, title]);
  const schools = useMemo(() => [...new Set(f.people.map((p) => p.school).filter(Boolean))].sort(), [f]);
  const units = useMemo(
    () => [...new Set(f.people.filter((p) => !school || p.school === school).map((p) => p.unit).filter(Boolean))].sort(),
    [f, school],
  );
  const rows = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    const tests = CHIPS.filter(([k]) => chips.includes(k)).map(([, , t]) => t);
    return f.people
      .filter(
        (p) =>
          (!title || role(p)===title) && (!school || p.school === school) &&
          (!unit || p.unit === unit) &&
          tests.every((t) => t(p)) &&
          w.every((x) =>
            (p.name + " " + p.title + " " + p.unit + " " + p.areas.join(" ") + " " + p.courses.map((t) => t.id).join(" "))
              .toLowerCase()
              .includes(x),
          ),
      )
      .sort((a, b) => evidence(b).length - evidence(a).length || a.name.localeCompare(b.name));
  }, [f, q, school, unit, chips, title]);
  return (
    <>
      <input
        type="search"
        aria-label="Search faculty"
        placeholder="Search names, research areas, departments or course numbers (e.g. 'cancer', 'GLHLTH', 'STA 199')"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      <p className="try">
        Try:{" "}
        {TRY.map((t) => (
          <button key={t} className="inline" onClick={() => Q(t)}>
            {t}
          </button>
        ))}
      </p>
      <div className="selects">
        <label>Profile role
          <select value={title} onChange={e=>setTitle(e.target.value)}>
            <option value="">All roles</option>
            {[...new Set(f.people.map(role))].sort().map(v=><option key={v}>{v}</option>)}
          </select>
        </label>
        <label>
          School
          <select value={school} onChange={(e) => (S(e.target.value), U(""))}>
            <option value="">All schools</option>
            {schools.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Department or unit
          <select value={unit} onChange={(e) => U(e.target.value)}>
            <option value="">All units</option>
            {units.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="filters">
        {CHIPS.filter(([, , t]) => f.people.some(t)).map(([k, why]) => (
          <button
            key={k}
            title={why}
            aria-pressed={chips.includes(k)}
            onClick={() => setChips(chips.includes(k) ? chips.filter((x) => x !== k) : [...chips, k])}
          >
            {k}
          </button>
        ))}
      </div>
      <p className="count" aria-live="polite">
        {rows.length.toLocaleString()} {rows.length === 1 ? "person" : "people"} who taught undergraduates recently or advised an
        honors thesis. Roles use profile titles. Research supervision is inferred from past teaching. Open positions are unknown.
      </p>
      <ol className="results people">
        {rows.slice(0, shown).map((p) => {
          const ev = evidence(p);
          return (
            <li key={p.slug}>
              <button onClick={() => setOpen("faculty:" + p.slug)}>
                <span className="cid">{p.unit || p.school || "Duke"}</span>
                <b>{p.name}</b>
                <span className="meta">
                  {p.title}
                  {ev.length ? " · " + ev.join(" · ") : ""}
                </span>
                {p.areas.length > 0 && <span className="meta areas">{p.areas.slice(0, 4).join(" · ")}</span>}
              </button>
            </li>
          );
        })}
      </ol>
      {rows.length > shown && (
        <button className="more" onClick={() => More(shown + PAGE * 2)}>
          Show more ({(rows.length - shown).toLocaleString()} left)
        </button>
      )}
      {!rows.length && <p>No one matches. Try fewer words or clear a filter.</p>}
      <p className="source">
        Source: {f.credit} Profiles read {f.collected}. Names, titles, units, courses and research areas only; open the profile
        for contact details and publications.
      </p>
    </>
  );
}

function PersonView({ p, f, back }: { p: Person; f: FacultyData; back: () => void }) {
  const { data: cat } = useData(loadCatalog);
  const { data: research } = useData(loadResearch);
  const research_ = p.courses.filter((t) => t.research);
  const teams = p.courses.filter((t) => t.team);
  const teaching = p.courses.filter((t) => !t.research && !t.team);
  const theses = research ? p.theses.map((i) => research.theses[i]).filter(Boolean) : [];
  const shared = useMemo(() => {
    // Colleagues who taught the same undergraduate courses: a way to find a second mentor in the same area.
    const seen = new Map<string, Person>();
    for (const t of teaching)
      for (const { p: o } of f.byCourse.get(t.id) || []) if (o.slug !== p.slug && seen.size < 8) seen.set(o.slug, o);
    return [...seen.values()];
  }, [p, f]);
  const lab = p.pages.filter((x) => x[2] === "Lab Page");
  return (
    <div className="detail">
      <button className="back" onClick={back}>
        ← All faculty
      </button>
      <small>
        {[p.school, p.unit].filter(Boolean).join("　/　").toUpperCase() || "DUKE"}
      </small>
      <h2>{p.name}</h2>
      <p className="lead">{p.title}</p>
      <dl className="facts">
        <div>
          <dt>Undergraduate courses</dt>
          <dd>{p.courses.length ? `${p.courses.length} since ${termName(earliest(p))}` : "None listed"}</dd>
        </div>
        <div>
          <dt>Research supervision</dt>
          <dd>{research_.length ? `Most recent ${termName(latestTerm(p, true)!)}` : "None listed"}</dd>
        </div>
        <div>
          <dt>Honors theses advised</dt>
          <dd>{p.theses.length ? `${p.theses.length} (name match)` : "None found"}</dd>
        </div>
        <div>
          <dt>Active grants as PI</dt>
          <dd>{p.grants === null ? "Not checked" : p.grants || "None listed"}</dd>
        </div>
      </dl>

      {p.mentoring.includes("undergraduates") && (
        <p className="note">Their Scholars@Duke mentoring summary mentions undergraduate mentees. Read it on the profile.</p>
      )}
      {p.available && (
        <blockquote className="said">
          <small>THEIR PROFILE SAYS</small>
          {p.available}
        </blockquote>
      )}

      <p className="source">
        <a href={"https://scholars.duke.edu/person/" + encodeURIComponent(p.slug)} target="_blank" rel="noreferrer">
          Scholars@Duke profile ↗
        </a>
        {[...lab, ...p.pages.filter((x) => x[2] !== "Lab Page")].map(([label, url, kind]) => (
          <span key={url}>
            {" · "}
            <a href={url} target="_blank" rel="noreferrer">
              {label || kind || new URL(url).host} ↗
            </a>
          </span>
        ))}
      </p>

      {p.areas.length > 0 && (
        <>
          <h3>Research areas</h3>
          <p>{p.areas.join(" · ")}</p>
        </>
      )}

      {research_.length > 0 && (
        <>
          <h3>Undergraduate research they have supervised</h3>
          <p className="note">
            Independent study, research and thesis courses list the faculty member who supervises the student. This shows
            they have taken undergraduates before; it does not show space this term.
          </p>
          <CourseRows rows={research_} titles={cat?.byId} />
        </>
      )}

      {teams.length > 0 && (
        <>
          <h3>Research teams they have led</h3>
          <p className="note">
            Bass Connections and similar teams mix faculty, graduate students and undergraduates on one project for a year or
            more. Undergraduates usually apply to the team; check the program's current call.
          </p>
          <CourseRows rows={teams} titles={cat?.byId} />
        </>
      )}

      {teaching.length > 0 && (
        <>
          <h3>Undergraduate courses they have taught</h3>
          <CourseRows rows={teaching} titles={cat?.byId} />
        </>
      )}

      {theses.length > 0 && (
        <>
          <h3>Honors theses they advised</h3>
          <p className="note">
            Matched from DukeSpace by surname and first name. Only theses students chose to deposit appear.
          </p>
          <ol className="theses">
            {theses.map((t) => (
              <li key={t.url}>
                <small>
                  {t.year ?? "Undated"} · {t.department || "Department not recorded"}
                </small>
                <a href={t.url} target="_blank" rel="noreferrer">
                  <b>{t.title}</b>
                </a>
              </li>
            ))}
          </ol>
        </>
      )}

      {shared.length > 0 && (
        <>
          <h3>Others who taught the same courses</h3>
          <ul className="plist">
            {shared.map((o) => (
              <li key={o.slug}>
                <a href={facultyHref(o.slug)}>
                  <b>{o.name}</b> {o.unit}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}

      <p>
        Paying for research time: see <a href="#Research/0/funding">funding and programs</a> for undergraduate research grants
        and summer programs, with eligibility by class year.
      </p>
      <div className="planbox">
        <p>
          <b>Before writing to them</b> (recommendation, not Duke policy): read the lab page and one recent paper, name the
          course or thesis that connects you, say how many hours a week you can give and for how many semesters, and ask whether
          a graduate student or postdoc supervises undergraduates day to day.
        </p>
      </div>
      <p className="source">Source: {f.credit} Read {f.collected}.</p>
    </div>
  );
}

function CourseRows({ rows, titles }: { rows: Person["courses"]; titles?: Map<string, { title: string }> }) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th>Course</th>
          <th>Terms listed</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((t) => (
          <tr key={t.id}>
            <td>
              {t.inCatalog ? <a href={courseHref(t.id)}>{t.id}</a> : <span title="Not in the 2026–27 bulletin">{t.id}</span>}{" "}
              {titles?.get(t.id)?.title}
            </td>
            <td>{t.terms.map(termName).join(", ")}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
