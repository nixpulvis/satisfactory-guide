// What the guide shows in the 3D viewer: the factory blueprints, the designs and the pieces of the other chapters.
// The shapes, the camera and the plates come from the library satisfactory-blueprint-viewer. This file turns the data of the guide into models.
import { MAT, beltMaterial, box, createViewer, frame, machine, machineTip, smooth, turned } from "satisfactory-blueprint-viewer/model";
import { BLUEPRINTS, CARRY, HIGH, mark, wide } from "../data/1-blueprints.js";
import { clock, sized } from "../data/3-items.js";
import { product } from "../data/35-alternates.js";
import { laneMap, lanesOf, partsOf, rowOf } from "../data/4-lanes.js";
import { besides, endsAt, madeIn, rowsOf, stamped } from "../data/5-designs.js";
import { STOPS } from "../data/7-hypertubes.js";
import { POWER } from "../data/8-power.js";
import { RAIL, TOP } from "../data/9-trains.js";
import { STORE } from "../data/91-storage.js";
import { GENERAL } from "../data/92-general.js";
import { blueprintName } from "../data/93-folders.js";
import { PHASE2 } from "../data/97-phase2.js";
import { legend } from "./0-panel.js";
import { KIND, atSpeed, byId, designInfo, icon, info, kinds, lane, metersUp, num, plural, speedOf, unit } from "./1-ui.js";
import { drawPart } from "./15-parts.js";

const sizeOf = (id) => BLUEPRINTS[id].size || 32;
// The style of a belt from its flow, in items per minute. A belt without a flow has no items on it.
const belt = (flow = 0, pipe = false) => ({ mark: mark(Math.abs(flow)), moving: flow > 0, pipe: !!pipe });
// The points of a path on the ground, at the height of a belt that is on the deck d.
const onDeck = (d, p) => smooth(p).map(([x, z]) => [x, HIGH[d] + 1.1, z]);
// A pipeline junction, 2 m on each side. d is the deck.
const addJunction = (g, d, [x, z]) => box(g, { size: [2, 2, 2], at: [x, HIGH[d] + 1, z], material: MAT.pipe, edges: true });
// A belt has round corners. A pipe is straight, and a junction makes each corner of 90 degrees.
const addBelt = (model, g, d, p, pipe, flow) => {
  if (!pipe) return model.belt(g, onDeck(d, p), belt(flow));
  p.slice(1).forEach((b, i) => model.belt(g, onDeck(d, [p[i], b]), belt(0, true)));
  p.slice(1, -1).forEach((q) => addJunction(g, d, q));
};
// A lift between two decks that do not move apart.
const drop = (model, g, x, z, a, b, flow, pipe) =>
  model.lift(g, { at: [x, z], bottom: Math.min(HIGH[a], HIGH[b]) + 0.6, top: Math.max(HIGH[a], HIGH[b]) + 1.6, ...belt(flow, pipe) });
// The last entry of a path in the data can be the word pipe.
const pathOf = (p) => (p.at(-1) === "pipe" ? [p.slice(0, -1), true] : [p, false]);
// The plate at the end of a lane.
const lanePlate = (model, text, p, deck, sub) => model.label(text, p, { sub, deck, lane: true, out: /Out$/.test(text) });

// The place and the deck of the plate of a lane. What goes in is at the start, and what goes out is at the end, on the floor too.
const laneEnd = (it, { n, way }) => {
  const Q = sizeOf(it.c);
  const [x, y, z, deck] = {
    1: [1, 3, 2, 0],
    2: [1, 3, Q - 2, 0],
    3: [1, 8.5, 2, 0],
    4: [1, 8.5, Q - 2, 0],
    5: [1, 14, 2, 1],
    6: [wide(it.c) - 1, 14, Q - 2, 1],
    7: [1, 3, Q - 6, 0],
  }[n];
  return [[way === "Out" ? wide(it.c) - 1 : x, y, z], deck];
};

