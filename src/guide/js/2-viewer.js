// What the guide shows in the 3D viewer: the factory blueprints, the designs and the pieces of the other chapters.
// The shapes, the camera and the plates come from the library satisfactory-engine. This file turns the data of the guide into models.
import { MATERIALS, Viewer, box, frame, groupAt } from "satisfactory-engine/model";
import { Belt, Building, Pipe, kindOf } from "satisfactory-engine/factory";
import { Box3, Vector3 } from "three";
import { BLUEPRINTS, HIGH, MACHINE, deepOf, wide } from "../data/1-blueprints.js";
import { RC, isFluid, recipeOf } from "../data/2-recipes.js";
import { sized } from "../data/3-items.js";
import { product } from "../data/35-alternates.js";
import { atRate, isRaised, laneMap, laneZ, lanesOf, middleOf, rowOf, stackOf } from "../data/4-lanes.js";
import { besides, floorOf, floorTiles, madeIn, rowsOf, stamped } from "../data/5-designs.js";
import { STOPS } from "../data/7-hypertubes.js";
import { POWER } from "../data/8-power.js";
import { RAIL, TOP } from "../data/9-trains.js";
import { STORE } from "../data/91-storage.js";
import { GENERAL } from "../data/92-general.js";
import { blueprintName } from "../data/93-folders.js";
import { PHASE2 } from "../data/97-phase2.js";
import { beltIn, fileOf, portsOf, runsOf } from "../data/99-files.js";
import { legend } from "./0-panel.js";
import { KIND, atSpeed, byId, designInfo, icon, info, kinds, lane, metersUp, num, plural, speedOf, unit } from "./1-ui.js";
import { drawPart } from "./15-parts.js";
import { linesOf, splitterPorts } from "./16-ports.js";

// The style of a belt from its flow, in items per minute. A belt without a flow has no items on it.
const belt = (flow = 0) => ({ mark: Belt.markFor(Math.abs(flow)), moving: flow > 0 });
const pipeStyle = (flow) => ({ mark: Pipe.markFor(flow) || Pipe.speeds.length });
// The floors and the lifts of each model. A lift that goes through a floor gets a floor hole there (addHoles).
const crossings = new WeakMap();
const crossingsOf = (model) => crossings.get(model) ?? crossings.set(model, { floors: [], lifts: [] }).get(model);
// from and to are two corners of the floor.
const noteFloor = (model, g, from, to) => crossingsOf(model).floors.push({ g, from, to });
const noteLift = (model, g, x, z, low, high) => crossingsOf(model).lifts.push({ g, low: [x, low, z], high: [x, high, z] });
const addHoles = (model) => {
  const { floors, lifts } = crossingsOf(model);
  model.root.updateMatrixWorld(true);
  const inWorld = (g, p) => g.localToWorld(new Vector3(...p)),
    boxes = floors.map(({ g, from, to }) => ({ g, box: new Box3().setFromPoints([inWorld(g, from), inWorld(g, to)]) }));
  for (const l of lifts) {
    const [low, high] = [l.low, l.high].map((p) => inWorld(l.g, p));
    for (const { g, box } of boxes) {
      if (low.x <= box.min.x || low.x >= box.max.x || low.z <= box.min.z || low.z >= box.max.z || low.y >= box.min.y || high.y <= box.max.y) continue;
      // The hole is a part of the floor, so it moves with the upper deck.
      const middle = new Vector3(low.x, (box.min.y + box.max.y) / 2, low.z);
      model.note("hole", g);
      new Building("FoundationPassthrough_Lift", { at: g.worldToLocal(middle).toArray(), height: box.max.y - box.min.y }).draw(model, { group: g });
    }
  }
};
const drawBelt = (model, group, points, flow) => {
  const { mark, moving } = belt(flow);
  new Belt(points, { mark }).draw(model, { group, moving });
};
// A path of the data, on the level d. The points of a belt are where it joins, and those of a pipe are in its middle.
const addBelt = (model, g, d, p, flow) => {
  drawBelt(
    model,
    g,
    p.map(([x, z]) => [x, HIGH[d] + 1, z]),
    flow,
  );
};
const PIPE_UP = 1.75, // The height of a pipe at a machine of the game, above its floor.
  inPipe = (d, [x, z]) => [x, HIGH[d] + PIPE_UP, z];
