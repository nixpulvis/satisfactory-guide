// The blueprint viewer page. It reads the files in the browser, draws them, and lists what is in them.
import "satisfactory-blueprint-viewer/viewer.css";
import {
  BlueprintError,
  LAYERS,
  countBuildings,
  countRecipes,
  describeBuilding,
  drawBlueprint,
  kindOf,
  readBlueprint,
  type Blueprint,
  type Building,
  type Drawn,
  type Layer,
  type Rate,
} from "satisfactory-blueprint-viewer/blueprint";
import { MAT, createViewer, cssColor, modColor, type PointerAt } from "satisfactory-blueprint-viewer/model";
import blueprints from "virtual:blueprints";
import { add, lonely, sessions, type Item, type Session } from "./collection";
import { fromDrop, fromInput, type Added } from "./files";

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
/** An element with a text or other elements in it. The texts of a file never become markup. */
function el(tag: string, content: string | (string | Node)[], attributes: Record<string, string> = {}) {
  const e = document.createElement(tag);
  typeof content === "string" ? (e.textContent = content) : e.append(...content);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, v);
  return e;
}
const rows = (list: [string | Node, string][]) =>
  el(
    "ul",
    list.map(([a, b]) => el("li", [el("span", [a]), el("span", b)])),
  );
const number = (n: number) => n.toLocaleString("en-US");

// The viewer empties its box if the browser has no 3D graphics.
const tip = $("tip");
const viewer = createViewer($("view"), { controls: $("controls"), wheel: "always", onHover: hover, onClick: click });
let drawn: Drawn | undefined, shown: Blueprint | undefined, pointed: Building | undefined, chosen: Building | undefined;

/** A small square in the color that a building of a mod has in the model. */
const swatch = (color: string) => {
  const e = el("i", "", { class: "swatch" });
  e.style.background = color;
  return e;
};

/** A name. The mark of a belt or a lift has the color that it has in the guide. */
function title(name: string): (string | Node)[] {
  const [, what, mark] = /^(Conveyor (?:Belt|Lift) )Mk\.(\d)$/.exec(name) ?? [];
  return mark ? [what, el("span", `Mk.${mark}`, { class: `mk mk${Math.min(+mark, 4)}` })] : [name];
}

/** The name of what the mouse is on, beside the mouse. */
function hover(at: PointerAt | undefined) {
  const b = at && drawn?.pick(at.ray);
  if (b !== pointed) {
    pointed = b;
    drawn?.mark("hover", b === chosen ? undefined : b);
    viewer.refresh();
    if (b) {
      const about = describeBuilding(b, shown!),
        more = about.recipe?.name ?? (about.mod ? `From the mod ${about.mod}` : about.color ? "Not known to this viewer" : "");
      tip.replaceChildren(el("b", [...(about.color ? [swatch(about.color)] : []), ...title(about.name)]), ...(more ? [el("span", more)] : []));
    }
  }
  tip.hidden = !b;
  if (!at || !b) return;
  // It stays in the picture, and never lies below the mouse.
  const { clientWidth: w } = $("view"),
    left = at.x + 16 + tip.offsetWidth > w ? at.x - 12 - tip.offsetWidth : at.x + 16;
  tip.style.transform = `translate(${Math.max(4, left)}px, ${at.y > tip.offsetHeight + 16 ? at.y - tip.offsetHeight - 8 : at.y + 20}px)`;
}

function click(at: PointerAt) {
  const b = drawn?.pick(at.ray);
  choose(b === chosen ? undefined : b);
}

