import { MACHINE_COLORS, cssColor } from "satisfactory-blueprint-viewer/model";
import { BELTS, PIPES, markFor, powerAt, wiringOf, wiringSteps } from "satisfactory-blueprint-viewer/plan";
import { ALTS, itemOf, product } from "../data/35-alternates.js";
import { ITEMS, PHASES, clock, sized, slots } from "../data/3-items.js";
import { MOST, flow, frontOf, gatesOf, lanesOf, longest, partsOf, stackOf } from "../data/4-lanes.js";
import { BLUEPRINTS, CARRY, MW, SIZES, carried, deepOf, wide } from "../data/1-blueprints.js";
import { DESIGNS, EXTRA, PLAN, demand, floorTiles, growth, madeIn, rowsOf, stamped, stepsOf } from "../data/5-designs.js";
import { POWER, mwText, net } from "../data/8-power.js";
import { blueprintName, layoutName, saveAs } from "../data/93-folders.js";
import { isFluid, makes } from "../data/2-recipes.js";
import { late } from "../late.js";
import { fileOf, portsOf } from "../data/99-files.js";
import { state } from "../state.js";

// Each machine type has one color and one shape. The model, the labels and the key all use this list.
const KIND = Object.fromEntries(
  Object.entries({ e: "smelter", f: "foundry", c: "constructor", a: "assembler", n: "manufacturer", r: "refinery", b: "blender" }).map(([k, name]) => [
    k,
    [name, cssColor(MACHINE_COLORS[name])],
  ]),
);
const ICON = {
  e: '<path d="M2 9H18V17H2z"/><path d="M7 2H13V9H7z"/>',
  f: '<path d="M2 9H18V17H2z"/><path d="M4 3H8.5V9H4zM11.5 3H16V9H11.5z"/>',
  c: '<path d="M2 9H18V17H2z"/><path d="M5 4H15V9H5z"/>',
  a: '<path d="M2 11H18V17H2z"/><path d="M3 3H7V11H3zM13 3H17V11H13zM7 5H13V8H7z"/>',
  n: '<path d="M2 12H18V17H2z"/><path d="M2 4H6V12H2zM14 4H18V12H14zM7 7H13V12H7z"/>',
  r: '<path d="M2 12H18V17H2z"/><path d="M4 1H8.5V12H4zM11 6H16V12H11z"/>',
  b: '<path d="M2 13H18V17H2z"/><path d="M4 5C4 2.5 16 2.5 16 5V13H4z"/>',
};
const kinds = (n, k) => n + " " + (n === 1 ? KIND[k][0] : KIND[k][0].replace(/y$/, "ie") + "s");
const icon = (k, c) =>
  `<svg viewBox="0 0 20 18" width="22" height="20" aria-hidden="true" fill="${c || KIND[k][1]}" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round">${ICON[k]}</svg>`;
const $ = (i) => document.getElementById(i),
  byId = itemOf,
  byName = (n) => ITEMS.find((i) => i.n === n);
const num = (v) => String(Math.round(v * 100) / 100),
  plural = (n, s) => n + " " + s + (n === 1 ? "" : "s"),
  time = (m) => {
    const h = Math.floor(m / 60),
      r = Math.round(m % 60);
    return (h ? h + " h " : "") + (r ? r + " min" : "");
  };
const suppliers = (it) =>
  Object.entries(flow(it).i).map(([n, v]) => {
    // Some inputs of an alternate recipe only come from another alternate.
    const s = byName(n) || (it.alt && ALTS.find((i) => i.of === n));
    // A blueprint that comes in sizes counts in machines. A different one counts in blueprints.
    const one = s && SIZES[s.c] ? KIND[BLUEPRINTS[s.c].m[0].k][0] : "blueprint",
      k = s ? Math.ceil(v / (one === "blueprint" ? s.o : s.o / slots(s)) - 1e-9) : 0;
    return { n, v, k, t: plural(k, n.toLowerCase() + " " + one) };
  });
// The speed of a machine that is slower than 100%, as text.
const atSpeed = (v) => (v < 0.995 ? `, ${Math.round(v * 100)}%` : "");
// The power of a list of machines, [MW, speed]. Before the reader can change the speed, they all run at 100%.
const powerText = (l) => {
  const low = Math.round(l.reduce((a, [mw, v]) => a + powerAt(mw, v), 0)),
    high = l.reduce((a, [mw]) => a + mw, 0);
  return low < high ? `${low} MW, or ${high} at 100%` : `${high} MW`;
};
const power = (c, k) => MW[BLUEPRINTS[c].m.find((m) => m.id === k).k],
  press = (sel, key, val) => document.querySelectorAll(sel).forEach((b) => b.setAttribute("aria-pressed", b.dataset[key] === String(val)));
// Lanes are numbered by place: 1 to 3 on the floor from the front to the back, then 4 and 5 above those, and 6 on the upper deck. A solid goes out on lane 3, or on lane 6 of a refinery, a blender or a manufacturer. A fluid goes out on lane 3 of a refinery and lane 2 of a blender.
const lane = (n, item, way) => `Lane ${n}: ${item} ${way}`;
// The blueprint designers: size, name and unlock tier. A blueprint with no size is 32 m.
const DZ = { 32: [1, "Tier 4"], 40: [2, "Tier 6"], 48: [3, "Tier 9"] },
  dz = (z) => `<span class="dz dz${DZ[z || 32][0]}">Blueprint Mk.${DZ[z || 32][0]}</span>`;
