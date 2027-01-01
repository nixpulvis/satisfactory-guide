import { MATERIALS, cssColor } from "satisfactory-engine/model";
import { Pipe } from "satisfactory-engine/factory";
import { state } from "../state.js";

// Makes the panels. A chapter only has <div class="wd"></div>, and this file puts all the parts of a panel in it.
// The id of each part is the id of the chapter and one more word: stations-pick, -name, -set, -view and -info.
// data-power adds the choice between power poles and chained power. It is one setting for the whole guide, and the browser remembers it.
// data-decks adds the four buttons for the two decks of a factory blueprint
// data-shards adds the number of Power Shards in each machine. There is one number for all factory machines, one for the power plants and one for the mines,
// because a person does not have enough shards for everything. Another part of a chapter can have <div data-shards="factory"></div> too.
// A chapter can put its own .pick or .info in the panel. If not, the panel makes an empty one. The Upgrades chapter has one blueprint, thus it has no list.
const colorOf = (material) => cssColor(material.color.getHex()),
  color = (name) => colorOf(MATERIALS[name]);
// The parts that a legend can show: the name and the color. The viewer notes each part that it draws, and shows only those (PART in 2-viewer.js).
// Parts with the same color share one entry. The machines of a factory blueprint are not here. They have icons (KIND in 1-ui.js).
// The belts have the colors of the Mk. tags (theme.css, and .mk5 and .mk6 in 01-shared.html), which are lighter so that a text on them is easy to read.
const PARTS = {
  mk1: ["Mk.1 belt", "#b9bbc4"],
  mk2: ["Mk.2 belt", "#6db0ff"],
  mk3: ["Mk.3 belt", "#d08cff"],
  mk4: ["Mk.4 belt", "#ff8a80"],
  mk5: ["Mk.5 belt", "#7bea6d"],
  mk6: ["Mk.6 belt", "#5cd6e8"],
  pipe1: ["Pipe", colorOf(Pipe.materialFor(1))],
  pipe2: ["Mk.2 pipe", colorOf(Pipe.materialFor(2))],
  splitter: ["Splitter", color("splitter")],
  merger: ["Merger", color("splitter")],
  smart: ["Smart Splitter", color("splitter")],
  hole: ["Conveyor Lift Floor Hole", color("steel")],
  pole: ["Power pole", color("power")],
  outlet: ["Wall outlet", color("power")],
  coal: ["Coal generator", color("generator")],
  fuel: ["Fuel generator", color("generator")],
  burner: ["Biomass burner", color("generator")],
  ext: ["Water extractor", color("extractor")],
  miner: ["Miner", color("steel")],
  water: ["Water", color("water")],
  station: ["Train station", color("platform")],
  item: ["Freight platform", color("platform")],
  fluid: ["Fluid platform", color("extractor")],
  tank: ["Fluid buffer", color("extractor")],
  engine: ["Engine", color("primary")],
  car: ["Freight car", color("steel")],
  cont: ["Industrial storage container", color("primary")],
  depot: ["Dimensional Depot Uploader", color("alien")],
  tube: ["Hypertube", color("tube")],
  block: ["Block Signal", color("primary")],
  path: ["Path Signal", color("light")],
  lamp: ["Street lamp", color("light")],
  flood: ["Flood light", color("light")],
  ground: ["Ground", color("soil")],
  // The thin white box in a design.
  box: ["One blueprint", "none;border:1px solid #8f909b"],
};
// The legend for a set of parts.
const legend = (parts) => {
  const by = {};
  for (const [k, [name, color]] of Object.entries(PARTS)) if (parts.has(k)) (by[color] ||= []).push(name);
  return Object.entries(by)
    .map(([color, l]) => {
      // In the middle of an entry, a name starts with a small letter, but not a name from the game (Block Signal).
      const [a, ...b] = l.map((n, i) => (i && /^[A-Z][a-z]+( [a-z]+)*$/.test(n) ? n[0].toLowerCase() + n.slice(1) : n)),
        last = b.pop();
      return `<span><i style="background:${color}"></i>${[a, ...b].join(", ")}${last ? " or " + last : ""}</span>`;
    })
    .join("");
};
const POWER = "satisfactory-guide power";
try {
  state.chained = localStorage.getItem(POWER) === "chained";
} catch {
  // Without storage, each visit starts with poles.
  state.chained = false;
}
const showPower = () => document.querySelectorAll("[data-power] [data-w]").forEach((b) => b.setAttribute("aria-pressed", (b.dataset.w === "chained") === state.chained));
/** Choose chained power, or poles. after draws the models again. */
const setPower = (chained, after) => {
  if (chained === state.chained) return;
  state.chained = chained;
  try {
    localStorage.setItem(POWER, chained ? "chained" : "poles");
  } catch {
    // The setting then only lasts for this visit.
  }
  showPower();
  after();
};
const SHARDS = "satisfactory-guide shards",
  MOST_SHARDS = 3;
