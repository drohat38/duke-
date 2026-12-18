import { requirement } from "./prerequisites";
// Four-year course plan: storage, rules and checks. Rules quote the 2026-27 bulletin
// (pages 19-21 general education, page 42 course load). The DukeHub degree audit is authoritative.
import { useState } from "react";
import type { Catalog, Course, Section } from "./data";

export const TERMS = [
  ["F27", "Fall 2027"],
  ["S28", "Spring 2028"],
  ["U28", "Summer 2028"],
  ["F28", "Fall 2028"],
  ["S29", "Spring 2029"],
  ["U29", "Summer 2029"],
  ["F29", "Fall 2029"],
  ["S30", "Spring 2030"],
  ["U30", "Summer 2030"],
  ["F30", "Fall 2030"],
  ["S31", "Spring 2031"],
] as const;
export type TermKey = (typeof TERMS)[number][0];
export type CoursePlan = { terms: Partial<Record<TermKey, string[]>>; credit: string[] };
const KEY = "duke.courses.v1";

export function readCoursePlan(): CoursePlan {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    return validCoursePlan(raw) ? raw : { terms: {}, credit: [] };
  } catch {
    return { terms: {}, credit: [] };
  }
}
export function validCoursePlan(x: unknown): x is CoursePlan {
  if (!x || typeof x !== "object") return false;
  const p = x as CoursePlan;
  const ok = (a: unknown) => Array.isArray(a) && a.length < 80 && a.every((s) => typeof s === "string" && s.length < 30);
  return (
    !!p.terms &&
    typeof p.terms === "object" &&
    Object.entries(p.terms).every(([k, v]) => TERMS.some(([t]) => t === k) && ok(v)) &&
    !Array.isArray(p.terms) && ok(p.credit)
  );
}
export function writeCoursePlan(p: CoursePlan) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
export function useCoursePlan() {
  const [plan, set] = useState<CoursePlan>(readCoursePlan);
  const [warn, W] = useState(false);
  function save(next: CoursePlan) {
    set(next);
    W(!writeCoursePlan(next));
  }
  return {
    plan,
    warn,
    add(term: TermKey, id: string) {
      const terms = Object.fromEntries(
        Object.entries(plan.terms).map(([k, v]) => [k, (v || []).filter((x) => x !== id)]),
      ) as CoursePlan["terms"];
      terms[term] = [...(terms[term] || []), id];
      save({ ...plan, terms });
    },
    remove(id: string) {
      save({
        ...plan,
        terms: Object.fromEntries(Object.entries(plan.terms).map(([k, v]) => [k, (v || []).filter((x) => x !== id)])),
      });
    },
    toggleCredit(id: string) {
      save({ ...plan, credit: plan.credit.includes(id) ? plan.credit.filter((x) => x !== id) : [...plan.credit, id] });
    },
    clear() {
      save({ terms: {}, credit: [] });
    },
    termOf(id: string) {
      return TERMS.find(([k]) => plan.terms[k]?.includes(id))?.[0];
    },
  };
}

export const units = (c: Course) => (typeof c.units === "number" ? c.units : parseFloat(String(c.units).split("-")[1] || "1"));
const season = (t: string) => (t[0] === "F" ? "Fall" : t[0] === "S" ? "Spring" : "Summer");

function minutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
function dayset(d: string) {
  return new Set(d.match(/Mo|Tu|We|Th|Fr|Sa|Su/g) || []);
}
export function overlaps(a: Section, b: Section) {
  if (!a.start || !b.start || !a.days || !b.days) return false;
  const da = dayset(a.days);
  if (![...dayset(b.days)].some((d) => da.has(d))) return false;
  return minutes(a.start) < minutes(b.end) && minutes(b.start) < minutes(a.end);
}
// Main meeting (lecture/seminar) sections from the most recent same-season term on record.
export function pattern(cat: Catalog, id: string, term: string) {
  const want = season(term);
  const rows = (cat.sections.get(id) || []).filter((s) => s.term.includes(want) && s.days && s.start);
  const primary = rows.filter((s) => !["LAB", "DIS", "REC"].includes(s.component));
  return { rows: primary.length ? primary : rows, termName: rows[0]?.term || "" };
}

const cr = (n: number) => `${n} credit${n === 1 ? "" : "s"}`;
export type Issue = { kind: "prereq" | "season" | "load" | "conflict" | "firstyear" | "unknown"; text: string; fix?: string };