// A link to the place where a blueprint is introduced: the chapter, the key of the blueprint there, and its version (a size, left or Fluid). The click is in 3-app.js.
const goLink = ([chapter, key, version = ""], text) => `<a href="#${chapter}" data-go="${chapter} ${key} ${version}">${text}</a>`;
// The version of a factory blueprint is its number of machines, which is at the end of its name.
const goItem = (id, name, text = name) => goLink(["blueprints", id, (name.match(/ x(\d)$/) || [])[1]], text);
const DESIGN_TAG = '<span class="tag dsg">Design</span>';
const badge = (v) => {
    const m = markFor(v);
    return `<span class="mk mk${m}">Mk.${m}</span>`;
  },
  speedOf = (n, v) => (isFluid(n) ? ["2 pipes", "Pipe", "Mk.2 pipe"][markFor(v, true)] : "Mk." + markFor(v)),
  way = (n, v) => (isFluid(n) ? `<span class="mk mkp">${v > PIPES[0] ? "Mk.2 pipe" : "Pipe"}</span>` : badge(v)),
  unit = (n) => (isFluid(n) ? " m³/min" : "/min");
const rates = (l, b) => l.map(([n, v, t]) => `<strong>${num(v)}<small>${unit(n)}</small>${b ? way(n, v) : ""}</strong>${t || n}`).join("");
const order = Object.keys(BLUEPRINTS),
  inPhase = (l, p) => l.filter((i) => i.ph === p).sort((a, b) => order.indexOf(a.c) - order.indexOf(b.c)),
  PH = ["Tiers 0 to 2", "Tiers 3 and 4", "Tiers 5 and 6", "Tiers 7 and 8", "Tier 9"];
Object.assign(state, { item: byId("reinforced-plate"), view: "split", design: "smart-plating", step: 0, extra: 0, howMany: undefined, copies: 1, rows: 1, floors: 1 });
// A general blueprint makes more than one item. The layout is the same and only the recipes change.
const kin = (c) => ITEMS.filter((i) => i.c === c),
  general = (c) => kin(c).length > 1;
// The list shows the standard recipes or the alternate ones. A search looks in both.
Object.assign(state, { alternates: false, phase: 1, open: "" });
// One row for each blueprint. A search looks in all phases.
function drawPick() {
  const q = $("find").value.trim().toLowerCase(),
    all = q || !state.phase;
  const rows = order
      .map((c) => {
        const k = (q ? [...ITEMS, ...ALTS] : state.alternates ? ALTS : ITEMS).filter((i) => i.c === c).sort((a, b) => a.ph - b.ph),
          hit = k.filter((i) => (q ? i.n.toLowerCase().includes(q) : !state.phase || i.ph === state.phase));
        if (!hit.length) return "";
        const wide = !all && state.open === c,
          l = wide ? k : hit,
          rest = k.length - hit.length;
        return `<div class="bp${wide ? " wide" : ""}${all ? " all" : ""}" data-c="${c}"><h3>${BLUEPRINTS[c].of || BLUEPRINTS[c].name}${[...new Set(BLUEPRINTS[c].m.filter((m) => m.id).map((m) => m.k))].map((k) => icon(k)).join("")}<small>${state.alternates && !q ? plural(k.length, "alternate") : general(c) ? "General, " + kin(c).length + " items" : "Single item"}${SIZES[c] ? `, x1 to x${SIZES[c].length}` : ""}</small></h3><div>${l.map((i, n) => ((all || wide) && (!n || l[n - 1].ph !== i.ph) ? `<span class="g"><span>Phase ${i.ph}</span><button data-i="${i.id}">${i.n}</button></span>` : `<button data-i="${i.id}">${i.n}</button>`)).join("")}${!all && rest ? `<button class="more" data-x="${c}" aria-expanded="${wide}">${wide ? `Phase ${state.phase} only` : `${rest} more in other phases`}</button>` : ""}</div></div>`;
      })
      .join(""),
    head = (z, t) => `<div class="dzh">${dz(z)}<span>${z} m, from ${DZ[z][1]}${t ? ". " + t : ""}</span></div>`;
  $("blueprints-pick").innerHTML = (rows ? head(32) + rows : "") + (q || state.alternates ? "" : head(40, "Nothing here needs it.") + head(48, "Nothing here needs it."));
  $("no-match").hidden = !!$("blueprints-pick").innerHTML;
  mark1();
}
function mark1() {
  press("#blueprints-pick [data-i]", "i", state.item.id);
  press("#phase-filter [data-p]", "p", state.phase);
  press("#phase-filter [data-r]", "r", +state.alternates);
  document.querySelectorAll("#blueprints-pick .bp").forEach((b) => b.classList.toggle("on", b.dataset.c === state.item.c));
  // The list can scroll. Show the row of the open item.
  const l = $("blueprints-pick"),
    r = l.querySelector(".bp.on");
  if (r)
    l.scrollTop += Math.min(0, r.getBoundingClientRect().top - l.getBoundingClientRect().top) + Math.max(0, r.getBoundingClientRect().bottom - l.getBoundingClientRect().bottom);
}
// Show the row that holds the open item.
function follow() {
  if (state.alternates !== !!state.item.alt) {
    state.alternates = !!state.item.alt;
    state.open = "";
  }
  if (state.phase && state.item.ph !== state.phase && state.open !== state.item.c) {
    state.phase = state.item.ph;
    state.open = "";
  }
  if (!state.item.n.toLowerCase().includes($("find").value.trim().toLowerCase())) $("find").value = "";
  drawPick();
}
$("find").oninput = drawPick;
$("designs-pick").innerHTML = Object.keys(DESIGNS)
  .map((k) => `<button data-l="${k}">${byId(k).n}</button>`)
  .join("");