// The pipes of one group are drawn together (model.pipes), because there is a junction where two of them meet.
const pipeAt = (d, p) => p.map((q) => inPipe(d, q));
// A lift from the level a to the level b. One that ends on the upper deck gets longer when the decks move apart.
const addLift = (model, g, x, z, a, b, flow) => {
  const [low, high] = [a, b].map((d) => HIGH[d]).sort((p, q) => p - q);
  noteLift(model, g, x, z, low, high + 1);
  if (high === HIGH[1]) model.floorLift(g, { at: [x, z], down: a === 1, bottom: low, ...belt(flow) });
  else model.lift(g, { at: [x, z], bottom: low + 0.6, top: high + 1.6, down: HIGH[a] > HIGH[b], ...belt(flow) });
};
// A pipe that goes up or down, from the level a to the level b.
const riseAt = (x, z, a, b) => [a, b].map((d) => inPipe(d, [x, z]));
// The last entry of a path in the data can be the word pipe.
const pathOf = (p) => (p.at(-1) === "pipe" ? [p.slice(0, -1), true] : [p, false]);
// The plate at the end of a lane.
const lanePlate = (model, text, p, floor, sub) => model.label(text, p, { sub, floor, lane: true, out: /Out$/.test(text) });

// The place and the deck of the plate of a lane. What goes in is at the start, and what goes out is at the end, on the floor too.
const laneEnd = (it, { n, way }) => {
  const Q = deepOf(it.c);
  const [x, y, z, deck] = {
    1: [1, 3, 2, 0],
    2: [1, 3, Q - 6, 0],
    3: [1, 3, Q - 2, 0],
    4: [1, 8.5, laneZ(it.c, 4), 0],
    5: [1, 8.5, Q - 2, 0],
    6: [wide(it.c) - 1, 14, Q - 2, 1],
  }[n];
  return [[way === "Out" ? wide(it.c) - 1 : x, y, z], deck];
};

// The name in the legend of a building in a file: the machines have the letters of KIND.
const NAMES = {
  ...Object.fromEntries(Object.entries(MACHINE).map(([k, type]) => [type, k])),
  ConveyorAttachmentSplitter: "splitter",
  ConveyorAttachmentSplitterSmart: "smart",
  ConveyorAttachmentMerger: "merger",
  FoundationPassthrough_Lift: "hole",
  PowerPoleMk1: "pole",
  PowerPoleWall: "outlet",
  StreetLight: "lamp",
};
// The height of the top of a building in a file. The origin of a floor or a splitter is in its middle.
const topOf = ({ type, position }) => {
  const { shape: s } = kindOf(type);
  return position[1] + (s.h ?? 0) / (s.mid || s.is === "floor" ? 2 : 1);
};
// Draw a factory blueprint from its file. whole is true inside a design: then it has one plate with its name, and not a plate for each machine.
// runs has the directions in its pipes, if they are not those of one blueprint alone.
// near says if a copy of this blueprint touches it in its row: [before, after]. Only then is something on the part of a lane that goes on to it. joins has the flows there. back is a lane that sends its fluid out at the other end.
/** How many factory blueprints were drawn. A viewer that draws one shows the power poles or the chained power. */
let drawn = 0;
function addBlueprint(model, parent, ox, oz, it, { whole = false, lanes = laneMap(lanesOf(it)), joins, tall = 0, near = [false, false], back, runs } = {}) {
  drawn++;
  const { factory, tails, flows } = fileOf(it),
    Q = deepOf(it.c),
    W = wide(it.c),
    g = groupAt(parent, { at: [ox, 0, oz] }),
    middle = middleOf(it),
    outs = new Set(lanesOf(it).flatMap((q) => (q.way === "Out" ? [q.key] : []))),
    goesOn = ({ lane }) => lane === back || (joins ? joins[lane] : near[outs.has(lane) ? 0 : 1] && lanes[lane]) > 0;
  factory.drawCopy(model, {
    group: g,
    at: middle,
    style: (b) => {
      const { flow, mark } = beltIn(it, b, lanes),
        tail = tails.get(b.id);
      return { mark, moving: tail ? goesOn(tail) : flow > 0 };
    },
    against: (b) => flows.get(b.id)?.perMinute < 0,
    runs(b) {
      const tail = tails.get(b.id);
      return runs?.get(b.id) ?? (tail && [{ path: tail.lane === back ? [...tail.path].reverse() : tail.path, moving: goesOn(tail) }]);
    },
    nameOf: (b) => NAMES[b.type],
  });
  // The place of a building in this group.
  const { machines } = factory;
  if (!whole) {
    for (const b of machines) {
      const name = recipeOf(b.recipe),
        speed = (b.clock ?? 1) * (it.boost ?? 1);
      model.label(
        name,
        b.tip.map((v, i) => v + middle[i]),
        {
          sub: num(RC[name][1] * speed) + "/min" + atSpeed(speed),
          floor: +(b.position[1] >= HIGH[1]),
          color: KIND[NAMES[b.type]][1],
        },
      );
    }
    lanesOf(it).forEach((q) => lanePlate(model, lane(q.n, q.item, q.way), ...laneEnd(it, q)));
  }
  const height = tall || Q;
  if (whole) model.nameStamp(g, { name: blueprintName(it), at: [W / 2, Math.max(...factory.buildings.filter((b) => !b.wire).map(topOf)), Q / 2], size: Math.min(W, Q) });
  // The box stands on the floor, as the machines do.
  model.addFrame(frame(g, { size: [W, height - HIGH[0], Q], at: [W / 2, (height + HIGH[0]) / 2, Q / 2] }));
}

