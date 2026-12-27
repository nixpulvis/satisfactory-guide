// Opens the built site in a real browser: the guide, and the viewer page with real blueprint files.
//
//   npm run build && npm run test:browser
import path from "node:path";
import { folder, launch, open } from "./browser.mjs";

const ROOT = path.resolve(import.meta.dirname, ".."),
  files = folder(path.join(ROOT, "dist")),
  fixture = (f) => path.join(ROOT, "test/fixtures", f),
  problems = [];
const check = (what, ok) => {
  console.log(ok ? "ok:" : "PROBLEM:", what);
  if (!ok) problems.push(what);
};
/** The number of colors in the picture of a model. An empty one has one or two. */
const colors = (page, q) =>
  page.evaluate((q) => {
    const c = document.querySelector(q),
      { data } = c.getContext("2d").getImageData(0, 0, c.width, c.height);
    return new Set(new Uint32Array(data.buffer)).size;
  }, q);
const browser = await launch();
const visit = async (what, address, options, f) => {
  const s = await open(browser, files, { address: "http://site.test/" + address, ...options });
  try {
    await f(s.page);
  } catch (e) {
    check(`${what}: ${String(e).split("\n")[0]}`, false);
  }
  check(`${what}: no errors ${s.errors.join(" ")}`, !s.errors.length);
  check(`${what}: asks no other site for anything ${s.blocked.join(" ")}`, !s.blocked.length);
  await s.close();
};
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const choose = async (page, ...names) => {
  await page.setInputFiles("#file", names.map(fixture));
  await page.waitForFunction(() => !document.querySelector("#panel").hidden || !document.querySelector("#error").hidden);
  await page.waitForTimeout(300);
};

await Promise.all([
  visit("guide", "", {}, async (page) => {
    await page.locator("#blueprints-view").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    check("guide: draws a model", (await colors(page, "#blueprints-view canvas")) > 20);
  }),
  visit("viewer", "viewer.html", {}, async (page) => {
    await choose(page, "container-and-belts.sbp", "container-and-belts.sbpcfg");
    check("viewer: draws the blueprint", (await colors(page, "#view canvas")) > 20);
    const text = await page.locator("#info").innerText();
    check(
      "viewer: lists the buildings, the cost and the description",
      ["Storage Container", "Iron Plate", "u-1-1-single-container-2"].every((t) => text.includes(t)),
    );
    const all = await page.locator("#view canvas").evaluate((c) => c.toDataURL());
    await page.locator("#layers button", { hasText: "Belts" }).click();
    await page.waitForTimeout(200);
    check("viewer: hides a layer", all !== (await page.locator("#view canvas").evaluate((c) => c.toDataURL())));
    await choose(page, "two-foundations-1-2.sbp");
    check("viewer: opens a second file", (await page.locator("#info").innerText()).includes("Foundation 1m"));
    await page.setInputFiles("#file", { name: "bad.sbp", mimeType: "", buffer: Buffer.from("not a blueprint") });
    await page.waitForFunction(() => !document.querySelector("#error").hidden);
    check("viewer: explains a bad file", (await page.locator("#error").innerText()).includes("not a blueprint file"));
  }),
  visit("viewer on a phone", "viewer.html", { width: 390, height: 844, colorScheme: "dark" }, async (page) => {
    await choose(page, "mod-circuitry.sbp");
    check("viewer on a phone: fits the screen", await fits(page));
    check("viewer on a phone: says which shapes are a guess", (await page.locator("#info").innerText()).includes("guess"));
  }),
]);
await browser.close();
console.log(problems.length ? `FAILED: ${problems.length} problems` : "OK");
process.exit(problems.length ? 1 : 0);