export function checkPlan(cat: Catalog, plan: CoursePlan) {
  const issues: Record<string, Issue[]> = {};
  const termIssues: Record<string, Issue[]> = {};
  const before = new Set(plan.credit);
  TERMS.forEach(([t, label], ti) => {
    const ids = plan.terms[t] || [];
    const list: Issue[] = (termIssues[t] = []);
    const total = ids.reduce((s, id) => s + (cat.byId.get(id) ? units(cat.byId.get(id)!) : 0), 0);
    const summer = t[0] === "U";
    if (summer && total > 2.5) list.push({ kind: "load", text: `${cr(total)}. Summer session allows at most 2.5 per term.` });
    if (!summer && ids.length) {
      if (ti === 0 && total > 4.5)
        list.push({ kind: "load", text: `${cr(total)}. First-semester students are limited to 4.5.` });
      else if (total > 5.5)
        list.push({ kind: "load", text: `${cr(total)}. Above 5.5 needs your academic dean's permission; 6.0 is the hard cap.` });
      if (total < 4) list.push({ kind: "load", text: `${cr(total)} so far. Fall and spring require at least 4.0.` });
    }
    // Time conflicts, judged from the last schedule of the same season.
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        if (summer) continue;
        const a = pattern(cat, ids[i], t),
          b = pattern(cat, ids[j], t);
        if (!a.rows.length || !b.rows.length) continue;
        const clash = a.rows.every((x) => b.rows.every((y) => overlaps(x, y)));
        if (clash) {
          const alt = a.rows.length > 1 || b.rows.length > 1;
          const s = a.rows[0],
            r = b.rows[0];
          list.push({
            kind: "conflict",
            text: `${ids[i]} (${s.days} ${s.start}) and ${ids[j]} (${r.days} ${r.start}) met at overlapping times in ${a.termName}. Duke will not register overlapping courses.`,
            fix: alt
              ? "Every combination of their sections overlapped. Move one course to another term."
              : "Each ran a single section. Move one to another term or pick a different course.",
          });
        }
      }
    for (const id of ids) {
      const c = cat.byId.get(id);
      const mine: Issue[] = (issues[id] = []);
      if (!c) {
        mine.push({ kind: "unknown", text: "Not in the 2026-27 bulletin. It may have been renumbered." });
        continue;
      }
      if (c.prereqs.length || /\bprerequisites?\b/i.test(c.description)) {
        const has = (id: string) => before.has(id) || !!cat.byId.get(id)?.cross.some(x=>before.has(x));
        const needed = requirement(c, has);
        const recommended = c.flags.includes("R");
        if (needed) mine.push({
          kind:"prereq",
          text: needed==="review"
            ? "Manual review needed. The bulletin’s wording or course numbers could not be fully resolved."
            : recommended
              ? "The bulletin recommends (does not require) " + needed + " first."
              : "The bulletin lists " + needed + " as prerequisites still missing from earlier terms or credit.",
          fix: needed==="review" ? c.description.match(/[^.]*prerequisites?[^.]*/i)?.[0] || "Check the linked bulletin." : "Check the bulletin for applicable equivalents and permission rules."
        });
      }
      const duplicate = c.cross.find(x=>x!==id && (before.has(x)||ids.includes(x)));
      if(duplicate) mine.push({kind:"load",text:"Also listed as "+duplicate+". Check for duplicate credit."});
      const s = season(t);
      if ((c.offered === "Fall Only" && s !== "Fall") || (c.offered === "Spring Only" && s !== "Spring"))
        mine.push({ kind: "season", text: `Typically offered ${c.offered.toLowerCase()}, not in ${label.split(" ")[0].toLowerCase()}.` });
      if (c.offered === "Occasionally")
        mine.push({ kind: "season", text: "Offered only occasionally. Keep an alternative." });
      if (s === "Summer" && !/Summer/.test(c.offered) && !cat.sections.get(id)?.some((x) => x.term.includes("Summer")))
        mine.push({ kind: "season", text: "No evidence this runs in summer. Summer catalogs are separate." });
      if (/[FC]/.test(c.flags) && ti > 1)
        mine.push({ kind: "firstyear", text: "First-Year Experience courses are open only to first-years in that cohort." });
    }
    ids.forEach((id) => before.add(id));
  });
  return { issues, termIssues };
}

// Trinity Arts & Sciences Curriculum progress for students entering fall 2025 or later.
// Each course counts toward one liberal arts category (Century courses toward two, max two such courses).
export function progress(cat: Catalog, plan: CoursePlan) {
  const ids = TERMS.flatMap(([t]) => plan.terms[t] || []);
  const cs = ids.map((i) => cat.byId.get(i)).filter(Boolean) as Course[];
  const cats = ["CE", "HI", "IJ", "NW", "QC", "SB"];
  const have: Record<string, number> = Object.fromEntries(cats.map((k) => [k, 0]));
  // Assign scarce codes first so a course carrying two codes fills the emptier category.
  const sorted = [...cs].sort(
    (a, b) => a.codes.filter((c) => cats.includes(c)).length - b.codes.filter((c) => cats.includes(c)).length,
  );
  let century = 0;
  for (const c of sorted) {
    const own = c.codes.filter((k) => cats.includes(k));
    if (!own.length) continue;
    const isCentury = c.flags.includes("Y") && century < 2;
    const picks = isCentury ? 2 : 1;
    if (isCentury) century++;
    for (let i = 0; i < picks; i++) {
      const k = own.sort((x, y) => have[x] - have[y])[0];
      have[k] += units(c);
    }
  }
  const total = cs.reduce((s, c) => s + units(c), 0) + 0;
  const writing120 = ids.includes("WRITING 120");
  const wr = cs.filter((c) => c.codes.includes("WR") && c.id !== "WRITING 120");
  const wrLater = wr.some((c) => {
    const t = TERMS.findIndex(([k]) => plan.terms[k]?.includes(c.id));
    return t > 1;
  });
  const lg = cs.filter((c) => c.codes.includes("LG")).length;
  return { have, total, writing120, wr: wr.length, wrLater, lg, century };
}
