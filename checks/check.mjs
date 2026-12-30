// Checks the numbers and the layouts. It does not need a browser. Run it with: npm run check
// It finds parts that overlap, parts outside the blueprint, wrong lanes, belts that are too slow, and lines that are short of parts.
import { CHAINED, FACTORY, GENERAL } from "../tools/folders.mjs";
import { categoriesChanged, changed, makeAll } from "../tools/game-files.mjs";
import { openEnds, shownEnds, twisted } from "../tools/faces.mjs";
import { NO_FILE, generalBlueprints } from "../tools/pieces.mjs";
import { connectors, factoryItems, factoryLayouts, problemsOf, toBlueprint } from "../tools/to-blueprint.mjs";
import * as m0 from "../src/guide/data/1-blueprints.js";
import * as m1 from "../src/guide/data/2-recipes.js";
import * as m2 from "../src/guide/data/3-items.js";
import * as m3 from "../src/guide/data/35-alternates.js";
import * as m4 from "../src/guide/data/4-lanes.js";
import * as m5 from "../src/guide/data/5-designs.js";
import * as m6 from "../src/guide/data/6-upgrades.js";
import * as m7 from "../src/guide/data/7-hypertubes.js";
import * as m8 from "../src/guide/data/8-power.js";
import * as m9 from "../src/guide/data/9-trains.js";
import * as m10 from "../src/guide/data/91-storage.js";
import * as m11 from "../src/guide/data/92-general.js";
import * as m12 from "../src/guide/data/93-folders.js";
import * as m13 from "../src/guide/data/94-buildings.js";
import * as m14 from "../src/guide/data/945-foundations.js";
import * as m15 from "../src/guide/data/95-mines.js";
import * as m16 from "../src/guide/data/952-balancers.js";
import * as m17 from "../src/guide/data/955-racks.js";
import * as m18 from "../src/guide/data/956-bridges.js";
import * as m19 from "../src/guide/data/957-supply.js";
import * as m20 from "../src/guide/data/96-feed.js";
import * as m21 from "../src/guide/data/97-phase2.js";
import * as m22 from "../src/guide/data/98-chapters.js";
import { composerPlan } from "../src/guide/data/975-composer.js";
import { beltIn, fileOf, portsOf } from "../src/guide/data/99-files.js";
import { linesOf, splitterPorts } from "../src/guide/js/16-ports.js";
import "../src/guide/data/93-lighting.js";
import fs from "node:fs";
import { wireCurve } from "satisfactory-blueprint-viewer/model";
import { placed, readBlueprint } from "satisfactory-blueprint-viewer/blueprint";
import { BELTS, PIPES, clashes, linesIn, markFor } from "satisfactory-blueprint-viewer/plan";

// The checks below change the layouts, for example to look at rows, so these come first.
const GAME_FILES = makeAll();
// Each factory blueprint is also a file for the game: each belt and pipe ends at a real connector of its machine, and each item of a recipe has one.
const GAME_PROBLEMS = [];
for (const it of [...factoryLayouts(), ...factoryItems()])
  try {
    problemsOf(toBlueprint(it), { grid: 1 }).forEach((p) => GAME_PROBLEMS.push(["NOT RIGHT IN THE GAME", it.id, p]));
  } catch (e) {
    GAME_PROBLEMS.push(["CAN'T BE BUILT IN THE GAME", it.id, it.c, e.message]);
  }
// The models come from the files. Each lane of the guide has its line in the file, and each belt can carry what is on it.
for (const it of factoryItems())
  try {
    const { blueprint, flows } = fileOf(it),
      used = m4.laneMap(m4.lanesOf(it));
    for (const b of blueprint.buildings) {
      if (/^(Conveyor(Belt|Lift)Mk|Pipeline(MK2)?$)/.test(b.type) && !flows.has(b.id)) GAME_PROBLEMS.push(["THE FLOW IS NOT KNOWN", it.id, b.id]);
      if (/^Conveyor(Belt|Lift)Mk/.test(b.type) && beltIn(it, b, used).mark > +b.type.at(-1)) GAME_PROBLEMS.push(["BELT IS TOO SLOW", it.id, b.id]);
    }
  } catch (e) {
    GAME_PROBLEMS.push(["NO MODEL FROM THE FILE", it.id, e.message]);
  }
// Side by side, the lanes of two copies meet at exactly the same point, thus each open end has another one straight across the blueprint. No other belt
// or pipe is open. The machines stand on a floor that is already there, so nothing in a file is below them. These are the files that a player downloads.
for (const { name, title, dir, sbp } of GAME_FILES.filter((f) => f.dir !== GENERAL)) {
  const { buildings } = readBlueprint(name, Uint8Array.from(sbp).buffer),
    say = (...a) => GAME_PROBLEMS.push([...a, dir, title]),
    taken = new Set(buildings.flatMap((b) => (b.ends ?? []).flatMap((e) => (e.to ? [e.to.join(), [b.id, e.name].join()] : [])))),
    open = buildings
      .filter((b) => b.path || b.top || b.type.startsWith("PipelineJunction"))
      .flatMap((b) => {
        const ends = b.type.startsWith("PipelineJunction")
          ? connectors(b).map((c) => [c.name, c.at])
          : [
              [(b.type.startsWith("Pipe") ? "PipelineConnection" : "ConveyorAny") + 0, placed(b, b.path?.[0] ?? [0, 0, 0])],
              [(b.type.startsWith("Pipe") ? "PipelineConnection" : "ConveyorAny") + 1, placed(b, b.path?.at(-1) ?? b.top)],
            ];
        return ends.filter(([end]) => !taken.has([b.id, end].join())).map(([, at]) => ({ at, arm: b.type.startsWith("PipelineJunction") }));
      }),
    // The free arms of a junction inside the blueprint lead nowhere, and they do not stick out.
    W = Math.max(...open.map((e) => e.at[0])) - Math.min(...open.map((e) => e.at[0])),
    lanes = open.filter((e) => !e.arm || Math.abs(Math.abs(e.at[0]) - W / 2) < 0.001);
  // A blueprint takes only the room that its parts need, in steps of 2 m. One with an upper floor has whole foundations.
  if (!lanes.length || W % (buildings.some((b) => b.type.startsWith("Foundation_")) ? 8 : 2) > 0.001) say("NO WHOLE LANE", W);
  for (const { at, arm } of lanes)
    if (!arm && !lanes.some((o) => Math.abs(Math.abs(o.at[0] - at[0]) - W) < 0.001 && [1, 2].every((k) => Math.abs(o.at[k] - at[k]) < 0.001)))
      say("A LANE DOES NOT MEET THE NEXT COPY", at.map((v) => +v.toFixed(2)).join());
  // A lift hangs right on its splitter or merger, so that a player can change it easily. In the Belt and Pipe Refinery it is right on the machine, and
  // there is no room for both.
  if (!title.startsWith("Belt and Pipe Refinery"))
    for (const lift of buildings.filter((b) => b.top))
      for (const { to } of lift.ends ?? []) {
        const joint = to && buildings.find((b) => b.id === to[0] && b.type.startsWith("ConveyorAttachment")),
          far = joint && Math.hypot(...[0, 2].map((i) => joint.position[i] - lift.position[i]));
        if (joint && Math.abs(far - 1) > 0.01) say("A LIFT IS NOT RIGHT ON ITS SPLITTER", lift.id, far);
      }
  if (buildings.some((b) => b.type.startsWith("Foundation") && b.position[1] < 6)) say("A FOUNDATION ON THE GROUND");
  const low = Math.min(...buildings.filter((b) => b.type !== "PowerLine").map((b) => b.position[1]));
  if (Math.abs(low) > 0.001) say("NOT ON THE FLOOR", low);
}
// The same for the lanes that each item uses.
for (const it of factoryItems())
  for (const [key, { at, next }] of Object.entries(fileOf(it).lanes))
    if (!next || Math.abs(Math.abs(next[0] - at[0]) - m0.wide(it.c)) > 0.001 || [1, 2].some((k) => Math.abs(next[k] - at[k]) > 0.001))
      GAME_PROBLEMS.push(["A LANE DOES NOT MEET THE NEXT COPY", it.id, key, at.join(), next?.join()]);
const GUIDE = import.meta.dirname + "/../src/guide/";
const X = Object.assign({}, m0, m1, m2, m3, m4, m5, m6, m7, m8, m9, m10, m11, m12, m13, m14, m15, m16, m17, m18, m19, m20, m21, m22);
X.N = X.ITEMS.length;
X.ITEMS.push(...X.UP, ...X.ALTS);
const COUNT = X.N;
// Check each size of a blueprint too. The full size is already in the list.
X.ITEMS.push(...X.ITEMS.filter((i) => X.SIZES[i.c]).flatMap((i) => Array.from({ length: X.slots(i) }, (_, n) => ({ ...X.sized(i, n + 1), id: i.id + " x" + (n + 1) }))));
const { BLUEPRINTS, ITEMS, RC, flow, DESIGNS, MW, HIGH } = X;
let bad = 0;
const quiet = !process.argv.includes("-v"),
  say = (...a) => {
    console.error(...a);
    bad++;
  };
// Each item only has the parts that it uses, and no belt or pipe of those leads nowhere. Each lane that it uses gets to a machine or comes from one.
for (const it of ITEMS) {
  const { b, l, m } = X.partsOf(it),
    W = X.wide(it.c),
    ls = X.lanesOf(it);
  const boxed = (k, x, z) => Math.max(Math.abs(x - k.x) - k.w / 2, Math.abs(z - k.z) - k.l / 2) < 1.01;
  b.forEach(([[d, ...q]], i) => {
    const pipe = q.at(-1) === "pipe",
      p = q.filter(Array.isArray);
    for (const [x, z] of [p[0], p.at(-1)]) {
      const free =
        x !== 0 &&
        x !== W &&
        !m.some((k) => k.k !== "p" && k.d === d && boxed(k, x, z)) &&
        !l.some(([[lx, lz, f = 0, t = 1, w]]) => (w === "pipe") === pipe && [f, t].includes(d) && Math.abs(lx - x) + Math.abs(lz - z) < 1.01) &&
        !b.some(
          ([[e, ...o]], j) =>
            i !== j &&
            e === d &&
            (o.at(-1) === "pipe") === pipe &&
            o
              .filter(Array.isArray)
              .some(
                (r, n, a) =>
                  n &&
                  Math.min(r[0], a[n - 1][0]) - 1.01 < x &&
                  x < Math.max(r[0], a[n - 1][0]) + 1.01 &&
                  Math.min(r[1], a[n - 1][1]) - 1.01 < z &&
                  z < Math.max(r[1], a[n - 1][1]) + 1.01,
              ),
        );
      if (free) say("LEADS NOWHERE", it.id, it.c, d, x, z);
    }
  });
  const S = X.deepOf(it.c),
    at = { 1: [0, 1.5], 2: [0, S - 6], 3: [0, S - 2], 4: [2, X.laneZ(it.c, 4)], 5: [2, S - 2], 6: [1, S - 2] };
  for (const [n, [d, z]] of Object.entries(at)) {
    const has =
      b.some(([[e, ...q]]) => e === d && q.filter(Array.isArray).some((p) => (p[0] === 0 || p[0] === W) && Math.abs(p[1] - z) < 0.6)) ||
      m.some((k) => /^[sm]$/.test(k.k) && k.d === d && k.z === z && (k.x - 2 === 0 || k.x + 2 === W));
    if (has !== ls.some((q) => q.n === +n)) say("LANE OF THE MODEL", it.id, n, has);
  }
}
// Rows and floors: each lane starts or ends where the model has its belt or pipe, and no line in front of the rows carries more than it can.
for (const it of ITEMS) {
  const { n } = X.longest(it),
    { b, m } = X.partsOf(it),
    ends = b.flatMap(([[d, ...q]]) => ((p) => [p[0], p.at(-1)].map(([x, z]) => [x, X.HIGH[d], z]))(q.filter(Array.isArray)));
  X.lanesOf(it).forEach((q) => {
    const { at, pipe } = X.openingOf(it, q),
      // A lane can also start at a splitter, or end at a merger.
      joint = !pipe && m.some((o) => /^[sm]$/.test(o.k) && Math.abs(o.x - at[0]) === 2 && o.z === at[2] && Math.abs(X.HIGH[o.d] + 1.1 - at[1]) < 1e-6);
    if (!joint && !ends.some(([x, y, z]) => x === at[0] && z === at[2] && Math.abs(y + (pipe ? 1 : 1.1) - at[1]) < 1e-6)) say("OPENING WITHOUT A BELT", it.id, q.n, at);
  });
  for (const [c, rows, floors] of [
    [1, 2, 1],
    [1, 1, 2],
    [Math.min(n, 10), 5, 2],
  ]) {
    const stack = X.stackOf(it, { n: c, rows, floors });
    if (stack.columns !== c || stack.rows !== rows || stack.floors !== floors) say("STACK SHAPE", it.id, c, rows, floors);
    if (stack.floorHeight % 16) say("STACK FLOOR", it.id, stack.floorHeight);
    X.lanesOf(it).forEach((q) => {
      const port = stack.piece.ports.find((p) => p.id === "L" + q.n),
        gates = stack.gates(port),
        most = (port.pipe ? PIPES : BELTS).at(-1);
      if (gates.reduce((sum, g) => sum + g.copies, 0) !== c * rows * floors) say("STACK COPIES", it.id, q.n);
      if (gates.length > 1 && q.v * c * rows * floors <= most) say("STACK SPLITS TOO EARLY", it.id, q.n);
      if (gates.some((g) => q.v * g.copies > most + 1e-6)) say("STACK LINE TOO SLOW", it.id, q.n);
      // The card shows what the lines in the model carry: each line starts with all that it serves, and each flow of a line in the model is on the card.
      const shown = X.frontOf(it, stack, q),
        flows = shown.flat(),
        has = (v) => flows.some((f) => Math.abs(f - v) < 1e-3);
      if (gates.some((g) => !has(q.v * g.copies))) say("FRONT WITHOUT A START", it.id, q.n, flows);
      if (X.gatesOf(it, stack, q).at.some((g) => Math.abs((shown[g.floor]?.[g.row] ?? 0) - q.v * g.copies) > 1e-3)) say("ARROW IN THE WRONG PLACE", it.id, q.n);
      stack.feeds.forEach((f) => f.port === port && f.parts.some((p) => !has(p.share * q.v * c * rows * floors)) && say("FRONT WITHOUT A BELT", it.id, q.n, flows));
      // A line of k rows carries k, k - 1, and so on down to 1.
      if (!port.through) {
        const want = gates.flatMap((g) => Array.from({ length: Math.round(g.copies / c) }, (_, i) => q.v * c * (i + 1)));
        if (want.sort((a, b) => a - b).some((v, i) => Math.abs(v - flows.sort((a, b) => a - b)[i]) > 1e-3)) say("FRONT", it.id, q.n, flows, want);
      }
    });
  }
}
// No belt, lift, splitter or pipe of a factory blueprint stands in another one, and no line in front of the rows and floors does.
for (const it of factoryItems()) {
  const middle = X.middleOf(it),
    own = linesIn(fileOf(it).blueprint.buildings);
  for (const [n, rows, floors] of [
    [1, 1, 1],
    [1, 2, 1],
    [1, 1, 3],
    [2, 3, 2],
  ]) {
    const stack = X.stackOf(it, { n, rows, floors }, portsOf(it)),
      copies = Array.from({ length: n * rows * floors }, (_, i) => stack.spot(i)),
      place = (path, spot) => path.map((p) => stack.toWorld(p.map((v, k) => v + middle[k]), spot)), // prettier-ignore
      all = (paths) => copies.flatMap((spot) => paths.map((path) => place(path, spot))),
      feeds = (pipe) => stack.feeds.filter((f) => f.port.pipe === pipe),
      paths = (pipe) => feeds(pipe).flatMap((f) => f.parts.map((p) => p.path));
    clashes({
      belts: [...all(own.belts), ...paths(false)],
      pipes: [...all(own.pipes), ...paths(true)],
      junctions: all(own.junctions.map((p) => [p])).flat(),
      splitters: [...all(own.splitters.map((p) => [p])).flat(), ...feeds(false).flatMap((f) => f.joints)],
    }).forEach((c) => say("ONE IN ANOTHER", it.id, it.c, [n, rows, floors].join("x"), c.what, c.at.map((v) => +v.toFixed(1)).join()));
  }
}

