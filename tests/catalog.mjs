import { chromium } from "@playwright/test";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const url = new URL("../dist/index.html", import.meta.url).href;
const data = async (f) => JSON.parse(await readFile(new URL("../src/data/" + f, import.meta.url), "utf8"));
async function open(width = 1280) {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
  const p = await b.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  p.setDefaultTimeout(6000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  return { b, p, errors };
}
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// Two spring courses whose only lecture sections overlapped on the latest timetable.
async function clashingPair() {
  const s = await data("sections.json");
  const spring = s.terms.findIndex((t) => t.includes("Spring"));
  const single = Object.entries(s.byCourse)
    .map(([id, rows]) => [id, rows.filter((r) => r[0] === spring && r[3] && r[4] && !["LAB", "DIS", "REC"].includes(r[2]))])
    .filter(([id, rows]) => rows.length === 1 && /^[A-Z&]+ \d+$/.test(id));
  const min = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
  for (let i = 0; i < single.length; i++)
    for (let j = i + 1; j < single.length; j++) {
      const a = single[i][1][0], b = single[j][1][0];
      if (a[3] === b[3] && min(a[4]) < min(b[5]) && min(b[4]) < min(a[5]) && single[i][0].split(" ")[0] !== single[j][0].split(" ")[0])
        return [single[i][0], single[j][0]];
    }
  throw Error("no clashing pair found");
}

test("Catalog reconciles with the bulletin report", async () => {
  const cat = await data("catalog.json");
  const report = JSON.parse(await readFile(new URL("../knowledge/catalog/report.json", import.meta.url), "utf8"));
  assert.equal(cat.courses.length, report.distinctCourses);
  const bySubject = {};
  for (const c of cat.courses) bySubject[c[0].split(" ")[0]] = (bySubject[c[0].split(" ")[0]] || 0) + 1;
  assert.deepEqual(bySubject, report.bySubject);
  assert.ok(cat.programs.length >= 150);
  const ids = new Set(cat.courses.map((c) => c[0]));
  for (const c of cat.courses) for (const ref of [...c[7], ...c[10]]) assert.ok(ids.has(ref), c[0] + " -> " + ref);
});

test("Course search, detail, prerequisites, cross-lists and return", async () => {
  const { b, p, errors } = await open(1280);
  try {
    await p.goto(url + "#Courses/0/");
    await p.getByRole("searchbox", { name: "Search courses" }).fill("hollywood musical");
    await p.getByRole("button", { name: /THEATRST 141/ }).click();
    await p.getByRole("heading", { name: /Hollywood Musical/ }).waitFor();
    assert.ok(await p.getByRole("button", { name: /MUSIC 141/ }).isVisible());
    await p.getByRole("button", { name: "← All courses" }).click();
    assert.equal(await p.getByRole("searchbox", { name: "Search courses" }).inputValue(), "hollywood musical");
    await p.goto(url + "#Courses/0/CHEM%20201DL");
    await p.getByText("RECOMMENDED BEFOREHAND").waitFor();
    assert.ok(await p.getByRole("button", { name: /CHEM 101DL/ }).first().isVisible());
    const href = await p.getByRole("link", { name: /Bulletin 2026-27, page/ }).getAttribute("href");
    assert.match(href, /Undergraduate-Bulletin\.pdf#page=\d+$/);
    await p.getByRole("button", { name: /CHEM 101DL/ }).first().click();
    await p.getByRole("heading", { name: /Core Concepts in Chemistry/ }).waitFor();
    assert.ok(p.url().includes("CHEM%20101DL"));
    // A lab course and a philosophy seminar are both reachable by filter.
    await p.goto(url + "#Courses/0/");
    await p.getByRole("searchbox", { name: "Search courses" }).fill("");
    await p.getByLabel("Subject").selectOption("PHIL");
    await p.getByRole("button", { name: "Seminar", exact: true }).click();
    assert.ok((await p.locator(".results li").count()) > 3);
    await p.getByLabel("Timetable").selectOption("none");
    const catalogOnly = await p.locator(".results li").count();
    assert.ok(catalogOnly > 0);
    assert.ok(await p.locator(".results li").first().getByText("no recent section").isVisible());
    assert.ok(await wide(p));
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
});

test("Four-year plan: prerequisite, season, load and time-conflict checks with a repair", async () => {
  const [a, c] = await clashingPair();
  const { b, p, errors } = await open(390);
  try {
    // CHEM 201DL only recommends its prerequisite; MATH 212 requires one.
    for (const id of ["CHEM 201DL", "MATH 212"]) {
      await p.goto(url + "#Courses/0/" + encodeURIComponent(id));
      await p.getByLabel("Plan term").selectOption("F27");
      await p.getByRole("button", { name: "Add to plan" }).click();
    }
    await p.goto(url + "#Courses/0/plan");
    await p.reload();
    const fall = p.getByRole("group", { name: "Fall 2027" });
    await fall.getByText(/as prerequisites/).waitFor();
    await fall.getByText(/recommends \(does not require\) CHEM 101DL/).waitFor();
    assert.equal(await fall.getByText(/as prerequisites/).count(), 1);
    // Mark placement credit for one named course in each: both warnings go away.
    for (const id of ["CHEM 101DL", "MATH 122L"]) {
      await p.goto(url + "#Courses/0/" + encodeURIComponent(id));
      await p.getByLabel("I already have credit or placement").check();
    }
    await p.goto(url + "#Courses/0/plan");
    await p.reload();
    await fall.getByText("CHEM 201DL", { exact: false }).first().waitFor();
    assert.equal(await fall.getByText(/as prerequisites|recommends \(does not/).count(), 0);
    // Two courses that met at the same time last spring, both placed in spring 2028.
    for (const id of [a, c]) {
      await p.goto(url + "#Courses/0/" + encodeURIComponent(id));
      await p.getByLabel("Plan term").selectOption("S28");
      await p.getByRole("button", { name: "Add to plan" }).click();
    }
    await p.goto(url + "#Courses/0/plan");
    await p.reload();
    const spring = p.getByRole("group", { name: "Spring 2028" });
    await spring.getByText(/overlapping times/).waitFor();
    await p.goto(url + "#Courses/0/" + encodeURIComponent(c));
    await p.getByLabel("Plan term").selectOption("S29");
    await p.getByRole("button", { name: "Move", exact: true }).click();
    await p.goto(url + "#Courses/0/plan");
    await p.reload();
    await p.getByRole("group", { name: "Spring 2029" }).waitFor();
    assert.equal(await spring.getByText(/overlapping times/).count(), 0);
    assert.ok(await p.getByText(/of 34 credits planned/).isVisible());
    assert.ok(await wide(p));
    // The backup carries the course plan.
    await p.getByRole("button", { name: /Saved/ }).click();
    const w = p.waitForEvent("download");
    await p.getByRole("button", { name: "Download backup ↓" }).click();
    const backup = JSON.parse(await readFile(await (await w).path(), "utf8"));
    assert.ok(backup.courses.terms.F27.includes("CHEM 201DL"));
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
});

test("Groups: selective group to open alternatives", async () => {
  const g = await data("groups.json");
  const { b, p, errors } = await open(390);
  try {
    await p.goto(url + "#Groups/0/");
    await p.getByRole("button", { name: /^Selective \d+$/ }).click();
    const n = await p.locator(".count").innerText();
    const declared = g.groups.filter((x) => g.types[x[1]] === "Undergraduate RSO (Selective Membership)").length;
    assert.ok(n.startsWith(declared + " "));
    await p.getByRole("searchbox", { name: "Search groups" }).fill("emergency medical");
    await p.getByRole("button", { name: /Duke University EMS/ }).click();
    await p.getByText("Open-membership groups in the same category").waitFor();
    await p.locator(".plist button").first().click();
    await p.getByText(/^UNDERGRADUATE RSO \(OPEN MEMBERSHIP\)$/).waitFor();
    assert.ok(await wide(p));
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
});

test("Research: thesis advisors and labelled evidence", async () => {
  const { b, p, errors } = await open(1280);
  try {
    await p.goto(url + "#Research/0/theses");
    await p.getByRole("searchbox", { name: "Search theses" }).fill("cancer");
    assert.ok((await p.locator(".theses li").count()) > 3);
    await p.locator(".advisors button").first().click();
    await p.getByText(/Theses advised by/).waitFor();
    await p.getByRole("tab", { name: "Clinical & prehealth" }).click();
    await p.locator(".note-item .line button").first().click();
    assert.ok((await p.locator(".badge").count()) > 0);
    const links = await p.locator(".evidence a").evaluateAll((a) => a.map((x) => x.href));
    assert.ok(links.every((h) => h.startsWith("https://")));
    await p.getByRole("tab", { name: "Before arrival" }).click();
    await p.getByRole("searchbox", { name: "Search notes" }).fill("embark");
    assert.ok((await p.locator(".note-item").count()) >= 3);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
});

test("Faculty: index reconciles, research filter, person page, course and thesis links", async () => {
  const f = await data("faculty.json");
  const report = JSON.parse(await readFile(new URL("../knowledge/faculty/faculty-report.json", import.meta.url), "utf8"));
  assert.equal(f.faculty.length, report.exported);
  assert.ok(f.credit.includes("Scholars@Duke"));
  // Nothing private-looking leaves the collector: no e-mail addresses, no mentoring text (it names students).
  const raw = JSON.stringify(f);
  assert.ok(!/@duke\.edu|mailto:/i.test(raw));
  for (const r of f.faculty) for (const m of r[6]) assert.equal(m, "undergraduates", "mentoring text must not be exported");
  // A person with supervised research, a catalog course and at least one advised thesis.
  // c[2]: 1 = research or thesis supervision, 2 = research team, 0 = regular course.
  const person = f.faculty.find((r) => r[5].some((c) => c[2] === 1 && c[3]) && r[5].some((c) => !c[2] && c[3]) && r[7].length);
  assert.ok(person, "need a researcher who also teaches and advised a thesis");
  const supervised = f.faculty.filter((r) => r[5].some((c) => c[2] === 1)).length;
  assert.ok(f.faculty.some((r) => r[5].some((c) => c[2] === 2)), "research teams are classified");
  const course = person[5].find((c) => !c[2] && c[3])[0];
  const { b, p, errors } = await open(390);
  try {
    await p.goto(url + "#Research/0/faculty");
    await p.getByRole("button", { name: "Supervised research", exact: true }).click();
    assert.ok((await p.locator(".count").innerText()).startsWith(supervised.toLocaleString("en-US") + " "));
    await p.getByRole("searchbox", { name: "Search faculty" }).fill(person[1]);
    await p.locator(".results button").first().click();
    await p.getByRole("heading", { name: person[1] }).waitFor();
    await p.getByText("Undergraduate research they have supervised").waitFor();
    await p.getByText("Honors theses they advised").waitFor();
    assert.ok(await wide(p));
    // Course link from the person page, and back to the person from the course page.
    await p.getByRole("link", { name: course, exact: true }).first().click();
    await p.getByRole("heading", { name: "Who has taught it" }).waitFor();
    await p.locator("ul.taught").getByRole("link", { name: person[1] }).click();
    await p.getByRole("heading", { name: person[1] }).waitFor();
    // The catalog search finds the course by instructor name.
    await p.goto(url + "#Courses/0/");
    await p.getByRole("searchbox", { name: "Search courses" }).fill(person[1]);
    await p.locator(".results .cid", { hasText: new RegExp("^" + course.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$") }).first().waitFor();
    // The thesis advisor view links to the matched faculty page.
    const r = await data("research.json");
    const t = r.theses[person[7][0]];
    await p.goto(url + "#Research/0/theses");
    await p.getByRole("searchbox", { name: "Search theses" }).fill(t[0].split(/\s+/).slice(0, 6).join(" "));
    await p.locator(".theses li").first().waitFor();
    await p.goto(url + "#Research/0/" + encodeURIComponent("faculty:" + person[0]));
    await p.getByRole("heading", { name: person[1] }).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
});