$("inputs-table").innerHTML = PH.map((t, k) => {
  const l = inPhase(ITEMS, k + 1);
  return `<details${k < 2 ? " open" : ""}><summary>Phase ${k + 1}, ${t.toLowerCase()}: ${plural(l.length, "item")}</summary><table class="stack"><thead><tr><th>Item</th><th>Inputs</th><th>What supplies it</th></tr></thead><tbody>${l
    .map((i) => {
      const p = suppliers(i),
        k = p.filter((x) => x.k),
        no = p.filter((x) => !x.k);
      return `<tr><td data-l="Item"><span>${i.n}, <span style="white-space:nowrap">${num(i.o)}${unit(i.n)}</span></span></td><td data-l="Inputs"><span>${lanesOf(i)
        .filter((q) => q.way === "In")
        .map((x) => `${x.item} ${num(x.v)}${unit(x.item)}${!isFluid(x.item) && markFor(x.v) > 1 ? " " + badge(x.v) : ""}`)
        .join(", ")}</span></td><td data-l="Supply"><span>${k.map((x) => x.t).join(", ") || "Raw materials only"}</span></td></tr>`;
    })
    .join("")}</tbody></table></details>`;
}).join("");
const phase2 = ["smart-plating", "versatile-framework", "automated-wiring"].reduce(
  (t, k) => t + DESIGNS[k][0].stamps.reduce((a, u) => a + Object.keys(stamped(u).s).reduce((q, j) => q + power(stamped(u).c, j), 0), 0),
  0,
);
$("power-needed").textContent = phase2;
{
  const left = net("coalplant").left,
    n = Math.ceil(phase2 / left);
  $("power-net").textContent = left;
  $("plants-needed").textContent = n === 1 ? "one is enough" : "build " + n;
}
// The power that each plant leaves for the factory, as bars at the start of the power part.
{
  const l = [
    ["coalplant", "Tier 3"],
    ["fuelplant", "Tier 5"],
    ["turboplant", "Tier 5, and research in the MAM"],
    ["dilutedplant", "Tier 7, and 2 hard drives"],
  ].map(([k, when]) => [k, when, net(k)]);
  $("power-bars").innerHTML =
    "<h3>Net power</h3>" +
    l
      .map(
        ([k, when, w]) =>
          `<a href="#plants" data-t="${k}"><span>${POWER[k].n}</span><span>${mwText(w.left)}</span><i style="width:${(100 * w.left) / Math.max(...l.map((q) => q[2].left))}%"></i><small>${when}. Makes ${mwText(w.made)}, and uses ${mwText(w.used)} to run itself.</small></a>`,
      )
      .join("");
}
// The other recipes for the same item, as links: the alternates on the card of a standard recipe, and the standard one on the card of an alternate.
const others = (it) => {
  const l = it.alt ? ITEMS.filter((i) => i.n === it.of) : ALTS.filter((i) => i.of === it.n),
    row = (t, x) => `<li><span>${t}</span><span class="wrap">${x}</span></li>`;
  if (l.length) return row(it.alt ? "Alternate for" : l.length > 1 ? "Alternates" : "Alternate", l.map((i) => goItem(i.id, blueprintName(sized(i)), i.n)).join("<br>"));
  return it.alt ? row("Makes", it.of) : "";
};
// The part of a card with all that you fill in when you save the blueprint.
const saveBox = (s) => `<div class="save"><h3>Save it as</h3><dl>
<div class="copy"><dt>Name</dt><dd><b>${s.name}</b></dd><button data-copy>Copy</button></div>
<div class="copy"><dt>Description</dt><dd>${s.text.join("\n")}</dd><button data-copy>Copy</button></div>
<div><dt>Folder</dt><dd>${s.folder}</dd></div>
<div><dt>Icon</dt><dd>${s.icon}</dd></div>
<div><dt>Color</dt><dd><i style="background:${s.code}"></i>${s.color}</dd></div></dl></div>`;
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copy]");
  if (!b) return;
  const text = b.previousElementSibling;
  try {
    await navigator.clipboard.writeText(text.textContent);
  } catch {
    // Some browsers do not let a page write to the clipboard. Then select the text and use the older command.
    getSelection().selectAllChildren(text);
    if (!document.execCommand("copy")) return;
    getSelection().removeAllRanges();
  }
  b.textContent = "Copied";
  setTimeout(() => (b.textContent = "Copy"), 1500);
});
// One strip for a lane: the belt that it needs at each step. l.flow has the flow at each step, and now is the step that shows.
const strip = (l, now) =>
  `<div class="fr"><span>${lane(l.n, l.item, l.way)}</span><span>${num(l.flow[now])}${unit(l.item)}</span><div class="bar">${belts(l.item, l.flow)}<u style="left:${(100 * now) / l.flow.length}%;width:${100 / l.flow.length}%"></u></div></div>`;
