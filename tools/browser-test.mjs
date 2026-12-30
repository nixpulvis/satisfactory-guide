// Opens the built site in a real browser: the guide.
//
//   npm run build && node tools/browser-test.mjs
//   node tools/browser-test.mjs shards      only the visits with this word in their name
import fs from "node:fs";
import path from "node:path";
import { unzipSync } from "fflate";
import { readBlueprint } from "satisfactory-blueprint-viewer/blueprint";
import { planIn } from "satisfactory-blueprint-viewer/plan";
import { folder, launch, open } from "./browser.mjs";
import { blueprints } from "./game-files.mjs";

const ROOT = path.resolve(import.meta.dirname, ".."),
  files = folder(path.join(ROOT, "dist")),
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
/** If a model is fully on the screen. */
const inView = (page, q) =>
  page.evaluate((q) => {
    const { top, bottom } = document.querySelector(q).getBoundingClientRect();
    return top >= 0 && bottom <= innerHeight;
  }, q);
const browser = await launch();
const visit = async (what, address, options, f) => {
  if (!what.includes(process.argv[2] ?? "")) return;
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

await Promise.all([
  visit("link to a blueprint", "#alumina-solution", {}, async (page) => {
    await page.waitForTimeout(500);
    check("link to a blueprint: opens the page at its model", await inView(page, "#blueprints-view"));
    check("link to a blueprint: picks it", (await page.locator('#blueprints-pick [data-i="alumina-solution"]').getAttribute("aria-pressed")) === "true");
  }),
  visit("shards", "", {}, async (page) => {
    const more = (id) => page.locator(`#${id} .shards button`).last(),
      count = (id) => page.locator(`#${id} .shards b`).first().innerText(),
      text = (id) => page.locator(`#${id}-info`).innerText();
    await page.evaluate(() => (location.hash = "reinforced-plate"));
    await page.waitForTimeout(300);
    check("shards: starts without them", (await count("blueprints")) === "0" && !(await text("blueprints")).includes("Power Shards"));
    for (let i = 0; i < 2; i++) await more("blueprints").click();
    const card = (await text("blueprints")).replace(/\s+/g, " ");
    check(`shards: two in each machine double a blueprint: ${card.slice(0, 160)}`, /In 120\/min.* Out 10\/min/.test(card) && /Power Shards 8/.test(card));
    check(
      "shards: the other factory panels follow, the plants and the mines do not",
      (await Promise.all(["designs", "inputs", "phases", "plants", "mines"].map(count))).join() === "2,2,2,0,0",
    );
    await page.locator('#plants-pick [data-t="coalplant"]').click();
    const plant = page.locator("#plants-view canvas"),
      coal = async () => (await text("plants")).replace(/\s+/g, " ");
    await plant.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const [picture, before] = [await plant.evaluate((c) => c.toDataURL()), await coal()];
    for (let i = 0; i < 3; i++) await more("plants").click();
    check("shards: a plant makes 2.5 times the power", before.includes("600 MW") && (await coal()).includes("1,500 MW"));
    await page.locator("#plants-set button").first().click();
    await page.waitForTimeout(300);
    check("shards: fewer generators change the numbers and the model", !(await coal()).includes("1,500 MW") && (await plant.evaluate((c) => c.toDataURL())) !== picture);
    // The bars of net power keep their scale, so they grow, each in one line.
    const measure = () => page.locator("#power-bars a").evaluateAll((l) => l.map((a) => [...a.querySelectorAll("b")].map((b) => b.getBoundingClientRect().width / a.clientWidth))),
      full = await measure();
    for (let i = 0; i < 3; i++) await page.locator("#power .shards button").first().click();
    const plain = await measure();
    for (let i = 0; i < 3; i++) await more("power").click();
    check(
      `shards: the bars of net power grow, and their part without shards stays: ${JSON.stringify([plain, full])}`,
      full.every(([dark, blue], i) => plain[i].length === 1 && Math.abs(plain[i][0] - dark) < 0.001 && blue > dark && dark + blue < 1.001),
    );
    check("shards: three is the most", await more("plants").isDisabled());
    await page.reload();
    check("shards: the browser remembers each setting", (await Promise.all(["blueprints", "plants", "mines"].map(count))).join() === "2,3,0");
  }),
  visit("phase 2 factory", "", {}, async (page) => {
    const text = async () => (await page.locator("#phase2-info").innerText()).replace(/\s+/g, " "),
      press = (q) => page.locator(q).evaluate((e) => e.click());
    await press("#phase-pick [data-g='2']");
    await press(".pieces [data-t=phase2]");
    check(
      "phase 2 factory: starts without the optional parts",
      !/Limestone|Motor 1/.test(await text()) && /To storage .*Stator 2.5\/min/.test(await text()) && (await text()).includes("has 16 bays, and the factory makes 14 items"),
    );
    // The link has the plan of what the card shows now.
    const plan = async () => {
        await page.waitForSelector("#phase2-info .composer[href]");
        const url = new URL(await page.getAttribute("#phase2-info .composer", "href")),
          { name, text } = await planIn(url.hash);
        return { page: url.origin + url.pathname, name, length: url.href.length, ...JSON.parse(text) };
      },
      small = await plan();
    check(
      `phase 2 factory: a link to Composer with the plan: ${small.length} characters`,
      small.page === "https://nixpulvis.com/satisfactory-composer/" && small.name === "Phase 2 Factory" && small.length < 2000,
    );
    await press('#phase2-set [data-o="1"][data-v=On]');
    check("phase 2 factory: Motors adds motors and copper sheets", /Stator 0.4\/min .*Motor 1.1\/min Copper Sheet 10\/min/.test(await text()));
    await press('#phase2-set [data-o="2"][data-v=On]');
    const whole = await plan();
    check(
      "phase 2 factory: the link has the optional parts too, the concrete on its floor",
      small.places.length < whole.places.length &&
        whole.places.some((p) => p.source === "example:motor:1" && p.y === 0) &&
        whole.places.some((p) => p.source === "example:concrete:3" && p.y === 16),
    );
    const card = await text();
    check(
      "phase 2 factory: both parts together",
      /Motor 1.1\/min/.test(card) && /Limestone 135\/min/.test(card) && card.includes("has 18 bays, and the factory makes 18 items") && card.includes("32 × 28 foundations"),
    );
    await page.locator("#phase2 .shards button").last().click();
    check("phase 2 factory: Power Shards keep both parts", /Limestone 202.5\/min/.test(await text()));
  }),
  visit("shards on a phone", "", { width: 390, height: 844 }, async (page) => {
    check("shards on a phone: the page is not wider than the screen", await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }),
  visit("guide", "", {}, async (page) => {
    await page.locator("#blueprints-view").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    check("guide: draws a model", (await colors(page, "#blueprints-view canvas")) > 20);
    // The Tab key goes through the chapter bar, and the page stays where it is.
    await page.evaluate(() => (location.hash = "factory"));
    await page.waitForFunction(() => document.querySelector("nav .top a.on")?.hash === "#factory");
    const top = await page.evaluate(() => scrollY);
    await page.locator('nav .top a[href="#sites"]').evaluate((a) => a.focus({ preventScroll: true }));
    for (let i = 0; i < 10 && (await page.evaluate(() => document.activeElement.hash)) !== "#lanes"; i++) await page.keyboard.press("Tab");
    await page.waitForTimeout(100);
    check("guide: the Tab key in the chapter bar does not move the page", await page.evaluate((y) => scrollY === y && document.activeElement.hash === "#lanes", top));
    // Copies in a row, up to the fastest belt.
    // The test has no server, and without one the browser can't save a file. Thus it opens the file that the link names.
    const height = () => page.evaluate(() => document.documentElement.scrollHeight),
      closed = await height();
    await page.locator("#summary .sets summary").click();
    check("guide: the page does not move when the menu opens", (await height()) === closed);
    const sets = page.locator("#summary .sets a");
    check("guide: the menu has each set of blueprints", (await sets.allInnerTexts()).join() === "Base,Chained power" && (await sets.last().isVisible()));
    await page.keyboard.press("Escape");
    check("guide: Escape closes the menu", !(await sets.last().isVisible()));
    await page.locator("#summary .sets summary").click();
    await page.locator("#summary h1").click();
    check("guide: a click outside closes the menu", !(await sets.last().isVisible()));
    const unzip = async (link) => Object.entries(unzipSync(fs.readFileSync(path.join(ROOT, "dist", await link.getAttribute("href"))))),
      files = await unzip(sets.first()),
      other = await unzip(sets.last()),
      names = files.map(([name]) => name).filter((name) => name.endsWith(".sbp"));
    check("guide: the download has each factory and General blueprint", names.length === blueprints().length && files.length === 2 * names.length);
    // The tool that sorts them reads these rules in Python, but the patterns mean the same here.
    const { subcategories } = JSON.parse(fs.readFileSync(path.join(ROOT, "dist", await page.locator('#summary a[href$="categories.json"]').getAttribute("href")), "utf8")),
      places = (name) => subcategories.filter((s) => s.any.some((p) => new RegExp(p.replace("re:", ""), "i").test(name))).length;
    check(
      "guide: each downloaded blueprint has exactly one category",
      names.every((name) => places(name.slice(0, -4)) === 1),
    );
    const [, plates] = files.find(([name]) => name === "Constructor x4.sbp");
    check("guide: the viewer reads a downloaded file", readBlueprint("x", plates.slice().buffer).buildings.filter((b) => b.type === "ConstructorMk1" && !b.recipe).length === 4);

    const poles = (l) =>
      l
        .filter(([name]) => /^(Constructor|Assembler|Smelter|Refinery).*\.sbp$/.test(name))
        .flatMap(([name, q]) => readBlueprint(name, q.slice().buffer).buildings.filter((b) => b.type === "PowerPoleMk1")).length;
    check("guide: each set has the same names", other.map(([name]) => name).join() === files.map(([name]) => name).join());
    check("guide: only the base has poles at the machines", poles(files) > 0 && !poles(other));

    // Chained power is one setting for all models, and the browser remembers it.
    const shows = (id) => page.locator(`#${id} .key.parts`).innerText(),
      power = (id, name) => page.locator(`#${id} [data-power] button`, { hasText: name });
    check("guide: starts with power poles", (await shows("blueprints")).includes("Power pole"));
    await power("blueprints", "Chained").click();
    check("guide: chained power has no poles", !(await shows("blueprints")).includes("Power pole"));
    check("guide: the description says what chained power needs", (await page.locator("#blueprints-info").innerText()).includes("needs Upgraded Power Connectors"));
    check("guide: the setting is the same in the other panels", (await power("designs", "Chained").getAttribute("aria-pressed")) === "true");
    await page.reload();
    await page.locator("#blueprints-view").scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    check("guide: the browser remembers the power setting", !(await shows("blueprints")).includes("Power pole"));
    await power("blueprints", "Poles").click();
    check("guide: the poles come back", (await shows("blueprints")).includes("Power pole"));

    const more = page.locator('#dim-copies [aria-label="Columns: more"]'),
      picture = () => page.locator("#blueprints-view canvas").evaluate((c) => c.toDataURL()),
      single = await picture();
    await more.click();
    await page.waitForTimeout(300);
    check("guide: + adds a copy to the row", (await picture()) !== single && (await page.locator("#blueprints-info").innerText()).includes("2 columns"));
    for (let i = 0; i < 60 && (await more.isEnabled()); i++) await more.click();
    check("guide: the row stops at the fastest belt", (await page.locator("#blueprints-info").innerText()).includes("The most is 20."));
    check(
      "guide: names the machines, the input and the power at these speeds",
      /2 Iron Plate Constructors.*1 Iron Rod Constructor1.*Power30\sMWLogistics.*Input1 Iron Ingot Blueprint/s.test(
        await page
          .locator("#blueprints-info .part")
          .first()
          .evaluate((e) => e.textContent.replace(/\n\s*/g, "")),
      ),
    );
    // Every machine has its clock speed, also at 100%.
    check(
      "guide: each machine has its clock speed",
      await page.locator("#blueprints-info .wrap2 + span").evaluateAll((l) => l.length > 0 && l.every((e) => /min( each)?, \d+%$/.test(e.textContent))),
    );
    // The number below each belt is how many columns it is enough for: 60/min for each blueprint, so 1 on Mk.1 and 20 on Mk.6.
    check(
      "guide: the strips say how many columns each belt is enough for",
      (await page.locator("#blueprints-info .ticks").first().innerText()).split(/\s+/).join() === "1,2,4,8,13,20",
    );
    // Rows and floors. The two decks cannot move apart below another floor.
    const text = () => page.locator("#blueprints-info").innerText(),
      sizes = () => page.locator("#blueprints-set .dim input").evaluateAll((l) => l.map((i) => i.value).join()),
      add = (what) => page.locator(`#dim-${what} button`).last(),
      row = await picture();
    await add("rows").click();
    await page.waitForTimeout(300);
    check("guide: + adds a row, with its own belts if one is too slow", (await picture()) !== row && (await text()).includes("Build one for row 1 and one for row 2."));
    check("guide: the decks move apart with one floor", await page.locator('#blueprints-decks [data-v="split"]').isEnabled());
    await add("floors").click();
    check("guide: + adds a floor", (await text()).includes("80 blueprints make 400/min"));
    check("guide: the decks stay together with two floors", await page.locator('#blueprints-decks [data-v="split"]').isDisabled());
    check("guide: no more copies than the model can draw", (await add("rows").isDisabled()) && (await add("floors").isDisabled()));
    // Each choice starts again with one copy.
    await page.evaluate(() => (location.hash = "stator"));
    await page.waitForTimeout(300);
    await add("floors").click();
    await page.locator("#blueprints-info summary").click();
    check("guide: says how to build the lines in front", /Lines to build by hand[^]*Lane 3[^]*lifts? of 16 m from floor to floor/.test(await text()));
    // The lines in front carry more than one row, so they need faster belts than the row.
    await page.evaluate(() => (location.hash = "screws"));
    await page.waitForTimeout(300);
    for (const [what, times] of Object.entries({ rows: 4, floors: 3 })) for (let i = 0; i < times; i++) await add(what).click();
    for (let i = 0; i < 4; i++) await more.click();
    const front = page.locator("#blueprints-info .front").first(),
      shown = (await front.innerText()).replace(/\s+/g, " ");
    check(
      `guide: the card shows the belts in front: ${shown}`,
      shown.endsWith(
        "Build one for floors 1 and 2 and one for floors 3 and 4. Floor 4 Mk.2 Mk.3 Mk.4 Mk.5 Floor 3 Mk.6 Mk.5 Floor 2 Mk.2 Mk.3 Mk.4 Mk.5 Floor 1 Mk.6 Mk.5 Row 1 Row 5",
      ),
    );
    check(
      "guide: the card says which rows each belt serves",
      (await text()).includes("8000/min is too much for one Mk.6 belt, which carries 1200. Build one for rows 1 to 3 and one for rows 4 and 5, on each floor."),
    );
    const lefts = await page.locator("#blueprints-info .front .bar").evaluateAll((l) => l.map((b) => b.getBoundingClientRect().left));
    check("guide: each floor has a line, and all lines start at the same place", lefts.length === 8 && Math.max(...lefts) - Math.min(...lefts) < 1);
    await front.locator(".bar").first().click();
    check("guide: a click on these belts changes nothing", (await text()).includes("5 columns"));
    const tagged = page.locator("#blueprints-info .front").last();
    check(
      "guide: a lane with more than one belt has a tag, and an arrow for each",
      (await tagged.locator("em").innerText()) === "8 belts out" && (await tagged.locator("s").count()) === 8,
    );
    for (let i = 0; i < 3; i++) await page.locator("#dim-floors button").first().click();
    check(
      "guide: with one floor, the map is as wide as the card",
      await page.locator("#blueprints-info .front").evaluateAll((l) => l.every((o) => Math.abs(o.querySelector(".bar").offsetWidth - o.parentElement.offsetWidth) < 2)),
    );
    // Many rows make narrow pieces, and a name that does not fit becomes shorter.
    await page.evaluate(() => (location.hash = "fuel"));
    await page.waitForTimeout(300);
    for (let i = 0; i < 4; i++) await add("rows").click();
    await add("floors").click();
    for (let i = 0; i < 9 && (await more.isEnabled()); i++) await more.click();
    check(
      "guide: no name of a pipe is cut off",
      await page
        .locator("#blueprints-info .front")
        .evaluateAll((l) => l.length > 0 && l.every((o) => [...o.querySelectorAll("i")].every((i) => i.scrollWidth <= i.clientWidth + 1))),
    );
    // The slowest items have the longest rows, and the camera is then very far away.
    await page.evaluate(() => (location.hash = "assembly-director-system"));
    await page.waitForTimeout(300);
    check("guide: the link of a blueprint goes to its model", await inView(page, "#blueprints-view"));
    for (let i = 0; i < 60 && (await more.isEnabled()); i++) await more.click();
    await page.waitForTimeout(300);
    check("guide: draws the longest row", (await page.locator("#dim-copies input").inputValue()) === "50" && (await colors(page, "#blueprints-view canvas")) > 20);
    await page.locator("#blueprints-pick [data-i][aria-pressed=false]").first().click();
    check("guide: another item starts with one blueprint", (await sizes()) === "1,1,1");
    // The numbers can be typed.
    const type = async (what, n) => {
      await page.locator(`#dim-${what} input`).fill(n);
      await page.keyboard.press("Enter");
    };
    await type("floors", "2");
    await type("rows", "3");
    check("guide: a typed number of rows and floors counts", (await sizes()) === "1,3,2");
    check("guide: the focus stays in the number", await page.evaluate(() => document.activeElement.closest("#dim-rows") !== null));
    await page.keyboard.press("ArrowUp");
    check("guide: the arrow keys change the number", (await sizes()) === "1,4,2");
    await type("rows", "999");
    check("guide: a number that is too large becomes the largest one", (await sizes()) === "1,50,2");
    await type("rows", "");
    check("guide: an empty number changes nothing", (await sizes()) === "1,50,2");
    await type("rows", "0");
    check("guide: the smallest number is 1", (await sizes()) === "1,1,2");
    // A press on a button right after typing counts too.
    await page.locator("#dim-rows input").fill("5");
    await add("rows").click();
    check("guide: + adds to the typed number", (await sizes()) === "1,6,2");
    for (const [item, upper] of [
      ["turbofuel", false],
      ["computer", true],
    ]) {
      await page.locator("#find").fill(item);
      await page.locator(`#blueprints-pick [data-i="${item}"]`).click();
      check(`guide: ${item} ${upper ? "has" : "has no"} buttons for the decks`, (await page.locator("#blueprints-decks").isVisible()) === upper);
      check(`guide: ${item} ${upper ? "has" : "has no"} floor hole`, (await page.locator("#blueprints .key.parts").innerText()).includes("Conveyor Lift Floor Hole") === upper);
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
]);
await browser.close();
console.log(problems.length ? `FAILED: ${problems.length} problems` : "OK");
process.exit(problems.length ? 1 : 0);
