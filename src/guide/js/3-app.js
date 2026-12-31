import { onShards, setPower } from "./0-panel.js";
import { viewer } from "./2-viewer.js";
import {
  $,
  DESIGN_TAG,
  drawInputs,
  drawPower,
  fast,
  openItem,
  PACES,
  byId,
  card,
  designInfo,
  drawPhase,
  drawPick,
  dz,
  follow,
  goLink,
  info,
  metersUp,
  mostOf,
  plural,
  press,
  saveBox,
  viewOf,
} from "./1-ui.js";
import { UP } from "../data/6-upgrades.js";
import { ITEMS, sized, slots } from "../data/3-items.js";
import { MOST, longest } from "../data/4-lanes.js";
import { state } from "../state.js";
import { DESIGNS, stepsOf } from "../data/5-designs.js";
import { CHAPTERS, PIECES, groupsOf } from "../data/98-chapters.js";
import { ALTS } from "../data/35-alternates.js";
import { SIZES } from "../data/1-blueprints.js";
import { FOLDERS, blueprintName, layoutName, saveAs } from "../data/93-folders.js";
import { composerLink } from "../data/975-composer.js";
import { fileOf } from "../data/99-files.js";
import { flip } from "../data/9-trains.js";
import { late } from "../late.js";

// One 3D viewer for each panel. The name is the id of the chapter.
const show = Object.fromEntries(
  [...document.querySelectorAll(".wd")].map((wd) => {
    const id = wd.closest("section").id;
    return [id, viewer($(id + "-view"), wd.querySelector(".acts"))];
  }),
);
let upView = "split";
const upNow = () => {
  press("#upgrades-decks button", "v", upView);
  card(fast(UP[0]), "upgrades");
  show.upgrades({ key: "up", view: upView, item: fast(UP[0]), name: UP[0].n });
};
// Each item starts with one blueprint.
const ONE = { copies: 1, rows: 1, floors: 1 };
const drawBlueprint = () => {
    info();
    const it = openItem(),
      // Without an upper deck, there are no decks to choose from.
      { upper } = fileOf(it);
    $("blueprints-decks").hidden = !upper;
    show.blueprints({ key: state.item.id, view: upper ? viewOf() : "built", item: it, copies: state.copies, rows: state.rows, floors: state.floors, name: it.n });
  },
  designNow = () => stepsOf(state.design, state.extra, state.shards.factory)[state.step],
  drawDesign = () => {
    designInfo();
    show.designs({ key: state.design, view: "design", id: state.design, design: designNow(), name: byId(state.design).n });
  };
const pressed = (id, fn) =>
  ($(id).onclick = (e) => {
    const b = e.target.closest("button");
    if (b) fn(b.dataset);
  });