// A pipe has no items on it, thus small arrows on its top show the way of the fluid.
function addArrows(g, path) {
  path.slice(1).forEach(([x1, y, z1], i) => {
    const [x0, , z0] = path[i],
      long = Math.hypot(x1 - x0, z1 - z0),
      n = Math.round(long / 6) || +(long >= 2);
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n,
        h = turned(g, { at: [x0 + (x1 - x0) * u, y + 0.1, z0 + (z1 - z0) * u] });
      h.rotation.y = Math.atan2(z0 - z1, x1 - x0);
      [-1, 1].forEach((side) => {
        const half = turned(h, { at: [-0.2, 0, side * 0.28] });
        half.rotation.y = (side * Math.PI) / 4;
        box(half, { size: [0.95, 0.12, 0.22], at: [0, 0, 0], material: MAT.dark });
      });
    }
  });
}
// Draw a factory blueprint. whole is true inside a design: then it has one plate with its name, and not a plate for each machine.
// near says if a copy of this blueprint touches it in its row: [before, after]. Only then is there a belt between the two, and joins has the flows of those belts.
function addBlueprint(model, parent, ox, oz, it, { whole = false, lanes = laneMap(lanesOf(it)), joins = lanes, tall = 0, near = [false, false] } = {}) {
  const c = BLUEPRINTS[it.c],
    K = CARRY[it.c],
    [z0, z1] = c.deck,
    Q = sizeOf(it.c),
    W = wide(it.c),
    g = turned(parent, { at: [ox, 0, oz] }),
    lo = turned(g),
    up = turned(g),
    deck = (d) => (d === 1 ? up : lo),
    parts = partsOf(it, lanes),
    run = ([d, ...q], v) => {
      const [p, pipe] = pathOf(q);
      addBelt(model, deck(d), d, p, pipe, v);
      if (pipe)
        addArrows(
          deck(d),
          p.map(([x, z]) => [x, HIGH[d] + 1.1, z]),
        );
    };
  model.lows.push(lo);
  model.ups.push(up);
  box(lo, { size: [W, 1, Q], at: [W / 2, 0.5, Q / 2], material: MAT.slab, edges: true });
  box(up, { size: [W, 1, z1 - z0], at: [W / 2, 11.5, (z0 + z1) / 2], material: MAT.slabUpper, edges: true });
  parts.m.forEach((m) => {
    const t = deck(m.d),
      y = HIGH[m.d];
    model.note({ p: "pole", s: "splitter", m: "merger" }[m.k] || m.k, t);
    if (m.k === "p") {
      box(t, { size: [0.5, m.h, 0.5], at: [m.x, y + m.h / 2, m.z], material: MAT.power });
      box(t, { size: [1.4, 0.4, 1.4], at: [m.x, y + m.h, m.z], material: MAT.power });
      return;
    }
    if (m.k === "s" || m.k === "m") return box(t, { size: [m.w, m.h, m.l], at: [m.x, y + m.h / 2, m.z], material: MAT.splitter, edges: true });
    const real = { kind: KIND[m.k][0], at: [m.x, y, m.z], width: m.w, length: m.l, height: m.h };
    machine(t, real);
    if (whole) return;
    const u = it.s[m.id];
    model.label(u[0], machineTip(real), { sub: num(u[1]) + "/min" + atSpeed(clock(u)), deck: m.d, color: KIND[m.k][1] });
  });
  parts.b.forEach(([part, v]) => run(part, v));
  c.j.forEach(({ to, part }, i) => near[to > 0 ? 1 : 0] && joins[K.j[i]] && run(part, joins[K.j[i]]));
  parts.junctions.forEach(({ d, at: [x, z] }) => {
    model.note("pipe", deck(d));
    addJunction(deck(d), d, [x, z]);
  });
  parts.l.forEach(([[x, z, a = 0, b = 1, pipe], v]) => {
    // A pipe that goes up turns with a junction at the bottom and one at the top.
    if (pipe) [a, b].forEach((d) => addJunction(lo, d, [x, z]));
    a + b === 1 ? model.deckLift(g, { at: [x, z], down: a === 1, ...belt(v, pipe) }) : drop(model, lo, x, z, a, b, v, pipe);
  });
  if (!whole) lanesOf(it).forEach((q) => lanePlate(model, lane(q.n, q.item, q.way), ...laneEnd(it, q)));
  const height = tall || Q;
  if (whole) model.nameStamp(g, { name: blueprintName(it), at: [W / 2, Math.max(...c.m.map((m) => HIGH[m.d] + m.h)), Q / 2], size: Math.min(W, Q) });
  model.addFrame(frame(g, { size: [W, height, Q], at: [W / 2, height / 2, Q / 2] }));
}

