import { loadCatalog, loadFaculty, loadResearch, loadGroups } from "./data";
import { entries, sources } from "./guide";
import { projects } from "./projects";
import field from "./data/field.json";
import themes from "./data/themes.json";
import { groups, sources as voices } from "./accounts";
import { fixed } from "./Plan";

export type Block = {
  name: string;
  text: string;
  refs: [string, string][];
  note?: string;
};
export type Reply = {
  query: string;
  topic: string[];
  names: string[];
  codes: string[];
  blocks: Block[];
  links: [string, string][];
  dates: string[];
  next: string[];
  carried: boolean;
};
const clean = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const stop = new Set(
  "a an are and at as any about by can could do does did duke for from go get how i in into is it if like me my of on or please should students student that the there this to tell their them us what which where who why with would you your some want find show more give take classes class courses course have has clubs club group groups professor professors research first year freshman freshmen fall spring best good join opportunities look looking study be am cover covers covering offer offered include includes around which ways way 2027 2031".split(
    " ",
  ),
);
const terms = (s: string) => [
  ...new Set(
    clean(s)
      .split(" ")
      .filter((x) => x.length > 1 && !stop.has(x)),
  ),
];
const rules: Record<string, RegExp> = {
  orientation:
    /\b(orientation|o week|oweek|pwild|pwaves|wild|waves|build|project arts|project research|project play|project lead|project citizen|project discover|project seed)\b/,
  trinity:
    /\b(focus|constellations?|embark|beaufort|first year experience|fye)\b/,
  tent: /\b(tenting|tents?|k ?ville|kvil+e|krzyzewskiville|cameron crazies|unc game|basketball tickets)\b/,
  stage:
    /\b(musicals?|theat(er|re)|hoof|rehearsals?|acting|audition(s)?|backstage|stage crew)\b/,
  social:
    /\b(rush|frats?|greek life|friendships?|friends?|social life|lonely|parties|party|sororit\w*|quadex|belonging)\b/,
  lab: /\b(labs?|research|muser|mentors?|cold email|cold emailing)\b/,
  bus: /\b(c1|bus|commute|east to west|west to east|cross campus)\b/,
  traditions:
    /\b(traditions?|ldoc|midnight breakfast|bricks to stone|bench burning|bonfire)\b/,
  room: /\b(dorms?|residence halls?|roommates?|housing|east campus)\b/,
  work: /\b(clinical|hospital|volunteering|jobs?|shadowing|emt|patients?|work study)\b/,
  schedule:
    /\b(schedule|registration|register|backup|drop add|waitlist|enrollment)\b/,
};
const special: Record<string, string[]> = {
  "stage trinity": [
    "A musical can fit around FOCUS if the production can protect dinner night.",
    "The biggest risk is a recurring overlap. FOCUS holds a weekly dinner in fall. Before you audition, ask the stage manager for mandatory calls through opening night, including technical rehearsals. Compare those dates with the cluster calendar. One unresolved weekly conflict matters more than your total number of free evenings.",
    "If the cast schedule clashes, ask about building props or painting scenery before the run. A running crew may need you at every performance. Confirm the specific production’s expectations before choosing.",
  ],
  "lab tent": [
    "Start with the morning nobody can cover.",
    "If everyone in the tent takes the same lab, a large roster still leaves a hole. Block the lab, the walk from Cameron and the time you need to get ready. Ask a teammate already on West to arrive before that block. Then test a late handoff below.",
    "A Pratt student described eight engineers sharing a tent with overlapping classes. Check a full week of coverage together before taking a shift, especially if most of your group follows one course sequence.",
  ],
  "lab trinity": [
    "Reserve training time before agreeing to a lab.",
    "A spare hour between two seminars may be useless if your mentor trains new students on Tuesday afternoons. The Haas chemistry group, for example, asks for two or three blocks totaling six to twelve hours a week. Ask your prospective lab for its own minimum.",
    "Check both FOCUS seminar meetings and the weekly dinner, or both possible writing terms for a Constellation. If nothing fits, ask whether you can meet the team in fall and train in spring.",
  ],
  "bus stage": [
    "Work backward from the last mandatory call.",
    "Ask when the crew is released. The curtain time tells you when the audience can go home. A cast member may still need to change, and the crew may be resetting the stage.",
    "Check C1 service for the actual day, then add the walk to the stop and the walk home. Leave that time out of your estimate of what you can study after rehearsal.",
  ],
  "social tent": [
    "Choose tentmates with different schedules.",
    "A close group of classmates is convenient for studying together but can be a poor match for a shift rota. Compare a week of compulsory meetings before choosing a captain.",
    "If you mostly want more time with friends, try a recurring watch party first. You can decide separately whether the game and the overnight experience are worth the scheduling demands.",
  ],
  "social stage": [
    "Look for a job where you see the same crew more than once.",
    "A props build gives you an easy reason to come back, even if you have never auditioned. Ask who is coming to the next work session and whether newcomers can help.",
    "For more time with the same people, ask about a running crew. Get the dates before saying yes, since the performances can take several evenings together.",
  ],
  "bus tent": [
    "Put the bus delay on the rota.",
    "If the person relieving you lives on East, the end of your shift depends on when they reach Cameron. Ask them to schedule their departure around a missed bus.",
    "Protect the next class by assigning a backup who is already on West. Try different arrival times in the handoff calculator.",
  ],
  "lab work": [
    "Compare a week in each role before committing.",
    "A hospital shift may involve a lot of walking and supplies. A research position may involve several weeks of training with a graduate student. Ask each supervisor what a new student actually does and who will give feedback.",
    "If the goal is patient conversation, ask how often it happens on a typical shift. For research ownership, ask what you could present after a semester. Check the travel and training blocks before trying both.",
  ],
};
const byKey = (id: string) => field.find((f) => f[0] === id)!;
const refs = (r: string[]) =>
  r
    .slice(7)
    .flatMap((t, i) => (i % 2 ? [] : [[t, r[i + 8]] as [string, string]]));