// A row of copies of each factory blueprint, up to the longest one: every belt and pipe is fast enough, and the longest row is really the longest.
for (const it of ITEMS) {
  const { n, all, lane } = X.longest(it),
    limit = (q) => (X.isFluid(q.item) ? PIPES : BELTS).at(-1),
    lanes = X.lanesOf(it);
  if (!(n >= 1) || lanes.some((q) => q.v * all > limit(q) + 1e-6) || lane.v * (all + 1) <= limit(lane)) say("LONGEST ROW", it.id, n, all);
  const row = X.rowOf(it, n);
  lanes.forEach((q) => {
    const k = q.key,
      way = q.way === "In";
    row.forEach((c, i) => {
      // What a copy takes or adds is the difference between its lane and the belt that goes on.
      if (Math.abs(c.lanes[k] - c.joins[k] - q.v) > 1e-6) say("ROW FLOW", it.id, k, i);
      const next = row[i + 1];
      if (next && (next.x - c.x !== X.wide(it.c) || Math.abs(way ? c.joins[k] - next.lanes[k] : c.lanes[k] - next.joins[k]) > 1e-6)) say("ROW JOIN", it.id, k, i);
    });
    if (Math.abs((way ? row[0] : row.at(-1)).lanes[k] - q.v * n) > 1e-6) say("ROW TOTAL", it.id, k);
  });
}
const hit = (a, b) => {
  const o = (p, q) => Math.min(a[q], b[q]) - Math.max(a[p], b[p]) > 1e-6;
  return o(1, 2) && o(3, 4) && o(5, 6);
};
// In a compact layout, the belts go from connector to connector, inside the boxes of the machines and the splitters. A splitter or a merger is up
// to 2 m inside the box of its machine, at the opening. Players build it like this: in 30 blueprints from the game, the middle of a splitter is 6 m
// from the middle of a constructor or a smelter, and 10 m from that of an assembler. A lift stays outside, because the game puts it 3 m from the opening.
const tucked = (a, b) => {
  const kind = (q) => (/^(belt|lift)/.test(q[0]) ? "way" : /^[sm]\d/.test(q[0]) ? "joint" : /^[a-z]\d+$/.test(q[0]) ? "machine" : ""),
    pair = [kind(a), kind(b)].sort().join(),
    lift = [a, b].some((q) => q[0].startsWith("lift")),
    deep = { "joint,machine": 2, "machine,way": lift ? 0 : 3, "joint,way": 1 }[pair] ?? 0;
  return Math.min(Math.min(a[6], b[6]) - Math.max(a[5], b[5]), isEnd(a, b) ? Math.min(a[4], b[4]) - Math.max(a[3], b[3]) : Infinity) <= deep + 1e-6;
};
/** If the two are a splitter or a merger and a lift that hangs right on it, 1 m from its middle. */
const hangs = (a, b) => {
  const isJoint = (q) => /^(m )?([sm]\d|split)/.test(q[0]),
    [joint, lift] = isJoint(a) ? [a, b] : [b, a],
    far = [3, 5].map((i) => Math.abs(joint[i] + joint[i + 1] - lift[i] - lift[i + 1]) / 2);
  return isJoint(joint) && /^(m )?lift/.test(lift[0]) && Math.min(...far) < 1e-6 && Math.abs(Math.max(...far) - 1) < 1e-6;
};
/** If the two are a belt and a splitter or a merger. In the game, a belt ends 1 m from the middle of those. */
const isEnd = (a, b) => [a, b].some((q) => q[0].startsWith("belt")) && [a, b].some((q) => /^[sm]\d/.test(q[0]));
function boxes(c) {
  const B = [];
  c.m.forEach((m, i) => B.push([m.id || m.k + i, HIGH[m.d], HIGH[m.d] + m.h, m.x - m.w / 2, m.x + m.w / 2, m.z - m.l / 2, m.z + m.l / 2]));
  c.l.forEach(([x, z, f = 0, t = 1, p], i) => B.push([p === "pipe" ? "pipe" : "lift" + i, Math.min(HIGH[f], HIGH[t]), Math.max(HIGH[f], HIGH[t]) + 2, x - 1, x + 1, z - 1, z + 1]));
  c.b.forEach(([d, ...q], i) => {
    const p = q.filter(Array.isArray),
      pipe = q.at(-1) === "pipe";
    for (let j = 1; j < p.length; j++) {
      const a = p[j - 1],
        e = p[j],
        hx = a[0] === e[0] ? 1 : 0,
        hz = a[1] === e[1] ? 1 : 0;
      if (!hx && !hz) say("DIAG", i);
      const L = Math.abs(a[0] - e[0]) + Math.abs(a[1] - e[1]),
        turns = (j > 1) + (j < p.length - 1);
      if (L <= 0 || (!pipe && turns && L < 2 * turns - 0.01 && !(j < p.length - 1 && L >= 2))) say("TIGHT", i, j, L);
      B.push([pipe ? "pipe" : "belt" + i, HIGH[d], HIGH[d] + 1.5, Math.min(a[0], e[0]) - hx, Math.max(a[0], e[0]) + hx, Math.min(a[1], e[1]) - hz, Math.max(a[1], e[1]) + hz]);
    }
  });
  return B;
}
for (const [id, c] of Object.entries(BLUEPRINTS)) {
  const S = X.deepOf(id),
    WD = X.wide(id),
    B = boxes(c),
    [z0, z1] = c.deck ?? [S, S],
    slab = ["slab", 11, 12, 0, WD, z0, z1];
  B.forEach((a, i) => {
    if (a[3] < -1e-6 || a[4] > WD + 1e-6 || a[5] < -1e-6 || a[6] > S + 1e-6 || a[2] > (c.size || 32)) say("OUT", id, a);
    // A straight belt can go through the air from the top of a lift to the deck.
    const air = a[0].startsWith("belt") && c.l.some(([x, z]) => x === (a[3] + a[4]) / 2 && z + 1 === a[5]) && a[6] > z0;
    if (a[1] === 12 && a[5] < z0 - 1e-6 && a[0] !== "pipe" && !air) say("NOFLOOR", id, a);
    for (const b of [...B.slice(i + 1), slab])
      if (a[0] !== b[0] && !(b[0] === "slab" && a[0].startsWith("lift")) && hit(a, b) && !hangs(a, b) && !((c.carry || isEnd(a, b)) && tucked(a, b))) say("HIT", id, a, b);
  });
  // A Mk.1 power pole has 4 connections. Each machine uses one, each link between two poles uses two, and the blueprint needs one in and one out.
  const poles = c.m.filter((m) => m.k === "p").length,
    busy = c.m.filter((m) => MW[m.k]).length;
  if (poles * 4 - (poles - 1) * 2 < busy + 2) say("TOO FEW POLES", id, poles, "poles for", busy, "machines");
  const q = X.CARRY[id];
  if (c.b.length !== q.b.length || c.l.length !== q.l.length) say("CARRY LENGTH", id, c.b.length, q.b.length, c.l.length, q.l.length);
  // Fluids stay on the floor. A pipe can only go up to level 7, to get over a different pipe. Two pipes on one level must not cross.
  // In a blueprint with a pipe, no belt is on the floor: a belt comes from above, and each lift is right on its machine.
  {
    if (c.b.some((b) => b.at(-1) === "pipe")) {
      if (c.b.some((b) => b[0] === 0 && b.at(-1) !== "pipe") || c.m.some((m) => /^[sm]$/.test(m.k) && m.d === 0)) say("BELT ON THE FLOOR WITH A PIPE", id);
      const on = (x, z) => c.m.some((m) => MW[m.k] && m.d === 0 && Math.abs(Math.max(Math.abs(x - m.x) - m.w / 2, Math.abs(z - m.z) - m.l / 2) - 1) < 1e-6);
      c.l.forEach(([x, z, f = 0, t = 1, p]) => p !== "pipe" && (f === 0 || t === 0) && !on(x, z) && say("LIFT NOT ON A MACHINE", id, x, z));
      const under = c.b.some((b) => b[0] === 7) && !c.b.some((b) => b[0] === 0 && b.at(-1) === "pipe" && b[1][1] === S - 6);
      if (under) say("PIPE UP FOR NOTHING", id);
    }
    const G = [];
    c.b.forEach(([d, ...q], i) => {
      if (q.at(-1) !== "pipe") return;
      if (d !== 0 && d !== 7) say("PIPE TOO HIGH", id, i);
      const p = q.slice(0, -1);
      for (let k = 1; k < p.length; k++) G.push([d, p[k - 1], p[k]]);
    });
    c.l.forEach((l) => {
      if (l[4] === "pipe" && [1, 2].some((d) => l[2] === d || l[3] === d)) say("PIPE TOO HIGH", id, l);
    });
    const inside = (v, a, b) => v > Math.min(a, b) + 0.1 && v < Math.max(a, b) - 0.1;
    for (const [d, a, b] of G)
      for (const [e, p, q] of G) if (d === e && a[1] === b[1] && p[0] === q[0] && inside(p[0], a[0], b[0]) && inside(a[1], p[1], q[1])) say("PIPES CROSS", id, a, b, p, q);
  }
  c.b.forEach((b, i) => {
    const pipe = b.at(-1) === "pipe",
      z = b[1][1];
    if (pipe !== (q.b[i] === "pipe")) say("PIPE", id, i);
    if (/^(L\d|O)$/.test(q.b[i])) {
      const w = { L1: [0, 2], L3: [0, S - 2], L4: [2, X.laneZ(id, 4)], L5: [2, S - 2], O: c.lanes?.made === 3 ? [0, S - 2] : [1, S - 2] }[q.b[i]];
      if (b[0] !== w[0] || z !== w[1]) say("WRONG LANE", id, i, q.b[i]);
    } else if (!pipe && (b[1][0] === 0 || b.at(-1)[0] === WD)) say("LANE", id, i, q.b[i]);
  });
}
// The openings of the machines, in meters from the center, from the public modding project. The inputs are on one side and the outputs are on the opposite side.
const PORT = {
  c: { i: ["b0"], o: ["b0"] },
  e: { i: ["b0"], o: ["b0"] },
  f: { i: ["b-2", "b2"], o: ["b-2"] },
  a: { i: ["b-2", "b2"], o: ["b0"] },
  n: { i: ["b-6", "b-2", "b2", "b6"], o: ["b0"] },
  r: { i: ["b2", "p-2"], o: ["b2", "p-2"] },
  b: { i: ["b2", "b6", "p-6", "p-2"], o: ["b-2", "p-6"] },
};
const TURN = [
  ["front", "back", 1],
  ["left", "right", -1],
  ["back", "front", -1],
  ["right", "left", 1],
];
for (const [id, c] of Object.entries(BLUEPRINTS))
  for (const m of c.m) {
    // The files have the real connectors, and a compact layout has no other ends (GAME_PROBLEMS).
    if (!PORT[m.k] || c.carry) continue;
    const T = [],
      x0 = m.x - m.w / 2,
      x1 = m.x + m.w / 2,
      z0 = m.z - m.l / 2,
      z1 = m.z + m.l / 2,
      near = (a, b) => Math.abs(a - b) < 0.01;
    const touch = (x, z, p, r) => {
      for (const [s, on, o] of [
        ["front", near(z, z0 - r) && x > x0 && x < x1, x - m.x],
        ["back", near(z, z1 + r) && x > x0 && x < x1, x - m.x],
        ["left", near(x, x0 - r) && z > z0 && z < z1, z - m.z],
        ["right", near(x, x1 + r) && z > z0 && z < z1, z - m.z],
      ])
        if (on) T.push([s, p, o]);
    };
    c.b.forEach(([d, ...q]) => {
      if (d !== m.d) return;
      const p = q.at(-1) === "pipe",
        l = q.filter(Array.isArray);
      touch(...l[0], p ? "p" : "b", 0);
      touch(...l.at(-1), p ? "p" : "b", 0);
    });
    // A lift that joins a belt on this level does not feed the machine directly.
    const joined = (x, z) => c.b.some(([d, ...q]) => d === m.d && [q[0], q.filter(Array.isArray).at(-1)].some((e) => near(Math.abs(e[0] - x) + Math.abs(e[1] - z), 1)));
    c.l.forEach(([x, z, f = 0, t = 1, p]) => {
      if ((f === m.d || t === m.d) && !joined(x, z)) touch(x, z, p ? "p" : "b", 1);
    });
    const miss = TURN.map(([i, o, g]) => T.filter(([s, p, v]) => !(s === i ? PORT[m.k].i : s === o ? PORT[m.k].o : []).some((q) => q[0] === p && near(+q.slice(1) * g, v)))).sort(
      (a, b) => a.length - b.length,
    )[0];
    if (!T.length || miss.length) say("OPENING", id, m.id, miss.length ? miss : "nothing connects");
  }
const ids = new Set();
for (const it of ITEMS) {
  if (ids.has(it.id)) say("DUP", it.id);
  ids.add(it.id);
  const c = BLUEPRINTS[it.c],
    f = flow(it);
  if (!it.u || !it.ph) say("no unlock", it.id);
  // No machine is idle. Copper powder is different: it only comes in the sizes that a belt can feed.
  if (!X.SIZES[it.c]) c.m.forEach((m) => m.id && !it.s[m.id] && say("IDLE MACHINE", it.id, m.id));
  for (const [k, [r, o]] of Object.entries(it.s)) {
    if (!c.m.some((m) => m.id === k)) say("noslot", it.id, k);
    if (!RC[r]) say("norecipe", r);
    if (o > RC[r][1] + 1e-9) say("over", it.id, k);
  }
  if (Math.abs(f.out - it.o) > 1e-4) say("out", it.id, f.out, it.o);
  const L = X.lanesOf(it),
    n = L.map((q) => q.n);
  for (const q of L)
    if (X.isFluid(q.item)) {
      const S = X.deepOf(it.c),
        z = { 1: 2, 2: S - 6, 3: S - 2 }[q.n];
      if (!c.b.some((b) => b.at(-1) === "pipe" && b[0] === 0 && (q.way === "In" ? b[1][0] === 0 : b[2][0] === S) && Math.abs(b[1][1] - z) <= 1))
        say("NO PIPE ON LANE", it.id, q.n, q.item);
    }
  if (n.includes(undefined) || new Set(n).size !== n.length) say("LANES", it.id, JSON.stringify(L));
  const top = Math.max(...L.filter((q) => !X.isFluid(q.item)).map((q) => q.v), 0),
    K = X.CARRY[it.c],
    ins = Math.max(...[...K.b, ...K.l].map((q) => X.carried(q, it, {})));
  if (top > BELTS.at(-1)) say("TOO FAST", it.id, top);
  if (!quiet) console.log(it.id.padEnd(28), L.map((q) => `${q.n}:${q.item} ${+q.v.toFixed(2)} ${q.way}`).join(" | "), " inside Mk" + markFor(ins));
}
// The designs, and the same designs with extra machines for the storage.
// With Power Shards too: each machine then has 3 at most, and no lane needs more than the fastest belt or pipe.
for (const [id, steps, shards] of Object.keys(DESIGNS).flatMap((k) =>
  (X.PLAN[k].even ? [0] : [0, 1, 2, 3, X.EXTRA]).flatMap((e) => [0, 1, 2, 3].map((n) => [k, X.stepsOf(k, e, n), n])),
))
  for (const s of steps) {
    const it = ITEMS.find((i) => i.id === id),
      N = X.needs(id, s),
      W = [],
      B = [];
    let mw = 0;
    const cap = {};
    s.stamps.forEach((u, n) => {
      const [x, z, i] = u,
        sub = X.stamped(u),
        c = BLUEPRINTS[sub.c];
      cap[i] = (cap[i] || 0) + flow(sub).out;
      for (const k of Object.keys(sub.s)) mw += MW[c.m.find((m) => m.id === k).k];
      W.push([x, x + X.wide(sub.c), z, z + X.deepOf(sub.c)]);
      boxes(c).forEach((b) => B.push([i + n + ":" + b[0], b[1], b[2], b[3] + x, b[4] + x, b[5] + z, b[6] + z]));
    });
    W.forEach((a, i) =>
      W.slice(i + 1).forEach((b) => {
        if (a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3]) say("BLUEPRINTS", id, s.n);
      }),
    );
    for (const r of X.rowsOf(id, s)) {
      // Without Power Shards, the card of a design says so if a lane needs two pipes.
      for (const l of r.list) if (!markFor(l.v, X.isFluid(l.item)) && (shards || !X.isFluid(l.item))) say("A LANE IS TOO SLOW", id, s.n, l.item, l.v);
      for (const sub of r.sub) for (const u of Object.values(sub.s)) if (X.clock(u) * r.speed > X.speedWith(shards) + 1e-6) say("TOO FEW POWER SHARDS", id, s.n, r.t.id);
    }
    for (const k in N) if (N[k] > (cap[k] || 0) + 1e-6) say("SHORT", id, s.n, k, N[k], cap[k]);
    const x = [];
    if (s.more)
      boxes({
        m: s.more.s.map(([d, x, z], i) => ({ id: "s" + i, k: "s", d, x, z, w: 4, l: 4, h: 2 })),
        b: s.more.b,
        l: s.more.l.map((l) => (l[4] === "pipe" ? l : l.slice(0, 4))),
      }).forEach((b) => x.push(["m " + b[0], ...b.slice(1)]));
    // A pipe by hand can use the room for the pipe between two copies, on the same line.
    const onLine = (a, b) => a[0] === "m pipe" && /:pipe$/.test(b[0]) && [1, 2, 5, 6].every((k) => a[k] === b[k]);
    x.forEach((a, i) =>
      [...x.slice(i + 1), ...B].forEach((b) => {
        if (a[0] !== b[0] && !onLine(a, b) && hit(a, b) && !hangs(a, b)) say("AISLE", id, s.n, a, b);
      }),
    );
    // A pipe that ends in a blueprint must meet the end of one of its lanes there.
    const pipes = (s.more?.b ?? []).filter((q) => q.at(-1) === "pipe").map(([, ...q]) => q.slice(0, -1));
    for (const [px, pz] of pipes.flatMap((p) => [p[0], p.at(-1)]))
      for (const u of s.stamps) {
        const sub = X.stamped(u),
          [mx, , mz] = m4.middleOf(sub),
          [dx, dz] = [px - u[0], pz - u[1]];
        if (dx < 0 || dx > X.wide(sub.c) || dz < 0 || dz > X.deepOf(sub.c)) continue;
        const ends = Object.values(fileOf(sub).lanes).flatMap((l) => (l.port.pipe ? [l.at, l.next] : []));
        if (!ends.some((e) => e && Math.hypot(e[0] + mx - dx, e[2] + mz - dz) < 0.1)) say("A PIPE ENDS AT NOTHING", id, s.n, u[2], px, pz);
      }
    // With extra machines, each row runs at 100% and sends more than the next rows use. No belt is too fast.
    if (s.store) {
      if (X.rowsOf(id, s).some((r) => r.speed < 1 - 1e-9)) say("A ROW IS NOT AT 100%", id, s.n, s.extra);
      if (s.store.some(([, w]) => w < 1e-6) || Math.abs(s.trunk.v - s.store.reduce((a, q) => a + q[1], 0)) > 1e-6) say("NO OVERFLOW", id, s.n, s.store);
      for (const q of s.more.b) if (q.at(-1) !== "pipe" && !(q.at(-1) > 0 && q.at(-1) <= 1200)) say("OVERFLOW BELT", id, s.n, q);
    }
    if (!quiet)
      console.log(
        "LINE",
        id,
        s.n,
        mw + "MW",
        X.rowsOf(id, s)
          .map((r) => r.t.id + " " + r.list.map((q) => q.n + ":" + +q.v.toFixed(2)).join(" "))
          .join(" | "),
      );
  }
for (const id in DESIGNS) for (const n of [1, 2, 3]) if (!X.stepsOf(id, 0, n).length) say("A DESIGN HAS NO STEPS WITH POWER SHARDS", id, n);
// Each blueprint with Power Shards makes that much more, or as much as its lanes and its belts inside can carry.
for (const it of ITEMS)
  for (const n of [1, 2, 3]) {
    const f = X.faster(it, n),
      k = f.boost,
      K = X.CARRY[f.c],
      room = (v, pipe) => v <= (pipe ? PIPES : BELTS).at(-1) + 1e-6,
      full = (m) => {
        const g = X.atRate(it, m);
        return !X.lanesOf(g).every((q) => room(q.v, X.isFluid(q.item))) || ![...K.b, ...K.l].every((q) => room(X.carried(q, g, X.laneMap(X.lanesOf(g))), false));
      };
    if (!(k > 1 && k <= 1 + n / 2) || Math.abs(flow(f).out - flow(it).out * k) > 1e-3) say("POWER SHARDS", it.id, n, k);
    if (full(k) || (k < 1 + n / 2 && !full(k * 1.001))) say("POWER SHARDS AND BELTS", it.id, n, k);
    if (X.longest(f).n < 1) say("NOT EVEN ONE FITS", it.id, n);
    for (const u of Object.values(f.s)) if (X.clock(u) > 2.5 + 1e-9) say("OVER 250%", it.id, n);
  }