/** Show the details of a building above the list, or close them. */
function choose(b: Building | undefined) {
  chosen = b;
  drawn?.mark("chosen", b);
  drawn?.mark("hover");
  viewer.refresh();
  $("part").hidden = !b;
  if (!b) return $("part").replaceChildren();
  const about = describeBuilding(b, shown!),
    rates = (list: Rate[]) => rows(list.map((r): [string, string] => [r.item, `${r.perMinute.toLocaleString("en-US", { maximumFractionDigits: 2 })}${r.fluid ? " m³" : ""}/min`])),
    close = el("button", "Close", { class: "close" }),
    link = (text: string, href: string) => el("p", [el("a", text, { href, target: "_blank", rel: "noopener" })]),
    parts: Node[] = [el("div", [el("h2", [...(about.color ? [swatch(about.color)] : []), ...title(about.name)]), close], { class: "part-top" })];
  close.onclick = () => choose(undefined);
  if (about.description) parts.push(el("p", about.description, { class: "text" }));
  if (about.mod) parts.push(el("p", `This is from the mod ${about.mod}. The viewer shows what the file says about it.`));
  else if (about.color) parts.push(el("p", "This viewer does not know this building. It can be from a newer version of the game."));
  if (about.recipe) {
    parts.push(el("h3", `Recipe: ${about.recipe.name}`));
    if (about.recipe.in.length) parts.push(el("h4", "Takes"), rates(about.recipe.in));
    if (about.recipe.out.length) parts.push(el("h4", "Makes"), rates(about.recipe.out));
  }
  parts.push(el("h3", "Details"), rows([...about.facts, ["In this blueprint", number(about.count)]]));
  if (about.guess) parts.push(el("p", about.color ? "Its size and shape in the model are a guess." : "Its shape or its direction in the model is a guess.", { class: "note" }));
  if (about.mod) parts.push(link("Look for this mod on ficsit.app", "https://ficsit.app/mod/" + encodeURIComponent(about.mod)));
  else if (!about.color) parts.push(link("Look it up in the wiki", "https://satisfactory.wiki.gg/index.php?search=" + encodeURIComponent(about.name)));
  $("part").replaceChildren(...parts);
  $("part").parentElement!.scrollTop = 0;
  // On a narrow screen the details are below the model.
  if (matchMedia("(max-width: 900px)").matches) $("part").scrollIntoView({ block: "nearest" });
}
addEventListener("keydown", (e) => {
  if (e.key === "Escape" && chosen) choose(undefined);
});

function show(b: Blueprint) {
  choose(undefined);
  pointed = undefined;
  tip.hidden = true;
  shown = b;
  $("panel").hidden = false;
  $("name").textContent = b.name;
  const [x, z, up] = b.designer.map((n) => n * 8);
  // The three designers of the game are cubes. A mod can have one of a different size.
  const mark = x === z && z === up ? [32, 40, 48].indexOf(x) + 1 : 0;
  $("designer").replaceChildren(
    ...(mark ? [el("span", `Blueprint Mk.${mark}`, { class: `dz dz${mark}` })] : []),
    el("span", mark ? `${b.designer[0]} × ${b.designer[1]} foundations, ${up} m high` : `${x} × ${z} × ${up} m (width × depth × height)`),
  );
  viewer.show({
    key: b.name,
    label: `3D model of the blueprint ${b.name}, ${b.buildings.length} buildings`,
    build: (model) => (drawn = drawBlueprint(model, b)),
    camera() {
      const { min, max } = drawn!.size;
      if (drawn!.size.isEmpty()) return { az: -2.45, el: 0.5, dist: 60, cx: 0, cz: 0 };
      return {
        az: -2.45,
        el: 0.5,
        dist: Math.max(40, Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) * 1.5),
        cx: (min.x + max.x) / 2,
        cz: (min.z + max.z) / 2,
      };
    },
    height: () => (drawn!.size.isEmpty() ? 0 : (drawn!.size.min.y + drawn!.size.max.y) / 2),
  });
  layers();
  info(b);
}

// One button for each layer that the blueprint has.
function layers() {
  $("layers").replaceChildren(
    ...(Object.keys(LAYERS) as Layer[]).flatMap((k) => {
      const group = drawn?.layers[k];
      if (!group) return [];
      const button = el("button", LAYERS[k], { "aria-pressed": "true" });
      button.onclick = () => {
        group.visible = !group.visible;
        button.setAttribute("aria-pressed", String(group.visible));
        if (chosen && !group.visible && kindOf(chosen.type).layer === k) choose(undefined);
        viewer.refresh();
      };
      return [button];
    }),
  );
}

const colorOf = ({ mod }: { mod?: string }) => cssColor(mod ? modColor(mod) : MAT.alien.color.getHex());
function info(b: Blueprint) {
  const parts: Node[] = [],
    recipes = countRecipes(b),
    kinds = countBuildings(b),
    guesses = kinds.filter((k) => k.guess);
  if (b.description) parts.push(el("h3", "Description"), el("p", b.description, { class: "about" }));
  if (recipes.length)
    parts.push(
      el("h3", "Recipes"),
      rows(recipes.map((r): [string, string] => [r.recipe, `${r.count} × ${r.machine}${r.clock && Math.abs(r.clock - 1) > 0.001 ? `, ${Math.round(r.clock * 100)}%` : ""}`])),
    );
  parts.push(
    el("h3", `Buildings, ${number(b.buildings.length)}`),
    rows(kinds.map((k): [string | Node, string] => [k.mod || k.unknown ? el("span", [swatch(colorOf(k)), k.name]) : el("span", title(k.name)), number(k.count)])),
  );
  if (b.cost.length) parts.push(el("h3", "Items to build it"), rows(b.cost.map(([n, c]): [string, string] => [n, number(c)])));
  const mods = [...new Set(kinds.flatMap((k) => k.mod ?? []))];
  if (mods.length) parts.push(el("p", `The colored squares are from ${mods.length > 1 ? "mods" : "a mod"}: ${mods.join(", ")}.`, { class: "note" }));
  if (guesses.length) parts.push(el("p", `The shape or the direction of these is a guess: ${guesses.map((k) => k.name).join(", ")}.`, { class: "note" }));
  $("info").replaceChildren(...parts);
  $("info").parentElement!.scrollTop = 0;
}