// The belts or pipes for a list of flows, as colored pieces. The same ones side by side are one piece. starts says where a different line begins, with a gap before it.
function belts(item, flows, starts = () => false) {
  const runs = [],
    N = flows.length;
  // A short run only has room for the mark, for its number, or for its color.
  const name = ({ b, n }) => {
    const mark = b.replace(/ pipes?$/, "");
    return n / N >= (b === mark ? 0.1 : 0.22) ? b : n / N >= 0.1 ? mark : n / N >= 0.04 ? mark.replace("Mk.", "").replace("Pipe", "") : "";
  };
  flows.forEach((v, i) => {
    const b = speedOf(item, v),
      gap = starts(i);
    if (!gap && runs.at(-1)?.b === b) runs.at(-1).n++;
    else runs.push({ b, n: 1, v, gap });
  });
  return runs.map((u) => `<i class="mk mk${isFluid(item) ? "p" : markFor(u.v)}${u.gap ? " gap" : ""}" style="grid-column:span ${u.n}">${name(u)}</i>`).join("");
}
// The part of a card about a row of copies: the belt that each lane needs, and why the row ends.
function rowBox(item) {
  const { n: N, all, lane: full } = longest(item),
    n = state.copies,
    fastest = isFluid(full.item) ? "Mk.2 pipe" : "Mk.6 belt";
  if (N === 1) return `<h3>In a row</h3><p>Only one fits, because two are too much for a ${fastest} on lane ${full.n}. Give each copy its own.</p>${stackText(item)}`;
  return `<h3>${n > 1 ? n + " in a row" : "In a row"}</h3>
<p>${n > 1 ? "The belts and pipes of each copy meet those of the next one." : "Add columns above the model to see more copies."} The strips show what each lane needs as ${state.rows * state.floors > 1 ? "one" : "the"} row grows.</p>
<div class="grow" style="--n:${N}">${lanesOf(item)
    .map((l) => strip({ ...l, flow: Array.from({ length: N }, (_, i) => l.v * (i + 1)) }, n - 1))
    .join("")}</div>
<p>${all > N ? `The guide stops at ${N}, but the lanes have room for ${all}.` : `The most is ${N}. One more is too much for a ${fastest} on lane ${full.n}.`}</p>${stackText(item)}`;
}
// Words in a sentence: a, b and c.
const list = (l) => (l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l.at(-1) : l.join());
// The numbers of rows or floors: floor 2, floors 1 and 3, or floors 1 to 4.
const numbered = (what, l) => (l.length === 1 ? `${what} ${l[0]}` : `${what}s ${l.length > 2 && l.at(-1) - l[0] === l.length - 1 ? `${l[0]} to ${l.at(-1)}` : list(l)}`);
// Which rows and floors each belt or pipe of a lane serves, if the lane has more than one: one for floors 1 and 2, and one for floor 3.
function sharesOf(item, stack, q) {
  const gates = gatesOf(item, stack, q),
    // The lines split the rows and the floors in equal parts, and only the last part can be smaller.
    parts = (what, all, size) => {
      const groups = Array.from({ length: Math.ceil(all / size) }, (_, i) => Array.from({ length: Math.min(size, all - i * size) }, (_, n) => i * size + n + 1));
      return groups.length > 3 ? `one for ${size > 1 ? `every ${size} ${what}s` : `each ${what}`}` : list(groups.map((l) => "one for " + numbered(what, l)));
    };
  if (gates.rows === stack.rows) return parts("floor", stack.floors, gates.floors);
  return parts("row", stack.rows, gates.rows) + (gates.floors === stack.floors ? "" : gates.floors > 1 ? `, for every ${gates.floors} floors` : ", on each floor");
}
// What more than one row or floor makes, and which lanes one belt can carry for all of them.
function stackText(item) {
  const { copies: n, rows, floors } = state,
    all = n * rows * floors;
  if (rows * floors === 1) return "";
  const stack = stackOf(item, { n, rows, floors }, portsOf(item)),
    each = rows > 1 ? "row" : "floor",
    // Per lane: how many belts or pipes it has, and the ways of its pipe through the blueprints.
    counted = lanesOf(item).map((q) => {
      const port = stack.piece.ports.find((p) => p.id === "L" + q.n),
        lines = stack.gates(port).length,
        { row, floor } = port.through ?? {},
        joins = stack.lines > lines;
      return { q, lines, row: joins && rows > 1 && row, hole: joins && floors > 1 && floor };
    }),
    names = (of) => list(counted.filter(of).map(({ q }) => lane(q.n, q.item, q.way))),
    say = (of, text) => {
      const l = names(of);
      return l && " " + text(l);
    },
    // What each lane needs in front of the blueprints. A lane with more than one line says it once if they are all the same.
    lines = counted.flatMap(({ q }) => {
      const each = stack.feeds.filter((f) => f.port.id === "L" + q.n).map((f) => wiringOf(f, stack.floorHeight)),
        kinds = [...new Set(each.filter(Boolean))];
      return kinds.map((text) => [q, (each.length > 1 ? `${each.filter((t) => t === text).length} × ` : "") + text]);
    }),
    // The lines in front, as you see them when you stand there: the top floor first, and an output from the other side. An arrow is where a line comes in or goes out.
    fronts = lanesOf(item).map((q) => {
      const out = q.way === "Out",
        { at, rows: own } = gatesOf(item, stack, q),
        side = (r) => (out ? rows - 1 - r : r),
        ends = [1, rows].map((r) => `<span>Row ${r}</span>`),
        bars = frontOf(item, stack, q).map((l, f) => {
          const arrows = at.filter((g) => g.floor === f).map((g) => `<s style="left:${(100 * (side(g.row) + 0.5)) / rows}%"></s>`);
          return `${floors > 1 ? `<span>Floor ${f + 1}</span>` : ""}<div class="bar" style="--n:${rows}">${belts(q.item, out ? [...l].reverse() : l, (i) => i > 0 && side(out ? i - 1 : i) % own === 0)}${arrows.join("")}</div>`;
        }),
        many = at.length > 1 ? `<em>${at.length} ${isFluid(q.item) ? "pipes" : "belts"} ${q.way.toLowerCase()}</em>` : "",
        html = `<div class="front ${q.way.toLowerCase()}${floors > 1 ? " tall" : ""}"><b>${lane(q.n, q.item, q.way)}${many}</b>${bars.reverse().join("")}${rows > 1 ? `<div class="ends">${(out ? ends.reverse() : ends).join("")}</div>` : ""}</div>`;
      return { html, fluid: isFluid(q.item) };
    }),
    what = list([fronts.some((f) => !f.fluid) && "belts", fronts.some((f) => f.fluid) && "pipes"].filter(Boolean)).replace(/^./, (c) => c.toUpperCase()),
    some = counted.filter((o) => o.lines > 1 && o.lines < stack.lines),
    made = product(item);
  return `<h3>${[rows > 1 && rows + " rows", floors > 1 && floors + " floors"].filter(Boolean).join(", ")}</h3>
<p>${all} blueprints make ${num(flow(item).out * all)}${unit(made)}.${say(
    (o) => o.lines === 1,
    (l) => `One line serves every ${each} for ${l}.`,
  )}${some.map(({ q, lines }) => ` ${lane(q.n, q.item, q.way)} has ${num(q.v * all)}${unit(q.item)}, and one ${isFluid(q.item) ? "Mk.2 pipe" : "Mk.6 belt"} carries ${num((isFluid(q.item) ? PIPES : BELTS).at(-1))}. So it needs ${lines} ${isFluid(q.item) ? "pipes" : "belts"}: ${sharesOf(item, stack, q)}.`).join("")}${say(
    (o) => o.lines === stack.lines,
    (l) => `Every ${each} has its own ${l}, because one line can't carry more.`,
  )}${say(
    (o) => o.row,
    (l) => `From row to row, join the free ends of the junctions inside the blueprints for ${l}.`,
  )}${say(
    (o) => o.hole,
    (l) => `From floor to floor, a pipe goes up through a Pipeline Floor Hole for ${l}.`,
  )}${stack.feeds.length && !lines.length ? " You build these pipes by hand." : ""}${floors > 1 && lanesOf(item).some((q) => q.way === "In" && isFluid(q.item)) ? " A fluid needs a pump to reach a higher floor." : ""}</p>${
    fronts.length
      ? `<h3>${what} between ${each}s</h3><p>This is the view when you stand in front of a lane, the same as in the model. Each color is what you build at that ${each}, and each arrow is a line that comes in or goes out.</p>${fronts.map((f) => f.html).join("")}`
      : ""
  }${
    lines.length
      ? `<h3>Lines to build by hand</h3><ol>${wiringSteps(stack)
          .map((step) => `<li>${step}</li>`)
          .join("")}</ol>${lines.map(([q, text]) => `<p><b>${lane(q.n, q.item, q.way)}</b>: ${text}.</p>`).join("")}<p>Press Show labels to see where each lane starts.</p>`
      : ""
  }`;
}
// Columns × rows × floors. Each is a number that you can type, with a - and a + button.
const DIMS = [
  ["copies", "Columns"],
  ["rows", "Rows"],
  ["floors", "Floors"],
];
// The largest number that fits next to the other two.
const mostOf = (name, item) => {
  const others = DIMS.reduce((n, [q]) => (q === name ? n : n * state[q]), 1),
    most = Math.floor(MOST / others);
  return name === "copies" ? Math.min(longest(item).n, most) : most;
};
const dimsBox = () =>
  `<div class="dims">${DIMS.map(
    ([name, label]) =>
      `<div class="dim" id="dim-${name}" data-state="${name}" role="group" aria-label="${label}"><span aria-hidden="true">${label}</span><div><button data-by="-1" aria-label="${label}: less">&minus;</button><input type="text" inputmode="numeric" maxlength="3" autocomplete="off" role="spinbutton" aria-label="${label}" aria-valuemin="1"><button data-by="1" aria-label="${label}: more">+</button></div></div>`,
  ).join('<i aria-hidden="true">&times;</i>')}</div>`;
// The numbers change in place, so that the focus and a press on a button are not lost.
const drawDims = (item) =>
  DIMS.forEach(([name]) => {
    const [less, more] = $("dim-" + name).querySelectorAll("button"),
      input = $("dim-" + name).querySelector("input"),
      most = mostOf(name, item);
    input.value = state[name];
    input.setAttribute("aria-valuenow", state[name]);
    input.setAttribute("aria-valuemax", most);
    less.disabled = state[name] < 2;
    more.disabled = state[name] >= most;
  });
function card(item, id) {
  const c = BLUEPRINTS[item.c],
    base = byId(item.id),
    many = base && SIZES[base.c],
    n = slots(item),
    ls = lanesOf(item),
    side = (w) => ls.filter((q) => q.way === w).map((q) => [q.item, q.v, lane(q.n, q.item, w)]),
    cnt = {};
  Object.entries(item.s).forEach(([id, [r, o]]) => {
    const k = r + "|" + o + "|" + c.m.find((m) => m.id === id).k;
    cnt[k] = (cnt[k] || 0) + 1;
  });
  const mw = powerText(Object.entries(item.s).map(([k, u]) => [power(item.c, k), clock(u)])),
    mx = Math.max(...ls.filter((q) => !isFluid(q.item)).map((q) => q.v), 0),
    per = (b) => Math.floor(b / mx + 1e-9),
    K = CARRY[item.c],
    // The build has belts or pipes that this recipe does not use.
    spare = partsOf(item).b.length < c.b.length,
    two = ls.filter((q) => q.way === "Out").length > 1,
    inside = Math.max(...[...K.b, ...K.l].map((q) => carried(q, item, {})));
  // id is the chapter that has the panel. The name and the number of machines go in the bar at the top of the panel.
  // The second name is the blueprint in the game. It is left out if it is the same.
  const [name, saved] = [blueprintName(item), layoutName(item.c)];
  $(id + "-name").innerHTML = `<h2>${name}</h2>${name === saved ? "" : `<span class="tag">${saved}</span>`}${dz(c.size)}`;
  const sizes = many
    ? `<label>${kinds(2, c.m[0].k)
        .slice(2)
        .replace(/^./, (q) => q.toUpperCase())}</label><div class="seg">${Object.keys(base.s)
        .map((q, i) => `<button data-n="${i + 1}" aria-pressed="${i + 1 === n}">x${i + 1}</button>`)
        .join("")}</div>`
    : "";
  // The Upgrades chapter has one blueprint and no rows.
  const rows = id === "blueprints",
    each = rows && state.copies > 1 ? " each" : "";
  const set = $(id + "-set");
  if (rows) {
    if (!set.querySelector(".dims")) set.innerHTML = `<div class="ctl sizes"></div>${dimsBox()}`;
    set.querySelector(".sizes").innerHTML = sizes;
    drawDims(item);
  } else set.innerHTML = sizes;
  $(id + "-info").innerHTML = `<small>${c.note}</small>

