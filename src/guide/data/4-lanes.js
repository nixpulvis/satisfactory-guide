import { BLUEPRINTS, isFluid } from "./1-blueprints.js";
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

export { lanesOf, laneMap, flow };