// Each hypertube piece must fit in the 32 m designer. The long tubes and wires are drawn by hand, thus they do not count.
for (const k in X.STOPS) {
  const b = X.STOPS[k],
    m = [[], [], []],
    add = (...ps) => ps.forEach((p) => p.forEach((v, i) => m[i].push(v)));
  for (const [t, ...a] of b.p) {
    if (t === "use") {
      if (!Array.isArray(a[0]) && !X.STOPS[a[0]] && !X.GENERAL[a[0]]) say("NO SUCH PIECE", k, a[0]);
    } else if (t === "b") add(a.slice(0, 3), a.slice(3, 6));
    else if (t === "beam") add(a[0], a[1]);
    else if (t === "quad") add(...a.slice(0, 4));
    else if (t === "pole") add(a.slice(0, 3), [a[0], a[1] + a[3], a[2]]);
    else if (t === "lamp") add(a.slice(0, 3), [a[0], a[1] + 10.4, a[2]]);
  }
  if (b.ex) {
    for (const [, n] of b.uses) if (![X.STOPS, X.GENERAL].some((all) => Object.values(all).some((p) => p.n === n))) say("NO SUCH PIECE", k, n);
  } else
    m.forEach((v) => {
      if (Math.max(...v) - Math.min(...v) > 32) say("PIECE LARGER THAN 32 m", k);
    });
}
// Power: the parts of a blueprint must not overlap, must stay inside it, and must match the numbers on the card.
// A coal generator is a body and a chimney. A fuel generator is four crossed bars and a chimney, and here two of the bars are cut into short steps.
// Two blueprints must not have the same name, and each blueprint that a power design lists must exist and must make the item.
{
  const N = Object.values(X.BLUEPRINTS).map((c) => c.name);
  if (new Set(N).size !== N.length) say("SAME NAME TWICE", N);
  for (const k in X.POWER)
    for (const [, u] of X.POWER[k].uses || []) {
      if (!ITEMS.some((i) => X.blueprintName(i) === u) && !Object.values(X.POWER).some((p) => !p.ex && p.n === u)) say("NO SUCH BLUEPRINT", k, u);
    }
}
const P = X.POWER,
  all = (k) => JSON.stringify(P[k].facts),
  solid = (ps, ox = 0, oz = 0, q = 0, B = []) => {
    for (const [t, ...a] of ps) {
      const add = (n, y0, y1, x0, x1, z0, z1) => {
        const s = q === 2 ? -1 : 1,
          X0 = ox + s * x0,
          X1 = ox + s * x1,
          Z0 = oz + s * z0,
          Z1 = oz + s * z1;
        B.push([n + " " + B.length, y0, y1, Math.min(X0, X1), Math.max(X0, X1), Math.min(Z0, Z1), Math.max(Z0, Z1)]);
      };
      if (t === "use") solid(Array.isArray(a[0]) ? a[0] : P[a[0]].p, a[1], a[3], a[4], B);
      else if (t === "coal") {
        const [x, y, z] = a;
        add("coal", y, y + 9, x - 5, x + 5, z - 12.5, z + 13.5);
        add("coal", y + 9, y + 32, x + 1.5, x + 4.1, z - 10, z - 7.5);
      } else if (t === "fuel") {
        const [x, y, z] = a;
        add("fuel", y, y + 11, x - 10, x + 10, z - 2, z + 2);
        add("fuel", y, y + 7, x - 2, x + 2, z - 10, z + 10);
        add("fuel", y + 8, y + 26.6, x - 1.2, x + 1.2, z - 1.2, z + 1.2);
        for (const w of [1, -1]) for (let d = -6.8; d <= 6.8; d += 1.7) add("fuel", y, y + 5.5, x + d - 1, x + d + 1, z + w * d - 1, z + w * d + 1);
      } else if (t === "blueprint") add("blueprint", 1, 31, a[1], a[1] + X.wide(X.itemOf(a[0]).c), a[2], a[2] + X.deepOf(X.itemOf(a[0]).c));
      else if (t === "split4") add("split", a[1], a[1] + 2, a[0] - 2, a[0] + 2, a[2] - 2, a[2] + 2);
      else if (t === "pole") add("pole", a[1], a[1] + a[3], a[0] - 0.5, a[0] + 0.5, a[2] - 0.5, a[2] + 0.5);
    }
    return B;
  };
// Each line of a power blueprint that comes to one of its sides goes out at the same place on the other side, so that copies side by side join.
for (const k of Object.keys(P).filter((k) => !P[k].ex)) {
  const [w] = P[k].size.match(/\d+/g).map(Number),
    ends = P[k].p.flatMap(([t, y, q]) => (t === "belt" || t === "pipe" ? [q[0], q.at(-1)].map(([x, z], i) => ({ x, at: [t, y, z].join(), in: t === "pipe" ? 0 : i })) : [])),
    [low, high] = [0, w].map((x) => ends.filter((e) => e.x === x));
  if (!low.length || low.length !== high.length || low.some((e) => !high.some((f) => f.at === e.at && (e.at.startsWith("pipe") || f.in !== e.in))))
    say("POWER COPIES DO NOT JOIN", k);
}
// The end of an angled beam goes into the part that it meets (the owner, 2026-12-29). It can only be open on the ground, at the edge of a piece, where the next piece goes on, or if
// the beam is level, as at the top of a mast.
for (const { area, blueprint } of generalBlueprints()) {
  for (const { b, at } of openEnds(blueprint.buildings)) {
    const [x, y, z] = at,
      edge = [x, z].some((v, i) => Math.min(v - area[0][i], area[1][i] - v) < 0.6),
      level = Math.abs(b.rotation[0]) + Math.abs(b.rotation[2]) < 0.001;
    if (!edge && !level && y > 0.5) say("THE END OF A BEAM IS OPEN", blueprint.name, b.type, at);
  }
  // The game puts a blueprint on the grid by the box around all its parts, thus no wall outlet sticks out by more than a few cm. The owner could not place the Mine Frame with one (2026-12-30).
  for (const b of blueprint.buildings.filter((q) => q.type.startsWith("PowerPoleWall"))) {
    const [x, , z] = placed(b, [0.8, 0, 0]);
    // The box has even meters, thus a blueprint with an odd size has 1 m left at its far end.
    if ([x, z].some((v, i) => v < area[0][i] - 0.05 || v > area[0][i] + 0.05 + 2 * Math.ceil((area[1][i] - area[0][i]) / 2)))
      say("AN OUTLET STICKS OUT", blueprint.name, b.position);
  }
  // The line of a lamp goes to the outlet that looks to the lamp, and not through the beam to the one behind it (the owner, 2026-12-30).
  for (const w of blueprint.buildings.filter((q) => q.wire)) {
    const [lamp, outlet] = ["StreetLight", "PowerPoleWall"].map((t) => blueprint.buildings.find((q) => q.type === t && w.wire.includes(q.id)));
    if (!lamp || !outlet) continue;
    const [plug, middle] = [0.8, 0].map((d) => placed(outlet, [d, 0, 0]));
    if (plug.reduce((n, v, i) => n + (v - middle[i]) * (lamp.position[i] - middle[i]), 0) <= 0) say("A LAMP IS ON THE WRONG OUTLET", blueprint.name, outlet.position);
  }
  // The Mine Frame stands on the edges of 2 x 3 foundations, with its middle posts in the middle (the owner, 2026-12-30).
  if (blueprint.name === "Mine Frame") {
    const posts = [...new Set(blueprint.buildings.filter((b) => b.type.startsWith("Beam") && b.position[1] < 0.1).map((b) => (b.position[2] - area[0][1]).toFixed(1)))].sort(
      (a, b) => a - b,
    );
    if (posts.join() !== "0.5,12.0,23.5") say("THE MINE FRAME DOES NOT FIT 2 x 3 FOUNDATIONS", posts);
  }
  // A person never sees the end of a beam (the owner, 2026-12-30). The older pieces are not all changed yet, thus this has the names of those that are.
  if (/^(Utility Line Stop |Mine Frame$)/.test(blueprint.name)) for (const { b, at } of shownEnds(blueprint.buildings)) say("THE END OF A BEAM SHOWS", blueprint.name, b.type, at);
  for (const b of twisted(blueprint.buildings)) say("A BEAM IS TWISTED", blueprint.name, b.type, b.position);
  // A hypertube entrance never lies on the floor (the owner, 2026-12-30). A support of its own height is right below its opening.
  for (const b of blueprint.buildings.filter((q) => q.type === "PipeHyperStart")) {
    const mouth = placed(b, [-1.91, 1, 0]);
    if (!blueprint.buildings.some((q) => q.type === "PipeHyperSupport" && Math.hypot(...placed(q, [0, q.length, 0]).map((v, i) => v - mouth[i])) < 0.02))
      say("A HYPERTUBE ENTRANCE HAS NO SUPPORT", blueprint.name, b.position);
  }
}
// The Utility Line Stop stands level with the Entry and the Exit of a utility line, and its tube goes straight on from theirs. Then it goes down to the entrance.
{
  const tubes = (name) => {
      const { buildings } = generalBlueprints().find(({ blueprint }) => blueprint.name === name).blueprint;
      return buildings.filter((b) => b.type === "PipeHyper").flatMap((b) => b.spline.map(({ at }) => placed(b, at)));
    },
    line = ["Utility Bridge Exit x3", "Utility Bridge Entry x3"].flatMap(tubes);
  for (const side of ["Right", "Left"])
    for (const [i, [, y, z]] of tubes(`Utility Line Stop ${side}`)
      .sort((a, b) => a[0] - b[0])
      .entries())
      if (line.some((p) => (!i && Math.abs(p[1] - y) > 0.01) || Math.abs(((p[2] - z + 12) % 8) - 4) > 0.01)) say("A UTILITY LINE STOP IS NOT IN LINE WITH THE TUBE", side, y, z);
}
// The parts of a left version are those of the right one, on the other side. In the first Utility Line Stop Left, the shelter stood 8 m beside its floor (the owner saw it in the game,
// 2026-12-30). A belt or a beam can start at its other end there, so only the other parts count. A piece with mirror makes its left version itself.
{
  const files = Object.fromEntries(generalBlueprints().map((q) => [q.blueprint.name, q])),
    places = ({ blueprint }) => blueprint.buildings.filter((b) => /^(Foundation|Pillar|Hyper|PipeHyperS|PowerPole|Roof|Wall|Standalone|Railing)/.test(b.type));
  for (const name of Object.keys(files).filter((n) => n.endsWith(" Right"))) {
    const left = files[name.replace(/ Right$/, " Left")];
    if (!left || files[name].piece.mirror) continue;
    const [a, b] = [places(files[name]), places(left)],
      across = left.area[0][1] + left.area[1][1],
      off = a.filter(
        (q) => !b.some((r) => r.type === q.type && Math.hypot(r.position[0] - q.position[0], r.position[1] - q.position[1], across - r.position[2] - q.position[2]) < 0.1),
      );
    if (a.length !== b.length || off.length) say("THE LEFT FILE IS NOT A REFLECTION", name, off.map((q) => `${q.type} ${q.position}`).join(", "));
  }
}
// The power lines of a design, as [from, to]. None of them goes through a machine. A socket is up to IN meters inside the size of its machine.
const IN = 0.5;
const wiresIn = (ps, ox = 0, oz = 0, q = 0) =>
  ps.flatMap(([t, ...a]) =>
    t === "use"
      ? wiresIn(Array.isArray(a[0]) ? a[0] : P[a[0]].p, a[1], a[3], a[4])
      : t === "wire"
        ? [a.slice(0, 2).map(([x, y, z]) => (q === 2 ? [ox - x, y, oz - z] : [ox + x, y, oz + z]))]
        : [],
  );
// Each plant with each number of generators and of Power Shards.
const plants = Object.entries(P).flatMap(([k, b]) =>
  [0, 1, 2, 3].flatMap((shards) => {
    const q = b.withShards(shards);
    return q.opts ? q.opts[0][1].map((n) => [k, q.make(n), shards]) : [[k, q, shards]];
  }),
);
for (const [k, b, shards] of plants) {
  const B = solid(b.p),
    facts = JSON.stringify(b.facts),
    [kind, n] = b.gens,
    G = X.GEN[kind],
    fast = 1 + shards / 2,
    text = (v) => String(+v.toFixed(2)),
    mw = (n * G.mw * fast).toLocaleString("en");
  // The lines between the poles of fuel generators hang over the low arms, and nobody measured in the game if they touch them.
  for (const [from, to] of wiresIn(b.p).filter((w) => kind === "coal" || w[1][1] !== w[0][1])) {
    const curve = wireCurve({ from, to }),
      long = curve.v0.distanceTo(curve.v2);
    for (let i = 1; i < 60; i++) {
      const { x, y, z } = curve.getPoint(i / 60),
        end = Math.min(i, 60 - i) * (long / 60) < 1;
      const u = end ? undefined : B.find(([n, y0, y1, x0, x1, z0, z1]) => !n.startsWith("pole") && x > x0 + IN && x < x1 - IN && y > y0 && y < y1 && z > z0 + IN && z < z1 - IN);
      if (u) {
        say("POWER LINE IN A MACHINE", k, from, to, u);
        break;
      }
    }
  }
  B.forEach((u, i) =>
    B.slice(i + 1).forEach((v) => {
      if (u[0].split(" ")[0] === v[0].split(" ")[0] && u[0][0] === "f" && Math.hypot(u[3] + u[4] - v[3] - v[4], u[5] + u[6] - v[5] - v[6]) < 2 * 20) return;
      if (hit(u, v) && !(u[0].startsWith("coal") && v[0].startsWith("coal") && u[2] === v[1])) say("POWER HIT", k, n, shards, u, v);
    }),
  );
  if (!b.ex) {
    const [w, l, h] = b.size.match(/\d+/g).map(Number),
      floor = b.gens[0] === "coal" ? 1 : 0;
    B.forEach((u) => {
      if (u[3] < 0 || u[4] > w || u[5] < 0 || u[6] > l || u[2] - floor > h || h > 32 || w > 32) say("POWER OUT", k, u);
    });
  }
  // The cards round the power of a plant to 5 MW.
  if (!facts.includes(mw + " MW") && !facts.includes(X.mwText(n * G.mw * fast))) say("POWER MW", k, n, shards, mw);
  for (const f of [text(G.burn * n * fast) + (kind === "coal" ? "/min" : " m³/min"), ...(G.water ? [text(G.water * n * fast) + " m³/min"] : [])])
    if (!facts.includes(f)) say("POWER RATE", k, n, shards, f);
  if (!b.ex) continue;
  // The number of generators in the model is the one on the card. No machine is faster than its shards permit.
  const count = (l) => l.reduce((a, [t, q]) => a + (t === "use" ? (q === "gas" ? 1 : Array.isArray(q) ? count(q) : 0) : t === "coal" ? 1 : 0), 0);
  if (count(b.p) !== n) say("GENERATORS IN THE MODEL", k, n, count(b.p));
  for (const q of b.supplies) if (!(q.n > 0) || q.clock > fast + 1e-9) say("TOO FEW POWER SHARDS", k, n, shards, q);
  if (b.opts[0][2] !== n) say("THE CHOICE OF GENERATORS", k, n);
  // The belt of each lane of a factory blueprint joins another belt, or the same lane of the next copy.
  const lines = b.p.flatMap(([t, d, q]) => (t === "belt" ? [q[0], q.at(-1)].map(([x, z]) => [x, HIGH[d], z].join()) : [])),
    sides = b.p
      .filter(([t]) => t === "blueprint")
      .flatMap(([, id, x, z]) => {
        const it = ITEMS.find((i) => i.id === id);
        return X.lanesOf(it)
          .filter((q) => !X.isFluid(q.item))
          .flatMap((q) =>
            [0, X.wide(it.c)].map((w) => ({ at: [x + w, q.n > 3 ? (q.n === 6 ? HIGH[1] : HIGH[2]) : HIGH[0], z + X.laneZ(it.c, q.n)].join(), must: (q.way === "In") === !w })),
          );
      });
  sides.forEach((s, i) => s.must && ![...lines, ...sides.filter((_, j) => j !== i).map((o) => o.at)].includes(s.at) && say("A LANE OF A PLANT IS OPEN", k, n, shards, s.at));
  // The factory blueprints make enough. Each belt and pipe can carry what is on it.
  const made = {};
  for (const [t, id, , , , , , , speed] of b.p) if (t === "blueprint") made[id] = (made[id] ?? 0) + speed * flow(ITEMS.find((i) => i.id === id)).out;
  const burnt = G.burn * n * fast,
    needs = (recipe, v) => Object.entries(RC[recipe][0]).map(([item, q]) => [item, (q * v) / RC[recipe][1]]),
    want =
      k === "fuelplant"
        ? { fuel: burnt }
        : k === "turboplant"
          ? { turbofuel: burnt, ...Object.fromEntries(needs("Turbofuel", burnt).map(([item, v]) => [item === "Fuel" ? "fuel" : "compacted-coal", v])) }
          : k === "dilutedplant"
            ? { "diluted-fuel": burnt, "heavy-oil-residue": needs("Diluted Fuel", burnt).find(([item]) => item === "Heavy Oil Residue")[1] }
            : {};
  for (const id in want) if (!(made[id] >= want[id] - 1e-6)) say("THE PLANT IS SHORT", k, n, shards, id, made[id], want[id]);
  for (const id in made) if (!(id in want)) say("NOT USED", k, id);
  const water = b.supplies.filter((q) => /water/.test(q.name)).reduce((a, q) => a + q.n * q.clock * X.EXT.water.out, 0),
    wet = k === "coalplant" ? G.water * n * fast : k === "dilutedplant" ? needs("Diluted Fuel", burnt).find(([item]) => item === "Water")[1] : 0;
  if (Math.abs(water - wet) > 1e-6) say("WATER", k, n, shards, water, wet);
  for (const [name, rate] of b.facts)
    for (const [, v] of rate.matchAll(/^([\d.]+) m³\/min/g)) if (+v > (k === "coalplant" ? 2 : 1) * PIPES.at(-1)) say("PIPE IS TOO SLOW", k, n, shards, name, v);
  // Each pipe by hand starts and ends at another one, at a lane of a blueprint or at the end of the plant. A pipe is never a point.
  for (const [t, , path] of b.p) if (t === "pipe" && path.some((p, i) => i && p.join() === path[i - 1].join())) say("A PIPE WITHOUT A LENGTH", k, n, shards, path);
}
if (
  P.coalplant.gens[1] * X.GEN.coal.water !== 3 * X.EXT.water.out ||
  2 * X.EXT.water.out > 300 ||
  P.coalplant.gens[1] * X.GEN.coal.burn > 120 ||
  6 * X.GEN.fuel.burn !== flow(ITEMS.find((i) => i.id === "fuel")).out
)
  say("POWER PLANT BALANCE");