<div class="io"><div>In${each}${rates(side("In"), 1)}</div><div>Out${each}${rates(
    side("Out").sort((a, b) => (b[0] === product(item)) - (a[0] === product(item))),
    1,
  )}</div></div>
${rows ? rowBox(item) : ""}<ul>${Object.entries(cnt)
    .map(([k, n]) => {
      const [r, o, t] = k.split("|");
      return `<li><span class="wrap2">${kinds(n, t)}: ${r}</span><span>${num(+o)}${unit(makes(r))} each${atSpeed(clock([r, +o]))}</span></li>`;
    })
    .join("")}
<li><span>Unlocks at</span><span class="wrap">${item.u}</span></li>${fileOf(item).holes ? "<li><span>From the AWESOME Shop</span><span>Conveyor Lift Floor Hole</span></li>" : ""}${others(item)}<li><span>Blueprint size (width × depth)</span><span>${wide(item.c)} × ${deepOf(item.c)} m, from ${DZ[c.size || 32][1]}</span></li><li><span>Power</span><span class="wrap">${mw}</span></li><li><span>Fastest belt or lift needed inside</span><span>${badge(inside)}</span></li></ul>
${saveBox(saveAs(item))}
${id === "blueprints" && general(base.c) ? "<p>Save it without recipes, and set the recipe and the clock speed of each machine after you stamp it.</p>\n" : ""}${two ? "<p>It has two outputs, each on its own lane. Give both somewhere to go, because the machines stop when either one backs up.</p>\n" : ""}${spare ? "<p>This recipe doesn't use every lane of the build, so the model leaves those belts and pipes out.</p>\n" : ""}${mx ? `<p class="lead">Blueprints per belt</p><div class="fit">${BELTS.map((v, i) => `<div><span class="mk mk${i + 1}">Mk.${i + 1}</span><b>${Math.min(per(v), 99)}</b></div>`).join("")}</div>` : ""}
<p>${((q) => (q.length ? "Feed it with " + q.map((x) => x.t).join(", ") + "." + (suppliers(item).some((x) => !x.k && !/ Ore$|^(Limestone|Coal|Sulfur|Water|Crude Oil|Raw Quartz|Bauxite|Uranium|Nitrogen Gas|SAM)$/.test(x.n)) ? " Some of its other inputs have no blueprint here." : "") : ""))(suppliers(item).filter((x) => x.k))}</p>`;
}
const viewOf = () => (state.floors > 1 && state.view === "split" ? "built" : state.view);
function info() {
  const it = sized(state.item, state.howMany);
  state.copies = Math.min(state.copies, longest(it).n);
  // The two decks of a blueprint cannot move apart if there is a floor above them.
  document.querySelector('#blueprints-decks [data-v="split"]').disabled = state.floors > 1;
  card(it, "blueprints");
  mark1();
  press("#blueprints-decks button", "v", viewOf());
}
function designInfo() {
  const s = stepsOf(state.design, state.extra)[state.step],
    it = byId(state.design),
    by = {};
  const mw = [],
    speed = Object.fromEntries(rowsOf(state.design, s).map((r) => [r.t.id, r.speed]));
  s.stamps.forEach((u) => {
    const t = stamped(u),
      k = (by[t.id + t.c] = by[t.id + t.c] || { t, q: 0 });
    k.q++;
    Object.entries(t.s).forEach(([j, q]) => mw.push([power(t.c, j), clock(q) * speed[t.id]]));
  });
  // If all machines in a blueprint have the same speed, show it here. If not, the card of the blueprint has the speeds.
  const setting = (t) => {
    const l = Object.values(t.s).map(clock);
    const at = l.every((v) => v > 0.995) ? atSpeed(speed[t.id]).replace(", ", "At ") : "At the speeds on its card";
    return at && `<em>${at}</em>`;
  };
  const made = madeIn(s),
    // With extra machines, the rows take more than the end product needs. Thus add what comes in on their lanes.
    raw = s.store
      ? Object.entries(
          rowsOf(state.design, s)
            .flatMap((r) => r.list)
            .filter((l) => l.way === "In" && !made.has(l.item))
            .reduce((o, l) => ({ ...o, [l.item]: (o[l.item] || 0) + l.v }), {}),
        )
      : Object.entries(demand(product(it), s.rate, made)).filter(([k]) => !made.has(k));
  // A second product that the design uses again, such as the water from the aluminum scrap, is not an input.
  s.stamps.forEach((u) => {
    const t = stamped(u),
      back = t.by && raw.find(([k]) => k === t.by[0]);
    if (back) back[1] -= t.by[1] * speed[t.id];
  });
  // A second output that no blueprint of the design takes in leaves the design too.
  const extra = {};
  s.stamps.forEach((u) => {
    const t = stamped(u);
    if (t.by && !s.stamps.some((o) => flow(stamped(o)).i[t.by[0]])) extra[t.by[0]] = (extra[t.by[0]] || 0) + t.by[1] * speed[t.id];
  });
  $("designs-name").innerHTML = `<h2>${it.n}</h2>${DESIGN_TAG}`;
  $("designs-build").innerHTML =
    `<small>${plural(s.stamps.length, "blueprint")}, all for the Mk.${Math.max(...s.stamps.map((q) => DZ[BLUEPRINTS[byId(q[2]).c].size || 32][0]))} designer. ${s.note || ""}${s.stamps.some((q) => byId(q[2]).by?.[0] === "Heavy Oil Residue") ? " The heavy oil residue needs a pipe out." : ""}</small>
