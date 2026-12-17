import { useMemo, useState, useEffect } from "react";
import { loadResearch, loadFaculty, useData, personKey, type Curated, type Thesis } from "./data";
import { Faculty, facultyHref } from "./Faculty";

const TOPICS: Record<string, [string, string]> = {
  faculty: ["Faculty & labs", "Who teaches undergraduates, who has supervised their research or theses, and which labs say so."],
  theses: ["Undergraduate theses", "Who has actually mentored Duke undergraduates, on what, and when."],
  funding: ["Funding & programs", "Grants, summer programs, fellowships and paid roles, with the earliest realistic term."],
  clinical: ["Clinical & prehealth", "Patient contact, EMS, shadowing and advising, compared role by role."],
  arts: ["Arts & ideas", "Performing, making and thinking with others, from audience to crew to lead."],
  arrival: ["Before arrival", "Every pre-arrival decision for the Class of 2031 that Duke has published."],
};
const STATUS: Record<string, string> = {
  "verified-current": "Verified current",
  historical: "Earlier cycle",
  "student-opinion": "Student opinion",
  unverified: "Unverified",
};
const LABELS: Record<string, string> = {
  who: "Who",
  eligibleYears: "Class years",
  earliest: "Earliest realistic start",
  deadline: "Deadline",
  date: "Date",
  amount: "Award",
  time: "Time",
  cost: "Cost",
  selection: "Selection",
  entry: "Entry",
  timing: "Timing",
  patientContact: "Patient contact",
  paid: "Paid?",
  access: "Getting there",
  howToJoin: "How to start",
  consequence: "What it changes",
  tradeoffs: "Trade-offs",
  fallback: "If not selected",
  gaps: "Still unknown",
};

export function Research({ open, setOpen }: { open: string; setOpen: (id: string) => void }) {
  const { data, error } = useData(loadResearch);
  const [topic, setTopic] = useState(() => open.split(":")[0] || "faculty");
  useEffect(() => {
    const t = open.split(":")[0];
    if (t && TOPICS[t]) setTopic(t);
  }, [open]);
  if (error) return <p role="alert">The research notes could not be loaded.</p>;
  if (!data) return <p className="loading">Opening research notes…</p>;
  const available = Object.keys(TOPICS).filter((t) => t === "theses" || t === "faculty" || data.curated[t]);
  return (
    <div className="research">
      <div className="lede">
        <small>RESEARCH &amp; OPPORTUNITIES</small>
        <h2>Evidence before applications</h2>
        <p>
          Each note separates what Duke currently publishes, what applied in an earlier cycle, and what students say. Read the
          source before acting. Nothing here guarantees a place, a reply or a stipend.
        </p>
      </div>
      <div className="tabs" role="tablist">
        {available.map((t) => (
          <button key={t} role="tab" aria-selected={topic === t} onClick={() => (setTopic(t), setOpen(t))}>
            {TOPICS[t][0]}
          </button>
        ))}
      </div>
      <p className="note">{TOPICS[topic][1]}</p>
      {topic === "faculty" ? (
        <Faculty open={open} setOpen={setOpen} />
      ) : topic === "theses" ? (
        <Theses theses={data.theses} open={open} setOpen={setOpen} />
      ) : (
        <Notes items={data.curated[topic]?.items || []} checked={data.curated[topic]?.checked} topic={topic} open={open} setOpen={setOpen} />
      )}
    </div>
  );
}

function Notes({ items, checked, topic, open, setOpen }: { items: Curated[]; checked?: string; topic: string; open: string; setOpen: (s: string) => void }) {
  const [q, Q] = useState("");
  const w = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = items.filter((i) => w.every((x) => JSON.stringify(i).toLowerCase().includes(x)));
  return (
    <>
      <input type="search" aria-label="Search notes" placeholder="Search these notes" value={q} onChange={(e) => Q(e.target.value)} />
      <p className="count">
        {rows.length} notes · researched {checked}
      </p>
      {rows.map((i) => {
        const id = topic + ":" + i.id;
        const isOpen = open === id;
        const counts: Record<string, number> = {};
        for (const f of i.facts) counts[f.status] = (counts[f.status] || 0) + 1;
        return (
          <div className="item note-item" key={i.id} id={"note-" + i.id}>
            <div className="line">
              <button aria-expanded={isOpen} onClick={() => setOpen(isOpen ? topic : id)}>
                <span>{String(i.kind || "").replace(/-/g, " ")}</span>
                <b>{i.title}</b>
                <span>{isOpen ? "−" : "+"}</span>
              </button>
            </div>
            {isOpen && (
              <aside>
                <p>{i.summary}</p>
                <dl className="facts">
                  {Object.entries(LABELS).map(([k, label]) => {
                    const v = i[k];
                    if (v == null || v === "" || (Array.isArray(v) && !v.length) || k === "gaps") return null;
                    return (
                      <div key={k}>
                        <dt>{label}</dt>
                        <dd>{Array.isArray(v) ? v.join(", ") : String(v)}</dd>
                      </div>
                    );
                  })}
                </dl>
                <h4>Evidence</h4>
                <ol className="evidence">
                  {i.facts.map((f, n) => (
                    <li key={n}>
                      <span className={"badge " + f.status}>{STATUS[f.status] || f.status}</span> {f.claim}
                      {f.applies ? <em> ({f.applies})</em> : null}{" "}
                      <a href={f.url} target="_blank" rel="noreferrer">
                        Source ↗
                      </a>
                    </li>
                  ))}
                </ol>
                {typeof i.gaps === "string" && i.gaps && (
                  <p className="gaps">
                    <b>Still unknown.</b> {i.gaps}
                  </p>
                )}
                <footer>{Object.entries(counts).map(([k, v]) => `${v} ${STATUS[k]?.toLowerCase() || k}`).join(" · ")}</footer>
              </aside>
            )}
          </div>
        );
      })}
    </>
  );
}

