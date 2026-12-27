import { BELT, BLUEPRINTS, CARRY, carried, isFluid, wide } from "./1-blueprints.js";
import { product } from "./35-alternates.js";
import { RC, makes } from "./2-recipes.js";

// Lanes of a blueprint: which item is on which lane, how much, and which way. The product goes on lane 6, unless it is a fluid.
function lanesOf(it) {
  const L = { belt: [1, 2, 3, 4], pipe: [1], out: 2, ...BLUEPRINTS[it.c].lanes },
    n = { belt: 0, pipe: 0 },
    list = [];
  for (const [item, v] of Object.entries(flow(it).i)) {
    const k = isFluid(item) ? "pipe" : "belt";
    list.push({ n: L[k][n[k]++], item, v, way: "In" });
  }
  for (const [item, v] of [[product(it), flow(it).out], ...(it.by ? [[it.by[0], (it.by[1] * flow(it).out) / it.o]] : [])])
    list.push({ n: isFluid(item) ? L.out : 6, item, v, way: "Out" });
  return list.sort((a, b) => a.n - b.n);
}
const laneMap = (l) => Object.fromEntries(l.map((q) => [q.n === 6 ? "O" : "L" + q.n, q.v]));
// Net flow: what a blueprint takes in and what it sends out.
function flow(it) {
  const net = {};
  for (const [r, o] of Object.values(it.s)) {
    const [inp, max] = RC[r];
    net[makes(r)] = (net[makes(r)] || 0) + o;
    for (const k in inp) net[k] = (net[k] || 0) - (inp[k] * o) / max;
  }
  const i = {};
  let out = 0;
  for (const k in net) {
    const v = Math.round(net[k] * 1e5) / 1e5;
    if (v < 0) i[k] = -v;
    else if (k === makes(Object.values(it.s).at(-1)[0])) out = v;
  }
  return { i, out, net };
}
// The pipes of a blueprint: the lane of each one in b, and the places where pipes come together. A pipe has the lane of the pipes that it touches.
const PIPES = {};
function pipesOf(id) {
  if (PIPES[id]) return PIPES[id];
  const c = BLUEPRINTS[id],
    dist = ([x, z], a, b) => {
      // From a point to a straight piece of pipe.
      const off = (v, p, q) => Math.max(Math.min(p, q) - v, 0, v - Math.max(p, q));
      return Math.hypot(off(x, a[0], b[0]), off(z, a[1], b[1]));
    },
    pipe = (part, lane) => ({ d: part[0], p: part.filter(Array.isArray), lane }),
    lanes = c.b.map((q) => (q.at(-1) === "pipe" ? pipe(q) : null)),
    ends = c.j.flatMap(({ part }, i) => (part.at(-1) === "pipe" ? [pipe(part, +CARRY[id].j[i][1])] : [])),
    lifts = c.l.map((l) => (l[4] === "pipe" ? { p: [[l[0], l[1]]], levels: [l[2], l[3]] } : null)),
    all = [...ends, ...lanes, ...lifts].filter(Boolean),
    on = (a, b) => (a.levels || [a.d]).some((d) => (b.levels || [b.d]).includes(d)),
    near = (e, b) => (b.p.length > 1 ? b.p.slice(1).some((q, i) => dist(e, b.p[i], q) < 1.01) : dist(e, b.p[0], b.p[0]) < 1.01),
    touch = (a, b) => on(a, b) && ([a.p[0], a.p.at(-1)].some((e) => near(e, b)) || [b.p[0], b.p.at(-1)].some((e) => near(e, a)));
  for (let more = true; more;) {
    more = false;
    for (const a of all) for (const b of all) if (a.lane && !b.lane && touch(a, b)) ((b.lane = a.lane), (more = true));
  }
  // A branch starts or ends on the middle of a different pipe. The point on that pipe is the place of the junction.
  const junctions = [];
  for (const a of all.filter((q) => q.p.length > 1))
    for (const e of [a.p[0], a.p.at(-1)])
      for (const b of all)
        if (a !== b && b.p.length > 1 && a.d === b.d)
          b.p.slice(1).forEach((q, i) => {
            const o = b.p[i],
              at = [0, 1].map((k) => Math.min(Math.max(e[k], Math.min(o[k], q[k])), Math.max(o[k], q[k])));
            if (dist(e, o, q) < 1.01 && !junctions.some((j) => j.d === a.d && Math.hypot(j.at[0] - at[0], j.at[1] - at[1]) < 1.5)) junctions.push({ d: a.d, at, lane: a.lane });
          });
  // Two pipes that only go on from one to the other in a straight line need no junction.
  const arms = ({ d, at }) =>
    new Set(
      all
        .filter((q) => q.p.length > 1 && q.d === d)
        .flatMap((q) =>
          q.p.slice(1).flatMap((b, i) => {
            const a = q.p[i];
            if (dist(at, a, b) > 1.01) return [];
            return [a, b].filter((e) => Math.hypot(e[0] - at[0], e[1] - at[1]) > 0.5).map((e) => [Math.sign(Math.round(e[0] - at[0])), Math.sign(Math.round(e[1] - at[1]))].join());
          }),
        ),
    ).size;
  return (PIPES[id] = { b: lanes.map((q) => q?.lane), l: lifts.map((q) => q?.lane), junctions: junctions.filter((j) => arms(j) > 2) });
}
// The parts of a blueprint that an item uses. A recipe without a second output, for example, has no pipe for it, and no belt or splitter without items on it.
// Each entry of b and l is [the part, its flow in items per minute], and junctions has the places where pipes come together.
function partsOf(it, lanes = laneMap(lanesOf(it))) {
  const c = BLUEPRINTS[it.c],
    K = CARRY[it.c],
    pipes = pipesOf(it.c),
    ls = lanesOf(it),
    used = laneMap(ls),
    fluid = (n) => ls.some((q) => q.n === n && isFluid(q.item)),
    keep = (key) => c[key].flatMap((part, i) => ((pipes[key][i] ? fluid(pipes[key][i]) : carried(K[key][i], it, used) > 0) ? [[part, carried(K[key][i], it, lanes)]] : [])),
    b = keep("b"),
    l = keep("l"),
    touches = (m, x, z) => Math.max(Math.abs(x - m.x) - m.w / 2, Math.abs(z - m.z) - m.l / 2) < 1.01,
    busy = (m) =>
      b.some(([[d, ...q]]) => d === m.d && q.at(-1) !== "pipe" && [q[0], q.at(-1)].some(([x, z]) => touches(m, x, z))) ||
      l.some(([[x, z, from = 0, to = 1, pipe]]) => !pipe && [from, to].includes(m.d) && touches(m, x, z));
  return { b, l, m: c.m.filter((m) => !/^[sm]$/.test(m.k) || busy(m)), junctions: pipes.junctions.filter((q) => fluid(q.lane)) };
}
// A row of copies of one blueprint. The lanes run through all of them, thus the fastest belt and the fastest pipe set how long a row can be.
// ROW is the longest row that the guide draws. Some items are so slow that a belt can take hundreds of copies.
const PIPE = 600,
  ROW = 50,
  most = (q) => Math.floor((isFluid(q.item) ? PIPE : BELT.at(-1)) / q.v + 1e-9),
  // How many copies fit, and the lane that is full first.
  longest = (it) => {
    const lane = lanesOf(it).reduce((a, b) => (most(b) < most(a) ? b : a));
    return { n: Math.min(most(lane), ROW), all: most(lane), lane };
  };
// The copies of a row of n: the place of each one, the flows on its lanes, and the flows on the belts that join it to the copy before and after (joins).
// The first copy takes in the inputs of all copies, and the last one sends out all that they make. The last one is at 0, because a row grows toward its inputs.
const rowOf = (it, n) =>
  Array.from({ length: n }, (_, i) => {
    const flows = (inputs, outputs) => laneMap(lanesOf(it).map((q) => ({ ...q, v: q.v * (q.way === "In" ? inputs : outputs) })));
    return { x: (i + 1 - n) * wide(it.c), lanes: flows(n - i, i + 1), joins: flows(n - i - 1, i), near: [i > 0, i < n - 1] };
  });

export { lanesOf, laneMap, flow, longest, partsOf, rowOf };