// The step, from 0, where the pointer is on a strip with n steps.
const atBar = (e, bar, n) => {
  const q = bar.getBoundingClientRect();
  return Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - q.left) / q.width) * n)));
};
// Go to the model if it is not fully on the screen after a pick.
const reveal = (smooth = true) => {
  const b = $("blueprints-view").getBoundingClientRect();
  if (b.top < 85 || b.bottom > innerHeight)
    $("blueprints-view").scrollIntoView({
      block: innerHeight > 620 ? "center" : "start",
      behavior: !smooth || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
};
pressed("blueprints-pick", (d) => {
  if (d.x) {
    state.open = state.open === d.x ? "" : d.x;
    drawPick();
    document.querySelector(`#blueprints-pick [data-x=${d.x}]`).focus();
    return;
  }
  state.item = byId(d.i);
  state.howMany = undefined;
  Object.assign(state, ONE);
  drawBlueprint();
  reveal();
});
// The page draws a - and a + button again after each press. This gives the focus back to the one that was used, or to the other one at the end of its range.
const focusStep = (box, up) => {
  const l = box.querySelectorAll("button");
  l[+(l[+up].disabled ? !up : up)].focus({ preventScroll: true });
};
// The number of machines, for a blueprint that comes in sizes.
$("blueprints-set").onclick = (e) => {
  const b = e.target.closest("[data-n]");
  if (!b) return;
  state.howMany = +b.dataset.n;
  drawBlueprint();
  $("blueprints-set").querySelector(`[data-n="${state.howMany}"]`).focus({ preventScroll: true });
};
// The columns, rows and floors. A number that is too large becomes the largest one that fits.
const setDim = (box, n) => {
  const name = box.dataset.state;
  if (!Number.isNaN(n)) state[name] = Math.max(1, Math.min(n, mostOf(name, openItem())));
  drawBlueprint();
};
const dimOf = (e) => e.target.closest(".dim");
$("blueprints-set").addEventListener("click", (e) => {
  const b = e.target.closest("[data-by]"),
    box = dimOf(e);
  if (!b) return;
  setDim(box, state[box.dataset.state] + +b.dataset.by);
  // At the end of the range, the focus goes to the other button.
  if (b.disabled) box.querySelector("button:enabled")?.focus({ preventScroll: true });
});
$("blueprints-set").addEventListener("change", (e) => dimOf(e) && setDim(dimOf(e), parseInt(e.target.value, 10)));
$("blueprints-set").addEventListener("focusin", (e) => e.target.matches(".dim input") && e.target.select());
$("blueprints-set").addEventListener("keydown", (e) => {
  const by = { ArrowUp: 1, ArrowDown: -1 }[e.key];
  if (!by || !e.target.matches(".dim input")) return;
  e.preventDefault();
  setDim(dimOf(e), Math.max(1, (parseInt(e.target.value, 10) || state[dimOf(e).dataset.state]) + by));
});
// The steps for the lines stay open or closed when the card changes.
$("blueprints-info").addEventListener("toggle", (e) => (state.steps = e.target.open), true);
// A press on a strip in the card goes to that number of columns.
$("blueprints-info").addEventListener("click", (e) => {
  const bar = e.target.closest(".grow .bar");
  if (!bar) return;
  state.copies = atBar(e, bar, longest(openItem()).n) + 1;
  // Fewer floors and rows, if there are too many copies to draw.
  state.floors = Math.max(1, Math.min(state.floors, Math.floor(MOST / (state.copies * state.rows))));
  state.rows = Math.max(1, Math.min(state.rows, Math.floor(MOST / state.copies)));
  drawBlueprint();
});
pressed("phase-filter", (d) => {
  if (d.r) state.alternates = d.r === "1";
  else if (d.p) state.phase = +d.p;
  else return;
  state.open = "";
  $("find").value = "";
  drawPick();
});
pressed("blueprints-decks", (d) => {
  state.view = d.v;
  drawBlueprint();
});
// The menu of downloads closes after a choice, with a click outside of it, and with Escape.
{
  const menu = document.querySelector("#summary .sets");
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".sets summary")) menu.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !menu.open) return;
    if (menu.contains(document.activeElement)) menu.querySelector("summary").focus();
    menu.open = false;
  });
}
// The power poles or the chained power, for all models of the guide. The cards have the description to save.
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-w]");
  if (b)
    setPower(b.dataset.w === "chained", () => {
      info();
      card(fast(UP[0]), "upgrades");
      Object.values(show).forEach((view) => view.again());
    });
});
pressed("designs-pick", (d) => {
  state.design = d.l;
  state.step = 0;
  drawDesign();
});
// Set the number of machines at the end of a design. Keep the focus on the button that was used.
const grow = (box) => (e) => {
  const b = e.target.closest("[data-s]"),
    bar = e.target.closest(".bar");
  if (b && !b.disabled) state.step = +b.dataset.s;
  else if (bar) state.step = atBar(e, bar, stepsOf(state.design, state.extra, state.shards.factory).length);
  else return;
  const more = b && b.previousElementSibling,
    [less, plus] = [0, 1].map((i) => () => $("designs-set").querySelectorAll("[data-s]")[i]);
  drawDesign();
  if (b) (box === "feed" ? $("feed").querySelector(`[data-s="${state.step}"]`) : more ? plus() : less()).focus({ preventScroll: true });
};
pressed("designs-tabs", (d) => {
  press("#designs-tabs button", "b", d.b);
  $("designs-build").hidden = d.b !== "build";
  $("designs-belts").hidden = d.b !== "belts";
});
["designs-set", "feed"].forEach((k) => ($(k).onclick = grow(k)));
// Extra machines in each row, for the storage.
$("designs-set").addEventListener("click", (e) => {
  const b = e.target.closest("[data-e]");
  if (!b || b.disabled) return;
  const up = +b.dataset.e > state.extra;
  state.extra = +b.dataset.e;
  drawDesign();
  focusStep($("extra"), up);
});
// How to open a blueprint in the panel of a chapter. pieces() adds the other chapters.
const go = {
  blueprints: (id, n) => {
    state.item = byId(id);
    state.howMany = n ? +n : undefined;
    Object.assign(state, ONE);
    follow();
    drawBlueprint();
  },
};
// The designer that a blueprint needs, from its size.
const designerOf = (b) => (Math.max(...b.size.match(/\d+/g)) > 32 ? 40 : 32);
// Where each blueprint is introduced, by its name: the chapter, its key and its version.
const HOME = {};
Object.keys(CHAPTERS).forEach((chapter) =>
  groupsOf(chapter)
    .flatMap((q) => q[1])
    .forEach((k) => {
      const b = PIECES[k];
      if (b.ex) return;
      // A piece with choices has many blueprints, and each one opens with its own choices.
      for (const [n, v] of b.versions || [[b.n]]) {
        const home = v ? [v.join()] : [];
        HOME[n] = [chapter, k, ...home];
        if (b.flip) ["Right", "Left"].forEach((side) => (HOME[`${n} ${side}`] = [chapter, k, [...home, side].join("-")]));
      }
      // The same piece for fluid shares the button.
      if (PIECES[k + "f"]) HOME[PIECES[k + "f"].n] = [chapter, k, "Fluid"];
    }),
);
[...ITEMS, ...ALTS].forEach((it) =>
  (SIZES[it.c] ? SIZES[it.c].slice(0, slots(it)).map((_, i) => i + 1) : [undefined]).forEach((n) => (HOME[blueprintName(sized(it, n))] = ["blueprints", it.id, n])),
);
// The name of a blueprint as a link.
const blueprintLink = (name, text = name) => (HOME[name] ? goLink(HOME[name], text) : text);
late.blueprintLink = blueprintLink;
// A click on such a link opens the blueprint. The browser itself goes to the chapter.
document.addEventListener("click", (e) => {
  const a = e.target.closest("a[data-go]");
  if (!a) return;
  const [chapter, key, version] = a.dataset.go.split(" ");
  go[chapter](key, version);
  // The browser clears the focus when it goes to the chapter, thus set it after that.
  setTimeout(() => document.querySelector(`#${chapter}-pick [aria-pressed=true]:not([data-tab])`)?.focus({ preventScroll: true }), 50);
});
// The pieces of a chapter: a list to pick from, a model and a card. A piece is one blueprint. id is the chapter that has the panel, and its lists are in 98-chapters.js.
// An example (ex) shows pieces that are put together, with parts to build by hand.
// Say what the numbers of a size are: "8 × 32 × 16 m" has three, and a size on the ground, such as "45 × 32 foundations", has two.
const AXES = { 2: " (width × length)", 3: " (width × length × height)" },
  axes = (v) => (/^\d[\d.,]*( × \d[\d.,]*)+ (m|foundations)$/.test(v) && AXES[v.split(" × ").length]) || "";