// The factory for Phase 2 with Power Shards: the same parts, and each belt can carry what is on it.
{
  const walk = (l, k) => {
    for (const [t, ...a] of l) {
      if (t === "use" && Array.isArray(a[0])) walk(a[0], k);
      else if ((t === "belt" || t === "lift") && !markFor(a.at(-1))) say("PHASE 2 BELT", k, a.at(-1));
      else if (t === "blueprint") for (const v of Object.values(a[3])) if (!markFor(v)) say("PHASE 2 LANE", k, a[0], v);
    }
  };
  // The card lists everything that the factory makes, and that is all of what is on the storage belt.
  for (const m of ["Off", "On"])
    for (const c of ["Off", "On"]) {
      const { stored, how } = X.PHASE2.phase2.make("Machines", m, c),
        [belt, ...l] = stored.map(([, v]) => parseFloat(v)).reverse();
      if (
        !how.includes(`makes ${l.length} items`) ||
        new Set(stored.map(([n]) => n)).size !== stored.length ||
        l.some((v) => !(v > 0)) ||
        Math.abs(l.reduce((a, v) => a + v, 0) - belt) > 0.5 ||
        belt > 270
      )
        say("WHAT GOES TO STORAGE", m, c, JSON.stringify(stored));
    }
  // The link to Composer has the same blueprints, at the same places, and brings the same parts to the storage.
  for (const m of ["Off", "On"])
    for (const c of ["Off", "On"])
      for (const n of [0, 3]) {
        const b = X.PHASE2.phase2.make("Walls", m, c).withShards(n),
          { places, links, stored, short } = composerPlan(b),
          want = Object.fromEntries(b.stored.slice(0, -1).map(([k, v]) => [k, parseFloat(v)])),
          ends = new Set(places.map((q) => q.id));
        if ((c === "On") !== places.some((q) => q.y === 16) || places.some((q) => q.y !== 0 && q.y !== 16)) say("COMPOSER FLOOR", m, c, n);
        if (stored.length !== Object.keys(want).length || stored.some(([k, v]) => !(Math.abs(v - want[k]) < 0.06))) say("COMPOSER STORAGE", m, c, n, JSON.stringify(stored));
        if (short.length) say("COMPOSER SHORT", m, c, n, JSON.stringify(short));
        if (links.some((l) => !l.item || !ends.has(l.from) || !ends.has(l.to))) say("COMPOSER LINK", m, c, n);
        if (places.some((q) => q.goal && !(q.goal.item && q.goal.rate > 0))) say("COMPOSER RATE", m, c, n);
      }
  const all = { ...X.PHASE2, "phase2 with all": X.PHASE2.phase2.make("Walls", "On", "On") };
  for (const [k, b] of Object.entries(all))
    for (const n of [1, 2, 3]) {
      const q = b.withShards(n);
      walk(q.p, k + " " + n);
      if (JSON.stringify(q.uses) !== JSON.stringify(b.uses) || q.p.length !== b.p.length) say("PHASE 2 CHANGES WITH POWER SHARDS", k, n);
    }
}
{
  const n = P.turboplant.gens[1] * X.GEN.turbo.burn,
    of = (id, k) => P.turboplant.p.filter((q) => q[0] === "blueprint" && q[1] === id).length * flow(ITEMS.find((i) => i.id === id)).out,
    [inp, out] = RC.Turbofuel,
    need = (k) => (n * inp[k]) / out;
  if (n > of("turbofuel") || need("Fuel") > of("fuel") || need("Compacted Coal") > of("compacted-coal") || !all("turboplant").includes(need("Compacted Coal") + "/min"))
    say("TURBOFUEL BALANCE", n, need("Fuel"), need("Compacted Coal"));
}
// The diluted fuel plant: the generators burn what the blenders make, and the refineries make the residue for that. The extractors give the water and the crude oil.
{
  const D = P.dilutedplant,
    fuel = D.gens[1] * X.GEN.fuel.burn,
    [inp, out] = RC["Diluted Fuel"],
    [crude, residue] = RC["Heavy Oil Residue"],
    blenders = D.p.filter((q) => q[0] === "blueprint" && q[1] === "diluted-fuel").length;
  if (
    fuel > blenders * out ||
    !D.how.includes(`at ${(100 * fuel) / out / blenders}%`) ||
    (fuel * inp["Heavy Oil Residue"]) / out !== 3 * residue ||
    (fuel * inp.Water) / out !== 2 * X.EXT.water.out ||
    !all("dilutedplant").includes(3 * crude["Crude Oil"] + " m³/min")
  )
    say("DILUTED FUEL BALANCE");
}
// Trains: each blueprint must fit in the 32 m designer, solid parts must not overlap, and each end of a track must meet a different end.
{
  // A piece is found by its key, thus two data files must not use the same key.
  // The designs that have a whole hypertube.
  const TUBED = new Set([...X.CHAPTERS.track.tabs.Junctions[1][1], ...X.groupsOf("elevation").flatMap((q) => q[1]), "entrance", "longbridge", "farmine"]);
  const keys = [X.GENERAL, X.STORE, X.STOPS, X.POWER, X.RAIL, X.PHASE2].flatMap(Object.keys);
  keys.forEach((k, i) => keys.indexOf(k) !== i && say("SAME KEY TWICE", k));
  const R = { ...X.RAIL, ...X.STORE, ...X.GENERAL, ...X.PHASE2 };
  // Each choice in the storage hub, with each number of floors that is possible.
  for (let n = 2; n <= 48; n += 2) for (let f = 1; f <= 4; f++) if (R.store.make(n, f).opts[0][1].includes(n)) R[["hub", n, f].join(" ")] = R.store.make(n, f);
  // Each choice in the plan of a port must be correct.
  for (const L of R.port.opts[0][1]) for (const K of R.port.opts[1][1]) R["port " + L + " " + K] = R.port.make(L, K);
  // The same for each station that has 1 to 5 cars.
  for (const [a, b, c] of [0, 1, 2, 3, 4, 5].flatMap((a) => [0, 1, 2, 3, 4, 5].flatMap((b) => [0, 1, 2, 3, 4, 5].map((c) => [a, b, c]))))
    if (a + b + c > 0 && a + b + c < 6) R["station " + [a, b, c]] = R.station.make(a, b, c);
  // The same for each way to bring in the ore.
  for (let a = 0; a < 6; a++)
    for (let b = 0; a + b < 6; b++) for (let c = 0; a + b + c < 6; c++) if (a + b) R["station " + [a, b, c] + " sky"] = R.station.make(a, b, c, "Utility Line");
  for (const n of [1, 2, 3]) R["station " + n + " smelt"] = R.station.make(n, 0, 0, "Smelters");
  for (const n of [2, 3, 4]) R["station " + n + " even"] = R.station.make(n, 0, 0, "Utility Line", "On");
  for (const L of R.port.opts[0][1]) for (const K of R.port.opts[1][1]) R[["port", L, K, "sky"].join(" ")] = R.port.make(L, K, "On");
  // Each layout of a utility bridge, and each number of miners.
  for (const u of R.longbridge.opts[1][1]) for (const v of R.longbridge.opts[2][1]) for (const n of [3, 6]) R[["longbridge", n, u, v].join(" ")] = R.longbridge.make(n, u, v);
  for (const n of [1, 2, 3]) R["farmine " + n] = R.farmine.make(n);
  // The same for the spacer. Also check its blueprint alone.
  for (const step of R.spacer.opts[0][1]) R["spacer " + step] = R.spacer.make(step);
  R["spacer alone"] = { ...R.spacer, ex: 0, p: R.spacer.own, l: [], t: [] };
  delete R.spacer;
  // Each number of lanes and belts in the designs of the racks.
  for (const n of [1, 2, 3, 4]) R["fullrow " + n] = R.fullrow.make(n);
  // One floor has the same height everywhere: a leg, the stairs and the storage hub.
  {
    const up = (l) => Math.max(...l.filter((q) => q[0] === "b").map((q) => q[5]));
    if (up(X.STOPS.leg.p) !== X.FLOOR || !X.GENERAL.stairs.facts[0][1].startsWith(X.FLOOR + " m") || up(X.GENERAL.stairs.p) !== X.FLOOR) say("FLOORS ARE NOT THE SAME HEIGHT");
  }
  // The same for each factory hall.
  for (const n of [1, 2, 3, 4]) for (const f of [1, 2]) for (const r of f > 1 ? [1, 2] : [1, 2, 3, 4]) R[["hall", n, r, f].join(" ")] = R.fhall.make(n, r, f, "On");
  R["phase2 roofs"] = X.PHASE2.phase2.make("Roofs");
  for (const [m, c] of [
    ["On", "Off"],
    ["Off", "On"],
    ["On", "On"],
  ])
    R[["phase2", m, c].join(" ")] = X.PHASE2.phase2.make("Roofs", m, c);
  // The same for each miner, at each place in the orange square.
  for (const m of [1, 2, 3]) for (const x of [-4, 0, 3]) for (const z of [-4, 0, 4]) R[["mine", m, x, z].join(" ")] = R.mine.make(m, x, z);
  const find = (n) => R[n] || X.STOPS[n] || X.POWER[n],
    spin = ([x, z], q) => {
      const t = (q * Math.PI) / 2,
        c = Math.cos(t),
        s = Math.sin(t);
      return [x * c + z * s, z * c - x * s];
    },
    key = (p) => p.map((v) => Math.round(v * 10)).join(),
    dot = (a, b) => a[0] * b[0] + a[1] * b[1],
    DIR = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ];
  // W collects the world: S = solid boxes, G = tracks, J = signals, U = the number of each blueprint.
  const walk = (ps, o, q, W, bare) => {
    for (const [t, ...a] of ps) {
      if (bare && /path|wire/.test(t)) continue;
      const at = (x, z) => {
          const [u, v] = spin([x, z], q);
          return [o[0] + u, o[1] + v];
        },
        Y = o[2] || 0,
        add = (n, x0, x1, y0, y1, z0, z1) => {
          const p = at(x0, z0),
            r = at(x1, z1);
          W.S.push([n + " " + W.S.length, Y + y0, Y + y1, Math.min(p[0], r[0]), Math.max(p[0], r[0]), Math.min(p[1], r[1]), Math.max(p[1], r[1])]);
        };
      if (t === "use") {
        const l = Array.isArray(a[0]),
          p = l ? a[0] : find(a[0]);
        if (!p) {
          say("NO SUCH PIECE", a[0]);
          continue;
        }
        const n = l ? p.nm : p.n + (p.flip ? " Right" : "");
        if (n) W.U[n] = (W.U[n] || 0) + 1;
        walk(l ? p : p.p, [...at(a[1], a[3]), Y + a[2]], (q + (a[4] || 0) + 4) % 4, W, a[5]);
      } else if (t === "blueprint") {
        // A factory blueprint inside a hall: its box, up to the top of its highest machine. Nothing of the hall must be in it.
        const it = ITEMS.find((i) => i.id === a[0]),
          c = BLUEPRINTS[it.c],
          n = X.blueprintName(X.sized(it, a[5]));
        W.U[n] = (W.U[n] || 0) + 1;
        add("factory", a[1], a[1] + X.wide(X.sized(it, a[5]).c), 0, Math.max(...c.m.map((m) => X.HIGH[m.d] + m.h)), a[2], a[2] + X.deepOf(it.c));
      } else if (t === "plat") {
        const [x, y, z, d] = a;
        add("plat", x - 8, x + 8, y, y + 20, z - 17, z + 17);
        W.G.push({
          plat: a[4],
          p: (d % 2
            ? [
                [x, z - 8],
                [x, z + 8],
              ]
            : [
                [x - 8, z],
                [x + 8, z],
              ]
          ).map((e) => at(...e)),
        });
      } else if (t === "depot") add("depot", a[0] - 2.5, a[0] + 2.5, a[1], a[1] + 4.5, a[2] - 4.5, a[2] + 4.5);
      else if (t === "riser") add("riser", a[0] - 1, a[0] + 1, Math.min(a[2], a[3]), Math.max(a[2], a[3]), a[1] - 0.9, a[1] + 0.9);
      else if (t === "sink") add("sink", a[0] - 10, a[0] + 6, a[1], a[1] + 24, a[2] - 4.9, a[2] + 7);
      else if (t === "hq") {
        // The low part of the HUB, its platform, and the shuttle with its arms. All of them are from the solid boxes in the game file.
        W.H = [
          [-7, 5.6, 0, 5.5, -12.8, 12.8],
          [-4.6, 4.2, 8.1, 10.4, -12.1, -7.3],
          [-4.6, 4.6, 0, 40, 4, 11],
        ].map(([x0, x1, y0, y1, z0, z1]) => {
          const p = at(a[0] + x0, a[2] + z0),
            r = at(a[0] + x1, a[2] + z1);
          return [Math.min(p[0], r[0]), Math.max(p[0], r[0]), Y + a[1] + y0, Y + a[1] + y1, Math.min(p[1], r[1]), Math.max(p[1], r[1])];
        });
      } else if (t === "miner") {
        // The low part is the full length, and the high part is only at the back.
        const [x, y, z, m] = a;
        add("miner", x - 3, x + 3, y, y + (m === 3 ? 6 : 4), z - 5, z + 9);
        add("tower", x - 3, x + 3, y, y + 18.5, z - 5, z + 5);
      } else if (t === "cont") add("cont", a[0] - 2.5, a[0] + 2.5, a[1], a[1] + 8, a[2] - 5.5, a[2] + 5.5);
      else if (t === "tank") add("tank", a[0] - 7, a[0] + 7, a[1], a[1] + 12, a[2] - 7, a[2] + 7);
      else if (t === "split4" || t === "merge4") add("split", a[0] - 2, a[0] + 2, a[1], a[1] + 2, a[2] - 2, a[2] + 2);
      else if (t === "lift") add("lift", a[0] - 1, a[0] + 1, Math.min(X.HIGH[a[2]], X.HIGH[a[3]]) + 0.6, Math.max(X.HIGH[a[2]], X.HIGH[a[3]]) + 1.6, a[1] - 0.9, a[1] + 0.9);
      else if (t === "pole") add("pole", a[0] - 0.5, a[0] + 0.5, a[1], a[1] + a[3], a[2] - 0.5, a[2] + 0.5);
      else if (t === "sig") {
        const [x, y, z, path, d] = a;
        W.J.push({ at: at(x, z), path: !!path, d: DIR[(d - q + 4) % 4] });
      } else if (t === "b" && a[4] - a[1] > 1.2) add("b", a[0], a[3], a[1], a[4], a[2], a[5]);
      else if (t === "rails") W.G.push({ p: a[0].map((e) => at(e[0], e[2])), y: a[0].map((e) => Y + e[1]) });
      if (t === "b") {
        const p = at(a[0], a[2]),
          r = at(a[3], a[5]);
        (W.F ||= []).push(["floor", Y + a[1], Y + a[4], Math.min(p[0], r[0]), Math.max(p[0], r[0]), Math.min(p[1], r[1]), Math.max(p[1], r[1])]);
      }
      // The lights: a street light is a pole and a long arm, and a flood light is one wide box.
      if (t === "lamp" || t === "flood") {
        const [x, y, z, d] = a,
          [u, v] = t === "lamp" ? [Math.cos((d * Math.PI) / 2), Math.sin((d * Math.PI) / 2)] : DIR[1],
          part = (s0, s1, w, y0, y1) => {
            const p = at(x + u * s0 - v * w, z + v * s0 - u * w),
              r = at(x + u * s1 + v * w, z + v * s1 + u * w);
            (W.L ||= []).push([t, Y + y + y0, Y + y + y1, Math.min(p[0], r[0]), Math.max(p[0], r[0]), Math.min(p[1], r[1]), Math.max(p[1], r[1])]);
          };
        if (t === "lamp") {
          if (!(d >= 0 && d < 4)) say("A LAMP HAS NO DIRECTION", a);
          part(-0.2, 0.2, 0.2, 0.1, 7.9);
          part(-1.7, 7, 0.35, 8.8, 10.5);
        } else {
          part(0.5, 5.1, 3.9, -0.7, 0);
          W.C.push([...at(x, z + 5.1), Y + y - 0.7, Y + y]);
        }
      }
      if (t === "path") W.T.push(a[0].map((e) => [...at(e[0], e[2]), Y + e[1]]));
      if (t === "split") for (const d of a[3]) W.O.push([...at(a[0] + 2.5 * d[0], a[2] + 2.5 * d[2]), Y + a[1] + 2.5 * d[1]]);
      if (t === "b") for (const x of [a[0], a[3]]) for (const z of [a[2], a[5]]) W.C.push([...at(x, z), Y + a[1], Y + a[4]]);
    }
    return W;
  };
  // In a Far Mine, each belt goes on where the one of its mine ends.
  for (const n of [1, 2, 3]) {
    const p = R["farmine " + n].p,
      ends = p
        .filter(([t, q]) => t === "use" && Array.isArray(q))
        .flatMap(([, q, x, , z]) => q.filter(([t]) => t === "belt").map(([, , l]) => [l.at(-1)[0] + x, l.at(-1)[1] + z].join()));
    for (const e of ends.slice(0, n)) if (!p.some(([t, , l]) => t === "belt" && l[0].join() === e)) say("A BELT OF A MINE ENDS", n, e);
  }
  // The belt of a miner turns with a radius of 2 m or more, and it is straight and in the middle where the Mine Floor ends. The lights of the yard stay away from the frame and the floor. The frame has one lamp of its own, beside the miner.
  for (const k in R)
    if (/^mine /.test(k)) {
      const { p } = R[k],
        path = p.find(([t]) => t === "belt")[2],
        way = ([a, b], [c, d]) => Math.atan2(c - a, d - b);
      if (path.some(([x, z]) => z > 30.1 && Math.abs(x - 8) > 0.01)) say("THE BELT OF A MINE IS NOT IN THE MIDDLE", k);
      path.slice(1, -1).forEach((q, i) => {
        const [a, b] = [path[i], path[i + 2]],
          turn = Math.abs(way(a, q) - way(q, b)),
          long = (Math.hypot(q[0] - a[0], q[1] - a[1]) + Math.hypot(b[0] - q[0], b[1] - q[1])) / 2;
        if (i && i < path.length - 3 && turn > 0.001 && long / turn < 1.95) say("A BELT TURNS TOO TIGHT", k, (long / turn).toFixed(2));
      });
      for (const [, , , x0, x1, z0, z1] of walk(p, [0, 0], 0, { S: [], G: [], J: [], U: {}, C: [], T: [], O: [] }).L)
        if (!(x0 > 13.1 && x1 < 13.9 && z0 > 8 && z1 < 17.1) && x1 > -1 && x0 < 17 && z1 > -1 && z0 < 33) say("A LIGHT IS TOO CLOSE TO THE MINE", k);
    }
  // No light goes through a wall, a roof, a floor or a machine. A beam and a sloped roof are not in this check.
  for (const all of [R, X.STOPS])
    for (const k in all) {
      const W = walk(all[k].p, [0, 0], 0, { S: [], G: [], J: [], U: {}, C: [], T: [], O: [] });
      for (const u of W.L || []) for (const v of [...(W.F || []), ...W.S]) if (hit(u, v)) say("A LIGHT IS IN THE WAY", k, u, v);
    }
  const cross = (a, b, c, d) => {
    const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return s(a, b, c) * s(a, b, d) < -1e-6 && s(c, d, a) * s(c, d, b) < -1e-6;
  };
  // The ground of a design is in foundations, and the size of a blueprint is in meters.
  for (const [k, b] of Object.entries({ ...R, ...X.STOPS, ...X.POWER }))
    for (const [name, v] of (b.ex && b.facts) || []) if (/\d × \d+ m\b/.test(v) || /NaN/.test(v)) say("A GROUND IN METERS", k, name, v);
  for (const k in R) {
    const b = R[k],
      W = walk(b.p, [0, 0], 0, { S: [], G: [], J: [], U: {}, C: [], T: [], O: [] }),
      { S, G, J, U } = W;
    S.forEach((u, i) =>
      S.slice(i + 1).forEach((v) => {
        if (u[0][0] === "b" && v[0][0] === "b") return;
        if (u[0].startsWith("miner") && v[0].startsWith("tower")) return;
        if (hit(u, v) && !hangs(u, v)) say("TRAIN HIT", k, u, v);
      }),
    );
    // Track: length, radius, and the direction into the track at its two ends.
    G.forEach((g) => {
      let L = 0;
      const p = g.p,
        u = (a, c) => {
          const l = Math.hypot(c[0] - a[0], c[1] - a[1]);
          return [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
        };
      for (let i = 1; i < p.length; i++) {
        L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
        if (i > 1) {
          const a = u(p[i - 2], p[i - 1]),
            c = u(p[i - 1], p[i]),
            t = Math.acos(Math.min(1, dot(a, c))),
            l = Math.min(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), Math.hypot(p[i - 1][0] - p[i - 2][0], p[i - 1][1] - p[i - 2][1]));
          if (t > 0.001 && l / t < 16.9 && l > 1 && !W.tight && (W.tight = 1)) say("TURN TOO TIGHT", k, (l / t).toFixed(1));
        }
      }
      if (L < 12 || L > 100) say("TRACK LENGTH", k, L);
      g.e = [p[0], p.at(-1)].map(key);
      // For the direction at an end of a curve, use the grid direction (or 45 degrees) that is nearest.
      const near = (v) => {
        const t = (Math.round(Math.atan2(v[1], v[0]) / (Math.PI / 12)) * Math.PI) / 12;
        return [Math.cos(t), Math.sin(t)];
      };
      g.in = [near(u(p[0], p[1])), near(u(p.at(-1), p.at(-2)))];
      g.blk = g;
    });
    if (!b.ex) {
      const m = [W.C.map((v) => v[0]), W.C.flatMap((v) => [v[2], v[3]]), W.C.map((v) => v[1])];
      b.p.forEach((q) => {
        if (q[0] === "elev") [q[1] - 4, q[1] + 4].forEach((v, i) => (m[0].push(v), m[2].push(q[3] - 4 + 8 * i), m[1].push(q[2] + q[4] * i)));
        if (q[0] === "beam" || q[0] === "quad") q.slice(1, q[0] === "beam" ? 3 : 5).forEach((e) => [0, 1, 2].forEach((n) => m[n].push(e[n])));
      });
      S.forEach((u) => {
        m[0].push(u[3], u[4]);
        m[1].push(u[1], u[2]);
        m[2].push(u[5], u[6]);
      });
      const z = m.map((v) => Math.max(...v) - Math.min(...v)),
        w = b.size.match(/\d+/g).map(Number);
      // A beam at the top is half in the floor above it, and a wall on an edge is half outside.
      if (z.some((v) => v > 40) || w[0] - z[0] > 1.5 || z[0] - w[0] > 0.2 || w[1] - z[2] > 1.5 || z[2] - w[1] > 0.2 || z[1] > w[2] + 0.51) say("TRAIN PIECE SIZE", k, z, b.size);
      // A track that ends at the edge of the blueprint must end in the middle of a foundation there. A track that ends inside must meet a different track, or end in the middle of a foundation.
      {
        const mid = (v) => Math.abs((v + 4) % 8) < 0.01,
          E = G.flatMap((g) => [g.p[0], g.p.at(-1)]);
        E.forEach((e) => {
          const x = [0, w[0]].some((v) => Math.abs(v - e[0]) < 0.01),
            y = [0, w[1]].some((v) => Math.abs(v - e[1]) < 0.01),
            alone = E.filter((q) => key(q) === key(e)).length < 2;
          if (x ? !mid(e[1]) : y ? !mid(e[0]) : alone && !b.off && !(mid(e[0]) && mid(e[1]))) say("TRACK ENDS OFF THE GRID", k, e);
        });
      }
      if (!!b.flip !== k.split(" ")[0] in { dstep: 1, ddiag: 1, switch: 1, qone: 1, bay: 1, bturn: 1, ubcorner: 1, ubstop: 1 }) say("LEFT AND RIGHT", k);
      continue;
    }
    // The hypertube above the track: each end meets a different tube or an opening of a junction (tubes is the number of ends that are open or at a door), no tube is longer than 100 m (the supports are half a meter from the edges of the tops), and an engine (6 m) goes below the tube (1 m radius).
    if ((TUBED.has(k.split(" ")[0]) || b.tubes) && W.T.length) {
      const T = W.T,
        far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]),
        E = T.flatMap((p) => [p[0], p.at(-1)]),
        free = E.filter((e, i) => !E.some((q, j) => i !== j && far(e, q) < 0.06) && !W.O.some((q) => far(e, q) < 0.06)),
        want = { roundabout: 4, round3: 3, turnaround: 1, crossroads: 4, entrance: 3 }[k] || b.tubes || 2;
      if (free.length !== want)
        say(
          "TUBE NOT JOINED",
          k,
          free.length,
          want,
          free.map((e) => e.map((v) => +v.toFixed(1)).join()),
        );
      T.forEach((p) => {
        const L = p.slice(1).reduce((s, q, i) => s + far(q, p[i]), 0);
        if (L + 1 > 100) say("TUBE TOO LONG", k, L + 1);
      });
      const pts = (p, n = 20) => p.slice(1).flatMap((q, i) => Array.from({ length: n }, (_, m) => p[i].map((v, u) => v + ((q[u] - v) * m) / n)));
      const R3 = G.filter((g) => g.y).flatMap((g) => pts(g.p.map((q, i) => [...q, g.y[i]])));
      let low = 99;
      T.forEach((p) =>
        pts(p, 8).forEach((q) =>
          R3.forEach((r) => {
            if (Math.hypot(q[0] - r[0], q[1] - r[1]) < 4.3) low = Math.min(low, q[2] - r[2]);
          }),
        ),
      );
      if (low < 7) say("A TRAIN HITS THE TUBE", k, low.toFixed(2));
    }
    // Joints: the ends at one place. At a joint, a train goes on to a track that continues in the same direction.
    const N = {};
    G.forEach((g) => g.e.forEach((e, i) => (N[e] = N[e] || []).push([g, i])));
    const ends = Object.keys(N).filter((e) => N[e].length === 1);
    if (k === "rcurve" && ends.some((e) => e.split(",").some((v) => v % 40))) say("THE CURVE ENDS OFF THE GRID", k, ends);
    if (ends.length !== b.open) say("TRACK NOT JOINED", k, ends);
    const next = (g, i) => {
      const o = 1 - i,
        d = g.in[o].map((v) => -v);
      return N[g.e[o]].filter(([h, j]) => h !== g && dot(h.in[j], d) > 0.99);
    };
    G.forEach((g) =>
      [0, 1].forEach((i) => {
        if (N[g.e[1 - i]].length > 1 && !next(g, i).length) say("KINK IN THE TRACK", k, g.e[1 - i]);
      }),
    );
    // Height: at a joint, the two tracks have the same height and the same slope. No track is steeper than 1 to 4.
    {
      const H = (g, i) => {
        const n = g.p.length - 1,
          [a, c] = i ? [n, n - 1] : [0, 1];
        return [g.y[a], (g.y[c] - g.y[a]) / Math.hypot(g.p[c][0] - g.p[a][0], g.p[c][1] - g.p[a][1])];
      };
      for (const e in N) {
        const L = N[e].filter(([g]) => g.y).map(([g, i]) => [...H(g, i), g.in[i]]);
        L.slice(1).forEach((q) => {
          const w = dot(q[2], L[0][2]) < 0 ? -1 : 1;
          if (Math.abs(q[0] - L[0][0]) > 0.01 || Math.abs(q[1] - w * L[0][1]) > 0.012) say("BUMP IN THE TRACK", k, e, L[0].slice(0, 2), q.slice(0, 2));
        });
      }
      G.forEach(
        (g) =>
          g.y &&
          g.y.slice(1).forEach((y, i) => {
            if (Math.abs(y - g.y[i]) / Math.hypot(g.p[i + 1][0] - g.p[i][0], g.p[i + 1][1] - g.p[i][1]) > 0.2501) say("TRACK TOO STEEP", k);
          }),
      );
    }
    // Blocks: tracks are in one block if they meet at a joint without a signal, or if they cross.
    const top = (g) => (g.blk === g ? g : (g.blk = top(g.blk))),
      join = (g, h) => {
        top(g).blk = top(h);
      };
    J.forEach((s) => {
      s.k = key(s.at);
      if (!N[s.k] || N[s.k].length !== 2) say("SIGNAL NOT ON A PLAIN JOINT", k, s.at);
    });
    const sigs = (e) => J.filter((s) => s.k === e);
    for (const e in N) if (!sigs(e).length) N[e].slice(1).forEach(([g]) => join(g, N[e][0][0]));
    const X2 = new Set();
    G.forEach((g, i) =>
      G.slice(i + 1).forEach((h) => {
        if (g.e.some((e) => h.e.includes(e))) return;
        let c = false,
          m = 1e9;
        for (let u = 1; u < g.p.length; u++) for (let v = 1; v < h.p.length; v++) if (cross(g.p[u - 1], g.p[u], h.p[v - 1], h.p[v])) c = true;
        if (c) {
          join(g, h);
          X2.add(g).add(h);
          return;
        }
        const pts = (t) =>
            t.p.slice(1).flatMap((q, n) => {
              const a = t.p[n];
              return [0, 0.25, 0.5, 0.75, 1].map((f) => [a[0] + (q[0] - a[0]) * f, a[1] + (q[1] - a[1]) * f]);
            }),
          B = pts(h);
        pts(g).forEach((a) =>
          B.forEach((q) => {
            m = Math.min(m, Math.hypot(a[0] - q[0], a[1] - q[1]));
          }),
        );
        (W.near = W.near || []).push([g, h, m]);
      }),
    );
    (W.near || []).forEach(([g, h, m]) => {
      if (top(g) !== top(h) && m < 7.9) say("TRACKS OF TWO BLOCKS ARE TOO NEAR", k, m.toFixed(1), g.e, h.e);
    });
    // The rules: path signals into a block with a switch or a crossing, and block signals into a block with a platform. All the signals into one block are of one type.
    new Set(G.map(top)).forEach((B) => {
      const M = G.filter((g) => top(g) === B),
        into = J.filter((s) => N[s.k].some(([g, i]) => top(g) === B && dot(g.in[i], s.d) > 0.9)),
        hard = M.some((g) => X2.has(g) || g.e.some((e) => N[e].length > 2)),
        plat = M.some((g) => g.plat);
      if (into.some((s) => s.path !== into[0].path)) say("MIXED SIGNALS", k);
      if (hard && (!into.length || into.some((s) => !s.path)))
        say(
          "NEEDS PATH SIGNALS",
          k,
          into.map((s) => s.at),
        );
      if (plat && (!into.length || into.some((s) => s.path))) say("PLATFORM NEEDS A BLOCK SIGNAL", k);
      if (!hard && !plat && M.length && into.some((s) => s.path) && !M.some((g) => g.e.some((e) => N[e].length === 1)))
        say(
          "PATH SIGNAL INTO A PLAIN TRACK",
          k,
          into.map((s) => s.at),
        );
      if (hard) {
        const out = J.filter((s) => N[s.k].some(([g, i]) => top(g) === B && dot(g.in[i], s.d) < -0.9));
        if (!out.length) say("NO WAY OUT", k);
      }
    });
    // Drive a train in at each open end. A signal that faces the other direction only stops it.
    let routes = 0;
    const been = new Set();
    for (const e of ends) {
      const seen = new Set(),
        todo = [N[e][0]];
      while (todo.length) {
        const [g, i] = todo.pop(),
          id = G.indexOf(g) + "," + i;
        if (seen.has(id)) continue;
        seen.add(id);
        been.add(id);
        const f = g.e[1 - i],
          s = sigs(f);
        if (s.length && !s.some((q) => dot(q.d, g.in[1 - i]) < -0.9)) continue;
        if (N[f].length === 1) {
          routes++;
          continue;
        }
        todo.push(...next(g, i));
      }
    }
    // Each platform must be on a route.
    if (G.some((g) => g.plat && ![0, 1].some((i) => been.has(G.indexOf(g) + "," + i)))) say("NO TRAIN GETS TO A PLATFORM", k);
    if (routes !== b.routes) say("WRONG NUMBER OF ROUTES", k, routes, b.routes);
    // Nothing touches the HUB, and nothing is above the shuttle. The boxes in C have an x, a z, a bottom and a top, thus use the solid parts and the floors.
    if (W.H)
      for (const [n, y0, y1, x0, x1, z0, z1] of [...S, ...W.F])
        for (const [X0, X1, Y0, Y1, Z0, Z1] of W.H)
          if (x0 < X1 - 0.01 && x1 > X0 + 0.01 && z0 < Z1 - 0.01 && z1 > Z0 + 0.01 && y0 < Y1 - 0.01 && y1 > Y0 + 0.01) say("TOUCHES THE HUB", k, n, x0, x1, y0, y1, z0, z1);
    // A Hypertube Stop is in the middle of the entrance behind it, but not if it is along the front of the entrance (without a turn).
    const stop = b.p.find((q) => q[1] === "platform"),
      hall = b.p.find((q) => q[1] === "hall"),
      door = b.p.find((q) => q[1] === "door");
    if (stop && !stop[3] && stop[5] && ((hall && stop[2] + 4 !== hall[2] + 8) || (door && stop[4] + 4 !== door[4] - 8))) say("STOP NOT IN THE MIDDLE", k);
    // The lists on the card.
    for (const [x, m, note] of b.uses) if (!note && U[m] !== x) say("WRONG COUNT", k, m, x, U[m]);
    const known = b.uses.map((u) => u[1]);
    Object.keys(U).forEach((m) => {
      if (!known.includes(m)) say("NOT ON THE CARD", k, m, U[m]);
    });
    const inside = (m) => parseInt((b.facts.find((q) => q[0] === m + " Signals") || [0, "0"])[1]) || 0,
      h = (m) => (b.hand || []).filter((q) => q[1].startsWith(m)).reduce((a, q) => a + q[0], 0) + inside(m),
      P = (t) => b.p.filter((q) => q[0] === "plat" && q[5] === t).length,
      sg = J.filter((s) => s.path).length,
      // The mines of a Far Mine and the ends of a utility line are lists without a name, and their foundations count too.
      conc = (p) => p.reduce((n, q) => n + (q[0] === "b" && q[7] === "conc") + (!k.startsWith("phase2") && q[0] === "use" && Array.isArray(q[1]) && !q[1].nm ? conc(q[1]) : 0), 0),
      // The factory blueprints have no floor of their own.
      under = X.floorOf(b.p).length,
      F = conc(b.p) + under;
    if (
      h("Train station") !== P("station") ||
      h("Freight Platform") !== P("item") ||
      h("Fluid freight") !== P("fluid") ||
      h("Path") !== sg ||
      h("Block") !== J.length - sg ||
      (!X.PHASE2[k] && h("Foundation") !== F)
    )
      say("WRONG COUNT BY HAND", k, P("station"), P("item"), P("fluid"), sg, J.length - sg, F);
  }
}
// The factory for Phase 2, the Rack Line and the Full Row: each belt must join something at both ends, each lane that a blueprint uses must have a belt, and no belt is faster than Mk.3. The only open ends are the ores, the ingots of a single building, and the storage belt.
// The factory with its optional sections too. The limestone is one more open end.
const LINES = {
    ...X.PHASE2,
    rackline: X.GENERAL.rackline,
    ...Object.fromEntries(
      [
        ["On", "Off"],
        ["Off", "On"],
        ["On", "On"],
      ].map((q) => ["phase2 " + q.join(" "), { ...X.PHASE2.phase2.make("Machines", ...q), make: 0 }]),
    ),
  },
  // The Full Row has one open end for each of the lanes 1 and 4, and one for the product. A splitter has no belt at its end.
  ROWS = Object.fromEntries([1, 2, 3, 4].map((n) => ["fullrow " + n, Math.min(n, 2) + 1]));