// The kinds of parts that need the data of the guide. All others are in the library.
const DRAW = {
  belt: (model, g, d, p, v) => addBelt(model, g, d, p, false, v),
  pipe: (model, g, d, p) => addBelt(model, g, d, p, true),
  // A belt in a straight line between two heights, from the floor at a to the floor at b. Both points are x, y, z, and the belt goes along x.
  beltup: (model, g, a, b, v, pipe) => {
    const h = turned(g, { at: a });
    h.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
    model.belt(
      h,
      [
        [0, 1.1, 0],
        [Math.hypot(b[0] - a[0], b[1] - a[1]), 1.1, 0],
      ],
      belt(v, pipe),
    );
  },
  lift: (model, g, x, z, a, b, v) => drop(model, g, x, z, a, b, v),
  // tall is the height of the thin box, for a blueprint inside a building. n is the number of machines, for a blueprint that comes in sizes.
  blueprint: (model, g, id, x, z, lanes, tall, n, near) => addBlueprint(model, g, x, z, sized(byId(id), n), { whole: true, lanes: lanes || undefined, tall, near }),
  // A conveyor lift between two heights that are not belt levels.
  riser: (model, g, x, z, y0, y1) => {
    const m = beltMaterial(mark(TOP));
    [-0.85, 0.85].forEach((k) => box(g, { size: [0.25, y1 - y0, 1.8], at: [x + k, (y0 + y1) / 2, z], material: m }));
    [0.3, 0.7].forEach((k) => box(g, { size: [0.9, 0.7, 0.9], at: [x, y0 + (y1 - y0) * k, z], material: MAT.item }));
  },
  ride: (model, g, p, once) => model.rider(g, p, once),
};
// The name in the legend (PARTS in 0-panel.js) of each part that has one. The belts, the pipes and the factory blueprints do this when they are drawn.
const PART = {
  path: "tube",
  riser: "mk" + mark(TOP),
  standpipe: "pipe",
  hq: "burner",
  ...Object.fromEntries(["pole", "outlet", "lamp", "flood", "coal", "fuel", "ext", "cont", "depot", "tank", "miner"].map((k) => [k, k])),
  b: (...a) => a[6] === "water" && "water",
  split4: (x, y, z, smart) => (smart ? "smart" : "splitter"),
  merge4: "merger",
  plat: (x, y, z, turns, kind) => kind,
  car: (x, y, z, engine) => (engine ? "engine" : "car"),
  sig: (x, y, z, path) => (path ? "path" : "block"),
};
const pieceOf = (k) => [GENERAL, STOPS, POWER, RAIL, STORE, PHASE2].find((all) => all[k])[k];

// Draw a list of parts. ['use', piece, x, y, z, turns] draws a different piece at that place. The rides of that piece are left out.
// The piece is a name from one of the data files, or a list of parts.
function drawParts(model, g, list) {
  list.forEach(([k, ...a]) => {
    if (k !== "use") {
      model.note(a.includes("soil") ? "ground" : typeof PART[k] === "function" ? PART[k](...a) : PART[k], g);
      if (k === "blueprint") {
        const at = ([, id, x, z, , , n]) => [x, z, id, n];
        a[6] = besides(list.filter((q) => q[0] === k).map(at), at([k, ...a]));
      }
      return DRAW[k] ? DRAW[k](model, g, ...a) : drawPart(g, k, ...a);
    }
    const [piece, x, y, z, turns, bare] = a;
    drawParts(
      model,
      turned(g, { at: [x, y, z], turns }),
      (Array.isArray(piece) ? piece : pieceOf(piece).p).filter((q) => q[0] !== "ride" && !(bare && /path|wire/.test(q[0]))),
    );
  });
}