const rowsOut = (l) => `<ul>${l.map(([a, c]) => `<li><span>${a}${axes(c)}</span><span class="wrap">${c}</span></li>`).join("")}</ul>`;
const redraw = {};
const pieces = (id) => {
  const [list, name, set, info] = ["pick", "name", "set", "info"].map((k) => `${id}-${k}`);
  const zone = designerOf,
    mk2 = (name) => (Object.values(PIECES).some((b) => !b.ex && b.n === name.replace(/ (Left|Right)$/, "") && zone(b) === 40) ? " (Mk.2)" : "");
  // Each tab has a list of groups. A chapter without tabs is the same as one tab.
  const { first, tabs = { [id]: CHAPTERS[id].groups } } = CHAPTERS[id],
    pages = Object.entries(tabs);
  let now,
    left = 0,
    plan = 0;
  const draw = () => {
    const made = plan || PIECES[now],
      shards = document.querySelector(`#${id} .shards`),
      n = shards && state.shards[shards.dataset.shards],
      one = n && made.withShards ? made.withShards(n) : made,
      b = left && one.flip ? flip(one) : one,
      count = (l) => rowsOut(l.map(([n, name]) => [name + mk2(name), n])),
      // A blueprint that only shows in this design (own) is lower on this card.
      // A blueprint that is not in the model has a note about its place.
      stamps = (l) =>
        rowsOut(l.map(([n, name, note]) => [(b.own && name === b.n ? `<a href="#${id}-own">${name}</a>` : blueprintLink(name)) + mk2(name) + (note ? `, ${note}` : ""), n]));
    // Only some pieces have machines that take Power Shards.
    if (shards) shards.hidden = !made.withShards;
    show[id]({ key: now, view: "stop", b, name: b.n });
    // The name and the choices go in the bar at the top of the panel.
    const seg = (label, l) => `<div class="ctl"><label>${label}</label><div class="seg">${l.join("")}</div></div>`;
    // A number has a - and a + button. l has the numbers that are possible now, and a button goes to the next one in it.
    const stepper = (label, i, l, v) =>
      `<div class="ctl step" role="group" aria-label="${label}"><label>${label}</label>${[-1, 1]
        .map((d) => {
          const to = l[l.indexOf(v) + d];
          return `<button data-o="${i}" data-d="${d}" data-v="${to}"${to === undefined ? " disabled" : ""} aria-label="${label}: ${d < 0 ? "less" : "more"}">${d < 0 ? "&minus;" : "+"}</button>`;
        })
        .join(`<b aria-live="polite">${v}</b>`)}</div>`;
    // Any of a few numbers can be on, and v has the ones that are: "13" is 1 and 3. l has all the values that are possible.
    const picks = (label, i, l, v) =>
      seg(
        label,
        [...l.at(-1)].map((n) => {
          const to = v.includes(n) ? v.replace(n, "") : [...v, n].sort().join("");
          return `<button data-o="${i}" data-d="${n}" data-v="${to}" aria-pressed="${v.includes(n)}" aria-label="${label}: ${n}">${n}</button>`;
        }),
      );
    // A blueprint with two sides has the side in its name.
    const side = b.flip && ["Right", "Left"][left];
    $(name).innerHTML = `<h2>${b.n}${side ? " " + side : ""}</h2>${b.ex ? DESIGN_TAG : dz(zone(b))}`;
    $(set).innerHTML =
      (b.flip
        ? seg(
            "Side",
            ["Right", "Left"].map((x, i) => `<button data-h="${i}" aria-pressed="${!!left === !!i}">${x}</button>`),
          )
        : "") +
      (b.opts || [])
        .map(([t, l, v, plus], i) =>
          plus === "each"
            ? picks(t, i, l, v)
            : plus
              ? stepper(t, i, l, v)
              : seg(
                  t,
                  l.map((x) => `<button data-o="${i}" data-v="${x}" aria-pressed="${x === v}">${x}</button>`),
                ),
        )
        .join("");
    $(info).innerHTML =
      `<p>${b.use}</p>` +
      (b.hub ? `<p><a class="composer" target="_blank" rel="noopener">Open this factory in Composer</a>, with the same blueprints, places and rates.</p>` : "") +
      (b.flip ? "<p>You can't flip a blueprint in the game, so save one of each side.</p>" : "") +
      (b.ex
        ? (b.facts ? rowsOut(b.facts) : "") + (b.stored ? "<h3>To storage</h3>" + rowsOut(b.stored) : "") + "<h3>Blueprints to stamp</h3>" + stamps(b.uses)
        : rowsOut([["Size", b.size], ...b.facts])) +
      (b.heights
        ? `<h3>Heights</h3><p>${b.base === 0 ? "Measured from the bottom of this blueprint" : "Measured from the top of the floor. The foundations are 1 m thick"}, and every beam is 1 m thick.${b.heights.some((q) => q[5]) ? " A beam snaps by its middle, so half of it is above that line and half is below." : ""}</p>` +
          rowsOut(b.heights.map(([t, lo, hi, , , mid]) => [t, metersUp(lo, hi, mid)]))
        : "") +
      (b.tables || []).map(([title, text, l]) => `<h3>${title}</h3>${text ? `<p>${text}</p>` : ""}${rowsOut(l)}`).join("") +
      (b.ex ? "" : saveBox(saveAs(b, side))) +
      (b.hand ? "<h3>Build by hand</h3>" + count(b.hand) : "") +
      `<h3>${b.ex ? "Putting it together" : "How it works"}</h3>${b.steps ? `<ol>${b.steps.map((q) => `<li>${q}</li>`).join("")}</ol>` : ""}<p>${b.how}</p>` +
      (b.ex && !b.own
        ? ""
        : `<h3 id="${id}-own">${b.own ? `What to build the ${b.n.toLowerCase()} from` : "What to build it from"}</h3><ul class="pl">${b.parts.map((x) => `<li>${x}</li>`).join("")}</ul>`) +
      (b.todo ? `<h3>Still to build</h3><ul class="pl">${b.todo.map((x) => `<li>${x}</li>`).join("")}</ul>` : "");
    // The browser packs the plan, which takes a moment. An old browser can't, and then there is no link.
    const link = $(info).querySelector(".composer");
    if (link)
      composerLink(b).then(
        (url) => (link.href = url),
        () => link.parentElement.remove(),
      );
  };
  const open = (k) => {
    now = k;
    left = plan = 0;
    {
      const t = pages.findIndex(([, l]) => l.some((q) => q[1].includes(k)));
      press(`#${list} button`, "tab", t);
      document.querySelectorAll(`#${list} [data-g]`).forEach((e) => (e.hidden = +e.dataset.g !== t));
    }
    press(`#${list} [data-t]`, "t", k);
    draw();
  };
  $(list).className = "pieces";
  $(list).innerHTML =
    (pages.length > 1 ? `<div class="tabs">${pages.map(([name], i) => `<button data-tab="${i}">${name}</button>`).join("")}</div>` : "") +
    pages
      .flatMap(([, l], i) =>
        l.map(
          ([title, keys]) =>
            `<div class="tg" data-g="${i}"><span>${title}</span>${keys.map((k) => `<button data-t="${k}">${PIECES[k].label || PIECES[k].n}</button>`).join("")}</div>`,
        ),
      )
      .join("");
  pressed(list, (d) => open(d.tab ? pages[d.tab][1][0][1][0] : d.t));
  $(set).onclick = (e) => {
    // A plan is made again with the new choice.
    const o = e.target.closest("[data-o]");
    if (o) {
      const q = (plan || PIECES[now]).opts.map(([, l, v], i) => (i === +o.dataset.o ? l.find((x) => String(x) === o.dataset.v) : v));
      plan = (plan || PIECES[now]).make(...q);
      draw();
      // Keep the focus on the same button. At the last number, that button is off, thus use the other one.
      const same = [...$(set).querySelectorAll(`[data-o="${o.dataset.o}"]`)];
      (same.find((x) => !x.disabled && (o.dataset.d ? x.dataset.d === o.dataset.d : x.dataset.v === o.dataset.v)) || same.find((x) => !x.disabled) || o).focus({
        preventScroll: true,
      });
      return;
    }
    const h = e.target.closest("[data-h]");
    if (!h) return;
    left = +h.dataset.h;
    draw();
    $(set).querySelector(`[data-h="${left}"]`).focus({ preventScroll: true });
  };
  go[id] = (k, version) => {
    open(k);
    for (const q of (version || "").split("-"))
      if (q === "Left") left = 1;
      else if (q && q !== "Right") plan = PIECES[k].make(...q.split(","));
    if (left || plan) draw();
  };
  open(first);
  redraw[id] = draw;
};
// The Folders chapter. Each name is a link to the blueprint. A factory blueprint opens with the first item that it makes.
const inFolder = (list) =>
  Array.isArray(list)
    ? list.flatMap((c) => {
        const first = [...ITEMS, ...ALTS, ...UP].find((i) => i.c === c);
        return (SIZES[c] ?? [c]).map((q, i) => blueprintLink(blueprintName(sized(first, SIZES[c] && i + 1)), layoutName(q)));
      })
    : Object.keys(list)
        .map((k) => PIECES[k])
        // A piece with choices is one link, because its blueprints are too many for a list.
        .flatMap((b) => (b.versions ? [goLink(HOME[b.n], b.of)] : b.flip ? ["Right", "Left"].map((q) => blueprintLink(`${b.n} ${q}`)) : [blueprintLink(b.n)]));