state.shards = { factory: 0, power: 0, mines: 0 };
try {
  for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem(SHARDS)) ?? {})) if (k in state.shards && [0, 1, 2, 3].includes(v)) state.shards[k] = v;
} catch {
  // Without storage, each visit starts without shards.
}
const showShards = () =>
  document.querySelectorAll(".shards").forEach((box) => {
    const n = state.shards[box.dataset.shards],
      [less, more] = box.querySelectorAll("button");
    box.querySelector("b").textContent = n;
    less.disabled = !n;
    more.disabled = n === MOST_SHARDS;
  });
const shardsBox = (group) =>
  `<div class="ctl step shards" data-shards="${group}" role="group" aria-label="Power Shards in each machine" title="Up to this many Power Shards in each machine"><label>Shards per machine</label><button data-by="-1" aria-label="Power Shards: less">&minus;</button><b aria-live="polite">0</b><button data-by="1" aria-label="Power Shards: more">+</button></div>`;
/** Calls after with the group (factory, power or mines) when a person changes its number of Power Shards. */
const onShards = (after) =>
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".shards button");
    if (!b) return;
    const box = b.closest(".shards"),
      { shards: group } = box.dataset;
    state.shards[group] = Math.max(0, Math.min(MOST_SHARDS, state.shards[group] + +b.dataset.by));
    try {
      localStorage.setItem(SHARDS, JSON.stringify(state.shards));
    } catch {
      // The setting then only lasts for this visit.
    }
    showShards();
    after(group);
    // At the end of the range, the focus goes to the other button.
    if (b.disabled) box.querySelector("button:enabled").focus({ preventScroll: true });
  });
document.querySelectorAll("div[data-shards]:not(.wd)").forEach((e) => (e.outerHTML = shardsBox(e.dataset.shards)));
document.querySelectorAll(".wd").forEach((wd) => {
  const id = wd.closest("section").id,
    { decks, power, shards } = wd.dataset,
    own = (part, html) => wd.querySelector(":scope > ." + part)?.outerHTML ?? html;
  const deck = Object.entries({ split: "Decks apart", built: "As built", lower: "Lower deck", upper: "Upper deck" })
    .map(([v, name]) => `<button data-v="${v}" aria-pressed="${v === "split"}">${name}</button>`)
    .join("");
  wd.innerHTML = `
${own("pick", id === "upgrades" ? "" : `<div class="pick"><div id="${id}-pick"></div></div>`)}
<div class="set"><div class="nm" id="${id}-name"></div><div class="ctl" id="${id}-set"></div>${shards ? shardsBox(shards) : ""}</div>
<div class="stage">
<div>
<div class="v" id="${id}-view"></div>
<div class="tools">${power === undefined ? "" : `<div class="ctl powers"><span>Power</span><div class="seg"><button data-w="poles">Poles</button><button data-w="chained" title="Needs Upgraded Power Connectors from the MAM">Chained</button></div></div>`}${decks === undefined ? "" : `<div class="ctl seg" id="${id}-decks">${deck}</div>`}<div class="ctl acts">
<button data-a="top">Top view</button><button data-a="reset">Reset view</button>
<button data-a="labels">Show labels</button><button data-a="heights" hidden>Show heights</button><button class="ask" popovertarget="view-help" aria-label="Help with the 3D view">?</button></div></div>
<div class="key mach"></div>
<div class="key parts"></div>
</div>
${own("info", `<div class="info" id="${id}-info" aria-live="polite"></div>`)}
</div>`;
});

showPower();
showShards();

// The help for all the 3D views. There is one, and the ? button of each panel opens it. The browser closes it with Escape or with a press outside of it.
document.body.insertAdjacentHTML(
  "beforeend",
  `<div popover id="view-help" role="dialog" aria-labelledby="view-help-title">
<div class="top"><h2 id="view-help-title">Using the 3D view</h2><button popovertarget="view-help" popovertargetaction="hide" autofocus>Close</button></div>
<dl>
<div><dt>Turn</dt><dd>Drag the model.</dd></div>
<div><dt>Move</dt><dd>Drag with the right mouse button, or hold Shift and drag. On a touchscreen, use two fingers.</dd></div>
<div><dt>Zoom</dt><dd>Click the model, then turn the mouse wheel. The wheel scrolls the page again when the mouse leaves the model. On a touchpad or a touchscreen, pinch.</dd></div>
<div><dt>Start again</dt><dd>Press Reset view.</dd></div>
<div><dt>Labels</dt><dd>Press Show labels. White is a blueprint, orange is what goes in or out, and dark is everything else. Zoom in to see more of them.</dd></div>
<div><dt>Heights</dt><dd>Press Show heights, on the models where the height of a beam matters.</dd></div>
<div><dt>Power</dt><dd>Poles is how every game starts. Chained goes from machine to machine, and needs the research Upgraded Power Connectors in the MAM. The choice counts for the whole guide.</dd></div>
<div><dt>White boxes</dt><dd>In a design, a thin white box goes around each blueprint.</dd></div>
</dl></div>`,
);

export { MOST_SHARDS, legend, onShards, setPower };