<div class="io"><div>In${rates(raw)}</div><div>Out${rates([[product(it), s.rate], ...Object.entries(extra)])}</div></div>${s.store ? `<h3>To the storage</h3><ul>${s.store.map(([k, v]) => `<li><span>${k}</span><span>${num(v)}${unit(k)}</span></li>`).join("")}<li><span>The storage belt</span><span>${badge(s.trunk.v)}</span></li></ul>` : ""}
<h3>Blueprints to stamp</h3><ul class="stamp">${Object.values(by)
      .map((b) => `<li><b>${b.q}</b><span>${goItem(b.t.id, blueprintName(b.t))}${setting(b.t)}</span></li>`)
      .join("")}${s.spills ? `<li><b>${s.spills.length}</b><span>${late.blueprintLink("Overflow Splitter")}</span></li>` : ""}</ul>
<ul><li><span>Floor to build first</span><span class="wrap">${floorTiles(s)} foundations, 1 m</span></li><li><span>Power</span><span class="wrap">${powerText(mw)}</span></li>${s.goal ? `<li><span>Time to make ${s.goal.toLocaleString("en-US")}</span><span>${time(s.goal / s.rate)}</span></li>` : ""}</ul>`;
  // The control above the model, and below it one strip for each lane. A strip shows the belt that the lane needs at each step.
  const N = DESIGNS[state.design].length,
    S = stepsOf(state.design, state.extra),
    ends = (n) => kinds(n, BLUEPRINTS[it.c].m[0].k),
    rowsG = growth(state.design, state.extra).reverse(),
    next = {};
  $("designs-set").innerHTML =
    `<div class="ctl step"><button data-s="${state.step - 1}"${state.step ? "" : " disabled"} aria-label="One machine less">&minus;</button><b>${ends(s.ends)}, ${s.n}</b><button data-s="${state.step + 1}"${state.step < N - 1 ? "" : " disabled"} aria-label="One machine more">+</button></div>` +
    (PLAN[state.design].even
      ? ""
      : `<div class="ctl step" id="extra" role="group" aria-label="Extra for storage"><label>Extra for storage</label><button data-e="${state.extra - 1}"${state.extra ? "" : " disabled"} aria-label="Extra for storage: less">&minus;</button><b aria-live="polite">${state.extra ? "+" + state.extra : 0}</b><button data-e="${state.extra + 1}"${state.extra < EXTRA ? "" : " disabled"} aria-label="Extra for storage: more">+</button></div>`);
  $("feed").style.setProperty("--n", N);
  $("feed").innerHTML =
    `<div class="fr"><span>${ends(2)
      .slice(2)
      .replace(/^./, (c) =>
        c.toUpperCase(),
      )} at the end</span><span></span><div class="bar no">${DESIGNS[state.design].map((x, i) => `<button data-s="${i}" aria-pressed="${i === state.step}" aria-label="${ends(x.ends)}">${x.ends}</button>`).join("")}</div></div>` +
    rowsG
      .map(
        (q) =>
          `<h4>${q.t.n} row</h4>` +
          q.lanes
            .map((l) => {
              l.flow.forEach((v, i) => {
                const b = speedOf(l.item, v);
                if (i > state.step && b !== speedOf(l.item, l.flow[state.step])) (next[i] = next[i] || []).push(`${l.item.toLowerCase()} for ${q.t.n.toLowerCase()} (${b})`);
              });
              return strip(l, state.step);
            })
            .join(""),
      )
      .join("");
  const at = Object.keys(next)[0];
  $("grow").textContent = at ? `Next upgrade, at ${ends(S[at].ends)}: ${next[at].join(", ")}.` : "No lane needs a faster belt after this.";
  press("#designs-pick button", "l", state.design);
}
// What the elevator wants in one phase. The part that takes the longest with one full blueprint sets the time, and the other parts get the smallest number of machines that is not slower.
// pace makes that time shorter: at 2, the time is half. n is the number of machines for a blueprint that comes in sizes. For the other ones, it is the number of blueprints.
Object.assign(state, { goal: 1, pace: 1 });
const PACES = 4;
function balanced(P, pace) {
  const l = P.need.map(([n, q]) => ({ n, q, i: byName(n) })),
    long = Math.max(...l.filter((x) => x.i).map((x) => x.q / x.i.o)) / pace;
  return l.map((x) => {
    if (!x.i) return { ...x, t: 0 };
    const one = SIZES[x.i.c] ? x.i.o / slots(x.i) : x.i.o,
      k = Math.ceil(x.q / long / one - 1e-9);
    return { ...x, k, rate: k * one, t: x.q / (k * one) };
  });
}
function drawPhase() {
  const P = PHASES[state.goal - 1],
    l = balanced(P, state.pace),
    mx = Math.max(...l.map((x) => x.t));
  press("#phase-pick button", "g", state.goal);
  $("phase-speed").innerHTML =
    `<label>Speed</label><button data-v="${state.pace - 1}"${state.pace > 1 ? "" : " disabled"} aria-label="Speed: less">&minus;</button><b aria-live="polite">${state.pace}x</b><button data-v="${state.pace + 1}"${state.pace < PACES ? "" : " disabled"} aria-label="Speed: more">+</button>`;
  $("phase-title").textContent = `Phase ${state.goal}: ${P.n}`;
  $("phase-text").textContent = `You work on it during ${PH[state.goal - 1].toLowerCase()}. ${P.un}`;
  $("phase-bars").innerHTML = l
    .map(({ n, q, i, t, k, rate }) =>
      i
        ? `<div><span>${q.toLocaleString("en-US")} <a href="#${DESIGNS[i.id] ? "designs" : "blueprints"}" data-${DESIGNS[i.id] ? "l" : "i"}="${i.id}" data-k="${k}">${n.toLowerCase()}</a> at ${num(rate)}/min</span><b>${time(t)}</b><i style="width:${(t / mx) * 100}%"></i><small>${SIZES[i.c] ? kinds(k, BLUEPRINTS[i.c].m[0].k) : kinds(k, BLUEPRINTS[i.c].m.find((m) => MW[m.k]).k)}</small></div>`
        : `<div class="no"><span>${q.toLocaleString("en-US")} ${n.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}</span><b>No blueprint yet</b></div>`,
    )
    .join("");
  $("phase-tip").innerHTML = P.tip;
  // The factory for Phase 2 is only there if that phase is open.
  $("phase2").hidden = state.goal !== 2;
}
drawPhase();
// One 3D viewer. show(scene) draws a new scene. Each viewer draws only while it is on the screen.
// The words for a part that goes from lo to hi, in meters. A part that starts at the bottom has only its height. A beam that snaps by its middle has the height of its middle.
const metersUp = (lo, hi, mid) => (mid ? `middle at ${mid} m` : lo ? `from ${lo} to ${hi} m` : `${hi} m high`);

export {
  viewOf,
  mostOf,
  KIND,
  kinds,
  icon,
  $,
  byId,
  num,
  plural,
  speedOf,
  unit,
  atSpeed,
  press,
  lane,
  dz,
  goLink,
  DESIGN_TAG,
  drawPick,
  follow,
  saveBox,
  card,
  info,
  designInfo,
  PACES,
  drawPhase,
  metersUp,
};