function fail(message: string) {
  $("error").textContent = message;
  $("error").hidden = !message;
}

/** Read and show one blueprint. The panel stays as it was if the file is not good. */
function load(name: string, main: ArrayBuffer, config?: ArrayBuffer) {
  try {
    const b = readBlueprint(name, main, config);
    fail("");
    show(b);
    return true;
  } catch (e) {
    if (!(e instanceof BlueprintError)) throw e;
    fail(`${name}: ${e.message}`);
    return false;
  }
}

// The lists of blueprints. A button or a link opens each one.
let current: { mark: HTMLElement; item: Item } | undefined;
function mark(e: HTMLElement) {
  document.querySelectorAll(".names [aria-current]").forEach((o) => o.removeAttribute("aria-current"));
  e.setAttribute("aria-current", "true");
}
/** The headings of the groups, with the names below them. A blueprint without a group needs no heading if there are no others. */
function groups<T extends { name: string }>(list: { name: string; none: boolean; subcategories: { name: string; blueprints: T[] }[] }[], entry: (item: T) => HTMLElement): Node[] {
  const plain = list.length === 1 && list[0].none;
  return list.map((c) =>
    el(
      "div",
      [
        ...(plain ? [] : [el("h3", c.name)]),
        ...c.subcategories.flatMap((s) => [
          ...(plain || (c.none && c.subcategories.length === 1) ? [] : [el("h4", s.name)]),
          el("div", s.blueprints.map(entry), { class: "names" }),
        ]),
      ],
      { class: "category" },
    ),
  );
}

const buttons = new Map<Item, HTMLElement>();
let latest = 0;
async function openItem(item: Item) {
  const turn = ++latest,
    [main, config] = await Promise.all([item.main!.arrayBuffer(), item.config?.arrayBuffer()]);
  // The person can press a different name before the file is read.
  if (turn !== latest || !load(item.name, main, config)) return;
  const button = buttons.get(item);
  if (button) {
    mark(button);
    current = { mark: button, item };
  }
  history.replaceState(null, "", location.pathname);
  $("panel").scrollIntoView({ block: "nearest" });
}

function showList(list: Session[]) {
  const count = list.reduce((n, s) => n + s.count, 0),
    open = new Set([...document.querySelectorAll<HTMLDetailsElement>("#sessions details[open]")].map((d) => d.dataset.name)),
    first = !$("sessions").childElementCount;
  buttons.clear();
  $("list").hidden = count < 2;
  $("count").textContent = `Your blueprints, ${number(count)}`;
  $("search").closest("label")!.hidden = count < 12;
  $("sessions").replaceChildren(
    ...list.flatMap((s, i) => {
      const inside = groups(s.groups, (item) => {
        const b = el("button", item.name);
        b.onclick = () => openItem(item);
        buttons.set(item, b);
        return b;
      });
      if (list.length === 1) return inside;
      const d = el("details", [el("summary", `${s.name || "Single files"}, ${number(s.count)}`), ...inside], { "data-name": s.name });
      d.toggleAttribute("open", first ? !i : open.has(s.name));
      return [d];
    }),
  );
  const again = current && buttons.get(current.item);
  if (again) mark(again);
  const missing = list.filter((s) => !s.grouped);
  $("groups-note").hidden = !missing.length;
  $("groups-note").textContent =
    missing.length < list.length
      ? `There is no save file for ${missing.map((s) => s.name || "the single files").join(", ")}, so those are not in groups.`
      : "The groups from the game are in the save file. To see them, add the .sav file of this session, or the whole SaveGames folder.";
  search();
}
function search() {
  const wanted = $<HTMLInputElement>("search").value.trim().toLowerCase(),
    hide = (e: Element, inside: string) => ((e as HTMLElement).hidden = ![...e.querySelectorAll<HTMLElement>(inside)].some((b) => !b.hidden));
  for (const [item, b] of buttons) b.hidden = !item.name.toLowerCase().includes(wanted);
  document.querySelectorAll("#sessions .names").forEach((e) => {
    const heading = e.previousElementSibling as HTMLElement | null;
    hide(e, "button");
    if (heading?.tagName === "H4") heading.hidden = (e as HTMLElement).hidden;
  });
  document.querySelectorAll("#sessions .category").forEach((e) => hide(e, "button"));
  document.querySelectorAll<HTMLDetailsElement>("#sessions details").forEach((e) => {
    hide(e, "button");
    if (wanted && !e.hidden) e.open = true;
  });
  $("nothing").hidden = !wanted || [...buttons.values()].some((b) => !b.hidden);
}
$("search").oninput = search;