// The smallest box around the solid parts of a piece: x0, y0, z0, x1, y1, z1. Tubes and wires that a person draws by hand do not count.
const bounds = (p, o = [0, 0, 0], B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]) => {
  const add = (...q) =>
    q.forEach((e) =>
      e.forEach((n, i) => {
        B[i] = Math.min(B[i], n + o[i]);
        B[i + 3] = Math.max(B[i + 3], n + o[i]);
      }),
    );
  p.forEach(([k, ...a]) => {
    if (k === "b") add(a.slice(0, 3), a.slice(3, 6));
    else if (k === "beam") add(a[0], a[1]);
    else if (k === "quad") add(...a.slice(0, 4));
    else if (k === "plat") add([a[0] - 8, a[1], a[2] - 17], [a[0] + 8, a[1] + 20, a[2] + 17]);
    else if (k === "pole") add(a.slice(0, 3), [a[0], a[1] + a[3], a[2]]);
    else if (k === "lamp") add(a.slice(0, 3), [a[0], a[1] + 10.4, a[2]]);
    else if (k === "flood") add(a.slice(0, 3), [a[0], a[1], a[2] + 5]);
    else if (k === "ramp") add(a.slice(0, 3), [a[0] + a[3], a[1] + a[4], a[2] + a[5]]);
    else if (k === "use" && Array.isArray(a[0]) && !a[4]) bounds(a[0], [o[0] + a[1], o[1] + a[2], o[2] + a[3]], B);
  });
  return B;
};
// In a design, draw a box around each blueprint, the same as in a factory design. A list without a name is only a group, thus look in it.
function boxes(model, g, list) {
  list.forEach(([k, piece, x, y, z, turns]) => {
    if (k !== "use") return;
    const h = turned(g, { at: [x, y, z], turns }),
      l = Array.isArray(piece);
    if (l && !piece.nm) return boxes(model, h, piece);
    const s = POWER[piece] ? POWER[piece].size.match(/\d+/g).map(Number) : 0,
      d = l ? piece.box : s && [s[0], s[2], s[1]],
      B = d ? [0, 0, 0, ...d] : bounds(l ? piece : pieceOf(piece).p),
      // A piece that is only a floor gets a box of 2 m, which is easy to see.
      w = [0, 1, 2].map((i) => Math.max(B[i + 3] - B[i], i === 1 ? 2 : 0)),
      b = l ? 0 : pieceOf(piece);
    model.addFrame(frame(h, { size: w, at: w.map((n, i) => B[i] + n / 2) }));
    model.nameStamp(h, { name: l ? piece.nm : b.n + (b.flip ? " Right" : ""), at: [B[0] + w[0] / 2, B[4], B[2] + w[2] / 2], size: Math.max(w[0], w[2]) });
  });
}
// Draw a piece of one of the chapters: a blueprint, or a design with a box around each of its blueprints.
function drawPiece(model, b) {
  const g = turned(model.root);
  drawParts(model, g, b.p);
  if (b.ex) boxes(model, g, b.p);
  b.l.forEach(([t, u, ...p]) => model.label(t, p, { sub: u }));
  b.t.forEach(([t, ...p]) => lanePlate(model, t, p, 0));
  (b.heights || []).forEach(([t, lo, hi, x, z, mid]) => model.label(t, [x, (b.base ?? 1) + (lo + hi) / 2, z], { sub: metersUp(lo, hi, mid), tall: true }));
}

