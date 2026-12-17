import { useMemo, useState, useEffect } from "react";
import { loadGroups, useData, type Group } from "./data";

const SHORT: Record<string, string> = {
  "Undergraduate RSO (Open Membership)": "Open",
  "Undergraduate RSO (Selective Membership)": "Selective",
  "Undergraduate RSO (Competition Group)": "Competition",
  "Undergraduate RSO (Greek)": "Greek",
  "Sport Clubs": "Sport club",
  DUU: "Union committee",
  "Living Learning Community": "Living-learning",
  "House/Quad Council": "House & quad",
  "Class Council": "Class council",
  "Student Government": "Student government",
  "Department Sponsored": "Department",
  "University Unit": "University office",
  "Student Affairs Unit": "Student Affairs",
  "Graduate/Professional RSO": "Graduate",
};
const MEANING: Record<string, string> = {
  Open: "Registered as open membership: anyone can join.",
  Selective: "Registered as selective: expect an application, audition, interview or tryout. Duke does not publish acceptance rates.",
  Competition: "Registered as a competition group: members are chosen to compete.",
  Greek: "Registered fraternity or sorority. Recruitment rules come from the councils, not this listing.",
  "Union committee": "A Duke University Union committee that programs events. Many take new members each fall.",
  "Sport club": "A club sport. Many hold tryouts; dues and travel costs vary.",
};
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function Groups({ open, setOpen }: { open: string; setOpen: (id: string) => void }) {
  const { data, error } = useData(loadGroups);
  const [q, Q] = useState("");
  const [type, T] = useState("All");
  const [cat, C] = useState("");
  const [grad, G] = useState(false);
  const [shown, More] = useState(60);
  useEffect(() => More(60), [q, type, cat, grad]);
  const cats = useMemo(
    () => [...new Set((data?.groups || []).flatMap((g) => g.category.split(", ").filter(Boolean)))].sort(),
    [data],
  );
  const rows = useMemo(() => {
    if (!data) return [];
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    return data.groups.filter((g) => {
      const s = SHORT[g.type] || g.type;
      if (!grad && s === "Graduate") return false;
      if (type !== "All" && s !== type) return false;
      if (cat && !g.category.split(", ").includes(cat)) return false;
      const hay = (g.name + " " + g.mission + " " + g.category).toLowerCase();
      return w.every((x) => hay.includes(x));
    });
  }, [data, q, type, cat, grad]);
  if (error) return <p role="alert">The group directory could not be loaded.</p>;
  if (!data) return <p className="loading">Opening the DukeGroups directory…</p>;
  const counts: Record<string, number> = {};
  for (const g of data.groups) counts[SHORT[g.type] || g.type] = (counts[SHORT[g.type] || g.type] || 0) + 1;
  const pick = data.groups.find((g) => slug(g.name) === open);
  return (
    <div className="groups">
      <div className="lede">
        <small>STUDENT GROUPS　/　DUKEGROUPS {data.checked}</small>
        <h2>Who you could spend your evenings with</h2>
        <p>
          All {data.groups.length} groups in Duke's public directory, with Duke's own label for whether membership is open or
          selective. A listing does not prove a group is active this year. Check for a recent event before planning around it.
        </p>
      </div>
      {pick ? (
        <GroupDetail g={pick} all={data.groups} back={() => setOpen("")} openOther={(g) => setOpen(slug(g.name))} />
      ) : (
        <>
          <input type="search" aria-label="Search groups" placeholder="Search names and missions (e.g. 'musical', 'EMS', 'lifting')" value={q} onChange={(e) => Q(e.target.value)} />
          <div className="filters">
            {["All", "Open", "Selective", "Competition", "Greek", "Sport club", "Union committee", "Living-learning", "House & quad", "Department"].map((k) => (
              <button key={k} aria-pressed={type === k} onClick={() => T(k)}>
                {k}
                {k !== "All" && counts[k] ? ` ${counts[k]}` : ""}
              </button>
            ))}
          </div>
          <div className="selects">
            <label>
              Category
              <select value={cat} onChange={(e) => C(e.target.value)}>
                <option value="">All categories</option>
                {cats.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={grad} onChange={(e) => G(e.target.checked)} /> Include graduate groups
            </label>
          </div>
          {type !== "All" && MEANING[type] && <p className="note">{MEANING[type]}</p>}
          <p className="count" aria-live="polite">
            {rows.length} groups
          </p>
          <ol className="results">
            {rows.slice(0, shown).map((g) => (
              <li key={g.name + g.type}>
                <button onClick={() => setOpen(slug(g.name))}>
                  <span className="cid">{SHORT[g.type] || g.type}</span>
                  <b>{g.name}</b>
                  <span className="meta">
                    {g.category || "No category"}
                    {g.closed ? " · not taking sign-ups in DukeGroups" : ""}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          {rows.length > shown && (
            <button className="more" onClick={() => More(shown + 120)}>
              Show more ({rows.length - shown} left)
            </button>
          )}
          {!rows.length && <p>No group matches.</p>}
        </>
      )}
    </div>
  );
}

function GroupDetail({ g, all, back, openOther }: { g: Group; all: Group[]; back: () => void; openOther: (g: Group) => void }) {
  const s = SHORT[g.type] || g.type;
  const cats = g.category.split(", ").filter(Boolean);
  const alternatives = all
    .filter((x) => x !== g && SHORT[x.type] === "Open" && x.category.split(", ").some((c) => cats.includes(c)))
    .sort((a, b) => b.category.split(", ").filter((c) => cats.includes(c)).length - a.category.split(", ").filter((c) => cats.includes(c)).length)
    .slice(0, 8);
  return (
    <div className="detail">
      <button className="back" onClick={back}>
        ← All groups
      </button>
      <small>{g.type.toUpperCase()}</small>
      <h2>{g.name}</h2>
      <p className="desc">{g.mission || "The group has not written a mission statement in DukeGroups."}</p>
      <dl className="facts">
        <div>
          <dt>How you join</dt>
          <dd>{MEANING[s] || "Not stated in the listing."}</dd>
        </div>
        <div>
          <dt>Category</dt>
          <dd>{g.category || "None given"}</dd>
        </div>
        <div>
          <dt>Membership text</dt>
          <dd>{g.membership || "None given"}{g.closed ? ". Sign-up through DukeGroups is closed right now." : ""}</dd>
        </div>
        {g.benefits && (
          <div>
            <dt>Benefits listed</dt>
            <dd>{g.benefits}</dd>
          </div>
        )}
      </dl>
      {g.website && (
        <p className="source">
          <a href={g.website.startsWith("http") ? g.website : "https://" + g.website} target="_blank" rel="noreferrer">
            Group website ↗
          </a>
        </p>
      )}
      {s !== "Open" && alternatives.length > 0 && (
        <>
          <h3>Open-membership groups in the same category</h3>
          <p className="note">A place to start this week, or after a rejection. Shared category, not a judged equivalent.</p>
          <div className="plist">
            {alternatives.map((a) => (
              <button key={a.name} onClick={() => openOther(a)}>
                {a.name}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