async function open(added: Added[]) {
  latest++; // The demo must not come over it.
  const problems = await add(added),
    { list, problems: more } = await sessions(),
    all = list.flatMap((s) => s.groups.flatMap((c) => c.subcategories.flatMap((s) => s.blueprints))),
    has = (end: string) => added.some(({ file }) => file.name.toLowerCase().endsWith(end)),
    mains = new Set(added.map(({ file }) => file)),
    { configs } = lonely();
  problems.push(...more);
  showList(list);
  if (!all.length) {
    if (configs.length) problems.push(`${configs[0].config!.name} has only the description. Add ${configs[0].name}.sbp too, which has the blueprint.`);
    else if (has(".sav") && !problems.length) problems.push("A save file has the groups, but not the blueprints. Add the blueprint files (.sbp) too.");
    else if (!problems.length) problems.push("There are no blueprints in what you added. Choose files that end in .sbp. The game makes one for each blueprint.");
  }
  fail(problems.join(" "));
  // Show something new at once. A save alone changes only the list, and a description belongs to the blueprint that shows now.
  const next = all.find((i) => mains.has(i.main!)) ?? (current && mains.has(current.item.config!) ? current.item : undefined);
  if (next) await openItem(next);
  if (problems.length) fail(problems.join(" "));
}
for (const id of ["file", "folder"])
  $<HTMLInputElement>(id).onchange = (e) => {
    const input = e.target as HTMLInputElement,
      added = fromInput(input.files!);
    // The same file can be chosen again after the person saved it in the game.
    input.value = "";
    open(added);
  };
const over = (on: boolean) => document.body.classList.toggle("over", on);
addEventListener("dragover", (e) => {
  e.preventDefault();
  over(true);
});
addEventListener("dragleave", (e) => e.relatedTarget || over(false));
addEventListener("drop", (e) => {
  e.preventDefault();
  over(false);
  fromDrop(e.dataTransfer!).then(open);
});

// The page starts with this blueprint, so that a person sees at once what the viewer does. tools/demo.mjs makes it.
const DEMO = "Demo";

// The blueprints that the site has itself (public/blueprints). Their folders are the groups: Category/Subcategory/NAME.sbp.
const links = new Map<string, HTMLElement>();
async function fromSite(path: string) {
  const b = blueprints.find((b) => b.name === path),
    turn = ++latest;
  if (!b) return fail(`This site has no blueprint with the name ${path}.`);
  const get = async (end: string) => {
    const r = await fetch(`./blueprints/${path.split("/").map(encodeURIComponent).join("/")}.${end}`);
    if (!r.ok) throw new Error(String(r.status));
    return r.arrayBuffer();
  };
  try {
    const [main, config] = await Promise.all([get("sbp"), b.config ? get("sbpcfg") : undefined]);
    // The person can open a file of their own before this one is here.
    if (turn !== latest || !load(path.split("/").at(-1)!, main, config)) return;
    const link = links.get(path);
    if (link) mark(link);
  } catch {
    if (turn === latest) fail(`${path} did not load.`);
  }
}
const listed = blueprints.filter((b) => b.name !== DEMO);
if (listed.length) {
  const list: Parameters<typeof groups<{ name: string; path: string }>>[0] = [];
  for (const { name: path } of listed) {
    const parts = path.split("/"),
      name = parts.pop()!,
      [category = "Other", ...rest] = parts,
      sub = rest.join(" / ");
    let c = list.find((c) => c.name === category);
    if (!c) list.push((c = { name: category, none: !parts.length, subcategories: [] }));
    let s = c.subcategories.find((s) => s.name === sub);
    if (!s) c.subcategories.push((s = { name: sub, blueprints: [] }));
    s.blueprints.push({ name, path });
  }
  list.sort((a, b) => Number(a.none) - Number(b.none));
  $("served").hidden = false;
  $("site-names").append(
    ...groups(list, ({ name, path }) => {
      const a = el("a", name, { href: "?blueprint=" + encodeURIComponent(path) });
      links.set(path, a);
      return a;
    }),
  );
}
const wanted = new URLSearchParams(location.search).get("blueprint");
if (wanted || blueprints.some((b) => b.name === DEMO)) fromSite(wanted || DEMO);
