// Opens the built site in a real browser: the guide, and the viewer page with real blueprint files.
//
//   npm run build && npm run test:browser
import fs from "node:fs";
import path from "node:path";
import { unzipSync } from "fflate";
import { readBlueprint } from "satisfactory-blueprint-viewer/blueprint";
import { folder, launch, open } from "./browser.mjs";
import { factoryItems } from "./to-blueprint.mjs";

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
const shows = (page, name) => page.waitForFunction((n) => document.querySelector("#name").textContent === n, name);
/** Move the mouse over the model until it points at something with this name, and give the place. */
const pointAt = async (page, name) => {
  const { x, y, width, height } = await page.locator("#view canvas").boundingBox(),
    named = () => page.locator("#tip").evaluate((e, name) => !e.hidden && e.innerText.startsWith(name), name);
  for (let b = 0.3; b < 0.8; b += 0.03)
    for (let a = 0.2; a < 0.8; a += 0.03) {
      const at = [x + a * width, y + b * height];
      await page.mouse.move(...at);
      await page.waitForTimeout(20);
      if (!(await named())) continue;
      // The name comes with the next picture, thus it can still be the one of the place before.
      await page.waitForTimeout(100);
      if (await named()) return at;
    }
  throw new Error(`The mouse did not find ${name}`);
};
const choose = async (page, ...names) => {
  await page.setInputFiles("#file", names.map(fixture));
  await shows(page, names[0].replace(/\.sbp$/, ""));
  await page.waitForTimeout(300);
};