$("folder-list").innerHTML = FOLDERS.map(
  ([part, color, code, subs]) =>
    `<h3><i style="background:${code}"></i>${part}<small>${color} icons</small></h3>${Object.entries(subs)
      .map(([name, q]) => [name, inFolder(q), Object.keys(q).some((k) => PIECES[k]?.versions)])
      .map(
        ([name, l, many]) =>
          `<details><summary>${name}<small>${many ? `${plural(l.length, "piece")}, with many versions` : plural(l.length, "blueprint")}</small></summary><div>${l.map((x) => `<span>${x}</span>`).join("")}</div></details>`,
      )
      .join("")}`,
).join("");
Object.keys(CHAPTERS).forEach(pieces);
// A link to the factory of a phase shows that phase first.
go.phases = (n) => {
  state.goal = +n;
  drawPhase();
};
pressed("upgrades-decks", (d) => {
  upView = d.v;
  upNow();
});
upNow();
pressed("phase-speed", (d) => {
  const up = +d.v > state.pace;
  if (d.v < 1 || d.v > PACES) return;
  state.pace = +d.v;
  drawPhase();
  focusStep($("phase-speed"), up);
});
pressed("phase-pick", (d) => {
  state.goal = +d.g;
  drawPhase();
});
$("phase-bars").onclick = (e) => {
  const a = e.target.closest("a");
  if (!a) return;
  // Open it with the number of machines that the bar shows, or the largest size.
  if (a.dataset.l) {
    state.design = a.dataset.l;
    state.step = Math.min(+a.dataset.k, DESIGNS[state.design].length) - 1;
    drawDesign();
  } else {
    const it = byId(a.dataset.i);
    go.blueprints(it.id, SIZES[it.c] ? Math.min(+a.dataset.k, slots(it)) : undefined);
  }
};
$("power-bars").onclick = (e) => {
  const a = e.target.closest("a");
  if (a) document.querySelector(`#plants-pick [data-t="${a.dataset.t}"]`).click();
};
// Mark the open chapter in the bar, and keep that link in view. The lower row shows the chapters of the open part.
{
  const tops = [...document.querySelectorAll("nav .top a")],
    subs = [...document.querySelectorAll("nav .sub")],
    ls = tops.flatMap((t, i) => [t, ...subs[i].children]);
  let cur;
  const spy = () => {
    let a = null;
    ls.forEach((l) => {
      if ($(l.hash.slice(1)).getBoundingClientRect().top < innerHeight * 0.35) a = l;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) a = ls.at(-1);
    if (a === cur) return;
    cur = a;
    const part = Math.max(
      0,
      tops.indexOf(a),
      subs.findIndex((s) => s.contains(a)),
    );
    ls.forEach((l) => (l === a ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current")));
    tops.forEach((t, i) => t.classList.toggle("on", !!a && i === part));
    subs.forEach((s, i) => (s.hidden = i !== part));
    const bar = subs[part];
    bar.scrollLeft = bar.contains(a) ? bar.scrollLeft + a.getBoundingClientRect().left - bar.getBoundingClientRect().left - 40 : 0;
  };
  addEventListener("scroll", spy, { passive: true });
  spy();
}
// The number of Power Shards changes all that uses it.
onShards((group) => {
  drawPower();
  if (group === "factory") {
    drawInputs();
    drawBlueprint();
    drawDesign();
    drawPhase();
    upNow();
    redraw.phase2();
  } else redraw[{ power: "plants", mines: "mines" }[group]]();
});
drawPick();
// A link such as #alumina-solution opens that blueprint, and goes to its model.
const fromHash = () => {
  const i = byId(location.hash.slice(1));
  if (!i) return false;
  state.item = i;
  go.blueprints(i.id);
  return true;
};
addEventListener("hashchange", () => fromHash() && reveal(false));
drawBlueprint();
drawDesign();
// After a reload or the Back button, the browser goes to the place where the person was.
if (fromHash() && performance.getEntriesByType("navigation")[0]?.type === "navigate") reveal(false);