for (const k in ROWS) LINES[k] = { ...X.GENERAL.fullrow.make(k.at(-1)), make: 0 };
for (const k in LINES)
  for (const show of k === "phase2" ? ["Machines", "Roofs"] : ["Machines"]) {
    const b = LINES[k].make ? LINES[k].make(show) : LINES[k],
      // Points where a belt can join: x, level or height, z. A belt has two ends, and each other part gives the places at its sides.
      ends = [],
      ports = [],
      need = [],
      walk = (list, f) => {
        for (const [t, ...a] of list) {
          const at = (x, y, z) => f([x, y, z]),
            sides = (x, y, z, r) =>
              [
                [r, 0],
                [-r, 0],
                [0, r],
                [0, -r],
              ].forEach(([u, v]) => ports.push(at(x + u, y, z + v)));
          if (t === "use") {
            if (!Array.isArray(a[0])) continue;
            const [l, x, y, z, q = 0] = a;
            walk(l, ([u, v, w]) => {
              for (let i = 0; i < q; i++) [u, w] = [w, -u];
              return f([u + x, v + y, w + z]);
            });
          } else if (t === "belt") {
            const y = HIGH[a[0]],
              e = [a[1][0], a[1].at(-1)].map(([x, z]) => at(x, y, z));
            ends.push(...e.map((p) => [p, a[2]]));
            if (!(a[2] > 0) || (a[2] > 270 && a[2] !== 1200)) say("EXAMPLE BELT", k, a);
          } else if (t === "split4" || t === "merge4") sides(a[0], a[1], a[2], 2);
          else if (t === "lift") [a[2], a[3]].forEach((d) => sides(a[0], HIGH[d], a[1], 1));
          else if (t === "riser") [a[2] - 0.6, a[3] - 0.6].forEach((y) => sides(a[0], y, a[1], 1));
          else if (t === "blueprint") {
            const it = X.sized(X.itemOf(a[0]), a[5]),
              w = X.wide(it.c);
            for (const q of X.lanesOf(it)) {
              const back = X.deepOf(it.c) - 2,
                [y, z] = { 1: [1, 2], 3: [1, back], 4: [6, X.laneZ(it.c, 4)], 5: [6, back], 6: [12, back] }[q.n];
              const p = [0, w].map((x) => at(a[1] + x, y, a[2] + z));
              ports.push(...p);
              // The start of an input and the end of an output.
              need.push([q.way === "In" ? p[0] : p[1], a[0] + " lane " + q.n]);
            }
          }
        }
      };
    walk(b.p, (p) => p);
    const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.05,
      // The belts inside the storage hub show the fastest belt (1200). They are not a part of this check.
      open = ends.filter(([p, v], i) => v !== 1200 && !ports.some((q) => near(p, q)) && !ends.some(([q], j) => i !== j && near(p, q))),
      dry = need.filter(([p], i) => !ends.some(([q]) => near(p, q)) && ports.filter((q) => near(p, q)).length < 2);
    // The open ends that must be there.
    const want = {
      phase2: 5,
      smeltb: 12,
      platingb: 2,
      frameworkb: 3,
      wiringb: 4,
      basicb: 2,
      motorb: 4,
      concreteb: 3,
      "phase2 On Off": 5,
      "phase2 Off On": 6,
      "phase2 On On": 6,
      rackline: 3,
      ...ROWS,
    }[k];
    if (open.length !== want) say("OPEN BELTS", k, show, open.length, "not", want, JSON.stringify(open));
    if (dry.length) say("LANE WITHOUT A BELT", k, JSON.stringify(dry));
    // The whole factory fits on 32 by 28 foundations, and no blueprint and no belt by hand is inside a blueprint.
    if (k.startsWith("phase2")) {
      const boxes = [],
        lines = [],
        room = (l, f) => {
          for (const [t, ...a] of l) {
            const box = (name, w, d, h, x = 0, y = 0, z = 0) => {
              const [p, q] = [f([x, y, z]), f([x + w, y + h, z + d])];
              boxes.push([name, p.map((v, i) => Math.min(v, q[i]) + 0.01), p.map((v, i) => Math.max(v, q[i]) - 0.01)]);
            };
            if (t === "use") {
              const piece = Array.isArray(a[0]) ? null : [X.GENERAL, X.STORE, X.STOPS].map((q) => q[a[0]]).find(Boolean),
                [, x, y, z, n = 0] = a,
                g = ([u, v, w]) => {
                  for (let i = 0; i < n; i++) [u, w] = [w, -u];
                  return f([u + x, v + y, w + z]);
                };
              if (piece) room(piece.p, g);
              else room(a[0], g);
            } else if (t === "blueprint") {
              const c = X.sized(X.itemOf(a[0]), a[5]).c;
              box(a[0], X.wide(c), X.deepOf(c), X.SIZES[X.itemOf(a[0]).c] || X.deepOf(c) < 32 ? 13 : 28, a[1], 1, a[2]);
            } else if (t === "b") box("", a[3] - a[0], a[5] - a[2], a[4] - a[1], a[0], a[1], a[2]);
            else if (t === "belt") a[1].slice(1).forEach((q, i) => lines.push([a[1][i], q].map(([x, z]) => f([x, HIGH[a[0]], z]))));
            else if (t === "lift") lines.push([a[2], a[3]].map((d) => f([a[0], HIGH[d], a[1]])));
            else if (t === "riser") lines.push([a[2], a[3]].map((y) => f([a[0], y, a[1]])));
          }
        };
      room(LINES[k].make ? LINES[k].make("Roofs").p : b.p, (p) => p);
      const [x0, x1, z0, z1] = [0, 2].flatMap((i) => [Math.min(...boxes.map((q) => q[1][i])), Math.max(...boxes.map((q) => q[2][i]))]);
      if (x1 - x0 > 256 || z1 - z0 > 224) say("PHASE 2 IS TOO LARGE", k, x1 - x0, z1 - z0);
      // There is a floor everywhere, but not in front of the two long halls, and not at the place of the optional hall if it is not there. The second floor is only at one corner of the Smelting Hall.
      const floor = new Set(),
        lay = (l, f) => {
          const add = (x, y, z, w, d) => {
            for (let u = x + 1; u < x + w; u += 2) for (let v = z + 1; v < z + d; v += 2) floor.add(f([u, y, v]).join());
          };
          X.floorOf(l).forEach(([x, z]) => add(x, 0, z, 8, 8));
          for (const [t, ...a] of l)
            if (t === "b" && a[4] - a[1] === 1) add(a[0], a[1], a[2], a[3] - a[0], a[5] - a[2]);
            else if (t === "use") {
              const [q, x, y, z, n = 0] = a;
              lay(Array.isArray(q) ? q : [X.GENERAL, X.STORE, X.STOPS].map((all) => all[q]).find(Boolean).p, ([u, v, w]) => {
                for (let i = 0; i < n; i++) [u, w] = [w, -u];
                return f([u + x, v + y, w + z]);
              });
            }
        };
      // The ring of the walls is a part of the floor.
      lay(X.PHASE2.phase2.make("Walls", ...k.split(" ").slice(1)).p, (p) => p);
      const free = [[0, 80, 192, 224], [176, 256, 192, 224], ...(/ On \w+$/.test(k) ? [] : [[96, 160, 80, 160]])],
        out = (l, x, z) => l.some(([a, b, c, d]) => x > a && x < b && z > c && z < d);
      for (let x = 1; x < 256; x += 2)
        for (let z = 1; z < 224; z += 2) {
          if (!floor.has([x, 0, z].join()) && !out(free, x, z)) say("A HOLE IN THE FLOOR", k, x, 0, z);
          if (/On$/.test(k) && out([[128, 192, 16, 80]], x, z) && !floor.has([x, 16, z].join())) say("A HOLE IN THE FLOOR", k, x, 16, z);
        }
      const named = boxes.filter((q) => q[0]);
      named.forEach(([n, lo, hi], i) => {
        const inside = (l, h) => [0, 1, 2].every((j) => l[j] < hi[j] && h[j] > lo[j]);
        for (const q of boxes) if (named.indexOf(q) < i && q[0] !== n && inside(q[1], q[2])) say("ONE IN A BLUEPRINT", k, n, q[0], q[1].map(Math.round).join());
        for (const [p, q] of lines) {
          const [l, h] = [Math.min, Math.max].map((m, s) => p.map((v, j) => m(v, q[j]) + (j === 1 ? 0.1 : s ? 0.9 : -0.9)));
          // A belt ends at the edge of a blueprint, thus only what goes in further counts.
          if ([0, 1, 2].every((j) => l[j] < hi[j] - (j === 1 ? 0 : 1) && h[j] > lo[j] + (j === 1 ? 0 : 1))) say("A BELT IN A BLUEPRINT", k, n, p.join(), q.join());
        }
      });
    }
    // Nothing by hand stands in something else, and no belt goes through a post of a rack.
    if (k.startsWith("phase2") || X.PHASE2[k]) {
      const L = { belts: [], splitters: [], posts: [] },
        turn = (l, f) => {
          for (const [t, ...a] of l)
            if (t === "use" && Array.isArray(a[0])) {
              const [q, x, y, z, n = 0] = a;
              turn(q, ([u, v, w]) => {
                for (let i = 0; i < n; i++) [u, w] = [w, -u];
                return f([u + x, v + y, w + z]);
              });
            } else if (t === "belt" && a[2] !== 1200) L.belts.push(a[1].map(([x, z]) => f([x, HIGH[a[0]], z])));
            else if (t === "lift") L.belts.push([a[2], a[3]].map((d) => f([a[0], HIGH[d], a[1]])));
            else if (t === "split4" || t === "merge4") L.splitters.push(f(a.slice(0, 3)));
            else if (t === "b" && a[6] === "slate") {
              const [p, q] = [f(a.slice(0, 3)), f(a.slice(3, 6))];
              L.posts.push(p.map((v, i) => [Math.min(v, q[i]), Math.max(v, q[i])]));
            }
        };
      turn(b.p, (p) => p);
      clashes(L).forEach((q) => say("ONE IN ANOTHER", k, q.what, q.at.join()));
      for (const path of L.belts)
        path.slice(1).forEach((q, i) => {
          const p = path[i],
            [lo, hi] = [0, 1, 2]
              .map((j) => [Math.min(p[j], q[j]), Math.max(p[j], q[j])])
              .reduce(
                ([l, h], [m, n]) => [
                  [...l, m],
                  [...h, n],
                ],
                [[], []],
              );
          if (p[0] !== q[0] && p[2] !== q[2]) return;
          const post = L.posts.find((o) => [0.8, -0.1, 0.8].every((r, j) => lo[j] < o[j][1] - (j === 1 ? 0.1 : -r) && hi[j] + (j === 1 ? 1.3 : r) > o[j][0]));
          if (post) say("BELT IN A POST", k, p.join(), JSON.stringify(post));
        });
    }
    // Where two belts meet, one ends and the other one starts.
    ends.forEach(([p], i) => ends.slice(i + 1).forEach(([q], j) => near(p, q) && j % 2 && say("TWO BELTS MEET HEAD-ON", k, JSON.stringify(p))));
    if (!quiet) console.log("EXAMPLE", k, "belts", ends.length / 2, "open", JSON.stringify(open));
  }