const route = (tab: string, id = "") =>
  "#" + tab + "/0/" + encodeURIComponent(id);
const words = (s: string, k: string) =>
  (" " + s + " ").includes(" " + clean(k) + " ");
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const rank = <T>(
  list: T[],
  keys: string[],
  title: (x: T) => string,
  body: (x: T) => string = () => "",
  limit = 3,
) => {
  if (!keys.length) return [];
  return list
    .map((x) => {
      const a = clean(title(x)),
        b = clean(body(x));
      const score = keys.reduce(
        (v, k) => v + (words(a, k) ? 5 : words(b, k) ? 1 : 0),
        0,
      );
      return {
        x,
        score: keys.every((k) => words(a, k) || words(b, k)) ? score : 0,
      };
    })
    .filter((r) => r.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.x);
};
export async function answer(query: string, prev?: Reply): Promise<Reply> {
  const q = clean(query)
      .replace(/\b(duke engage)\b/g, "dukeengage")
      .replace(/\b(kvilee|kvile|k vile)\b/g, "kville"),
    keys = terms(q),
    topic = Object.keys(rules).filter((k) => rules[k].test(q));
  const follow =
    !!prev &&
    !/move in|movein|before arriv|\bclubs?\b|\bcourses?\b/.test(q) &&
    /^(and |but |then |what about|how about|why|which one|which is|what if|what do students|what did students|tell me more|more|when|compare them|how much|how many|is it|can i still|what else|sources|show me|any |do they|does it|what are the)|\b(it|those|them|that one|both|instead|also|the other|reddit)\b/.test(
      q,
    );
  const names = projects
    .filter(
      ([n]) =>
        words(q, n) ||
        words(q, "p" + n) ||
        (n === "S.E.E.D." && words(q, "seed")) ||
        (n === "Farm to Table" && words(q, "farm")),
    )
    .filter(
      ([n]) =>
        ![
          "Research",
          "Arts",
          "Play",
          "Lead",
          "Media",
          "Global",
          "Band",
          "Herd",
          "Earth",
          "Discover",
          "Wellness",
          "Edge",
          "Habitat",
        ].includes(n) ||
        topic.includes("orientation") ||
        words(q, "project " + n) ||
        (prev?.topic.includes("orientation") && follow) ||
        (/\b(vs|versus)\b/.test(q) && !q.includes("global health")),
    )
    .map((x) => x[0]);
  if (names.length && !topic.includes("orientation"))
    topic.unshift("orientation");
  if (
    names.includes("Research") &&
    !/lab|muser/.test(q) &&
    topic.includes("lab")
  )
    topic.splice(topic.indexOf("lab"), 1);
  let codes = Array.from(
    query.toUpperCase().matchAll(/\b([A-Z]{2,12})[ -]?(\d{2,3}[A-Z]{0,4})\b/g),
    (m) => m[1] + " " + m[2],
  );
  const out: Reply = {
    query,
    topic,
    names,
    codes,
    blocks: [],
    links: [],
    dates: [],
    next: [],
    carried: false,
  };
  const add = (
    name: string,
    text: string,
    refs: Block["refs"] = [],
    note?: string,
  ) => out.blocks.push({ name, text, refs, note });
  const link = (name: string, url: string) => {
    if (!out.links.some((x) => x[1] === url)) out.links.push([name, url]);
  };
  const date = (...ids: string[]) => {
    out.dates.push(...ids.filter((x) => !!fixed[x] && !out.dates.includes(x)));
  };
  const ask = (...qs: string[]) => out.next.push(...qs);
  const timing =
    /\b(deadlines?|dates?|when|due|timeline|calendar|move in|movein|start|arrive|arrival|apply by|spring break|finals)\b/.test(
      q,
    );
  const student =
    /reddit|student(s)? (say|think|feel|experience|report)|firsthand|stories|anecdote|student opinion/.test(
      q,
    );
  const wantsCatalog =
    /\b(course|courses|class|classes|seminars|catalog)\b/.test(q);
  if (follow && prev && !codes.length) {
    if (
      prev.topic.includes("trinity") &&
      prev.topic.includes("stage") &&
      /embark|constellation/.test(q) &&
      !timing &&
      topic.length === 1
    ) {
      topic.push("stage");
      out.carried = true;
    }

    if (
      prev.codes.length &&
      !topic.length &&
      /prereq|credit|teacher|teach|offer|instructor|it|that course/.test(q)
    ) {
      codes = out.codes = prev.codes.slice();
      out.carried = true;
    } else if (
      !topic.length ||
      (!timing &&
        topic.length === 1 &&
        Object.keys(special).includes(
          [prev.topic[0], topic[0]].sort().join(" "),
        ))
    ) {
      for (const t of prev.topic.slice(0, 2))
        if (!topic.includes(t)) {
          topic.push(t);
          out.carried = true;
        }
    }
    if (
      topic.includes("orientation") &&
      prev.names.length &&
      (!names.length || /compare|versus|instead|vs/.test(q))
    ) {
      for (const n of prev.names)
        if (!names.includes(n)) {
          names.push(n);
          out.carried = true;
        }
    }
  }
  if (
    !q ||
    ([
      "hi",
      "hello",
      "hey",
      "help",
      "what should i do",
      "what should i choose",
      "what is best",
      "what about it",
    ].includes(q) &&
      !out.carried)
  ) {
    add(
      "Which decision are you making?",
      "I can compare programs, check a course in the bulletin or help you think through a time conflict. A course code or two activity names is enough to start.",
    );
    ask(
      "Compare Waves and WILD",
      "Can I do FOCUS and a musical?",
      "What is due before move-in?",
    );
    return out;
  }
  const catalog = await loadCatalog();
  if (codes.length) {
    for (const id of [...new Set(codes)].slice(0, 4)) {
      const c = catalog.byId.get(id);
      if (!c) {
        const ts = themes.filter((t) =>
          t.courses.some((x) => clean(x).includes(clean(id))),
        );
        if (ts.length) {
          add(
            id + " · previous first-year offerings",
            ts.map((t) => t.name).join(" • "),
            ts.map((t) => ["2026–27 · " + t.name, t.url]),
            "Historical only",
          );
          link("Compare themes", route("Decisions", "trinity"));
          continue;
        }
        add(
          id,
          "I couldn’t match this code in the " +
            catalog.edition +
            " undergraduate bulletin. Check the subject abbreviation and any suffix in DukeHub.",
          [["DukeHub", "https://dukehub.duke.edu/"]],
        );
        continue;
      }
      const faculty = await loadFaculty();
      const taught =
        faculty.byCourse
          .get(id)
          ?.filter((x) => /professor/i.test(x.p.title))
          .slice(0, 4) || [];
      add(
        id + " · " + c.title,
        c.description,
        [
          [
            catalog.edition + " bulletin · p. " + c.page,
            catalog.pdf + "#page=" + c.page,
          ],
        ],
        c.units + (c.units === 1 ? " unit · " : " units · ") + c.offered,
      );
      if (/teach|instructor|professor|who taught/.test(q) && taught.length)
        for (const { p, t } of taught)
          add(
            p.name,
            p.title + " · " + t.terms.join(", "),
            [["Duke Scholars", "https://scholars.duke.edu/person/" + p.slug]],
            "Prior teaching only",
          );
      const ts = themes.filter((t) =>
        t.courses.some((x) => clean(x).includes(clean(id))),
      );
      if (ts.length)
        add(
          "Also listed in the 2026–27 first-year archive",
          ts.map((t) => t.name).join(" • "),
          ts.map((t) => [t.kind + " · " + t.name, t.url]),
        );
      link("Plan " + id, route("Courses", id));
    }
    add(
      "Term availability",
      "The local timetable covers fall 2026 and spring 2027. Verify future instructors, sections, prerequisites and seats in DukeHub.",
      [["DukeHub", "https://dukehub.duke.edu/"]],
    );
    ask("Who taught it?", "Show me the registration backup strategy");
    return out;
  }
  if (/\b(map|3d|walk around|campus tour)\b/.test(q) && !topic.length) {
    add(
      "West Campus",
      "Start at the Chapel, Cameron, Perkins or Bryan Center. Choose Explore in 3D, then Walk here. The model uses approximate heights and flat ground. For directions use Duke’s map.",
      [["Campus map", "https://maps.duke.edu/"]],
    );
    link("Explore West", route("Map"));
    return out;
  }
  const last = out.carried ? clean(prev?.query || "") : "";
  const context = q + " " + last;
  if (/\b(ldoc|last day of classes)\b/.test(q) && !topic.includes("traditions"))
    topic.push("traditions");
  if (/\bpratt\b/.test(context) && /embark|beaufort/.test(context)) {
    add(
      "Embark is open to incoming Trinity students",
      "For fall 2027, Duke lists Embark for Trinity College of Arts & Sciences. If you enter Pratt, check the engineering first-year plan instead. Project Waves is a separate orientation option and includes a Marine Lab visit.",
      [
        ["Embark eligibility", sources.embark],
        ["Orientation", sources.week],
      ],
    );
    link("Before arrival", route("Research", "arrival"));
    return out;
  }
  if (/\b(dukeengage|duke engage)\b/.test(q) && timing) {
    add(
      "Which DukeEngage program?",
      "Gateway is the pre-matriculation option. The summer group program requires two completed semesters, with applications historically in the preceding fall. I cannot verify a new application deadline here. Check the program you actually intend to join before planning around either window.",
      [
        ["Gateway", sources.gateway],
        ["DukeEngage", "https://dukeengage.duke.edu/"],
      ],
    );
    link("Group program", route("Research", "funding:dukeengage"));
    link("Gateway", route("Research", "funding:dukeengage-gateway"));
    return out;
  }
  if (
    timing ||
    /\b(before (duke|fall|move|arriv\w*)|first day|due dates)\b/.test(q)
  ) {
    if (topic.includes("tent"))
      add(
        "Spring 2028 is unverified",
        "I don’t have the spring 2028 tenting calendar or entry requirements. Check the season’s line monitor announcements before planning overnight coverage.",
        [
          [
            "Historical overview",
            "https://today.duke.edu/2026/03/everything-you-need-know-about-k-ville",
          ],
        ],
      );
    else if (topic.includes("trinity") && !/embark|beaufort/.test(context)) {
      add(
        "The fall 2027 preference window is unconfirmed",
        "The previous form opened April 1 and closed May 13, 2026. Treat those dates as history. Orientation has a separate form and deadline.",
        [
          ["FOCUS entry process", sources.focus],
          ["Trinity", sources.con],
        ],
      );
    } else if (/embark|beaufort/.test(context)) {
      add(
        "Embark · 2027",
        "Preference is binding if selected. The Early Decision deadline is January 22 and Regular Decision is May 7. Move into the Marine Lab on August 13, travel to Durham on August 14 and join orientation August 15.",
        [["Embark FAQ", sources.embark]],
      );
      if (!/regular decision|\brd\b/.test(context)) date("embark");
      date("week");
    } else if (topic.includes("orientation")) date("orientq", "week");
    else if (/spring break/.test(q)) date("springbreak");
    else if (/finals/.test(q)) date("finals", "springfinal");
    else if (/classes start|first day of class/.test(q))
      date("start", "spring");
    else if (/move in|movein|arrival/.test(q) && !q.includes("before"))
      date("move", "week", "start");
    else if (
      /before |deadlines|calendar|due dates|timeline|summer 2027/.test(q) &&
      !topic.length
    )
      date("embark", "orientq", "scores", "move", "week", "start");
    else if (/drop add/.test(q)) date("drop");
    else if (/ldoc/.test(q))
      add(
        "Last day of undergraduate classes",
        "April 26, 2028 is the academic date. Event times and admission details remain unverified.",
        [["Registrar", sources.reg]],
      );
    if (out.dates.length) {
      link("Open calendar", route("Calendar"));
      ask("What about Embark?", "Compare Waves and WILD");
    }
    if (out.blocks.length || out.dates.length) return out;
  }
  if (names.length) {
    if (names.includes("Research") && names.includes("S.E.E.D."))
      add(
        "Choose by what you want to try",
        "For hands-on STEM activities, start with S.E.E.D. Its examples include anatomy labs and Pratt workshops. For a wider view of how people investigate a question, Project Research includes archives, the medical campus and conversations across disciplines. Neither gives you a lab position. If you want one, follow up through Muser.",
        [
          ["Orientation programs", sources.week],
          ["Muser", sources.research],
        ],
      );
    const pair = names.includes("Waves") && names.includes("WILD");
    const lead = names.includes("Lead");
    if (pair)
      add(
        "Choose by how you want to spend day three",
        "Both groups put you away from your hall and phone. For swimming and kayaking, choose Waves. For camp cooking and hiking, choose WILD. If the real goal is meeting people while sleeping in your room, look at Arts or BUILD too.",
        [["Orientation · Class of 2031", sources.week]],
      );
    for (const n of names.slice(0, 4)) {
      const p = projects.find((x) => x[0] === n)!;
      add(n, p[2], [["Duke orientation", sources.week]]);
      const rows = groups[0].items.filter(
        (i) => i.subject === n && ["Firsthand", "Leader"].includes(i.account),
      );
      for (const i of rows.slice(0, student ? 3 : 2)) {
        const s = voices[i.source];
        add(
          n + " · " + i.account,
          i.body,
          [[s.kind + " · " + s.year, s.url]],
          "Individual account",
        );
      }
      if (!rows.length)
        add(
          "Evidence gap · " + n,
          "No firsthand participant account for this project in the collection. A lack of reports says little about the quality of the week.",
        );
    }
    if (lead)
      add(
        "After the week",
        "Lead explicitly includes fall meetups. That makes it useful if you want a scheduled reunion.",
        [["Project Lead", sources.week]],
      );
    if (/odds|chance|competitive|guarantee|likely/.test(q))
      add(
        "Matching odds are unknown",
        "Duke describes interest matching. I have no reliable applicant counts or capacity data to calculate odds.",
        [["Duke matching process", sources.week]],
      );
    link("Compare all 21 projects", route("Decisions", "orientation"));
    ask("When is the questionnaire due?", "What do students say?");
    return out;
  }
  const isGroup =
    !topic.includes("orientation") &&
    !topic.includes("trinity") &&
    /\b(clubs?|organizations?|groups?|societies|student orgs?)\b/.test(q) &&
    !student;
  const person =
    (topic.includes("lab") &&
      /cancer|oncology|neuroscience|genetics|immunology|economics|physics/.test(
        q,
      )) ||
    /\b(professors?|faculty|advisor|supervisor|mentors?|theses|thesis)\b/.test(
      q,
    );
  const tk = keys.filter(
    (k) =>
      ![
        "focus",
        "constellations",
        "constellation",
        "themes",
        "theme",
        "clusters",
        "cluster",
        "seminars",
        "programs",
        "compare",
        "related",
        "offer",
        "available",
        "related",
        "related",
        "open",
        "membership",
        "named",
        "around",
        "interested",
        "faculty",
        "mentors",
        "theses",
        "thesis",
        "who",
        "teaches",
        "taught",
        "major",
        "offers",
        "at",
        "anyone",
        "work",
        "student",
        "search",
      ].includes(k),
  );
  if (isGroup && words(q, "philosophy")) {
    const g = await loadGroups(),
      mag = g.groups.find((x) => x.name.startsWith("The Lemur:"));
    add(
      "Start with The Lemur if you want to write",
      "The directory describes a student magazine covering philosophy alongside history, politics and the arts. Ask whether the editors hold open pitch meetings or pair first-time writers with an editor. I could not verify a general undergraduate philosophy club.",
      [["Duke Groups", g.source]],
    );
    add(
      "For conversation rather than publication",
      "Check the department’s colloquia and look at PHIL 103S or 104S in the bulletin. If you like the question of what makes a rule legitimate, read PHIL 106CN too. Check actual sections and eligibility before planning around them.",
      [
        ["Philosophy department", "https://philosophy.duke.edu/undergraduate"],
        ["Undergraduate bulletin", catalog.pdf],
      ],
    );
    if (mag) link("The Lemur", route("Groups", slug(mag.name)));
    link("Philosophy at Duke", route("Research", "arts:philosophy-community"));
    ask("Which courses cover philosophy?");
    return out;
  }
  if (isGroup) {
    const g = await loadGroups(),
      openOnly = words(q, "open");
    const matches = rank(
      g.groups.filter(
        (x) =>
          (!openOnly || x.type.includes("Open Membership")) &&
          (!x.type.includes("Graduate/Professional") || words(q, "graduate")),
      ),
      tk,
      (x) => x.name,
      (x) => x.category + " " + x.mission,
      5,
    );
    for (const x of matches) {
      add(
        x.name,
        x.mission.slice(0, 420) ||
          x.category ||
          "See the directory listing for details.",
        [[g.checked + " directory", g.source]],
        x.type,
      );
      link(x.name, route("Groups", slug(x.name)));
    }
    if (matches.length || !topic.length) {
      add(
        matches.length ? "Before joining" : "Try a shorter activity name",
        matches.length
          ? "A directory classification describes membership. Check the group’s current recruitment window and any audition requirements separately."
          : "Select a category or browse open membership in Groups.",
      );
      link("Group directory", route("Groups"));
      return out;
    }
  }
  if (person && tk.length) {
    const [fac, res] = await Promise.all([loadFaculty(), loadResearch()]);
    for (const x of rank(
      fac.people.filter((x) => /professor/i.test(x.title)),
      tk,
      (x) => x.name,
      (x) => x.areas.join(" ") + " " + x.unit,
      3,
    )) {
      add(
        x.name,
        x.title + " · " + x.unit,
        [["Duke Scholars", "https://scholars.duke.edu/person/" + x.slug]],
        "Profile · " + fac.collected,
      );
      link("See " + x.name, route("Research", "faculty:" + x.slug));
    }
    for (const x of rank(
      res.theses,
      tk,
      (x) => x.title,
      (x) => x.department + " " + x.subjects.join(" "),
      2,
    ))
      add(x.title, "Listed advisers · " + x.advisors.join(", "), [
        ["DukeSpace · " + (x.year || "undated"), x.url],
      ]);
    if (out.blocks.length) {
      if (topic.includes("lab"))
        link("Compare lab commitments", route("Decisions", "lab"));
      add(
        "What this tells you",
        "Past supervision is a reason to read the work. Current openings and availability are unknown.",
      );
      link("Browse mentors", route("Research", "faculty"));
      return out;
    }
  }
  if (
    !student &&
    topic.includes("trinity") &&
    tk.length &&
    (!topic.includes("stage") || /cluster|theme/.test(q))
  ) {
    const ts = rank(
      themes.filter(
        (t) =>
          !q.includes("focus") ||
          q.includes("constellation") ||
          t.kind === "FOCUS",
      ),
      tk,
      (t) => t.name,
      (t) => t.courses.join(" "),
      4,
    );
    for (const t of ts)
      add(
        t.name,
        t.question + " " + t.courses.slice(0, 3).join(" • "),
        [["Duke listing", t.url]],
        t.kind + " · 2026–27 only",
      );
    if (ts.length) {
      link("Compare all themes", route("Decisions", "trinity"));
      return out;
    }
  }
  if (wantsCatalog && tk.length && !topic.includes("trinity") && !timing) {
    const matches = rank(
      catalog.courses,
      tk,
      (c) => c.title + " " + c.id,
      (c) => c.description,
      30,
    );
    if (tk.includes("philosophy"))
      matches.sort(
        (a, b) =>
          Number(b.subject === "PHIL") - Number(a.subject === "PHIL") ||
          a.level - b.level,
      );
    for (const x of matches.slice(0, 4)) {
      add(
        x.id + " · " + x.title,
        x.description.slice(0, 410),
        [["Bulletin · " + catalog.edition, catalog.pdf + "#page=" + x.page]],
        "Future sections unverified",
      );
      link(x.id, route("Courses", x.id));
    }
    if (out.blocks.length) return out;
  }
  const combined = special[topic.slice(0, 2).sort().join(" ")];
  if (topic.length) {
    if (topic.includes("tent") && /where|location|map/.test(q)) {
      add(
        "On West Campus, outside Cameron Indoor Stadium",
        "Open the model, select Explore in 3D and choose Cameron. The lawn outside is the area to look for. The model omits tents and changes in elevation.",
        [
          ["Duke campus map", "https://maps.duke.edu/"],
          [
            "K-Ville history",
            "https://today.duke.edu/2026/02/krzyzewskiville-turns-40",
          ],
        ],
      );
      link("See West Campus", route("Map"));
      link("Test a shift change", route("Decisions", "tent"));
      return out;
    }
    if (
      topic.includes("orientation") &&
      /cost|pay|price|expensive|money/.test(q)
    ) {
      add(
        "No extra project fee",
        "Duke includes the week’s meals, housing and excursions in tuition and fees. Read the packing list before buying gear. Travel to move-in is a separate expense.",
        [["Orientation FAQs", sources.week]],
      );
      link("Compare the projects", route("Decisions", "orientation"));
      return out;
    }
    if (
      topic.includes("orientation") &&
      /best|rank|recommend|top/.test(q) &&
      !names.length
    ) {
      add(
        "For repeated contact, start with Arts, BUILD or Waves",
        "Arts gives you a shared activity you can continue in Durham. BUILD gives you a practical job to do together. Waves offers five nights away, which can help if you like immersion and are comfortable swimming. Lead is worth a look for its scheduled fall meetups.",
        [["Project requirements", sources.week]],
      );
      add(
        "Why I would hesitate to rank the full list",
        "Several strong Arts and BUILD reports come from the same discussion. Missing reports for other projects tell us nothing about how happy their participants were. If you want evenings back in your hall, remove Waves and WILD before deciding.",
        [
          [
            "Student discussion · 2026",
            "https://www.reddit.com/r/duke/comments/1tlzsxf/experience_with_experiential_orientation_groups/",
          ],
        ],
        "Guide advice",
      );
      link("See reports by project", route("Decisions", "orientation"));
      ask("Compare Waves and WILD", "Compare Arts and BUILD");
      return out;
    }
    const rows = topic.slice(0, 2).map(byKey);
    if (combined && !student) {
      if (
        topic.includes("stage") &&
        topic.includes("trinity") &&
        /constellation/.test(q) &&
        !q.includes("focus")
      ) {
        add(
          "A Constellation spreads the commitment out",
          "One themed course each term plus Writing 120 in either term means you should test two schedules. If writing lands in fall, check both section times against rehearsal. Ask when any required activities happen before accepting a role.",
          [
            ["Trinity pathways", sources.con],
            ["Theater Studies", refs(byKey("stage"))[0][1]],
          ],
        );
      } else if (topic.includes("trinity") && /embark|beaufort/.test(context))
        add(
          "Start by checking the location",
          "Embark puts you in Beaufort for fall. Ask about a spring start before committing to recurring rehearsals or lab work in Durham.",
          [["Duke Embark", sources.embark]],
        );
      else
        add(
          combined[0],
          combined[1],
          rows.flatMap((r) => refs(r).slice(0, 2)),
        );
      if (!/embark|beaufort|constellation/.test(context))
        add(
          "What I would check",
          combined[2],
          rows.flatMap((r) => refs(r).slice(0, 1)),
        );
    } else if (!student) {
      for (const r of rows) {
        const idx =
          r[0] === "trinity" && /embark|beaufort/.test(context)
            ? 5
            : r[0] === "traditions" && /ldoc/.test(q)
              ? 5
              : r[0] === "traditions" && /breakfast|bricks/.test(q)
                ? 4
                : 3;
        add(r[2], r[idx], refs(r));
        if (rows.length === 1)
          add(
            "How I’d decide",
            r[idx === 3 ? 4 : 6],
            refs(r).slice(0, 2),
            "Guide advice",
          );
      }
    }
    for (const r of rows) {
      const evidence = groups.find((g) => g.topic === r[1])!.items;
      const filters: Record<string, RegExp> = {
        stage: /theater|backstage|music/i,
        tent: /tent/i,
        traditions: /bricks|flunch|durham/i,
        bus: /c1|gross/i,
      };
      const relevant = evidence.filter(
        (i) =>
          (!filters[r[0]] || filters[r[0]].test(i.subject)) &&
          (!student || !q.includes("firsthand") || i.account === "Firsthand"),
      );
      const priority = terms(context).filter((k) => k.length > 3);
      const fit = (s: string) =>
        priority.filter((k) => clean(s).includes(k)).length;
      const scope = relevant.filter((i) => fit(i.subject) > 0);
      const items = (scope.length ? scope : relevant)
        .slice()
        .sort((a, b) => fit(b.subject) - fit(a.subject));
      const noMatch = r[0] === "trinity" && /embark|beaufort/.test(context);
      if (noMatch && student)
        add(
          "No student outcomes yet",
          "The first Embark class arrives in fall 2027. Earlier Marine Lab experiences cannot establish how that first semester will feel.",
          [["Embark FAQ", sources.embark]],
        );
      else if (!noMatch)
        for (const i of items.slice(0, student ? 4 : combined ? 1 : 2)) {
          const s = voices[i.source];
          add(
            i.subject,
            i.body,
            [[s.kind + " · " + (s.year || "undated"), s.url]],
            i.account + " · " + r[1],
          );
        }
      link(r[2], route("Decisions", r[0]));
    }
    if (timing)
      add(
        "Date check",
        "I couldn’t establish the requested date from these sources. Check the program’s own announcement before adding it to your schedule.",
      );
    if (topic.includes("orientation"))
      ask("Compare Waves and WILD", "When is the form due?");
    if (topic.includes("trinity") && !/embark/.test(q))
      ask("What about Embark?", "Which FOCUS clusters cover health?");
    if (topic.includes("tent") && !topic.includes("lab"))
      ask("What if I have a morning lab?");
    if (!student) ask("What do students say?");
  }
  const res = await loadResearch();
  const curated = Object.entries(res.curated).flatMap(([k, g]) =>
    g.items.map((x) => ({ k, x })),
  );
  const search = keys.filter(
    (k) =>
      ![
        "program",
        "programs",
        "application",
        "apply",
        "deadline",
        "deadlines",
        "funding",
        "information",
        "money",
        "available",
        "options",
        "join",
        "need",
        "paid",
        "does",
        "required",
        "summer",
      ].includes(k),
  );
  const hits = rank(
    curated,
    search,
    (r) => r.x.title + " " + r.x.id,
    (r) => r.x.summary,
    2,
  );
  if (
    (!out.blocks.length || (!combined && hits.length && !student)) &&
    !timing
  ) {
    for (const { k, x } of hits) {
      add(
        x.title,
        x.summary,
        [...new Set(x.facts.map((f) => f.url))]
          .slice(0, 3)
          .map((u) => ["Program source", u]),
        "Reviewed " + res.curated[k].checked,
      );
      link(
        "Read evidence · " + x.title.split(":")[0],
        route("Research", k + ":" + x.id),
      );
    }
  }
  if (timing && !out.blocks.length) {
    add(
      "I can’t verify that deadline",
      "I have no confirmed date for that request. Check the program calendar before making plans.",
      hits.flatMap(({ x }) =>
        x.facts.slice(0, 1).map((f) => [x.title, f.url] as [string, string]),
      ),
    );
    link("Published dates", route("Calendar"));
    return out;
  }
  if (!out.blocks.length) {
    const guide = rank(
      entries,
      search,
      (r) => r[3],
      (r) => r[4],
      2,
    );
    for (const e of guide) {
      add(e[3], e[4], e[5] ? [["Source", sources[e[5]]]] : [], e[2]);
      if (fixed[e[0]]) date(e[0]);
      link("Open " + e[3], "#Journey/" + e[1] + "/" + e[0]);
    }
  }
  if (!out.blocks.length) {
    const { default: idx } = await import("../knowledge/index.json");
    const found = rank(
      idx,
      search,
      (x) => x[0],
      (x) => x[2],
      3,
    );
    add(
      "I can’t verify that from the guide.",
      found.length
        ? "These pages match your words. Open the original to check the details."
        : "Try a specific program name, course code or two commitments. For current enrollment and seats, use DukeHub.",
      found.map((x) => [x[0], x[1]]),
    );
    ask(
      "Compare Waves and WILD",
      "Can I do FOCUS and a musical?",
      "What is due before move-in?",
    );
  }
  return out;
}
