import { chromium } from "@playwright/test";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
// Counts derived from the source, so adding a guide entry or a published date
// does not require editing fixtures.
const guide = readFileSync(new URL("../src/guide.ts", import.meta.url), "utf8");
const ENTRIES = guide.split("export const entries")[1].match(/^  \[$/gm).length;
const plan = readFileSync(new URL("../src/Plan.tsx", import.meta.url), "utf8");
const FIXED = plan.split("export const fixed")[1].split("};")[0].match(/^\s+\w+: "\d{4}-\d\d-\d\d",$/gm).length;
for (const width of [390, 1440])
  test("Journey " + width, async () => {
    const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
    try {
      const p = await b.newPage({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      p.setDefaultTimeout(2500);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(new URL("../dist/index.html", import.meta.url).href);
      const click = (name) =>
        p.getByRole("button", { name, exact: true }).click();
      assert.ok(await p.locator("#reader").isHidden());
      await click("Bookmark DukeEngage Gateway");
      await p.reload();
      await click("Saved · 1");
      assert.equal(await p.locator("#root .item").count(), 1);
      await click("Explore");
      assert.equal(await p.locator("#root .item").count(), ENTRIES);
      await p.getByRole("searchbox").fill("muser");
      assert.equal(await p.locator("#root .item").count(), 3);
      await click("Story");
      await click("Offer the roll of tape →");
      await click("Read the other path");
      await click("Catch up with the group →");
      await click("Explore orientation →");
      await p.locator("aside a").waitFor();
      for (const item of await p.locator(".rail button").all()) {
        await item.click();
        assert.ok(await p.locator("#root .item").count());
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
      assert.deepEqual(errors, []);
    } finally {
      await b.close();
    }
  });
test("Reading edition without JavaScript", async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const p = await b.newPage({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    await p.goto(new URL("../dist/index.html", import.meta.url).href);
    assert.equal(
      await p.locator("#reader .chapter:not(#story) .item").count(),
      ENTRIES,
    );
    await p.getByText("Graduation", { exact: true }).first().click();
    assert.ok(p.url().endsWith("#part8"));
    assert.ok(
      await p
        .getByText("Which graduation events should family attend?", {
          exact: true,
        })
        .isVisible(),
    );
    await p.pdf({
      path: "dist/Duke2031.pdf",
      preferCSSPageSize: true,
      printBackground: true,
    });
  } finally {
    await b.close();
  }
});
import { readFile } from "node:fs/promises";
test("Local planner, backup, calendar, routes and campus", async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const p = await b.newPage({
      viewport: { width: 375, height: 812 },
      timezoneId: "America/Los_Angeles",
    });
    p.setDefaultTimeout(3000);
    await p.goto(new URL("../dist/index.html", import.meta.url).href);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const save = async (name) => {
      let w = p.waitForEvent("download");
      await click(name);
      return readFile(await (await w).path(), "utf8");
    };
    await p.getByLabel("Private note").fill("Meeting with partner");
    await p.getByLabel("My reminder").fill("2027-04-07");
    await p.getByLabel("Completed").check();
    await p.reload();
    assert.equal(
      await p.getByLabel("Private note").inputValue(),
      "Meeting with partner",
    );
    await click("Calendar");
    assert.equal(await p.locator(".event").count(), FIXED + 1);
    const ics = await save(`Export ${FIXED + 1} dates ↓`);
    assert.match(ics, /DTSTART;VALUE=DATE:20270407/);
    assert.ok(!ics.includes("partner"));
    await p.getByLabel("Only my reminders").check();
    await p.locator(".event").click();
    assert.equal(await p.getByLabel("My reminder").inputValue(), "2027-04-07");
    await click("Saved · 0");
    const data = await save("Download backup ↓");
    assert.ok(JSON.parse(data).items.gateway.done);
    const load = (body) =>
      p.locator("input[type=file]").setInputFiles({
        name: "data.json",
        mimeType: "application/json",
        buffer: Buffer.from(body),
      });
    await load("{}");
    await p.getByRole("alert").waitFor();
    await load(data);
    await click("Replace my plan");
    await click("Map");
    await click("Arts Annex");
    await click("Open related entry ↗");
    await p.locator("#entry-annex aside").waitFor();
    await p.goBack();
    await p.locator(".atlas").waitFor();
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  } finally {
    await b.close();
  }
});
test("Month filters and orientation comparison", async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const p = await b.newPage({ viewport: { width: 375, height: 812 } });
    p.setDefaultTimeout(2200);
    await p.goto(new URL("../dist/index.html", import.meta.url).href);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    for (const btn of await p.locator(".months button").all()) {
      await btn.click();
      assert.ok((await p.locator("#root .item").count()) > 0);
    }
    await click("Compare 21 orientation projects ↗");
    assert.equal(await p.locator(".choices button").count(), 21);
    for (const n of ["Waves", "WILD", "BUILD"]) await click("+ " + n);
    assert.equal(await p.locator(".choices button:disabled").count(), 18);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await click("Clear comparison");
    await click("FOCUS or Constellations? ↗");
    await p.locator("#entry-compare aside").waitFor();
  } finally {
    await b.close();
  }
});
