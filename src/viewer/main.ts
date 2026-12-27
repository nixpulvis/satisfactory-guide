// The blueprint viewer page. It reads the files in the browser, draws them, and lists what is in them.
import "satisfactory-blueprint-viewer/viewer.css";
import {
  BlueprintError,
  LAYERS,
  countBuildings,
  countRecipes,
  drawBlueprint,
  readBlueprint,
  type Blueprint,
  type Drawn,
  type Layer,
} from "satisfactory-blueprint-viewer/blueprint";
import { createViewer } from "satisfactory-blueprint-viewer/model";
import blueprints from "virtual:blueprints";

const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E;
/** An element with a text or other elements in it. The texts of a file never become markup. */
function el(tag: string, content: string | Node[], attributes: Record<string, string> = {}) {
  const e = document.createElement(tag);
  typeof content === "string" ? (e.textContent = content) : e.append(...content);
  for (const [k, v] of Object.entries(attributes)) e.setAttribute(k, v);
  return e;
}
const rows = (list: [string, string][]) =>
  el(
    "ul",
    list.map(([a, b]) => el("li", [el("span", a), el("span", b)])),
  );
const number = (n: number) => n.toLocaleString("en-US");

const viewer = createViewer($("view"), { controls: $("controls") });
let drawn: Drawn | undefined;

function show(b: Blueprint) {
  $("panel").hidden = false;
  $("name").textContent = b.name;
  const [x, z, up] = b.designer.map((n) => n * 8);
  $("designer").textContent = `Designer ${x} × ${z} × ${up} m`;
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
        viewer.refresh();
      };
      return [button];
    }),
  );
}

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
  parts.push(el("h3", `Buildings, ${number(b.buildings.length)}`), rows(kinds.map((k): [string, string] => [k.name, number(k.count)])));
  if (b.cost.length) parts.push(el("h3", "Items to build it"), rows(b.cost.map(([n, c]): [string, string] => [n, number(c)])));
  if (guesses.length) parts.push(el("p", `The shape or the direction of these is a guess: ${guesses.map((k) => k.name).join(", ")}.`, { class: "note" }));
  $("info").replaceChildren(...parts);
  $("info").scrollTop = 0;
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

// The files that a person adds. The last pair stays in memory, thus a person can add the .sbpcfg file later.
let last: { name: string; main: ArrayBuffer } | undefined;
async function open(files: File[]) {
  const main = files.find((f) => /\.sbp$/i.test(f.name)),
    base = (f: File) => f.name.replace(/\.sbp(cfg)?$/i, ""),
    config = files.find((f) => /\.sbpcfg$/i.test(f.name) && (!main || base(f) === base(main)));
  if (!main && !config) return fail("Choose a file that ends in .sbp. The game makes one for each blueprint.");
  const configData = await config?.arrayBuffer();
  if (!main) {
    if (last && last.name === base(config!)) return void load(last.name, last.main, configData);
    return fail(`${config!.name} has only the description. Add ${base(config!)}.sbp too, which has the blueprint.`);
  }
  const data = await main.arrayBuffer();
  if (!load(base(main), data, configData)) return;
  last = { name: base(main), main: data };
  mark();
  history.replaceState(null, "", location.pathname);
  $("panel").scrollIntoView({ block: "nearest" });
}
$<HTMLInputElement>("file").onchange = (e) => {
  const input = e.target as HTMLInputElement;
  open([...input.files!]);
  // The same file can be chosen again after the person saved it in the game.
  input.value = "";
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
  open([...e.dataTransfer!.files]);
});

// The blueprints that the site has itself (public/blueprints).
function mark(name?: string) {
  document.querySelectorAll<HTMLElement>("#names a").forEach((a) => (a.textContent === name ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
}
async function fromSite(name: string) {
  const b = blueprints.find((b) => b.name === name);
  if (!b) return fail(`This site has no blueprint with the name ${name}.`);
  const get = async (end: string) => {
    const r = await fetch(`./blueprints/${name.split("/").map(encodeURIComponent).join("/")}.${end}`);
    if (!r.ok) throw new Error(String(r.status));
    return r.arrayBuffer();
  };
  try {
    const [main, config] = await Promise.all([get("sbp"), b.config ? get("sbpcfg") : undefined]);
    if (load(name.split("/").at(-1)!, main, config)) mark(name);
  } catch {
    fail(`${name} did not load.`);
  }
}
if (blueprints.length) {
  $("served").hidden = false;
  $("names").append(...blueprints.map(({ name }) => el("a", name, { href: "?blueprint=" + encodeURIComponent(name) })));
}
const wanted = new URLSearchParams(location.search).get("blueprint");
if (wanted) fromSite(wanted);