// The ground that a factory design takes: x0, x1, z0, z1.
const spanOf = ({ stamps: l }) => [
  Math.min(...l.map((q) => q[0])),
  Math.max(...l.map((q) => q[0] + wide(stamped(q).c))),
  Math.min(...l.map((q) => q[1])),
  Math.max(...l.map((q) => q[1] + sizeOf(byId(q[2]).c))),
];
// Draw a factory design: its blueprints, and the parts to build by hand between them.
function drawDesign(model, id, l) {
  const rows = rowsOf(id, l),
    made = madeIn(l),
    laneAt = (z, id) => rows.find((q) => q.z === z && q.t.id === id).lanes,
    outAt = (x, z) => rows.find((q) => q.t.id === endsAt(l, x, z)).lanes.O,
    low = turned(model.root),
    high = turned(model.root),
    deck = (d) => (d === 1 ? high : low),
    inputs = {};
  l.stamps.forEach((q) => {
    const [x, z, id] = q,
      t = byId(id);
    addBlueprint(model, model.root, x, z, stamped(q), { whole: true, lanes: laneAt(z, id), near: besides(l.stamps, q) });
    if (!["parts", "maker"].includes(t.c) && (!inputs[z] || x < inputs[z][0])) inputs[z] = [x, lanesOf(t).filter((q) => q.way === "In" && !made.has(q.item))];
  });
  // A label for each lane that comes from outside the design. Odd lanes are at the front, and lanes 3 and 4 are 5 m higher.
  Object.entries(inputs).forEach(([z, [x, list]]) => list.forEach((q) => lanePlate(model, lane(q.n, q.item, "In"), [x, q.n > 2 ? 8 : 3, +z + (q.n % 2 ? 2 : 30)], 0)));
  const e = l.stamps.at(-1);
  lanePlate(model, lane(6, product(byId(id)), "Out"), [e[0] + wide(stamped(e).c), 15, e[1] + sizeOf(byId(e[2]).c) - 2], 1);
  // A second output that no row of the design uses has to go somewhere too.
  rows.forEach((r) => {
    const last = l.stamps.filter((q) => q[1] === r.z && q[2] === r.t.id).at(-1);
    lanesOf(stamped(last))
      .filter((q) => q.way === "Out" && q.n !== 6 && !rows.some((o) => lanesOf(o.t).some((i) => i.way === "In" && i.item === q.item)))
      .forEach((q) => {
        const [[x, y, z], deck] = laneEnd(stamped(last), q);
        lanePlate(model, lane(q.n, q.item, "Out"), [last[0] + x, y, last[1] + z], deck);
      });
  });
  if (l.more) {
    // The last entry of each belt is its flow, or the word pipe.
    l.more.b.forEach(([d, ...q]) => {
      const pipe = q.at(-1) === "pipe";
      addBelt(model, pipe ? low : deck(d), d, q.slice(0, -1), pipe, pipe ? 0 : q.at(-1));
    });
    l.more.s.forEach(([d, x, z, kind = "splitter"]) => {
      const g = deck(d);
      model.note(kind, g);
      box(g, { size: [4, 2, 4], at: [x, HIGH[d] + 1, z], material: MAT.splitter, edges: true });
      if (kind === "smart") box(g, { size: [2, 0.4, 2], at: [x, HIGH[d] + 2.2, z], material: MAT.dark });
    });
    l.more.l.forEach(([x, z, a, b, v]) => drop(model, low, x, z, a, b, v === "pipe" ? 0 : v, v === "pipe"));
  }
  // An Overflow Splitter: its half foundation on the upper deck, and the box around the blueprint.
  (l.spills || []).forEach(([x, z]) => {
    box(high, { size: [8, 1, 4], at: [x + 4, 11.5, z + 6], material: MAT.slabUpper, edges: true });
    model.addFrame(frame(low, { size: [8, 14, 8], at: [x + 4, 7, z + 4] }));
    model.nameStamp(low, { name: "Overflow Splitter", at: [x + 4, 14.4, z + 4], size: 8 });
  });
  if (l.trunk) lanePlate(model, "To the storage", [l.trunk.at[0], 7.6, l.trunk.at[1]], 0);
  l.floor.forEach(([x, a, b]) => box(low, { size: [8, 1, b - a], at: [x + 4, 0.5, (a + b) / 2], material: MAT.slab, edges: true }));
  // From the end of one row on the upper deck, down to the start of the next one.
  l.links.forEach(({ x, z, to }) => {
    const v = outAt(x, z),
      over = [
        [x, z],
        [x + 2, z],
      ],
      under = [
        [x + 4, z],
        ...(to === z
          ? []
          : [
              [x + 6, z],
              [x + 6, to],
            ]),
        [x + 8, to],
      ];
    addBelt(model, high, 1, over, false, v);
    model.deckLift(low, { at: [x + 3, z], down: true, ...belt(v) });
    addBelt(model, low, 0, under, false, v);
  });
}
// Draw a row of n copies of a factory blueprint. The plates at its two ends have the flow of each lane for the whole row.
function drawRow(model, it, n) {
  rowOf(it, n).forEach(({ x, ...row }) => addBlueprint(model, model.root, x, 0, it, { whole: true, ...row }));
  lanesOf(it).forEach((q) => {
    const [[x, y, z], deck] = laneEnd(it, q),
      // The outputs leave from the last copy, and the inputs come in at the first one.
      end = q.way === "Out" ? x : x + (1 - n) * wide(it.c);
    lanePlate(model, lane(q.n, q.item, q.way), [end, y, z], deck, `${num(q.v * n)}${unit(q.item)}, ${speedOf(q.item, q.v * n)}`);
  });
}
// The start of the camera for a scene of the guide, and the height that it looks at.
function sceneOf(s) {
  const v = s.view;
  if (v === "stop") {
    const { b } = s;
    return { label: "", sun: Math.cos(b.az) > 0 ? [50, 60, 14] : undefined, build: (model) => drawPiece(model, b), camera: () => b, height: () => b.cy };
  }
  if (v === "design") {
    const [x0, x1, z0, z1] = spanOf(s.design);
    return {
      label: ` design, ${plural(s.design.stamps.length, "blueprint")} making ${s.design.n}`,
      wide: 1.5,
      spare: 1.2,
      build: (model) => drawDesign(model, s.id, s.design),
      camera: () => ({ az: -2.45, el: 0.6, dist: Math.hypot(x1 - x0, z1 - z0) * 1.2 + 24, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 }),
      height: () => 6,
    };
  }
  const c = BLUEPRINTS[s.item.c],
    side = sizeOf(s.item.c),
    n = s.copies || 1,
    long = n * wide(s.item.c),
    near = ((v === "split" ? 104 : v === "built" ? 86 : 80) * side) / 32;
  return {
    label: (c.of ? ", " + c.name.toLowerCase() : " blueprint") + (n > 1 ? `, ${n} in a row` : ""),
    // A long row needs a camera that is farther away in a narrow view.
    ...(long > 48 ? { wide: 1.5, spare: 1.2 } : {}),
    decks: v,
    hideLower: v === "built" && c.deck[0] === 0,
    build: (model) => (n > 1 ? drawRow(model, s.item, n) : addBlueprint(model, model.root, 0, 0, s.item)),
    camera: () => ({
      az: -2.45,
      el: v === "low" || v === "up" ? 0.85 : 0.5,
      dist: Math.max(near, long * 1.1 + near * 0.5),
      cx: wide(s.item.c) - long / 2,
      cz: side / 2,
    }),
    height: (gap) => (v === "low" ? 4 : v === "up" ? 16 : 11 + gap / 2),
  };
}

// One 3D viewer. show(scene) draws a new scene. Each viewer draws only while it is on the screen.
// A scene has a key, a view, a name, and what to show: an item (split, built, low or up), a design, or a piece b (stop).
function viewer(view, controls) {
  const panel = view.closest(".wd"),
    v = createViewer(view, {
      controls,
      noGraphics: "This browser has no 3D graphics. The rates and recipes still work.",
      // The bar at the top of the panel is orange for a blueprint and blue for a design. The style uses this.
      onShow: ({ guide: s }) => (panel.dataset.kind = s.view === "design" || (s.view === "stop" && s.b.ex) ? "design" : "blueprint"),
      onParts(n) {
        panel.querySelector(".mach").innerHTML = Object.keys(KIND)
          .filter((k) => n.has(k))
          .map((k) => `<span>${icon(k)}${kinds(n.get(k), k)}</span>`)
          .join("");
        panel.querySelector(".parts").innerHTML = legend(new Set(n.keys()));
      },
    });
  return (s) => {
    const scene = sceneOf(s);
    v.show({ ...scene, key: s.key, view: s.view, label: "3D model of the " + s.name.toLowerCase() + scene.label, guide: s });
  };
}
info();
designInfo();

export { viewer };