await Promise.all([
  visit("guide", "", {}, async (page) => {
    await page.locator("#blueprints-view").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    check("guide: draws a model", (await colors(page, "#blueprints-view canvas")) > 20);
    // Copies in a row, up to the fastest belt.
    // The test has no server, and without one the browser can't save a file. Thus it opens the file that the link names.
    const zip = await page.locator("#summary .dl").getAttribute("href"),
      files = Object.entries(unzipSync(fs.readFileSync(path.join(ROOT, "dist", zip)))),
      names = files.map(([name]) => name).filter((name) => name.endsWith(".sbp"));
    check("guide: the download has each factory blueprint", names.length === factoryItems().length && files.length === 2 * names.length);
    const [, plates] = files.find(([name]) => name === "Iron Plate Constructor x4.sbp");
    check("guide: the viewer reads a downloaded file", readBlueprint("x", plates.slice().buffer).buildings.filter((b) => b.recipe === "Iron Plate").length === 4);

    const more = page.locator('#copies [aria-label="In a row: more"]'),
      picture = () => page.locator("#blueprints-view canvas").evaluate((c) => c.toDataURL()),
      single = await picture();
    await more.click();
    await page.waitForTimeout(300);
    check("guide: + adds a copy to the row", (await picture()) !== single && (await page.locator("#blueprints-info").innerText()).includes("2 in a row"));
    for (let i = 0; i < 60 && (await more.isEnabled()); i++) await more.click();
    check("guide: the row stops at the fastest belt", (await page.locator("#blueprints-info").innerText()).includes("The most is 20."));
    // Rows and floors. The two decks cannot move apart below another floor.
    const text = () => page.locator("#blueprints-info").innerText(),
      add = (what) => page.locator(`#stack-${what} button`).last(),
      row = await picture();
    await add("rows").click();
    await page.waitForTimeout(300);
    check("guide: + adds a row, with its own belts if one is too slow", (await picture()) !== row && (await text()).includes("Every row has its own Lane 1"));
    check("guide: the decks move apart with one floor", await page.locator('#blueprints-decks [data-v="split"]').isEnabled());
    await add("floors").click();
    check("guide: + adds a floor", (await text()).includes("80 blueprints make 400/min"));
    check("guide: the decks stay together with two floors", await page.locator('#blueprints-decks [data-v="split"]').isDisabled());
    check("guide: no more copies than the model can draw", (await add("rows").isDisabled()) && (await add("floors").isDisabled()));
    // The slowest items have the longest rows, and the camera is then very far away.
    await page.evaluate(() => (location.hash = "assembly-director-system"));
    await page.waitForTimeout(300);
    for (let i = 0; i < 60 && (await more.isEnabled()); i++) await more.click();
    await page.waitForTimeout(300);
    check("guide: draws the longest row", (await page.locator("#copies b").innerText()) === "50" && (await colors(page, "#blueprints-view canvas")) > 20);
    await page.locator("#blueprints-pick [data-i][aria-pressed=false]").first().click();
    check("guide: another item starts with one blueprint", (await page.locator("#blueprints-set .step b").allInnerTexts()).join() === "1,1,1");
    for (const [item, upper] of [
      ["turbofuel", false],
      ["computer", true],
    ]) {
      await page.locator("#find").fill(item);
      await page.locator(`#blueprints-pick [data-i="${item}"]`).click();
      check(`guide: ${item} ${upper ? "has" : "has no"} buttons for the decks`, (await page.locator("#blueprints-decks").isVisible()) === upper);
    }
    await page.locator("#foundations .ask").click();
    const help = page.locator("#view-help");
    check("guide: the ? button opens the help", (await help.isVisible()) && (await help.innerText()).includes("Drag the model"));
    await page.keyboard.press("Escape");
    check("guide: Escape closes the help", !(await help.isVisible()));
    // The wheel scrolls the page, until the person presses the model.
    const canvas = page.locator("#blueprints-view canvas"),
      far = () => canvas.evaluate((c) => +c.dataset.cam.split(",")[2]),
      down = () => page.evaluate(() => scrollY);
    await canvas.hover();
    const [d, y] = [await far(), await down()];
    await page.mouse.wheel(0, 50);
    await page.waitForTimeout(200);
    check("guide: the wheel scrolls the page", (await far()) === d && (await down()) !== y);
    await canvas.hover();
    await page.mouse.down();
    await page.mouse.up();
    const z = await down();
    await page.mouse.wheel(0, -100);
    await page.waitForTimeout(200);
    check("guide: the wheel zooms after a press on the model", (await far()) < d && (await down()) === z);
  }),
  visit("viewer", "viewer.html", {}, async (page) => {
    await shows(page, "Demo");
    await page.waitForTimeout(300);
    check("viewer: starts with the demo", (await colors(page, "#view canvas")) > 20 && (await page.locator("#info").innerText()).includes("Reinforced Iron Plate"));
    check("viewer: the demo has something on each layer", (await page.locator("#layers button").count()) === 7);
    check(
      "viewer: tells the mark of the designer",
      (await page.locator("#designer .dz3").innerText()) === "Blueprint Mk.3" && (await page.locator("#designer").innerText()).includes("6 × 6 foundations"),
    );
    check("viewer: the demo is not in a list", !(await page.locator("#served").isVisible()) && !(await page.locator("#list").isVisible()));
    await choose(page, "container-and-belts.sbp", "container-and-belts.sbpcfg");
    check("viewer: draws the blueprint", (await colors(page, "#view canvas")) > 20);
    const text = await page.locator("#info").innerText();
    check(
      "viewer: lists the buildings, the cost and the description",
      ["Storage Container", "Iron Plate", "u-1-1-single-container-2"].every((t) => text.includes(t)),
    );
    const far = () => page.locator("#view canvas").evaluate((c) => +c.dataset.cam.split(",")[2]),
      before = await far();
    await page.locator("#view canvas").hover({ position: { x: 100, y: 200 } });
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(200);
    check("viewer: the wheel zooms", (await far()) > before);
    await page.click("[data-a=reset]");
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
  visit("details", "viewer.html", {}, async (page) => {
    await shows(page, "Demo");
    await page.locator("#view").scrollIntoViewIfNeeded();
    const part = page.locator("#part"),
      tip = page.locator("#tip");
    let at = await pointAt(page, "Smelter");
    check("details: the name has the recipe with it", (await tip.innerText()).includes("Iron Ingot"));
    check("details: pointing opens nothing", !(await part.isVisible()));
    await page.mouse.down();
    await page.mouse.move(at[0] + 40, at[1], { steps: 4 });
    await page.mouse.up();
    check("details: a drag is not a click", !(await part.isVisible()));
    // A press on a button can scroll the page, thus the machine is then at a different place.
    await page.click("[data-a=reset]");
    at = await pointAt(page, "Smelter");
    await page.mouse.click(...at);
    const text = await part.innerText();
    check(
      "details: a click tells what a machine makes",
      ["Smelter", "Smelts ore into ingots", "8.5 m", "(width × depth × height)", "Iron Ore", "30/min", "4 MW"].every((t) => text.includes(t)),
    );
    await page.keyboard.press("Escape");
    check("details: Escape closes them", !(await part.isVisible()));
    await page.mouse.click(...at);
    await page.locator("#layers button", { hasText: "Machines" }).click();
    check("details: they close when the layer is hidden", !(await part.isVisible()));
    await choose(page, "mod-circuitry.sbp");
    await page.locator("#view").scrollIntoViewIfNeeded();
    const { x, y, width, height } = await page.locator("#view canvas").boundingBox();
    await page.mouse.click(x + width / 2, y + height / 2);
    check("details: tells which mod a building is from", (await part.innerText()).includes("FicsitWiremod") && (await part.locator(".swatch").count()) === 1);
  }),
  visit("details on a phone", "viewer.html", { width: 390, height: 844, hasTouch: true, isMobile: true }, async (page) => {
    await shows(page, "Demo");
    await page.locator("#view canvas").scrollIntoViewIfNeeded();
    const q = await page.locator("#view canvas").boundingBox();
    await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2);
    await page.waitForTimeout(200);
    check("details on a phone: a tap opens them in view", await page.locator("#part h2").evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight));
    check("details on a phone: no name stays on the model", !(await page.locator("#tip").isVisible()));
    check("details on a phone: the page fits", await fits(page));
  }),
  visit("many blueprints", "viewer.html", {}, async (page) => {
    // The list as text: # for a session, ## for a category, ### for a subcategory, * for the one that shows.
    const list = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("#sessions :is(summary, h3, h4, button)")]
          .filter((e) => e.checkVisibility())
          .map((e) => ({ SUMMARY: "# ", H3: "## ", H4: "### " })[e.tagName] ?? (e.hasAttribute("aria-current") ? "* " : ""))
          .map((mark, i) => mark + [...document.querySelectorAll("#sessions :is(summary, h3, h4, button)")].filter((e) => e.checkVisibility())[i].textContent)
          .join(", "),
      );
    const same = async (what, wanted) => {
      const is = await list();
      check(`many blueprints: ${what}${is === wanted ? "" : `, not ${is}`}`, is === wanted);
    };
    const title = (name) => shows(page, name);
    const GROUPS = "## Buildings, ### Floors, * Floors, ## Factory, ### Storage, Storage, Storage Copy, ## Undefined, Logic";
    await page.setInputFiles("#folder", fixture("SaveGames"));
    await title("Floors");
    await same("a folder has the groups of the newest save", `# My Factory, 4, ${GROUPS}, # Old World, 1`);
    await page.locator("#sessions button", { hasText: "Storage Copy" }).click();
    await title("Storage Copy");
    await same("a press on a name opens it", `# My Factory, 4, ${GROUPS.replace("* Floors", "Floors").replace("Storage Copy", "* Storage Copy")}, # Old World, 1`);
    check("many blueprints: the description comes with it", (await page.locator("#info").innerText()).includes("u-1-1-single-container-2"));

    // Single files first, and the save later.
    await page.reload();
    const my = (n) => fixture(`SaveGames/blueprints/My Factory/${n}`);
    await page.setInputFiles("#file", [my("Storage.sbp"), my("Floors.sbp"), my("Logic.sbp")]);
    await title("Floors");
    await same("files without a save are in one list", "* Floors, Logic, Storage");
    check("many blueprints: says how to get the groups", (await page.locator("#groups-note").innerText()).includes("SaveGames"));
    await page.setInputFiles("#file", fixture("SaveGames/1234/My Factory.sav"));
    await page.waitForSelector("#sessions h3");
    await same("a save that comes later makes the groups", GROUPS.replace(", Storage Copy", ""));

    // A drop of a folder. A page can't make a folder for a drop, thus this one has the same shape.
    await page.reload();
    await page.evaluate(() => {
      const file = (name, text) => ({ isFile: true, name, fullPath: "/Dropped/" + name, file: (ok) => ok(new File([text], name)) }),
        parts = [[file("bad.sbp", "no"), file("notes.txt", "no")], [file("worse.sbp", "no")], []];
      const folder = { isFile: false, name: "Dropped", fullPath: "/Dropped", createReader: () => ({ readEntries: (ok) => ok(parts.shift()) }) };
      const e = new Event("drop", { cancelable: true });
      e.dataTransfer = { items: [{ webkitGetAsEntry: () => folder }], files: [] };
      window.dispatchEvent(e);
    });
    await page.waitForFunction(() => !document.querySelector("#error").hidden);
    await same("a dropped folder gives all its files", "bad, worse");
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
