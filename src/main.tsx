import {Ask} from "./Ask";
import {Field} from "./Field";
import { Compare } from "./Compare";
import { projects } from "./projects";
import { createRoot } from "react-dom/client";
import { useState, useLayoutEffect } from "react";
import "@fontsource-variable/newsreader/wght.css";
import "@fontsource-variable/dm-sans/wght.css";
import "./style.css";
import { chapters, entries, sources, review } from "./guide";
import { Sky } from "./Sky";

import { Backup, Editor, Calendar, usePlan, status } from "./Plan";
import { Credits } from "./Cover";
import { Atlas } from "./Atlas";
import type { Entry } from "./guide";
import { Courses } from "./Courses";
import { Groups } from "./Groups";
import { Research } from "./Research";
import { Upcoming } from "./Upcoming";
const modes = [
  "Ask",
  "Journey",
  "Decisions",
  "Map",
  "Courses",
  "Research",
  "Groups",
  "Explore",
  "Calendar",
  "Story",
  "Saved",
];
function route() {
  const [m, c, ...rest] = (location.hash.slice(1) || (document.body.hasAttribute("data-ask") ? "Ask/0/" : document.body.hasAttribute("data-decisions") ? "Decisions/0/orientation" : document.body.hasAttribute("data-map") ? "Map/0/walk" : "")).split("/");
  const id = rest.length ? rest.join("/") : undefined;
  let open = id ?? (m ? "" : "gateway");
  try {
    open = decodeURIComponent(open);
  } catch {}
  return {
    mode: modes.includes(m) ? m : "Journey",
    chapter: chapters[+c] ? +c : 0,
    open,
  };
}
import { scenes } from "./story";
function App() {
  const [chapter, C] = useState(route().chapter),
    [mode, M] = useState(route().mode),
    [query, Q] = useState(""),
    [open, O] = useState(route().open),
    [filter, setFilter] = useState("All"),
    [scene, F] = useState(0);
  const [visited,Visit]=useState(mode==="Ask");
  useLayoutEffect(()=>{if(mode==="Ask")Visit(true)},[mode]);
  const tools = usePlan(),
    { plan, warn } = tools;
  const saved = Object.keys(plan).filter((id) => plan[id].saved);
  const mine = Object.keys(plan).filter((id) =>
    Object.values(plan[id]).some(Boolean),
  );
  useLayoutEffect(() => {
    const back = () => {
      Month("All");
      const r = route();
      M(r.mode);
      C(r.chapter);
      O(r.open);
      Q("");
      setFilter("All");
    };
    window.addEventListener("hashchange", back);
    return () => window.removeEventListener("hashchange", back);
  }, []);
  useLayoutEffect(() => {
    const h = "#" + mode + "/" + chapter + "/" + encodeURIComponent(open);
    if (location.hash !== h)
      try {
        history.pushState(null, "", h);
      } catch {}
    if (mode === "Journey")
      document
        .querySelector(".rail [aria-pressed=true]")
        ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [mode, chapter, open]);
  function jump(e: Entry) {
    Month("All");
    go("Journey");
    C(e[1]);
    O(e[0]);
    requestAnimationFrame(() =>
      document
        .getElementById("entry-" + e[0])
        ?.scrollIntoView({ block: "center" }),
    );
  }
  useLayoutEffect(() => {
    document.getElementById("reader")?.setAttribute("hidden", "");
  }, []);
  const [month, Month] = useState("All");
  const story = mode === "Story";
  const [title, time, desc] = chapters[chapter];
  function go(m: string) {
    Month("All");
    M(m);
    setFilter("All");
    Q("");
    O("");
    window.scrollTo(0, 0);
  }
  function toggle(id: string) {
    tools.patch(id, { saved: !plan[id]?.saved });
  }
  const rows = entries.filter((e) =>
    mode === "Saved"
      ? mine.includes(e[0]) &&
        (filter === "All" ||
          (filter === "Bookmarks" && saved.includes(e[0])) ||
          (filter === "Completed" && plan[e[0]]?.done) ||
          (filter === "Notes" && plan[e[0]]?.note))
      : mode === "Explore"
        ? (filter === "All" || status(e) === filter) &&
          (e.join(" ") + (e[0] === "match" ? projects.flat().join(" ") : ""))
            .toLowerCase()
            .includes(query.toLowerCase())
        : e[1] === chapter &&
          (chapter !== 0 ||
            month === "All" ||
            e[2].toLowerCase().includes(month.toLowerCase())),
  );
  return (
    <>
      <header>
        <strong>
          Duke, <i>2031</i>
        </strong>
        <nav>
          {modes.map((m) => (
            <button key={m} aria-pressed={mode === m} onClick={() => go(m)}>
              {m}
              {m === "Saved" ? " · " + saved.length : ""}
            </button>
          ))}
        </nav>
      </header>
      {mode === "Journey" && (
        <>
          <section key={chapter} className={chapter === 0 ? "cover" : ""}>
            <div>
              <small>
                CLASS OF 2031　 /　 {String(chapter + 1).padStart(2, "0")}
              </small>
              <h1>{title}</h1>
              <em>{time}</em>
              <p>{desc}</p>
            </div>
            {chapter !== 0 && <Sky season={chapter} />}
          </section>
          <div className="jump">
            <label>
              Chapter{" "}
              <select
                value={chapter}
                onChange={(e) => {
                  Month("All");
                  C(+e.target.value);
                  O("");
                }}
              >
                {chapters.map(([t], i) => (
                  <option value={i} key={i}>
                    {i + 1} / 9　{t}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="rail" aria-label="Chapters">
            {chapters.map(([t], i) => (
              <button
                key={t}
                aria-pressed={chapter === i}
                onClick={(ev) => {
                  Month("All");
                  C(i);
                  O("");
                  ev.currentTarget.scrollIntoView({
                    block: "nearest",
                    inline: "center",
                  });
                }}
              >
                <small>0{i + 1}</small>
                {t}
              </button>
            ))}
          </div>
        </>
      )}
      <main>
        {(visited||mode==="Ask")&&<div hidden={mode!=="Ask"}><Ask tools={tools}/></div>}
        {mode==="Ask"?null:mode === "Decisions" ? <Field open={open} setOpen={O}/> : mode === "Courses" ? (
          <Courses open={open} setOpen={O} />
        ) : mode === "Groups" ? (
          <Groups open={open} setOpen={O} />
        ) : mode === "Research" ? (
          <Research open={open} setOpen={O} />
        ) : mode === "Map" ? (
          <Atlas jump={jump} />
        ) : mode === "Calendar" ? (
          <Calendar plan={plan} jump={jump} />
        ) : story ? (
          <article>
            <small>FOUR YEARS AT DUKE　 /　 FICTION　 •　 AUG 2027</small>
            <h2>{scenes[scene][0]}</h2>
            <p>{scenes[scene][1]}</p>
            {scene === 0 ? (
              <>
                <button onClick={() => F(1)}>Offer the roll of tape →</button>
                <button onClick={() => F(2)}>Catch up with the group →</button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    jump(
                      entries.find(
                        (e) => e[0] === (scene === 1 ? "arts" : "week"),
                      )!,
                    );
                  }}
                >
                  Explore {scene === 1 ? "theater" : "orientation"} →
                </button>
                <button onClick={() => F(0)}>Read the other path</button>
              </>
            )}
          </article>
        ) : (
          <>
            <h2>
              {mode === "Journey"
                ? chapter === 0
                  ? "Before move-in"
                  : "In this chapter"
                : mode === "Explore"
                  ? "Explore the guide"
                  : "Your saved places & plans"}
            </h2>
            {mode === "Journey" && chapter === 0 && (
              <>
                <Upcoming jump={jump} open={(m, id) => { go(m); O(id); }} />
                <div className="filters months">
                  {[
                    "All",
                    "Dec",
                    "Jan",
                    "Feb",
                    "Mar",
                    "Apr",
                    "May",
                    "Jun",
                    "Jul",
                    "Aug",
                  ].map((m) => (
                    <button
                      key={m}
                      aria-pressed={month === m}
                      onClick={() => {
                        Month(m);
                        O("");
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="shortcut">
                  <button
                    onClick={() => jump(entries.find((e) => e[0] === "match")!)}
                  >
                    Compare 21 orientation projects ↗
                  </button>
                  <button
                    onClick={() =>
                      jump(entries.find((e) => e[0] === "compare")!)
                    }
                  >
                    FOCUS or Constellations? ↗
                  </button>
                </div>
              </>
            )}
            {mode === "Explore" && (
              <input
                type="search"
                placeholder="Search all chapters"
                aria-label="Search all chapters"
                value={query}
                onChange={(e) => Q(e.target.value)}
              />
            )}
            {mode === "Saved" && <Backup tools={tools} />}
            {["Saved", "Explore"].includes(mode) && (
              <div className="filters">
                {(mode === "Saved"
                  ? ["All", "Bookmarks", "Notes", "Completed"]
                  : ["All", ...new Set(entries.map(status))]
                ).map((t) => (
                  <button
                    key={t}
                    aria-pressed={filter === t}
                    onClick={() => setFilter(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            {warn && (
              <p role="alert">
                Storage unavailable. Saves last until you close this view.
              </p>
            )}
            {!rows.length && (
              <p>
                {mode === "Saved"
                  ? "Use the bookmark beside an entry to keep it here."
                  : "No entries match yet."}
              </p>
            )}
            {rows.map(([id, c, date, label, body, link]) => (
              <div className="item" key={id} id={"entry-" + id}>
                <div className="line">
                  <button
                    aria-expanded={open === id}
                    onClick={() => O(open === id ? "" : id)}
                  >
                    <span>{date}</span>
                    <b>
                      {plan[id]?.done ? "✓ " : ""}
                      {label}
                    </b>
                    <span>{open === id ? "−" : "+"}</span>
                  </button>
                  <button
                    aria-label={"Bookmark " + label}
                    aria-pressed={saved.includes(id)}
                    onClick={() => toggle(id)}
                  >
                    <svg width="18" height="24" viewBox="0 0 18 24">
                      <path
                        d="M2 2H16V21L9 16L2 21Z"
                        fill={saved.includes(id) ? "currentColor" : "none"}
                        stroke="currentColor"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </button>
                </div>
                {open === id && (
                  <aside>
                    {body}
                    {id === "match" && <Compare />}
                    <footer>
                      {status(entries.find((e) => e[0] === id)!)} ·{" "}
                      {chapters[c][0]} ·{" "}
                      {link ? (
                        <a
                          href={sources[link]}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {link === "reddit"
                            ? "Reddit discussion ↗"
                            : "Duke source ↗"}
                        </a>
                      ) : (
                        "Personal idea"
                      )}
                      {link ? " · Checked " + review.checked : ""}
                    </footer>
                    <Editor id={id} tools={tools} />
                  </aside>
                )}
              </div>
            ))}
          </>
        )}
      </main>
      <Credits />
    </>
  );
}
const target = document.getElementById("root")!;
createRoot(target, {
  onUncaughtError() {
    target.hidden = true;
    document.getElementById("reader")?.removeAttribute("hidden");
  },
}).render(<App />);