function Theses({ theses, open, setOpen }: { theses: Thesis[]; open: string; setOpen: (s: string) => void }) {
  const [q, Q] = useState("");
  const [dept, D] = useState("");
  const [since, S] = useState(2015);
  const [shown, More] = useState(30);
  const advisor = open.startsWith("theses:advisor:") ? open.slice(15) : "";
  useEffect(() => More(30), [q, dept, since, advisor]);
  const depts = useMemo(() => [...new Set(theses.map((t) => t.department).filter(Boolean))].sort(), [theses]);
  const rows = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    return theses.filter(
      (t) =>
        (!advisor || t.advisors.some((a) => personKey(a) === advisor)) &&
        (!dept || t.department === dept) &&
        (advisor || (t.year || 0) >= since) &&
        w.every((x) => (t.title + " " + t.abstract + " " + t.subjects.join(" ") + " " + t.advisors.join(" ")).toLowerCase().includes(x)),
    );
  }, [theses, q, dept, since, advisor]);
  const advisorName = advisor && theses.flatMap((t) => t.advisors).find((a) => personKey(a) === advisor);
  const { data: fac } = useData(loadFaculty);
  const matched = advisor && fac ? [...new Set(rows.flatMap((t) => fac.byThesis.get(theses.indexOf(t)) || []))] : [];
  return (
    <>
      {advisor ? (
        <div className="planbox">
          <p>
            Theses advised by <b>{advisorName}</b>: {rows.length}. Years {Math.min(...rows.map((r) => r.year || 9999))}–
            {Math.max(...rows.map((r) => r.year || 0))}. This shows past mentoring, not current openings.
          </p>
          {matched.map((p) => (
            <p key={p.slug}>
              Faculty page: <a href={facultyHref(p.slug)}>{p.name}</a>, {p.title}
            </p>
          ))}
          <button className="quiet" onClick={() => setOpen("theses")}>
            Show all theses
          </button>
        </div>
      ) : (
        <>
          <input type="search" aria-label="Search theses" placeholder="Search topics, methods or advisors (e.g. 'tumor', 'Durham', 'survey')" value={q} onChange={(e) => Q(e.target.value)} />
          <div className="selects">
            <label>
              Department
              <select value={dept} onChange={(e) => D(e.target.value)}>
                <option value="">All departments</option>
                {depts.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            <label>
              Since
              <select value={since} onChange={(e) => S(+e.target.value)}>
                {[2005, 2010, 2015, 2020, 2023].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </label>
          </div>
        </>
      )}
      <p className="count">
        {rows.length} theses. DukeSpace holds the theses students chose to deposit, so most departments and years are
        undercounted.
      </p>
      <ol className="theses">
        {rows.slice(0, shown).map((t) => (
          <li key={t.url}>
            <small>
              {t.year ?? "Undated"} · {t.department || "Department not recorded"}
            </small>
            <a href={t.url} target="_blank" rel="noreferrer">
              <b>{t.title}</b>
            </a>
            {t.abstract && <p>{t.abstract}</p>}
            {t.advisors.length > 0 && (
              <p className="advisors">
                Advised by{" "}
                {t.advisors.map((a, i) => (
                  <button key={a + i} className="inline" onClick={() => setOpen("theses:advisor:" + personKey(a))}>
                    {a}
                  </button>
                ))}
              </p>
            )}
          </li>
        ))}
      </ol>
      {rows.length > shown && (
        <button className="more" onClick={() => More(shown + 60)}>
          Show more ({rows.length - shown} left)
        </button>
      )}
    </>
  );
}
