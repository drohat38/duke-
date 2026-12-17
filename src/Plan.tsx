import { useState } from "react";
import { entries, type Entry } from "./guide";
import { readCoursePlan, validCoursePlan, writeCoursePlan, type CoursePlan } from "./coursePlan";
type Detail = { saved?: boolean; done?: boolean; note?: string; day?: string };
export type Plan = Record<string, Detail>;
const key = "duke.atlas.v2";
export const fixed: Record<string, string> = {
  embark: "2027-01-22",
  orientq: "2027-05-31",
  scores: "2027-06-14",
  immun: "2027-06-15",
  conv: "2027-08-22",
  start: "2027-08-23",
  drop: "2027-09-03",
  break: "2027-10-08",
  cart: "2027-10-18",
  withdraw: "2027-11-05",
  thanks: "2027-11-23",
  finals: "2027-12-08",
  spring: "2028-01-12",
  springbreak: "2028-03-10",
  springfinal: "2028-05-01",
  move: "2027-08-14",
  week: "2027-08-15",
};
export function status(e: Entry) {
  if (fixed[e[0]]) return "Published date";
  if (e[0] === "focus") return "Previous cycle";
  if (e[0] === "reddit") return "Student discussion · 2024";
  return e[5] ? "Planning guide" : "Personal idea";
}
function parse(raw: string): Plan {
  const obj = JSON.parse(raw);
  if (
    obj?.version !== 2 ||
    !obj.items ||
    typeof obj.items !== "object" ||
    Array.isArray(obj.items)
  )
    throw Error();
  for (const [id, d] of Object.entries(obj.items as Plan)) {
    if (
      !entries.some((e) => e[0] === id) ||
      !d ||
      typeof d !== "object" ||
      Array.isArray(d)
    )
      throw Error();
    for (const [k, v] of Object.entries(d)) {
      if (k === "note" && typeof v === "string" && v.length <= 10000) continue;
      if (["saved", "done"].includes(k) && typeof v === "boolean") continue;
      if (
        k === "day" &&
        typeof v === "string" &&
        (!v ||
          (/^\d{4}-\d\d-\d\d$/.test(v) &&
            new Date(v).toISOString().startsWith(v)))
      )
        continue;
      throw Error();
    }
  }
  return obj.items;
}
function serialize(items: Plan) {
  return JSON.stringify({ version: 2, items }, null, 2);
}
export function usePlan() {
  const [warn, W] = useState(false);
  const [plan, P] = useState<Plan>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return parse(raw);
      const legacy = JSON.parse(localStorage.getItem("duke.atlas.v1") || "[]");
      return Object.fromEntries(
        entries
          .filter((e) => legacy.includes(e[0]))
          .map((e) => [e[0], { saved: true }]),
      );
    } catch {
      W(true);
      return {};
    }
  });
  function write(next: Plan) {
    P(next);
    try {
      localStorage.setItem(key, serialize(next));
      W(false);
    } catch {
      W(true);
    }
  }
  function patch(id: string, d: Detail) {
    write({ ...plan, [id]: { ...plan[id], ...d } });
  }
  return { plan, patch, write, warn };
}
type Tools = ReturnType<typeof usePlan>;
function download(name: string, body: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Backup({ tools }: { tools: Tools }) {
  const [courses, setCourses] = useState<CoursePlan | null>(null);
  const [pending, set] = useState<Plan | null>(null),
    [error, E] = useState("");
  return (
    <div className="tools">
      <p>
        Notes and plans stay in this browser. Make a backup before changing
        devices or opening a new copy.
      </p>
      <button
        onClick={() =>
          download(
            "Duke-plan.json",
            JSON.stringify(
              { version: 2, items: tools.plan, courses: readCoursePlan() },
              null,
              2,
            ),
            "application/json",
          )
        }
      >
        Download backup ↓
      </button>
      <label className="upload">
        Restore backup
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            set(null);
            E("");
            if (file)
              try {
                if (file.size > 2e6) throw Error();
                const text = await file.text();
                const items = parse(text);
                const courses = JSON.parse(text).courses;
                if (courses !== undefined && !validCoursePlan(courses)) throw Error();
                setCourses(courses ?? null);
                set(items);
              } catch {
                E(
                  "Choose a valid Duke plan backup. Your current data is unchanged.",
                );
              }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {pending && (
        <div>
          <p>
            Replace current data with{" "}
            {Object.values(pending).filter((x) => x.saved).length} bookmarks,{" "}
            {Object.values(pending).filter((x) => x.note).length} notes and{" "}
            {Object.values(pending).filter((x) => x.day).length} reminders
            {courses
              ? ` and a course plan of ${Object.values(courses.terms).flat().length} courses`
              : ""}
            ?
          </p>
          <button
            onClick={() => {
              tools.write(pending);
              if (courses) writeCoursePlan(courses);
              set(null);
            }}
          >
            Replace my plan
          </button>
          <button onClick={() => set(null)}>Cancel</button>
        </div>
      )}
    </div>
  );
}
export function Editor({ id, tools }: { id: string; tools: Tools }) {
  const d = tools.plan[id] || {};
  return (
    <div className="tools">
      <label>
        Private note
        <textarea
          maxLength={10000}
          placeholder="What do you want to remember?"
          value={d.note || ""}
          onChange={(e) => tools.patch(id, { note: e.target.value })}
        />
      </label>
      <label>
        My reminder{" "}
        <input
          type="date"
          value={d.day || ""}
          onChange={(e) => tools.patch(id, { day: e.target.value })}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={!!d.done}
          onChange={(e) => tools.patch(id, { done: e.target.checked })}
        />{" "}
        Completed
      </label>
    </div>
  );
}
export function Calendar({
  plan,
  jump,
}: {
  plan: Plan;
  jump: (e: Entry) => void;
}) {
  const [mine, M] = useState(false);
  const dates = entries
    .flatMap((e) =>
      [fixed[e[0]], plan[e[0]]?.day].map((day, i) => ({
        day: day || "",
        e,
        own: !!i,
      })),
    )
    .filter((d) => d.day && (!mine || d.own))
    .sort((a, b) => a.day.localeCompare(b.day));
  function exportCalendar() {
    const stamp =
      new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Duke2031//Personal guide//EN",
      ...dates.flatMap(({ day, e, own }) => [
        "BEGIN:VEVENT",
        "UID:" + e[0] + Number(own) + "@duke2031.local",
        "DTSTAMP:" + stamp,
        "DTSTART;VALUE=DATE:" + day.replaceAll("-", ""),
        "SUMMARY:" +
          (own ? "Reminder - " : "") +
          e[3].replace(/[,;]/g, (m) => "\\" + m),
        "END:VEVENT",
      ]),
      "END:VCALENDAR",
      "",
    ];
    download("Duke-dates.ics", lines.join("\r\n"), "text/calendar");
  }
  return (
    <>
      <h2>Dates to remember</h2>
      <p>
        All-day calendar entries. Check the source for exact times and
        eligibility. Notes stay private.
      </p>
      <div className="tools">
        <button disabled={!dates.length} onClick={exportCalendar}>
          Export {dates.length} dates ↓
        </button>
        <label>
          <input
            type="checkbox"
            checked={mine}
            onChange={(e) => M(e.target.checked)}
          />{" "}
          Only my reminders
        </label>
      </div>
      {!dates.length && <p>Open an entry and choose a reminder date first.</p>}
      {dates.map(({ day, e, own }) => (
        <button
          key={e[0] + Number(own)}
          className="event"
          onClick={() => jump(e)}
        >
          <time>
            {new Date(day + "T12:00:00Z").toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}
          </time>
          <span>
            <small>{own ? "MY REMINDER" : "PUBLISHED DATE"}</small>
            <b>{e[3]}</b>
          </span>
          ↗
        </button>
      ))}
    </>
  );
}
