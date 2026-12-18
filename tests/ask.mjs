import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const url = new URL("../dist/index.html#Ask/0/", import.meta.url).href;
for (const width of [390, 820, 1180])
  test(
    "Ask at " +
      width +
      "px · compare, follow up, bookmark, history and uncertainty",
    async () => {
      const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
      try {
        const p = await b.newPage({
          viewport: { width, height: 960 },
          offline: true,
          hasTouch: true,
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        p.setDefaultTimeout(5000);
        await p.goto(url);
        const fit = async () =>
          assert.ok(
            await p.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            "horizontal overflow",
          );
        const ask = async (q) => {
          const box = p.getByLabel("Ask about Duke");
          await box.fill(q);
          await box.press("Enter");
          await p
            .locator(".askBody h2")
            .getByText(q, { exact: true })
            .or(p.locator(".askBody h2").filter({ hasText: q }))
            .first()
            .waitFor();
          await fit();
          return p.locator(".response").innerText();
        };
        const fresh = async () => {
          await p
            .getByRole("button", { name: /New$/, exact: false })
            .first()
            .click();
        };
        await p.locator(".askBox").waitFor();
        await fit();
        assert.match(
          await ask("Can I do FOCUS and a musical?"),
          /dinner night/,
        );
        assert.match(await ask("What do students say?"), /FOCUS|Theater/);
        await p.getByText("Use in ChatGPT ↗", { exact: true }).click();
        assert.match(
          await p.getByLabel("Evidence to copy").inputValue(),
          /https:\/\/trinity.duke.edu/,
        );
        await fresh();
        assert.match(await ask("Compare Waves and WILD"), /camp cooking/);
        assert.match(await ask("When is the form due?"), /May 31/);
        await p.locator(".diary button").first().click();
        await p.getByRole("link", { name: "Open calendar" }).click();
        await p
          .locator("nav [aria-pressed=true]")
          .filter({ hasText: "Calendar" })
          .waitFor();
        await p.goBack();
        await p.locator(".diary").waitFor();
        assert.equal(
          await p.locator(".diary button").first().getAttribute("aria-pressed"),
          "true",
        );
        await fresh();
        assert.match(
          await ask("When is the FOCUS deadline for 2027?"),
          /unconfirmed/,
        );
        await fresh();
        assert.match(
          await ask("Is MATH 212 offered in fall 2027?"),
          /Multivariable Calculus/,
        );
        assert.match(await ask("Who taught it?"), /teaching|instructors/);
        await fresh();
        assert.match(
          await ask("What is the price of an alpaca in Lima?"),
          /can’t verify/,
        );
        await fresh();
        assert.match(
          await ask("Can I tent with a morning lab?"),
          /morning nobody/,
        );
        assert.deepEqual(errors, []);
      } finally {
        await b.close();
      }
    },
  );
test("Resolve similar questions and avoid invented dates", async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const p = await b.newPage({ offline: true });
    p.setDefaultTimeout(5000);
    await p.goto(url);
    for (const [q, expect] of [
      ["Can I do FOCUS and a musical?", /dinner night/],
      ["What about Embark?", /Beaufort/],
      ["What about Constellations?", /spreads the commitment/],
      ["What is the best orientation group?", /Arts, BUILD or Waves/],
      ["What clubs are there for philosophy?", /The Lemur/],
      ["When is the deadline for DukeEngage?", /Gateway/],
      ["Compare Project Research and SEED", /anatomy/],
      ["When is tenting for 2028?", /unverified/],
      ["When is orientation?", /May 31/],
      ["What about move in?", /Aug 14/],
      ["Which FOCUS clusters cover health?", /Global Health/],
      ["Is Embark open to Pratt?", /Trinity students/],
      ["Where is Kville?", /outside Cameron/],
    ]) {
      const box = p.getByLabel("Ask about Duke");
      await box.fill(q);
      await box.press("Enter");
      await p.locator(".askBody h2").filter({ hasText: q }).waitFor();
      assert.match(await p.locator(".response").innerText(), expect, q);
    }
  } finally {
    await b.close();
  }
});