// The left version of a piece is a full reflection: the code knows each kind of part in it, and a second reflection gives the first piece again.
for (const all of [X.RAIL, X.STORE, X.GENERAL, X.STOPS])
  for (const k in all) {
    const b = all[k];
    if (!b.flip || b.mirror) continue;
    for (const q of b.p) if (!X.REFLECT[q[0]]) say("NO REFLECTION FOR THIS PART", k, q[0]);
    const round = (p) =>
        JSON.stringify(
          p.map((q) => q.map((v) => (v === undefined || Object.is(v, -0) ? 0 : v))),
          (_, v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 + 0 : v),
        ),
      twice = X.flip(X.flip(b)).p.map((q, i) => (q[0] === "use" && b.p[i].length < q.length ? q.slice(0, b.p[i].length) : q));
    if (round(twice) !== round(b.p)) say("THE LEFT VERSION IS NOT A REFLECTION", k);
  }
// A pipe turns with a junction, thus each corner is exactly 90 degrees. Also in the parts that a piece uses.
{
  const pipesIn = (p) =>
    p.flatMap(([t, ...a]) => (t === "use" && Array.isArray(a[0]) ? pipesIn(a[0]) : t === "pipe" ? [a[1].map(([x, z]) => [x, 0, z])] : t === "pipeup" ? [a[0]] : []));
  for (const [k, b] of Object.entries({ ...X.POWER, ...X.RAIL, ...X.GENERAL }))
    for (const p of pipesIn(b.p ?? []))
      for (let i = 1; i < p.length - 1; i++) {
        const [u, v] = [i - 1, i].map((n) => p[n + 1].map((e, j) => e - p[n][j]));
        if (Math.abs(u.reduce((sum, e, j) => sum + e * v[j], 0)) > 1e-6) say("PIPE CORNER IS NOT 90 DEGREES", k, JSON.stringify(p[i]));
      }
}
// In each recipe, a pipe starts and ends at the side of the blueprint, at a machine or exactly on a different pipe. If not, the model has no junction there.
for (const it of X.ITEMS) {
  const { b, l, m } = X.partsOf(it),
    S = X.deepOf(it.c),
    W = X.wide(it.c),
    pipes = [
      ...b.filter(([q]) => q.at(-1) === "pipe").map(([[d, ...p]]) => p.slice(0, -1).map(([x, z]) => [x, HIGH[d], z])),
      ...l.filter(([q]) => q[4] === "pipe").map(([[x, z, from, to]]) => [from, to].map((d) => [x, HIGH[d], z])),
    ],
    on = (e, p) => p.slice(1).some((q, i) => e.every((v, j) => v >= Math.min(p[i][j], q[j]) - 1e-6 && v <= Math.max(p[i][j], q[j]) + 1e-6)),
    // The end of a pipe is at the side of a machine, on the floor.
    touches = ([x, , z]) => m.some((q) => MW[q.k] && Math.max(Math.abs(x - q.x) - q.w / 2, Math.abs(z - q.z) - q.l / 2) < 0.01);
  pipes.forEach((p, i) =>
    [p[0], p.at(-1)].forEach((e) => {
      if (![0, W].includes(e[0]) && ![0, S].includes(e[2]) && !touches(e) && !pipes.some((q, j) => i !== j && on(e, q))) say("A PIPE LEADS NOWHERE", it.id, JSON.stringify(e));
    }),
  );
}
// Each lane has an item of the game, by the name that the recipes use, and the product is on one of them.
{
  const known = new Set(Object.values(RC).flatMap(([inputs, , made, by]) => [...Object.keys(inputs), made, ...(by ? [by[0]] : [])]));
  for (const it of X.ITEMS) {
    const lanes = X.lanesOf(it);
    for (const q of lanes) if (!known.has(q.item)) say("NOT AN ITEM", it.id, q.item);
    if (!lanes.some((q) => q.way === "Out" && q.item === X.makes(Object.values(it.s).at(-1)[0]))) say("THE PRODUCT HAS NO LANE", it.id);
  }
}
// The second output of an item is the one of its recipes.
for (const it of X.ITEMS) {
  const made = {};
  for (const [r, o] of Object.values(it.s)) {
    const [, out, , by] = RC[r];
    if (by) made[by[0]] = (made[by[0]] || 0) + (by[1] * o) / out;
  }
  const [n, v] = it.by || [];
  const other = Object.keys(made).filter((k) => k !== n && !X.flow(it).i[k]);
  if (other.length || (n && !(Math.abs(made[n] - v) < 0.01))) say("SECOND OUTPUT", it.id, JSON.stringify(made), JSON.stringify(it.by));
}
// A piece with a number of belts or pipes is a blueprint of its own for each number.
// Each choice on a card leads to one of the versions of that button, and a version opens itself.
for (const [k, b] of Object.entries(X.PIECES))
  if (b.versions) {
    const all = X.versionsOf(b),
      names = b.versions.map(([n]) => n),
      known = Object.values(X.PIECES)
        .flatMap((q) => q.versions || [])
        .map(([n]) => n);
    if (new Set(names).size !== names.length) say("A VERSION IS THERE TWICE", k, names);
    all.forEach((v, i) => v.n !== names[i] && say("A VERSION HAS A DIFFERENT NAME", k, v.n, names[i]));
    for (const v of all) {
      if (b.make(...v.version).n !== v.n) say("A VERSION OPENS A DIFFERENT ONE", k, v.n);
      v.opts.forEach(([t, l], i) =>
        l.forEach((x) => {
          const w = v.make(...v.opts.map((q, j) => (i === j ? x : q[2])));
          if (!known.includes(w.n) || w.opts[i][2] !== x) say("A CHOICE DOES NOT WORK", k, v.n, t, x);
        }),
      );
    }
  }
