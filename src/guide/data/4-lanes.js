import { BELT, BLUEPRINTS, isFluid, wide } from "./1-blueprints.js";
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

export { lanesOf, laneMap, flow, longest, rowOf };