// The floor below factory blueprints, which a person builds first. It is not in them, thus a blueprint alone has none. Foundations in a line are one box.
function drawFloor(g, tiles) {
  const rows = Map.groupBy(tiles, ([, z]) => z),
    boxes = [];
  for (const [z, list] of [...rows].sort(([a], [b]) => a - b)) {
    const xs = list.map(([x]) => x).sort((a, b) => a - b);
    let from = xs[0];
    xs.forEach((x, i) => {
      if (xs[i + 1] === x + 8) return;
      const above = boxes.find((b) => b.from === from && b.to === x + 8 && b.end === z);
      if (above) above.end = z + 8;
      else boxes.push({ from, to: x + 8, start: z, end: z + 8 });
      from = xs[i + 1];
    });
  }
  for (const { from, to, start, end } of boxes) box(g, { size: [to - from, 1, end - start], at: [(from + to) / 2, 0.5, (start + end) / 2], material: MATERIALS.slab, edges: true });
}
const floorBelow = (g, it, x, z) => box(g, { size: [wide(it.c), 1, deepOf(it.c)], at: [x + wide(it.c) / 2, 0.5, z + deepOf(it.c) / 2], material: MATERIALS.slab, edges: true });

// The kinds of parts that need the data of the guide. All others are in the library.
const DRAW = {
  belt: (model, g, d, p, v) => addBelt(model, g, d, p, v),
  // A belt in a straight line between two heights, from the floor at a to the floor at b. Both points are x, y, z, and the belt goes along x.
  beltup: (model, g, a, b, v) =>
    drawBelt(
      model,
      g,
      [a, b].map(([x, y, z]) => [x, y + 1, z]),
      v,
    ),
  lift: (model, g, x, z, a, b, v) => addLift(model, g, x, z, a, b, v),
  // tall is the height of the thin box, for a blueprint inside a building. n is the number of machines, for a blueprint that comes in sizes.
  // speed is how fast its machines are, from the item as it is in the data.
  blueprint(model, g, id, x, z, lanes, tall, n, near, speed = 1) {
    const it = atRate(sized(byId(id), n), speed);
    addBlueprint(model, g, x, z, it, { whole: true, lanes: lanes || undefined, tall, near });
  },
  // A conveyor lift between two heights that are not belt levels. The items go from y0 to y1.
  riser(model, g, x, z, y0, y1) {
    const [low, high] = [y0, y1].sort((p, q) => p - q);
    noteLift(model, g, x, z, low, high);
    model.lift(g, { at: [x, z], bottom: low, top: high, down: y0 > y1, mark: Belt.markFor(TOP), moving: true });
  },
  // The arm of a lamp goes to a side, or between two sides: 0.5 is at 45 degrees.
  lamp: (model, g, x, y, z, way) => (way % 1 ? drawPart(model, groupAt(g, { at: [x, y, z], turns: -way }), "lamp", 0, 0, 0, 0) : drawPart(model, g, "lamp", x, y, z, way)),
  ride: (model, g, p, once) => model.rider(g, p, once),
};
// The kinds of pipes, with the points in the middle of the pipe. pipe is on one level. pipeup has points with a height, x, y, z, and y is the floor below the pipe.
const PIPE = { pipe: pipeAt, pipeup: (p) => p.map(([x, y, z]) => [x, y + PIPE_UP, z]) };
// The materials of foundations.
const FLOORS = new Set(["conc", "light", "glassf"]);
// The name in the legend (PARTS in 0-panel.js) of each part that has one. The belts, the pipes and the factory blueprints do this when they are drawn.
const PART = {
  path: "tube",
  riser: "mk" + Belt.markFor(TOP),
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
  drawFloor(g, floorOf(list));
  const lines = list.some(([k]) => k === "split4" || k === "merge4") ? linesOf(list) : [];
  model.pipes(
    g,
    list.filter(([k]) => PIPE[k]).map(([k, ...a]) => PIPE[k](...a)),
  );
  list.forEach(([k, ...a]) => {
    if (PIPE[k]) return;
    if (k !== "use") {
      model.note(a.includes("soil") ? "ground" : typeof PART[k] === "function" ? PART[k](...a) : PART[k], g);
      if (k === "blueprint") {
        const at = ([, id, x, z, , , n]) => [x, z, id, n];
        a[6] = besides(list.filter((q) => q[0] === k).map(at), at([k, ...a]));
      }
      if (k === "b" && FLOORS.has(a[6])) noteFloor(model, g, a.slice(0, 3), a.slice(3, 6));
      if (k === "split4" || k === "merge4") return model.beltJoint(g, { at: a.slice(0, 3), ports: splitterPorts(a.slice(0, 3), lines, a[3], k === "merge4") });
      return DRAW[k] ? DRAW[k](model, g, ...a) : drawPart(model, g, k, ...a);
    }
    const [piece, x, y, z, turns, bare] = a;
    drawParts(
      model,
      groupAt(g, { at: [x, y, z], turns }),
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
    const h = groupAt(g, { at: [x, y, z], turns }),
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
  const g = groupAt(model.root);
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
  Math.max(...l.map((q) => q[1] + deepOf(byId(q[2]).c))),
];
// Draw a factory design: its blueprints, and the parts to build by hand between them.
function drawDesign(model, id, l) {
  const rows = rowsOf(id, l),
    made = madeIn(l),
    laneAt = (z, id) => rows.find((q) => q.z === z && q.t.id === id).lanes,
    low = groupAt(model.root),
    high = groupAt(model.root),
    deck = (d) => (d === 1 ? high : low),
    inputs = {};
  l.stamps.forEach((q) => {
    const [x, z, id] = q,
      t = byId(id);
    addBlueprint(model, model.root, x, z, stamped(q), { whole: true, lanes: laneAt(z, id), near: besides(l.stamps, q), back: l.back?.[id] });
    if (!["parts", "maker"].includes(t.c) && (!inputs[z] || x < inputs[z][0]))
      inputs[z] = [x, lanesOf(t).flatMap((q) => (q.way === "In" && !made.has(q.item) ? [{ ...q, at: laneZ(t.c, q.n) }] : []))];
  });
  // A label for each lane that comes from outside the design. Lanes 4 and 5 are 5 m higher.
  Object.entries(inputs).forEach(([z, [x, list]]) => list.forEach((q) => lanePlate(model, lane(q.n, q.item, "In"), [x, isRaised(q.n) ? 8 : 3, +z + q.at], 0)));
  const end = l.stamps.at(-1),
    plate = (at, it, q) => {
      const [[x, y, z], deck] = laneEnd(it, q);
      lanePlate(model, lane(q.n, q.item, "Out"), [at[0] + x, y, at[1] + z], deck);
    };
  plate(
    end,
    stamped(end),
    lanesOf(stamped(end)).find((q) => q.key === "O"),
  );
  // A second output that no row of the design uses has to go somewhere too.
  rows.forEach((r) => {
    const last = l.stamps.filter((q) => q[1] === r.z && q[2] === r.t.id).at(-1);
    lanesOf(stamped(last))
      .filter((q) => q.way === "Out" && q.key !== "O" && !rows.some((o) => lanesOf(o.t).some((i) => i.way === "In" && i.item === q.item)))
      .forEach((q) => plate(last, stamped(last), q));
  });
  if (l.more) {
    const pipes = [];
    // The last entry of each belt is its flow, or the word pipe.
    l.more.b.forEach(([d, ...q]) => {
      const [path, last] = [q.slice(0, -1), q.at(-1)];
      last === "pipe" ? pipes.push(pipeAt(d, path)) : addBelt(model, deck(d), d, path, last);
    });
    const lines = linesOf([
      ...l.more.b.filter((q) => q.at(-1) !== "pipe").map(([d, ...q]) => ["belt", d, q.slice(0, -1)]),
      ...l.more.l.filter((q) => q.at(-1) !== "pipe").map((q) => ["lift", ...q]),
    ]);
    l.more.s.forEach(([d, x, z, kind = "splitter"]) => {
      const g = deck(d),
        at = [x, HIGH[d], z];
      model.note(kind, g);
      model.beltJoint(g, { at, ports: splitterPorts(at, lines, kind === "smart" && "side", kind === "merger") });
    });
    l.more.l.forEach(([x, z, a, b, v]) => (v === "pipe" ? pipes.push(riseAt(x, z, a, b)) : addLift(model, low, x, z, a, b, v)));
    model.pipes(low, pipes);
  }
  // The box around each Overflow Splitter.
  (l.spills || []).forEach(([x, z]) => {
    model.addFrame(frame(low, { size: [8, 14, 8], at: [x + 4, 7, z + 4] }));
    model.nameStamp(low, { name: "Overflow Splitter", at: [x + 4, 14.4, z + 4], size: 8 });
  });
  if (l.trunk) lanePlate(model, "To the storage", [l.trunk.at[0], 13.6, l.trunk.at[1]], 0);
  drawFloor(low, floorTiles(l));
}
// Draw a row of n copies of a factory blueprint. The plates at its two ends have the flow of each lane for the whole row.
function drawRow(model, it, n) {
  rowOf(it, n).forEach(({ x, ...row }) => addBlueprint(model, model.root, x, 0, it, { whole: true, ...row }));
  lanesOf(it).forEach((q) => {
    const [[x, y, z], deck] = laneEnd(it, q),
      // The outputs leave from the last copy, and the inputs come in at the first one.
      end = q.way === "Out" ? x : x + (1 - n) * wide(it.c);
    lanePlate(model, lane(q.n, q.item, q.way), [end, y, z], deck, flowOf(q, n));
  });
}
const flowOf = (q, n) => `${num(q.v * n)}${unit(q.item)}, ${speedOf(q.item, q.v * n)}`;
// Draw more than one row: next to each other, and on floors. The lines in front of them take the items to all rows.
function drawStack(model, it, shape) {
  const { n, rows, floors } = shape,
    stack = stackOf(it, shape, portsOf(it)),
    all = n * rows * floors,
    // The two decks can move apart only if there is no other floor above them.
    [lines, upper] = [groupAt(model.root), groupAt(model.root)],
    split = floors === 1;
  if (split) {
    model.lowerFloors.push(lines);
    model.upperFloors.push(upper);
  }
  for (let f = 0; f < floors; f++) {
    const floor = groupAt(model.root, { at: [0, f * stack.floorHeight, 0] });
    for (let r = 0; r < rows; r++)
      rowOf(it, n).forEach(({ x, ...row }, i) => {
        floorBelow(floor, it, x, r * deepOf(it.c));
        addBlueprint(model, floor, x, r * deepOf(it.c), it, { whole: true, runs: runsOf(it, stack, (f * rows + r) * n + i), tall: floors > 1 ? stack.floorHeight : 0, ...row });
      });
  }
  for (const { port, ...feed } of stack.feeds) {
    const { v } = laneOf(it, port),
      g = port.upper && split ? upper : lines;
    model.branches(g, { ...feed, pipe: port.pipe, merges: port.out, arrows: true, style: (share) => (port.pipe ? pipeStyle : belt)(v * all * share) });
    if (!port.pipe) model.note(port.out ? "merger" : "splitter", g);
  }
  for (const port of stack.factory.ports) {
    const q = laneOf(it, port);
    for (const { at, copies } of stack.gates(port)) lanePlate(model, lane(q.n, q.item, q.way), [at[0], at[1] + 1, at[2]], +(port.upper && split), flowOf(q, copies));
  }
}
const laneOf = (it, port) => lanesOf(it).find((q) => "L" + q.n === port.id);
// The camera of an item of the guide, as the viewer takes it. The items have short names for it.
const cameraOf = ({ az, el, dist, cx, cy, cz }) => ({ azimuth: az, elevation: el, distance: dist, ...([cx, cy, cz].includes(undefined) ? {} : { target: [cx, cy, cz] }) });
// What the viewer draws for a scene of the guide, and how it shows it: the end of the label, the camera and the light.
function sceneOf(s) {
  const v = s.view;
  if (v === "stop") {
    const { b } = s;
    return { draw: (model) => drawPiece(model, b), label: "", camera: cameraOf(b), sun: Math.cos(b.az) > 0 ? [50, 60, 14] : undefined };
  }
  if (v === "design") {
    const [x0, x1, z0, z1] = spanOf(s.design);
    return {
      draw: (model) => drawDesign(model, s.id, s.design),
      label: ` design, ${plural(s.design.stamps.length, "blueprint")} making ${s.design.n}`,
      wide: 1.5,
      spare: 1.2,
      camera: { elevation: 0.6, distance: Math.hypot(x1 - x0, z1 - z0) * 1.2 + 24, target: [(x0 + x1) / 2, 6, (z0 + z1) / 2] },
    };
  }
  const c = BLUEPRINTS[s.item.c],
    side = deepOf(s.item.c),
    across = Math.max(side, wide(s.item.c)),
    n = s.copies || 1,
    { rows = 1, floors = 1 } = s,
    long = n * wide(s.item.c),
    // More than one row, or more than one floor.
    stack = rows * floors > 1 && stackOf(s.item, { n, rows, floors }),
    [deep, tall] = [rows * side, stack && floors > 1 ? floors * stack.floorHeight : 0],
    near = ((v === "split" ? 104 : v === "built" ? 86 : 80) * (across + 6)) / 38;
  return {
    draw: (model) => (stack ? drawStack(model, s.item, { n, rows, floors }) : n > 1 ? drawRow(model, s.item, n) : addBlueprint(model, model.root, 0, 0, s.item)),
    label: (c.of ? ", " + c.name.toLowerCase() : " blueprint") + (n > 1 ? `, ${n} in a row` : "") + (rows > 1 ? `, ${rows} rows` : "") + (floors > 1 ? `, ${floors} floors` : ""),
    // A long row needs a camera that is farther away in a narrow view.
    ...(long > 48 || stack ? { wide: 1.5, spare: 1.2 } : {}),
    floors: v,
    hideLower: v === "built" && c.deck?.[0] === 0,
    camera: {
      elevation: v === "lower" || v === "upper" ? 0.85 : 0.5,
      distance: Math.max(near, (stack ? Math.hypot(long + 16, deep, tall) : long) * 1.1 + near * 0.5),
      target: [wide(s.item.c) - long / 2, tall ? tall / 2 : v === "lower" ? 4 : v === "upper" ? 16 : c.deck ? 11 : 5, deep / 2],
    },
  };
}

// One 3D viewer. show(scene) draws a new scene. Each viewer draws only while it is on the screen.
// A scene has a key, a view, a name, and what to show: an item (split, built, lower or upper), a design, or a piece b (stop).
function viewer(view, controls) {
  const panel = view.closest(".wd"),
    v = new Viewer(view, {
      controls,
      noGraphics: "This browser has no 3D graphics. The rates and recipes still work.",
      onParts(n) {
        panel.querySelector(".mach").innerHTML = Object.keys(KIND)
          .filter((k) => n.has(k))
          .map((k) => `<span>${icon(k)}${kinds(n.get(k), k)}</span>`)
          .join("");
        panel.querySelector(".parts").innerHTML = legend(new Set(n.keys()));
      },
    });
  let last, powered;
  const show = (s) => {
    last = s;
    // The bar at the top of the panel is orange for a blueprint and blue for a design. The style uses this.
    panel.dataset.kind = s.view === "design" || (s.view === "stop" && s.b.ex) ? "design" : "blueprint";
    const { draw, label, ...options } = sceneOf(s),
      name = s.name.toLowerCase();
    v.show(
      {
        name,
        draw(model) {
          const before = drawn;
          draw(model);
          powered = drawn > before;
          addHoles(model);
        },
      },
      { ...options, key: s.key, label: "3D model of the " + name + label },
    );
  };
  /** Draw the model again after a change of the power setting, if it has a factory blueprint. */
  show.again = () => powered && show(last);
  return show;
}
info();
designInfo();

export { viewer };