// The utility bridges: Auto Connect must be able to join the pieces. Each belt has an end at both edges of its piece, at the place where the next piece starts, and the gap in the tube is 16 m at the most.
{
  const flat = (p, y = 0) =>
      p.flatMap(([t, ...a]) =>
        t === "use"
          ? flat(a[0], y + a[2])
          : t === "beltup"
            ? [a[0], a[1]].map((e) => [e[0], e[1], e[2]])
            : t === "pipeup"
              ? [a[0][0], a[0].at(-1)]
              : t === "belt" || t === "pipe"
                ? [a[1][0], a[1].at(-1)].map(([x, z]) => [x, y + 1, z])
                : [],
      ),
    far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  for (const shape of ["straight", "short", "up", "down", "corner", "entry", "exit"])
    for (const type of ["Full", "Two", "Belts", "Pipes"])
      for (const n of type === "Two" ? [2, 3] : [1, 2, 3]) {
        const L = X.BRIDGE(shape, type, n),
          lanes = type === "Pipes" ? X.deckLanes(0, n) : X.deckLanes(n, 0),
          // The Entry and the Exit with the lifts that a person builds in them.
          E = flat([...L.list, ...(L.hand ?? [])]),
          [a, b] = [[L.from], [L.exit[1]]],
          want = [...a.flatMap((y) => lanes.map((z) => [0, y + 1, z])), ...b.flatMap((y) => lanes.map((z) => (L.exit[3] ? [16 - z, y + 1, 16] : [L.exit[0], y + 1, z])))];
        if (E.length !== want.length && !L.hand) say("A UTILITY BRIDGE HAS THE WRONG NUMBER OF BELTS", shape, type, n);
        for (const w of want) if (!E.some((e) => far(e, w) < 0.01)) say("A LANE OF A UTILITY BRIDGE HAS NO BELT AT THE EDGE", shape, type, n, w);
      }
  // Pieces with the same load join, whatever their shapes and sides are: at both ends, each lane has the same kind of line in the same direction. In a corner, a pipe and a belt stay 2 m apart.
  {
    const open = (p, y = 0) =>
        p.flatMap(([t, ...a]) => {
          if (t === "use") return open(a[0], y + a[2]);
          const l = t === "belt" || t === "pipe" ? a[1].map(([x, z]) => [x, y + 1, z]) : t === "beltup" ? [a[0], a[1]] : t === "pipeup" ? a[0] : [];
          return l.length
            ? [
                [t, l[0], "in"],
                [t, l.at(-1), "out"],
              ].map(([t, q, way]) => (/pipe/.test(t) ? ["pipe", q, ""] : ["belt", q, way]))
            : [];
        }),
      // The lane is the distance from the left edge, in the direction of travel.
      sides = {
        ubcorner: [([x, , z]) => (x === 0 ? ["start", z] : z === 16 ? ["end", 16 - x] : 0), ([x, , z]) => (x === 0 ? ["start", z - 8] : z === 0 ? ["end", x - 8] : 0)],
      },
      far = { ubshort: 8, ubentry: 8, ubexit: 8 },
      // In these, a person builds the lines on the ground.
      only = { ubentry: "end", ubexit: "start" },
      seen = {};
    for (const k of ["ubridge", "ubshort", "ubup", "ubdown", "ubcorner", "ubentry", "ubexit"])
      for (const v of X.versionsOf(X.GENERAL[k]))
        (sides[k] || [([x, , z]) => (x === 0 ? ["start", z] : x === (far[k] || 32) ? ["end", z] : 0)]).forEach((place, i) => {
          const { p } = i ? X.flip(v) : v,
            got = open(p)
              .flatMap(([kind, q, way]) => {
                const e = place(q.map((n) => Math.round(n * 1000) / 1000));
                return e ? [[...e, kind, kind === "belt" ? (way === "in") === (e[0] === "start") : ""].join(" ")] : [];
              })
              .sort()
              .join();
          const load = v.version.join();
          seen[load] ??= got;
          const want = seen[load]
            .split(",")
            .filter((l) => !only[k] || l.startsWith(only[k]))
            .join();
          if (got !== want) say("PIECES WITH THE SAME LOAD DO NOT JOIN", v.n, i, got, want);
          if (got.split(",").filter(Boolean).length !== (only[k] ? 1 : 2) * (v.version[0] + v.version[1])) say("A PIECE HAS THE WRONG NUMBER OF LINES", v.n, i, got);
          if (k === "ubcorner") {
            const on = (kind) => p.filter(([t]) => t === kind).map((q) => q[2]);
            for (const b of on("belt"))
              for (const w of on("pipe"))
                for (const [x, z] of b)
                  for (let j = 1; j < w.length; j++) {
                    const d = [0, 1].map((n) => Math.max(Math.min(w[j - 1][n], w[j][n]) - [x, z][n], [x, z][n] - Math.max(w[j - 1][n], w[j][n]), 0));
                    if (Math.hypot(...d) < 1.99) say("A BELT IS TOO CLOSE TO A PIPE", v.n, i, x, z);
                  }
          }
        });
  }
  // The end of a utility line works at any height: a lift hangs in the frame, 1 m in front of the end of each belt, and it has a length that the game permits.
  {
    const { opts, make } = X.GENERAL.ubend;
    for (const way of opts[0][1])
      for (const high of opts[1][1])
        for (const [belts, pipes] of [
          [1, 0],
          [2, 1],
          [3, 0],
          [0, 3],
        ]) {
          const all = make(way, high, belts, pipes).p.flatMap(([t, l, x]) => (t === "use" && Array.isArray(l) ? l.map((q) => [x, q]) : [])),
            // The place of the edge of the deck is x = 0.
            lifts = all.filter(([, [t]]) => t === "riser").map(([x, [, a, z, y0, y1]]) => [way === "Down" ? x + a : -x - a, z, Math.abs(y1 - y0)]);
          if (lifts.length !== belts) say("A BELT HAS NO LIFT AT THE END OF A UTILITY LINE", way, high, belts);
          for (const [x, z, long] of lifts)
            if (x !== 5 || !X.deckLanes(belts, pipes).includes(z) || Math.abs(long - high - 1) > 0.01 || high < 4 || high > 48)
              say("A LIFT DOES NOT FIT AT THE END OF A UTILITY LINE", way, high, x, z, long);
        }
  }
  for (const n of X.GENERAL.longbridge.opts[0][1])
    for (const u of X.GENERAL.longbridge.opts[1][1])
      for (const v of X.GENERAL.longbridge.opts[2][1])
        for (const C of X.GENERAL.longbridge.make(n, u, v).chains)
          C.at.forEach((q, i) => {
            const next = C.at[i + 1];
            if (!next) return;
            const g = q.L.tube && next.L.tube && far(q.to(q.L.tube.at(-1)), next.to(next.L.tube[0]));
            if (g > 16) say("AUTO CONNECT CANNOT JOIN THE TUBE", n, u, v, q.k, next.k, g);
          });
  // On a stack, each piece of the upper deck stands on the top beams of a piece of the lower one, at the same place.
  for (const u of X.GENERAL.longbridge.opts[1][1].slice(1)) {
    const [C, D] = X.GENERAL.longbridge.make(4, u, "Nothing").chains,
      foot = (q, h) => q.to([0, h, 0]).join(" "),
      high = (q) => (/entry|exit/.test(q.k[0]) ? 20 : 4),
      tops = new Set(D.at.map((q) => foot(q, high(q))));
    if (C.at.length !== D.at.length) say("A STACK HAS DIFFERENT ENDS", u);
    for (const q of C.at) if (!tops.has(foot(q, 0))) say("A PIECE OF THE UPPER DECK STANDS ON NOTHING", u, q.k[0], foot(q, 0));
  }
  // At a station and a port with utility bridges, each belt runs in one direction all the way: at each joint, one belt ends and the next one starts. Each car has a belt or a pipe that goes to the far end, and its direction there is correct.
  const ends = (list, x0, y0, z0, q) => {
    const [c, s] = [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ][q || 0];
    const place = ([x, y, z]) => [x0 + x * c + z * s, y0 + y, z0 + z * c - x * s].map((v) => Math.round(v * 10) / 10).join(" ");
    return list.flatMap(([t, ...a]) =>
      t === "belt" || t === "pipe"
        ? [[[a[1][0], a[1].at(-1)].map(([x, z]) => place([x, 0, z])), t]]
        : t === "pipeup"
          ? [[[a[0][0], a[0].at(-1)].map(([x, y, z]) => place([x, y - 1, z])), "pipe"]]
          : t === "use" && Array.isArray(a[0]) && !a[0].nm
            ? ends(a[0], x0, y0 + a[2], z0, q)
            : [],
    );
  };
  const joints = (name, p, z0, far, cars) => {
    const all = p
        .flatMap((v) => (v[0] === "use" && Array.isArray(v[1]) ? ends(v[1], ...v.slice(2, 6)) : ends([v], 0, 0, 0, 0)))
        .filter(([e]) => e.every((q) => +q.split(" ")[2] >= z0)),
      starts = new Map(all.map(([[a], t]) => [a, t])),
      stops = new Map(all.map(([[, b], t]) => [b, t]));
    if (starts.size !== all.length || stops.size !== all.length) say("TWO BELTS MEET HEAD ON", name);
    // Each group of three cars has a deck, and a lane without a car is empty.
    for (let c = 0; 3 * c < cars.length; c++) {
      const g = cars.slice(3 * c, 3 * c + 3),
        pipes = g.filter((k) => k === "Fluid").length,
        lanes = X.deckLanes(g.length - pipes, pipes);
      for (const z of X.LANE) {
        const e = `${far} 16 ${z0 + 8 * c + z}`,
          K = g[lanes.indexOf(z)];
        if (!K) {
          if (starts.has(e) || stops.has(e)) say("A BELT WITHOUT A CAR", name, c, z);
          continue;
        }
        const [l, t] = K === "Unload" ? [stops, "belt"] : [starts, K === "Fluid" ? "pipe" : "belt"];
        if (l.get(e) !== t) say("A CAR HAS NO BELT IN ITS DIRECTION", name, c, z, K);
      }
    }
    // The two belts of the aisle and the lifts: each end at x = far + 72 is a start and a stop.
    for (const [[a, b]] of all)
      for (const e of [a, b]) if (+e.split(" ")[0] === far + 72 && e.split(" ")[1] === "0" && !(starts.has(e) && stops.has(e))) say("A BELT TURNS AROUND AT THE LIFTS", name, e);
    for (const [[a, b]] of all) for (const e of [a, b]) if (+e.split(" ")[0] === far + 32 && !(starts.has(e) && stops.has(e))) say("A BELT TURNS AROUND AT A JOINT", name, e);
  };
  for (let a = 0; a < 6; a++)
    for (let b = 0; a + b < 6; b++)
      for (let c = 0; a + b + c < 6; c++) {
        if (!(a + b + c)) continue;
        const o = X.carOrder(a, b, c),
          count = (K) => o.filter((k) => k === K).length;
        if (count("Load") !== a || count("Unload") !== b || count("Fluid") !== c) say("THE CARS ARE WRONG", a, b, c, o);
        joints("station " + [a, b, c], X.RAIL.station.make(a, b, c, "Utility Line").p, 48, o.length > 1 ? -56 : -72, o);
      }
  for (const K of X.RAIL.port.opts[1][1]) joints("port " + K, X.RAIL.port.make(1, K, "On").p, 48, -32, X.TRIO[K]);
  // No tube goes through a belt or a pipe in the aisle. A tube has a radius of 1 m. A belt with its items is 1.5 m high, and the junction of a pipe goes up to 2.9 m, both on a floor of 1 m.
  const tubeClear = (name, { p }) => {
    const lines = p.filter(([t]) => t === "belt" || t === "pipe").map(([t, , l]) => [t === "belt" ? 3.5 : 4.9, l]),
      off = (v, a, b) => Math.max(Math.min(a, b) - v, v - Math.max(a, b), 0);
    for (const [t, tube] of p)
      if (t === "path")
        for (let i = 1; i < tube.length; i++)
          for (let k = 0; k <= 8; k++) {
            const [x, y, z] = tube[i].map((v, j) => tube[i - 1][j] + ((v - tube[i - 1][j]) * k) / 8);
            if (lines.some(([low, l]) => y < low && l.slice(1).some((b, j) => Math.hypot(off(x, l[j][0], b[0]), off(z, l[j][1], b[1])) < 2)))
              return say("A TUBE GOES THROUGH A BELT OR A PIPE", name, x, y, z);
          }
  };
  for (const n of X.RAIL.port.opts[0][1]) for (const K of X.RAIL.port.opts[1][1]) tubeClear("port " + [n, K], X.RAIL.port.make(n, K, "On"));
  for (let a = 0; a < 6; a++)
    for (let b = 0; a + b < 6; b++) for (let c = 0; a + b + c < 6; c++) if (a + b + c) tubeClear("station " + [a, b, c], X.RAIL.station.make(a, b, c, "Utility Line"));
  for (const n of [1, 2, 3, 4])
    for (const [way, even] of [
      ["Smelters", "Off"],
      ["Utility Line", "On"],
    ])
      tubeClear(`station ${n} ${way}`, X.RAIL.station.make(n, 0, 0, way, even));
  for (const n of [1, 2, 3]) tubeClear("farmine " + n, X.GENERAL.farmine.make(n));
  // In a port with utility bridges, each line has one utility bridge of its own.
  for (const n of X.RAIL.port.opts[0][1])
    for (const K of X.RAIL.port.opts[1][1]) {
      const m = X.RAIL.port
        .make(n, K, "On")
        .uses.filter((q) => /^(Two-Way )?Utility Bridge (Entry|Exit) (x\d( Back)?|(\d Belts? )?\d Pipes?)$/.test(q[1]))
        .reduce((s, q) => s + q[0], 0);
      if (m !== n) say("A LINE OF THE PORT HAS NO UTILITY BRIDGE", n, K, m);
    }
  // Decks next to each other end at the same place.
  const [C, E] = X.GENERAL.longbridge.make(4, "Nothing", "Belt Deck").chains;
  if (far(C.end, E.end) !== 8) say("THE DECKS DO NOT STAY SIDE BY SIDE", C.end, E.end);
}
// The balancers. No part touches a different one, and each part is above the floor and below the next floor. Each link starts and ends at a free side of a splitter or a merger, and a lift is 4 m at the least.
// The flow: each Out gets the same part of each In, and no belt inside has more than one full belt, if the Outs can take all of it.
{
  const SIDES = [
      [2, 0],
      [0, 2],
      [-2, 0],
      [0, -2],
    ],
    B = X.BALANCERS;
  for (const id in B) {
    const { long, wide, units, links, side } = B[id],
      [n, m] = id.split("-").map(Number),
      boxes = [],
      used = new Set(),
      // A belt is 1.9 m wide, and a splitter or a lift touches it only at its end.
      box = (who, l0, l1, x0, x1, z0, z1) => boxes.push([who, l0, l1 + 1, x0, x1, z0, z1]);
    for (const k in units) {
      const [x, z, l] = units[k];
      box(k, l, l, x - 2, x + 2, z - 2, z + 2);
    }
    links.forEach(([from, to, parts], i) => {
      // The place and the level at the start and the end of the link.
      let [p, l] = /^In/.test(from) ? [[0, side.In[from.at(-1) - 1]], 0] : [null, units[from][2]];
      const touch = (k, q, level) => {
        const [x, z, h] = units[k],
          s = SIDES.findIndex(([u, v]) => x + u === q[0] && z + v === q[1]);
        if (s < 0 || h !== level || used.has(k + s)) say("A LINK MISSES ITS SIDE", id, from, to, k);
        used.add(k + s);
      };
      parts.forEach((q, j) => {
        const lift = q.length === 4;
        if (!lift) {
          const [level, w] = q;
          if (p && (w[0][0] !== p[0] || w[0][1] !== p[1])) say("A BELT DOES NOT START AT THE LAST PART", id, from, to);
          if (!p) touch(from, w[0], level);
          if (level !== l) say("A BELT IS AT A DIFFERENT LEVEL", id, from, to);
          w.slice(1).forEach((e, c) => {
            const s = w[c],
              slant = s[0] !== e[0] && s[1] !== e[1],
              // In the game, a belt goes 1 m into the block of a splitter and into that of a lift.
              into = (k) => +(k ? c === w.length - 2 && (!!parts[j + 1] || !!units[to]) : c === 0 && (j > 0 || !!units[from])),
              alongZ = (k) => w[k][0] === w[k + 1][0],
              turnAt = (k) => +(k > 0 && k < w.length - 1 && alongZ(k - 1) !== alongZ(k)),
              d = Math.abs(s[0] - e[0]) + (slant ? 0 : Math.abs(s[1] - e[1])) + into(1) + (slant ? 0 : into(0));
            // A turn has a radius of 2 m. A belt that changes its lane has two turns.
            if (slant ? X.laneRadius(d, e[1] - s[1]) < 2 : d < Math.max(1, 2 * (turnAt(c) + turnAt(c + 1)))) say("A BELT IS TOO SHORT", id, from, to, d);
            // A belt that changes its lane is not in the whole area between its ends, so it has a box for each piece of its bends.
            const points = slant ? [s, ...X.laneChange(s, e)] : [s, e];
            points.slice(1).forEach(([x, z], k) => {
              const [u, v] = points[k],
                [wx, wz] = u === x ? [0.95, 0] : [0, 0.95];
              box("link" + i, level, level, Math.min(u, x) - wx, Math.max(u, x) + wx, Math.min(v, z) - wz, Math.max(v, z) + wz);
            });
          });
          p = w.at(-1);
          if (j === parts.length - 1 && units[to]) touch(to, p, level);
        } else {
          const [x, z, a, b] = q,
            // The side of the lift where a splitter or a merger touches it, with the level of that end.
            meets = (k) => {
              const [u, v, h] = units[k],
                d = SIDES.find(([e, f]) => u + e * 1.5 === x && v + f * 1.5 === z);
              return d ? touch(k, [u + d[0], v + d[1]], h === (k === from ? a : b) ? h : -1) : say("A LIFT DOES NOT TOUCH", id, from, to, k);
            };
          if (Math.abs(a - b) < 2 || a !== l) say("A LIFT IS WRONG", id, from, to);
          if (p && Math.abs(p[0] - x) + Math.abs(p[1] - z) !== 1) say("A BELT DOES NOT MEET ITS LIFT", id, from, to);
          if (!p) meets(from);
          box("link" + i, Math.min(a, b), Math.max(a, b), x - 1, x + 1, z - 1, z + 1);
          l = b;
          const next = parts[j + 1];
          if (next) {
            p = next[1][0];
            if (Math.abs(p[0] - x) + Math.abs(p[1] - z) !== 1) say("A LIFT DOES NOT MEET ITS BELT", id, from, to);
          } else meets(to);
        }
      });
      if (/^Out/.test(to) && (p[0] !== long || l !== 0 || p[1] !== side.Out[to.at(-1) - 1])) say("AN OUT IS NOT AT THE EDGE", id, to);
    });
    boxes.forEach((u, i) => {
      if (u[1] < 0 || u[2] > 7 || u[3] < 0 || u[4] > long || u[5] < 0 || u[6] > wide) say("THE BALANCER IS TOO LARGE", id, u);
      boxes.slice(i + 1).forEach((v) => u[0] !== v[0] && hit(u, v) && say("THE BALANCER TOUCHES ITSELF", id, u, v));
    });
    // The lanes are those of a deck, and of a second deck beside it for a fourth belt.
    const lanes = (k) => [...X.deckLanes(Math.min(k, 3), 0), ...(k > 3 ? [12] : [])].join();
    if (side.In.join() !== lanes(n) || side.Out.join() !== lanes(m)) say("A BELT IS IN A DIFFERENT LANE", id, side);
    // Each set of full Ins that the Outs can take.
    for (let set = 1; set < 2 ** n; set++) {
      const on = Array.from({ length: n }, (_, i) => +!!(set & (2 ** i))),
        sum = on.reduce((s, v) => s + v, 0),
        flow = (k) => (k.startsWith("In") ? on[k.at(-1) - 1] : links.filter((q) => q[1] === k).reduce((s, q) => s + link(q[0]), 0)),
        link = (k) => (k[0] === "S" ? flow(k) / links.filter((q) => q[0] === k).length : flow(k));
      for (let o = 1; o <= m; o++) if (Math.abs(flow("Out " + o) - sum / m) > 1e-9) say("THE OUTS ARE NOT EQUAL", id, on, o);
      if (sum <= m) for (const q of links) if (link(q[0]) > 1 + 1e-9) say("A BELT INSIDE IS TOO FULL", id, on, q);
    }
  }
}
// At a station with a balancer, the tube goes above all parts of the balancer. A tube has a radius of 1 m.
for (const L of [2, 3, 4]) {
  const { units, links, long } = X.BALANCERS[`${L}-${L}`],
    boxes = [
      ...Object.values(units).map(([x, z, l]) => [x - 2, x + 2, z - 2, z + 2, 3 + 2 * l]),
      ...links
        .flatMap((q) => q[2])
        .map((q) =>
          q.length === 4
            ? [q[0] - 1, q[0] + 1, q[1] - 1, q[1] + 1, 3 + 2 * Math.max(q[2], q[3])]
            : [
                Math.min(...q[1].map((e) => e[0])) - 1,
                Math.max(...q[1].map((e) => e[0])) + 1,
                Math.min(...q[1].map((e) => e[1])) - 1,
                Math.max(...q[1].map((e) => e[1])) + 1,
                2.5 + 2 * q[0],
              ],
        ),
    ];
  for (const [t, tube] of X.RAIL.station.make(L, 0, 0, "Utility Line", "On").p)
    if (t === "path")
      tube.slice(1).forEach((e, i) => {
        for (let k = 0; k <= 10; k++) {
          const [x, y, z] = e.map((v, j) => tube[i][j] + ((v - tube[i][j]) * k) / 10),
            [u, w] = [x - 16 + long, z - 48],
            b = boxes.find((q) => u > q[0] && u < q[1] && w > q[2] - 1 && w < q[3] + 1 && y - 1 < q[4]);
          if (b)
            return say(
              "THE TUBE HITS THE BALANCER",
              L,
              [u, y, w].map((v) => +v.toFixed(1)),
              b,
            );
        }
      });
}
// The order of the guide. Each piece is in one chapter, each chapter is in the menu, and a design comes after all the blueprints that it uses. The categories in the game are the parts of the menu.
{
  const head = fs.readFileSync(GUIDE + "chapters/00-head.html", "utf8"),
    part = Object.fromEntries([...head.matchAll(/<a href="#(\w+)">([A-Z]\w+)<\/a>/g)].map((m) => [m[1], m[2]])),
    menu = [...head.matchAll(/<div class="scroll sub" data-p="#(\w+)"[^>]*>(.*?)<\/div>/g)].flatMap((m) => [...m[2].matchAll(/href="#([\w-]+)"/g)].map((q) => [q[1], m[1]])),
    top = Object.fromEntries([...head.match(/class="scroll top">(.*?)<\/div>/)[1].matchAll(/href="#(\w+)">(\w+)</g)].map((m) => [m[1], m[2]])),
    // The factory of Phase 2 is inside the Phases chapter.
    place = (c) => menu.findIndex((q) => q[0] === (c === "phase2" ? "phases" : c)),
    all = Object.keys(X.CHAPTERS).flatMap((c) => X.groupsOf(c).flatMap((q) => q[1].map((k) => [k, c]))),
    home = Object.fromEntries(all),
    byName = Object.fromEntries(
      Object.entries(X.PIECES)
        .filter(([, b]) => !b.ex)
        .flatMap(([k, b]) => X.versionsOf(b).map((v) => [v.n, k])),
    ),
    // The same piece for fluid shares the button of the normal one.
    chapterOf = (k) => home[k] || (/f$/.test(k) && home[k.slice(0, -1)]);
  if (!Object.keys(part).length || all.length !== Object.keys(home).length) say("A PIECE IS IN TWO CHAPTERS");
  for (const k in X.PIECES) if (!chapterOf(k)) say("NOT IN A CHAPTER", k);
  for (const [k, c] of all) {
    if (!X.PIECES[k]) say("NO SUCH PIECE IN A CHAPTER", k, c);
    if (place(c) < 0) say("THE CHAPTER IS NOT IN THE MENU", c);
    for (const [, name] of X.PIECES[k]?.uses || []) {
      const u = byName[name] || byName[name.replace(/ (Right|Left)$/, "")],
        from = u ? chapterOf(u) : ITEMS.some((i) => X.blueprintName(i) === name) ? "blueprints" : name === X.PIECES[k].n ? c : 0;
      if (!from) say("NO HOME FOR", name, "in", k);
      else if (place(from) > place(c)) say("USED BEFORE ITS CHAPTER", name, "is in", from, "but", X.PIECES[k].n, "is in", c);
    }
  }
  for (const [name, , , subs] of X.FOLDERS)
    for (const l of Object.values(subs))
      for (const k of Array.isArray(l) ? [] : Object.keys(l)) {
        const p = top[menu[place(chapterOf(k))][1]];
        if (p !== name) say("THE FOLDER IS NOT THE PART OF THE MENU", k, name, p);
      }
  // A link that opens a piece goes to the chapter that has the piece.
  for (const f of ["chapters", "data"].flatMap((d) => fs.readdirSync(GUIDE + d).map((n) => `${d}/${n}`)))
    for (const m of fs.readFileSync(GUIDE + f, "utf8").matchAll(/href="#([\w-]+)"[^>]*?data-go="(\w+) (\w+)/g))
      if (m[2] !== "phases" && m[2] !== "blueprints" && (home[m[3]] !== m[2] || m[1] !== m[2])) say("WRONG LINK", f, m[0]);
  // A link with a version names every choice that has no default.
  for (const f of fs.readdirSync(GUIDE + "data"))
    for (const [link, k, version] of fs.readFileSync(GUIDE + "data/" + f, "utf8").matchAll(/data-go="\w+ (\w+) ((?:\$\{[^}]*\}|[^"$])+)"/g))
      if (X.PIECES[k]?.make && version.split(",").length < X.PIECES[k].make.length) say("A LINK DOES NOT NAME EVERY CHOICE", f, link);
}
// No chapter uses something that comes later. Only the intro (summary) looks ahead. The first band of a part can name the chapters of that part.
// This looks at the links, at the names of the pieces and at the subjects below, in the text of each chapter and on each card with each choice.
{
  const html = fs
      .readdirSync(GUIDE + "chapters")
      .filter((f) => /^\d/.test(f))
      .sort()
      .map((f) => fs.readFileSync(GUIDE + "chapters/" + f, "utf8"))
      .join("\n")
      .replace(/<style>[^]*?<\/style>|<nav[^]*?<\/nav>/g, ""),
    chapters = html.split(/(?=<(?:section|header) class="band[^"]*" id=")/).filter((s) => /^<(section|header)/.test(s)),
    idOf = (s) => s.match(/id="([\w-]+)"/)[1],
    order = chapters.map(idOf),
    // Each id in a chapter, with the place of that chapter.
    at = Object.fromEntries(chapters.flatMap((s, i) => [...s.matchAll(/id="([\w-]+)"/g)].map((m) => [m[1], i]))),
    head = fs.readFileSync(GUIDE + "chapters/00-head.html", "utf8"),
    menu = [...head.matchAll(/<div class="scroll sub" data-p="#(\w+)"[^>]*>(.*?)<\/div>/g)].map((m) => [m[1], [...m[2].matchAll(/href="#([\w-]+)"/g)].map((q) => q[1])]),
    // The last chapter that a chapter can name: itself, or for the first band of a part the last one of that part.
    last = (c) => Math.max(at[c], ...(menu.find(([p, l]) => p === c && l[0] !== c)?.[1] || []).map((k) => at[k])),
    // Subjects of the guide. A word of the game that needs no explanation, such as train or storage, is not here.
    SUBJECTS = {
      aisle: "rows",
      rack: "logistics",
      balancer: "balancers",
      pylon: "hypertubes",
      hypertube: "hypertubes",
      "utility (bridge|line)": "bridges",
      railway: "track",
      "phase \\d": "phases",
    },
    // One button can have blueprints with different names, such as Utility Bridge and Belt Deck. Their names here are without the number of belts.
    baseNames = (b) => (b.versions ? [...new Set(X.versionsOf(b).map((v) => v.n.replace(/ (x\d|\d (Belt|Pipe)|Hypertube Only).*$/, "")))] : [b.n]),
    names = Object.keys(X.CHAPTERS).flatMap((c) => X.groupsOf(c).flatMap((q) => q[1].flatMap((k) => baseNames(X.PIECES[k]).map((n) => [n, c])))),
    // The longest names first, so that Port Walkway does not count as Walkway.
    known = names.sort((a, b) => b[0].length - a[0].length),
    look = (c, where, text) => {
      for (const [, a] of text.matchAll(/href="#([\w-]+)"/g)) if (at[a] > last(c)) say("A LINK TO A LATER CHAPTER", where, a);
      let plain = text.replace(/<[^>]*>/g, "").replace(/\s+/g, " ");
      for (const [n, from] of known) {
        const r = new RegExp(`\\b${n}s?\\b`, "g");
        // A name of one word, such as Switch, can be a normal word at the start of a sentence.
        if (n.includes(" ") && at[from] > last(c) && r.test(plain)) say("A NAME FROM A LATER CHAPTER", where, n);
        if (n.includes(" ")) plain = plain.replace(r, "");
      }
      for (const [w, from] of Object.entries(SUBJECTS)) if (at[from] > last(c) && new RegExp(`\\b${w}s?\\b`, "i").test(plain)) say("A SUBJECT FROM A LATER CHAPTER", where, w);
    },
    // All text of a piece. p is the model.
    words = (o) => (typeof o === "string" ? [o] : o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => (k === "p" || k === "label" ? [] : words(v))) : []);
  if (order.join() !== ["summary", ...menu.flatMap(([p, l]) => [p, ...l.filter((k) => k !== p)])].join()) say("THE MENU IS NOT IN THE ORDER OF THE CHAPTERS", order);
  // The filter with the phases of the game is in the Blueprints chapter.
  for (const s of chapters) if (idOf(s) !== "summary") look(idOf(s), idOf(s), s.replace(/<div class="grp ctl" id="phase-filter">.*?<\/div>/, ""));
  for (const c in X.CHAPTERS)
    for (const k of X.groupsOf(c).flatMap((q) => q[1])) {
      const b = X.PIECES[k],
        all = [b, ...(b.opts || []).flatMap(([, l], i) => l.map((v) => b.make(...b.opts.map((q, j) => (i === j ? v : q[2])))))];
      look(c === "phase2" ? "phases" : c, b.n, [...new Set([...all.flatMap(words), ...(b.ex ? [] : words(X.saveAs(b)))])].join(" ¦ "));
    }
  for (const i of [...Object.values(BLUEPRINTS), ...ITEMS]) look("blueprints", i.name || i.n, i.note || "");
  for (const id in DESIGNS) for (const s of DESIGNS[id]) look("designs", id, s.note || "");
}
// The frames use real beams. A beam is 1 m thick, an angled one can be the 0.8 m side of a metal beam, and a rail is thin. Each height on a card is a part of the model, at whole meters.
{
  // The parts of a piece with the pieces in it, at their heights. The turns are not necessary.
  const flat = (p, y = 0) => p.flatMap((q) => (q[0] !== "use" ? [[q, y]] : Array.isArray(q[1]) ? flat(q[1], y + q[3]) : []));
  for (const all of [X.GENERAL, X.STORE, X.STOPS, X.RAIL])
    for (const k in all) {
      const b = all[k],
        l = flat(b.p),
        base = b.base ?? 1;
      for (const [q] of l) if (q[0] === "beam" && q[3] > 0.25 && q[3] < 0.8) say("A BEAM IS TOO THIN", k, q);
      for (const [n, lo, hi, , , mid] of b.heights || []) {
        const parts = l
            .map(([q, y]) => [q[0] === "ladder" ? ["b", q[1], q[2], q[3], q[1], q[2] + q[4], q[3]] : q, y])
            .filter(([q]) => q[0] === "b" && !["dark", "light"].includes(q[7])),
          ends = (i, v) => parts.some(([q, y]) => Math.abs(q[i] + y - base - v) < 0.01);
        // An outlet is not a solid part, thus only its middle counts.
        if (/outlet/.test(n)) {
          if (!l.some(([q, y]) => q[0] === "outlet" && q[2] + y === base + mid)) say("A HEIGHT IS NOT IN THE MODEL", k, n);
          continue;
        }
        if ((mid ? mid % 1 || mid !== (lo + hi) / 2 : lo % 1 || hi % 1) || !ends(2, lo) || !ends(5, hi)) say("A HEIGHT IS NOT IN THE MODEL", k, n, lo, hi);
        if (/beam/i.test(n) && !mid) say("A BEAM NEEDS ITS MIDDLE", k, n);
        if (/beam/i.test(n) && hi - lo !== 1) say("A BEAM IS NOT 1 m THICK", k, n);
      }
    }
}
// The game paints whole foundations only, thus there is no thin strip on a floor. A catwalk is 0.2 m thick.
for (const all of [X.GENERAL, X.STORE, X.STOPS, X.RAIL])
  for (const k in all) for (const q of all[k].p) if (q[0] === "b" && q[7] === "path" && q[5] - q[2] < 0.15) say("A STRIP ON A FLOOR", k, q);
