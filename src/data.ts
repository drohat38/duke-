// Lazily loaded public datasets compiled by knowledge/export.py.
// Each loader resolves once and caches; views show a short loading line meanwhile.
import { useEffect, useState } from "react";

export type Course = {
  id: string;
  subject: string;
  title: string;
  description: string;
  offered: string;
  units: number | string;
  codes: string[];
  legacy: string[];
  prereqs: string[];
  coreqs: string[];
  exclusions: string[];
  cross: string[];
  flags: string;
  page: number;
  programs: number[];
  leadsTo: string[];
  level: number;
};
export type Program = {
  id: string;
  name: string;
  kind: string;
  degree: string;
  department: string;
  website: string;
  summary: string;
  requirements: [number, string][];
  courses: string[];
  page: number;
};
export type Section = {
  term: string;
  section: string;
  component: string;
  days: string;
  start: string;
  end: string;
  cap: number;
  enrolled: number;
  waitlist: number;
  instructors: string;
  mode: string;
  topic: string;
  constellation: string;
  curriculum: string;
};
export type Catalog = {
  edition: string;
  pdf: string;
  subjects: Record<string, string>;
  courses: Course[];
  byId: Map<string, Course>;
  programs: Program[];
  sections: Map<string, Section[]>;
  terms: string[];
  collected: string;
};
export type Thesis = {
  title: string;
  year: number | null;
  department: string;
  advisors: string[];
  subjects: string[];
  abstract: string;
  url: string;
};
export type Fact = {
  claim: string;
  evidence?: string;
  url: string;
  status: string;
  applies?: string;
};
export type Curated = {
  id: string;
  title: string;
  kind: string;
  summary: string;
  facts: Fact[];
  [key: string]: unknown;
};
export type Research = {
  theses: Thesis[];
  curated: Record<string, { topic: string; checked: string; items: Curated[] }>;
};
export type Group = {
  name: string;
  type: string;
  category: string;
  mission: string;
  benefits: string;
  membership: string;
  closed: boolean;
  website: string;
};
export type Groups = { groups: Group[]; types: string[]; checked: string; source: string };

let catalogP: Promise<Catalog> | null = null;
export function loadCatalog() {
  catalogP ??= Promise.all([import("./data/catalog.json"), import("./data/sections.json")]).then(
    ([{ default: c }, { default: s }]) => {
      const courses: Course[] = (c.courses as unknown[][]).map((r) => {
        const [id, title, description, off, units, codes, legacy, prereqs, coreqs, excl, cross, flags, page, progs] =
          r as [string, string, string, number, number | string, string, string, string[], string[], string[], string[], string, number, number[]];
        return {
          id,
          subject: id.split(" ")[0],
          title,
          description,
          offered: c.offered[off],
          units,
          codes: codes ? codes.split(" ") : [],
          legacy: legacy ? legacy.split(" ") : [],
          prereqs,
          coreqs,
          exclusions: excl,
          cross,
          flags,
          page,
          programs: progs,
          leadsTo: [],
          level: parseInt(id.split(" ")[1]) || 0,
        };
      });
      const byId = new Map(courses.map((x) => [x.id, x]));
      for (const x of courses)
        for (const p of x.prereqs) byId.get(p)?.leadsTo.push(x.id);
      const programs: Program[] = (c.programs as unknown[][]).map((r) => {
        const [id, name, kind, degree, department, website, summary, requirements, crs, page] = r as [
          string, string, string, string, string, string, string, [number, string][], string[], number,
        ];
        return { id, name, kind, degree, department, website, summary, requirements, courses: crs, page };
      });
      const sections = new Map<string, Section[]>();
      for (const [cid, rows] of Object.entries(s.byCourse as Record<string, unknown[][]>))
        sections.set(
          cid,
          rows.map((r) => {
            const [t, section, component, days, start, end, cap, enrolled, waitlist, instructors, mode, topic, constellation, curriculum] =
              r as [number, string, string, string, string, string, number, number, number, string, string, string, string, string];
            return { term: s.terms[t], section, component, days, start, end, cap, enrolled, waitlist, instructors, mode, topic, constellation, curriculum };
          }),
        );
      return {
        edition: c.edition,
        pdf: c.pdf,
        subjects: c.subjects,
        courses,
        byId,
        programs,
        sections,
        terms: s.terms,
        collected: s.collected,
      };
    },
  );
  return catalogP;
}

let researchP: Promise<Research> | null = null;
export function loadResearch() {
  researchP ??= import("./data/research.json").then(({ default: r }) => ({
    theses: (r.theses as unknown[][]).map((t) => {
      const [title, year, department, advisors, subjects, abstract, url] = t as [
        string, number | null, string, string[], string[], string, string,
      ];
      return { title, year, department, advisors, subjects, abstract, url };
    }),
    curated: r.curated as unknown as Research["curated"],
  }));
  return researchP;
}

let groupsP: Promise<Groups> | null = null;
export function loadGroups() {
  groupsP ??= import("./data/groups.json").then(({ default: g }) => ({
    types: g.types,
    checked: g.checked,
    source: g.source,
    groups: (g.groups as unknown[][]).map((r) => {
      const [name, type, category, mission, benefits, membership, closed, website] = r as [
        string, number, string, string, string, string, boolean, string,
      ];
      return { name, type: g.types[type], category, mission, benefits, membership, closed, website };
    }),
  }));
  return groupsP;
}

export function useData<T>(load: () => Promise<T>) {
  const [data, set] = useState<T | null>(null);
  const [error, E] = useState(false);
  useEffect(() => {
    let live = true;
    load().then(
      (d) => live && set(d),
      () => live && E(true),
    );
    return () => {
      live = false;
    };
  }, [load]);
  return { data, error };
}

// "Doe, Jane A." and "Jane Doe" both become "doe j" so thesis advisors can meet instructors.
export function personKey(name: string) {
  const n = name.replace(/\b(Jr|Sr|II|III|PhD|MD)\.?/g, "").trim();
  if (n.includes(",")) {
    const [last, first] = n.split(",").map((x) => x.trim());
    return (last + " " + (first[0] || "")).toLowerCase();
  }
  const parts = n.split(/\s+/);
  return (parts[parts.length - 1] + " " + (parts[0][0] || "")).toLowerCase();
}

export const CODE_NAMES: Record<string, string> = {
  CE: "Creating & Engaging with Art",
  HI: "Humanistic Inquiry",
  IJ: "Institutions, Justice & Power",
  NW: "Investigating the Natural World",
  QC: "Quantitative & Computational Reasoning",
  SB: "Social & Behavioral Analysis",
  LG: "Language",
  WR: "Writing",
};