// Each blueprint has all the details for its save, a name of its own, and a name that the game accepts.
{
  const names = [];
  const look = (b, side) => {
    const s = X.saveAs(b, side);
    if (!s) return say("NO FOLDER", b.n);
    names.push(s.name);
    if (/['<>:"/\\|?*×]|^[ .]|[ .]$/.test(s.name)) say("THE GAME DOES NOT ACCEPT THE NAME", s.name);
    if (s.name.split(/[ -]/).some((w) => /^[a-z]/.test(w) && !/^(and|of|a|x\d)$/.test(w))) say("NOT IN TITLE CASE", s.name);
    if ([s.icon, s.color, ...s.text].some((q) => !q || /undefined|NaN/.test(q))) say("A DETAIL IS MISSING", s.name);
  };
  factoryLayouts().forEach((q) => look(q));
  for (const all of [X.GENERAL, X.STORE, X.POWER, X.STOPS, X.RAIL])
    for (const b of Object.values(all).flatMap(X.versionsOf)) if (!b.ex) (b.flip ? ["Right", "Left"] : [""]).forEach((side) => look(b, side));
  const twice = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
  if (twice.length) say("SAME NAME TWICE", twice);
}
GAME_PROBLEMS.forEach((p) => say(...p));
// The download has fixed files, so that no blueprint changes by accident. A change is only right if somebody ran the command and committed the files.
{
  const list = changed(GAME_FILES);
  if (list.length)
    say(
      "BLUEPRINT FILES CHANGED",
      `${list.length} files are not as in blueprints/factory, blueprints/chained and blueprints/general. If that is right, run npm run blueprints:`,
      list.slice(0, 10).join(", "),
    );
  if (categoriesChanged()) say("CATEGORIES CHANGED", "blueprints/categories.json is not right for the folders of the guide. Run npm run blueprints.");
}
// The arrows on the splitters and the mergers: a splitter has one belt in, and a merger has one belt out. Those of the racks have no belts yet.
{
  const walk = (list, name) => {
    const lines = linesOf(list);
    for (const [k, ...a] of list) {
      if (k === "use" && Array.isArray(a[0])) walk(a[0], a[0].nm ?? name);
      if (k !== "split4" && k !== "merge4") continue;
      const ports = splitterPorts(a.slice(0, 3), lines, a[3], k === "merge4"),
        single = ports.filter((p) => p.out === (k === "merge4")).length;
      if (ports.length && (single !== 1 || ports.length < 2)) say("WRONG ARROWS", name, k, a);
    }
  };
  for (const all of [X.STORE, X.GENERAL, X.POWER, X.PHASE2]) for (const [name, { p }] of Object.entries(all)) if (p) walk(p, name);
}
// The files of the Belt Elevators: all is joined inside, and in a stack each way out looks at the way in of the next one, with room for a belt between them.
// They have the frame of the Entry and the Exit, without a floor, and their belts are in the same lanes. Thus they go on below one.
for (const { version, n: name } of X.versionsOf(X.GENERAL.elevator)) {
  const file = GAME_FILES.find((f) => f.name === name);
  if (!file) {
    say("NO FILE", name);
    continue;
  }
  const { sbp } = file,
    { buildings: all, designer } = readBlueprint(name, sbp.slice().buffer),
    // A file also lists the ends that join nothing.
    buildings = all.map((b) => ({ ...b, ends: b.ends?.filter((e) => e.to) })),
    lifts = buildings.filter((b) => b.top),
    // The two ends of a lift: the place, and the direction in which it is open.
    endOf = (b, i) => {
      const at = i ? b.top : [0, 0, 0],
        turn = (i && b.topTurn) || [0, 0, 0, 1],
        way = placed({ position: at, rotation: turn }, [1, 0, 0]);
      return { at: placed(b, at), way: placed(b, way).map((v, k) => v - placed(b, at)[k]) };
    },
    open = (i) => lifts.filter((b) => !b.ends?.some((e) => e.name === "ConveyorAny" + i)).map((b) => endOf(b, i)).sort((a, b) => a.at[2] - b.at[2]), // prettier-ignore
    [ins, outs] = [open(0), open(1)],
    // How far away the next elevator is, in the direction of the items.
    next = version[1] === "Down" ? -X.FLOOR : X.FLOOR,
    [lower, upper] = next > 0 ? [ins, outs] : [outs, ins],
    whole = problemsOf({ buildings, designer }).filter((p) => !/ConveyorAny\d is open$/.test(p)),
    two = [0, next].flatMap((up) => linesIn(buildings).belts.map((path) => path.map(([x, y, z]) => [x, y + up, z])));
  if (whole.length) say("NOT RIGHT IN THE GAME", name, whole.join("; "));
  if (ins.length !== version[0] || outs.length !== version[0]) say("AN ELEVATOR HAS THE WRONG NUMBER OF ENDS", name, ins.length, outs.length);
  outs.forEach((out, i) => {
    const way = ins[i].at.map((v, k) => v + (k === 1 ? next : 0) - out.at[k]),
      far = Math.hypot(...way),
      dot = (a, b) => a.reduce((sum, v, k) => sum + v * b[k], 0);
    // In line, level, and between 1 m and the 16 m of Auto Connect.
    if (far < 1 || far > 16 || dot(way, out.way) < far - 0.01 || dot(out.way, ins[i].way) > -0.999) say("ELEVATORS DO NOT JOIN", name, JSON.stringify([out, ins[i]]));
    two.push([out.at, ins[i].at.map((v, k) => v + (k === 1 ? next : 0))]);
  });
  clashes({ belts: two }).forEach((q) => say("ONE IN ANOTHER", name, q.what, q.at.join()));
  if (buildings.some((b) => /Foundation|QuarterPipe/.test(b.type))) say("AN ELEVATOR HAS A FLOOR", name);
  const post = Math.min(...buildings.filter((b) => b.type === "Beam").map((b) => b.position[2])) - 0.5,
    lanes = (l) => l.map((e) => Math.round(e.at[2] - post)).join();
  for (const [l, y] of [
    [lower, 1],
    [upper, X.FLOOR + 1],
  ])
    if (lanes(l) !== X.deckLanes(version[0], 0).join() || l.some((e) => Math.abs(e.at[1] - y) > 0.01)) say("AN ELEVATOR DOES NOT FIT BELOW A UTILITY LINE", name, lanes(l));
}
// The files of the Utility Bridges: all is joined inside, and nothing stands in something else. Each belt starts and ends in a lane at the edge of its piece, 1 m above
// the floor of a deck or of the ground, thus two pieces always meet.
for (const { name, sbp } of GAME_FILES.filter((f) => f.dir === GENERAL && /Utility Bridge/.test(f.name))) {
  const { buildings, designer } = readBlueprint(name, sbp.slice().buffer),
    n = +name.match(/ x(\d)/)[1],
    lines = linesIn(buildings),
    // In the Entry and the Exit, the belts stop on the half foundation at the top, where the lifts go.
    frame = /Entry|Exit/.test(name),
    wrong = problemsOf({ designer, buildings: buildings.map((b) => ({ ...b, ends: b.ends?.filter((e) => e.to) })) }, { corner: true, grid: frame ? 4 : 8 }),
    free = buildings.flatMap((b) =>
      b.type.startsWith("ConveyorBelt") ? [0, 1].flatMap((i) => (b.ends?.some((e) => e.to && e.name === "ConveyorAny" + i) ? [] : [placed(b, b.path.at(-i))])) : [],
    ),
    lane = (v) => ((v % 8) + 8) % 8,
    ups = new Set([2, 2 + (/Slope/.test(name) ? 8 : 0)].map((v) => v + (frame ? 16 : 0)));
  if (wrong.length) say("NOT RIGHT IN THE GAME", name, wrong.join("; "));
  clashes(lines).forEach((q) => say("ONE IN ANOTHER", name, q.what, q.at.join()));
  if (free.length !== 2 * n) say("A BRIDGE HAS THE WRONG NUMBER OF ENDS", name, free.length);
  for (const [x, y, z] of free) {
    const at = (frame ? [0, z] : [x, z]).map(lane).filter((v) => Math.min(v, 8 - v) > 0.01);
    if (at.length !== 1 || !X.deckLanes(n, 0).some((l) => Math.abs(l - at[0]) < 0.01)) say("NOT IN A LANE", name, x, z);
    if (![...ups].some((v) => Math.abs(v - y) < 0.01)) say("NOT AT THE HEIGHT OF A DECK", name, y);
  }
  if (!buildings.some((b) => b.type === "PipeHyper") || buildings.filter((b) => b.type === "PipeHyperSupport").length !== 2) say("NO HYPERTUBE", name);
}
// The files that come from a model: all is joined inside, and nothing stands in something else. The checks above look at those of the Belt Elevators and the Utility Bridges.
{
  const isChecked = (name) => /Utility Bridge|Belt Elevator/.test(name),
    listed = X.FOLDERS.flatMap(([, , , subs]) => Object.values(subs).flatMap((l) => (Array.isArray(l) ? [] : Object.keys(l)))).filter((key) => !NO_FILE.includes(key));
  for (const key of listed) if (!GAME_FILES.some((f) => f.dir === GENERAL && f.name.startsWith(X.PIECES[key].n))) say("NO FILE", key);
  for (const { name, sbp } of GAME_FILES.filter((f) => f.dir === GENERAL && !isChecked(f.name))) {
    // The generators are 20 m wide, and all others end on the grid of the floors.
    const { buildings, designer } = readBlueprint(name, sbp.slice().buffer),
      wrong = problemsOf(
        { designer, buildings: buildings.map((b) => ({ ...b, ends: b.ends?.filter((e) => e.to) })) },
        { corner: true, grid: [X.POWER.coal.n, X.POWER.gas.n].includes(name) ? 2 : 4 },
      );
    if (wrong.length) say("NOT RIGHT IN THE GAME", name, wrong.join("; "));
    clashes(linesIn(buildings)).forEach((q) => say("ONE IN ANOTHER", name, q.what, q.at.join()));
  }
}
// With chained power, a blueprint is the same but for its poles, and one line goes through all of its machines, with a free connection at both ends.
for (const f of GAME_FILES.filter((q) => q.dir === CHAINED)) {
  const read = ({ name, sbp }) => readBlueprint(name, sbp.slice().buffer).buildings,
    rest = (l) =>
      l
        .filter((b) => !b.wire && !b.type.startsWith("PowerPole"))
        .map((b) => [b.type, ...b.position.map((v) => v.toFixed(2))].join(" "))
        .sort()
        .join("\n"),
    all = read(f),
    wires = all.flatMap((b) => (b.wire ? [b.wire] : [])),
    machines = all.filter((b) => Object.values(X.MACHINE).includes(b.type)).map((b) => b.id),
    reached = new Set(machines.slice(0, 1));
  for (const id of reached) wires.filter((w) => w.includes(id)).forEach((w) => w.forEach((q) => reached.add(q)));
  if (all.some((b) => b.type.startsWith("PowerPole"))) say("POLE WITH CHAINED POWER", f.name);
  if (rest(all) !== rest(read(GAME_FILES.find((q) => q.dir === FACTORY && q.name === f.name)))) say("CHAINED POWER CHANGES MORE THAN THE POLES", f.name);
  if (wires.length !== machines.length - 1 || reached.size !== machines.length || machines.some((id) => wires.filter((w) => w.includes(id)).length > 2))
    say("NOT ONE CHAIN", f.name);
}
console.log(COUNT + " items, " + X.ALTS.length + " alternates, " + Object.keys(BLUEPRINTS).length + " blueprints, problems " + bad);
process.exit(bad ? 1 : 0);
