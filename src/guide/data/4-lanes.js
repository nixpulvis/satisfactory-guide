import { Belt, Machine, Pipe, Stack } from "satisfactory-engine/factory";
import { BLUEPRINTS, CARRY, HIGH, carried, deepOf, wide } from "./1-blueprints.js";
import { clock } from "./3-items.js";
import { product } from "./35-alternates.js";
import { RC, isFluid, makes } from "./2-recipes.js";

// Lanes of a blueprint: which item is on which lane, how much, and which way. The product goes on lane 3, and on lane 6 if something else needs lane 3. key is the name of a lane in CARRY: O is a product on a belt.
function lanesOf(it) {
  const L = { belt: [1, 3, 4, 5], pipe: [1], out: 3, made: 6, ...BLUEPRINTS[it.c].lanes },
    n = { belt: 0, pipe: 0 },
    list = [];
  for (const [item, v] of Object.entries(flow(it).i)) {
    const k = isFluid(item) ? "pipe" : "belt";
    const lane = L[k][n[k]++];
    list.push({ n: lane, key: "L" + lane, item, v, way: "In" });
  }
  for (const [item, v] of [[product(it), flow(it).out], ...(it.by ? [[it.by[0], (it.by[1] * flow(it).out) / it.o]] : [])])
    list.push({ n: isFluid(item) ? L.out : L.made, key: isFluid(item) ? "L" + L.out : "O", item, v, way: "Out" });
  return list.sort((a, b) => a.n - b.n);
}
const laneMap = (l) => Object.fromEntries(l.map((q) => [q.key, q.v]));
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
// The same blueprint with all its machines k times as fast. boost is how fast it is, from the item as it is in the data.
const atRate = (it, k) =>
  k === 1
    ? it
    : {
        ...it,
        s: Object.fromEntries(Object.entries(it.s).map(([id, [r, o]]) => [id, [r, o * k]])),
        o: it.o * k,
        by: it.by && [it.by[0], it.by[1] * k],
        boost: (it.boost ?? 1) * k,
      };
// The clock speed that a machine can have with some Power Shards: 50% more for each one. (wiki)
const speedWith = (shards) => 1 + shards / 2;
// The lane or the belt inside that is the first to be too slow when the machines of a blueprint get faster, and how much faster they can be before that.
// The game keeps four digits after the point of a percentage.
const roomOf = (it) => {
  const K = CARRY[it.c],
    inside = Math.max(...[...K.b, ...K.l].map((q) => carried(q, it, {}))),
    ways = [...lanesOf(it).map((q) => ({ item: q.item, n: q.n, v: q.v, most: (isFluid(q.item) ? Pipe : Belt).speeds.at(-1) })), { v: inside, most: Belt.speeds.at(-1) }],
    way = ways.reduce((a, b) => (b.most / b.v < a.most / a.v ? b : a));
  return { ...way, k: Math.floor((way.most / way.v) * 1e6 + 1e-3) / 1e6 };
};
// A blueprint with up to this number of Power Shards in each machine. A machine that has less to do than the others stays slower than them, and needs fewer shards.
const faster = (it, shards) => (shards ? atRate(it, Math.min(speedWith(shards), roomOf(it).k)) : it);
// All the Power Shards of a blueprint. share is the part of its full output that it makes.
const shardsIn = (it, share = 1) => Object.values(it.s).reduce((n, u) => n + Machine.powerShardsFor(clock(u) * share), 0);
// The pipes of a blueprint: the lane of each one. A pipe has the lane of the pipes that it touches.
const LANES = {};
function pipesOf(id) {
  if (LANES[id]) return LANES[id];
  const c = BLUEPRINTS[id],
    dist = ([x, z], a, b) => {
      // From a point to a straight piece of pipe.
      const off = (v, p, q) => Math.max(Math.min(p, q) - v, 0, v - Math.max(p, q));
      return Math.hypot(off(x, a[0], b[0]), off(z, a[1], b[1]));
    },
    pipe = (part, lane) => ({ d: part[0], p: part.filter(Array.isArray), lane }),
    // A pipe from one side of the blueprint to the other is a lane, and its place gives the number.
    laneAt = (p) => (p[0][0] === 0 && p.at(-1)[0] === wide(id) ? (p[0][1] <= 2 ? 1 : p[0][1] === deepOf(id) - 2 ? 3 : 2) : undefined),
    lanes = c.b.map((q) => (q.at(-1) === "pipe" ? pipe(q, laneAt(q.filter(Array.isArray))) : null)),
    lifts = c.l.map((l) => (l[4] === "pipe" ? { p: [[l[0], l[1]]], levels: [l[2], l[3]] } : null)),
    all = [...lanes, ...lifts].filter(Boolean),
    on = (a, b) => (a.levels || [a.d]).some((d) => (b.levels || [b.d]).includes(d)),
    near = (e, b) => (b.p.length > 1 ? b.p.slice(1).some((q, i) => dist(e, b.p[i], q) < 1.01) : dist(e, b.p[0], b.p[0]) < 1.01),
    touch = (a, b) => on(a, b) && ([a.p[0], a.p.at(-1)].some((e) => near(e, b)) || [b.p[0], b.p.at(-1)].some((e) => near(e, a)));
  for (let more = true; more;) {
    more = false;
    for (const a of all) for (const b of all) if (a.lane && !b.lane && touch(a, b)) ((b.lane = a.lane), (more = true));
  }
  return (LANES[id] = { b: lanes.map((q) => q?.lane), l: lifts.map((q) => q?.lane) });
}
// The parts of a blueprint that an item uses. A recipe without a second output, for example, has no pipe for it, and no belt or splitter without items on it.
// Each entry of b and l is [the part, its flow in items per minute].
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
  return { b, l, m: c.m.filter((m) => !/^[sm]$/.test(m.k) || busy(m)) };
}
// If anything is on the upper deck. A recipe with only fluids has nothing there, and then the blueprint has no upper floor.
const hasUpper = ({ b, l, m }) => b.some(([[d]]) => d === 1) || l.some(([[, , from = 0, to = 1]]) => from === 1 || to === 1) || m.some((q) => q.d === 1);
// A row of copies of one blueprint. The lanes run through all of them, thus the fastest belt and the fastest pipe set how long a row can be.
// ROW is the longest row that the guide draws. Some items are so slow that a belt can take hundreds of copies.
const ROW = 50,
  fits = (q) => Math.floor((isFluid(q.item) ? Pipe : Belt).speeds.at(-1) / q.v + 1e-9),
  // How many copies fit, and the lane that is full first.
  longest = (it) => {
    const lane = lanesOf(it).reduce((a, b) => (fits(b) < fits(a) ? b : a));
    return { n: Math.min(fits(lane), ROW), all: fits(lane), lane };
  };
// The copies of a row of n: the place of each one, the flows on its lanes, and what goes on to the next copy or comes from the one before (joins). At the end of the row that is 0.
// The first copy takes in the inputs of all copies, and the last one sends out all that they make. The last one is at 0, because a row grows toward its inputs.
const rowOf = (it, n) =>
  Array.from({ length: n }, (_, i) => {
    const flows = (inputs, outputs) => laneMap(lanesOf(it).map((q) => ({ ...q, v: q.v * (q.way === "In" ? inputs : outputs) })));
    return { x: (i + 1 - n) * wide(it.c), lanes: flows(n - i, i + 1), joins: flows(n - i - 1, i) };
  });
// The place in the guide of the middle of the designer, which is at 0 in a file. A corner of the blueprint is at 0 in the guide. A small blueprint
// is in the middle, moved by whole foundations to stay on the grid. One that is not a number of whole foundations is exactly in the middle. A file has no floor below its machines, so 0 is their floor, and in the guide
// that is the top of a foundation of 1 m.
const TILE = 8,
  middleOf = (it) => {
    const { size = 32 } = BLUEPRINTS[it.c],
      middle = (side) => (side % TILE ? side / 2 : size / 2 - TILE * Math.floor((size - side) / TILE / 2));
    return [middle(wide(it.c)), HIGH[0], middle(deepOf(it.c))];
  };
// Rows next to each other and floors on top of each other. The library has the places of the copies, and the lines that take the items to all rows.
// MOST is the largest number of copies that the guide draws. A floor is 16 m, as in the rest of the guide.
const MOST = 100,
  FLOOR = 16,
  tallOf = (it) => Math.max(...BLUEPRINTS[it.c].m.map((m) => HIGH[m.d] + m.h));
// The place where a lane goes in or out of a blueprint, and its deck.
// The numbers go from the front to the back, and then up. A layout can have a lane at a different place (lanes.at).
const LANE_AT = { 1: [0, 2], 2: [0, -6], 3: [0, -2], 4: [2, 2], 5: [2, -2], 6: [1, -2] },
  sideOf = (c, n) => BLUEPRINTS[c].lanes?.at?.[n] ?? LANE_AT[n][1],
  /** The place of a lane, from the front of the blueprint. */
  laneZ = (c, n) => (sideOf(c, n) < 0 ? deepOf(c) : 0) + sideOf(c, n),
  isFront = (n) => LANE_AT[n][1] > 0,
  isRaised = (n) => LANE_AT[n][0] === 2;
const openingOf = (it, { n, item, way }) => {
  const { b } = BLUEPRINTS[it.c],
    [d] = LANE_AT[n],
    pipe = isFluid(item),
    x = way === "Out" ? wide(it.c) : 0,
    z = laneZ(it.c, n),
    // Some pipes are 1 m beside their lane.
    ends = b.filter((q) => q[0] === d && (q.at(-1) === "pipe") === pipe).flatMap((q) => q.filter((p) => p[0] === x && Math.abs(p[1] - z) < 2));
  return { id: "L" + n, out: way === "Out", pipe, upper: d === 1, at: [x, HIGH[d] + (pipe ? 1 : 1.1), ends[0]?.[1] ?? z] };
};
// The copies of a blueprint: n in a row, in rows and on floors. If one belt or pipe cannot carry a lane for all of them, the lane has as many as it needs.
// ports are the openings in its file (portsOf in 99-files.js), which the model needs. through of an opening has the ways of its pipe inside the blueprint. The numbers on the card do not.
const stackOf = (it, { n, rows = 1, floors = 1 }, ports = lanesOf(it).map((q) => openingOf(it, q))) => {
  const lanes = lanesOf(it),
    [W, Q, all] = [wide(it.c), deepOf(it.c), n * rows * floors];
  return new Stack(
    { space: { min: [0, 0, 0], max: [W, tallOf(it), Q] }, ports },
    {
      ...{ copies: all, rows, floors, at: [W / 2 + (1 - n) * W, 0, Q / 2], floorHeight: Math.ceil(tallOf(it) / FLOOR) * FLOOR },
      most: Object.fromEntries(lanes.map((q) => ["L" + q.n, fits(q)])),
      through: new Map(ports.filter((p) => p.through).map((p) => [p.id, p.through])),
    },
  );
};
// What the belt or the pipe that comes to each row carries, or the one that leaves it for an output: a list of rows for each floor. The model draws its lines from the same shares.
const frontOf = (it, stack, q) => {
  const port = stack.factory.ports.find((p) => p.id === "L" + q.n),
    deep = deepOf(it.c),
    low = stack.gate(port).at[1],
    grid = Array.from({ length: stack.floors }, () => Array(stack.rows).fill(q.v * stack.columns));
  const put = (row, floor, v) => (grid[floor][row] = Math.max(grid[floor][row], +v.toFixed(6)));
  // In front of the rows, a line has its joints at the rows, and the part that carries the most is the one that comes to the row.
  for (const { port: own, parts } of stack.feeds)
    if (own === port)
      for (const { path, share } of parts)
        for (const [, y, z] of [path[0], path.at(-1)]) {
          // The end of a pipe inside the blueprints can be between two rows, and then it belongs to neither.
          if (z % deep) put(Math.floor(z / deep), Math.max(0, Math.round((y - low) / stack.floorHeight)), share * q.v * stack.columns * stack.lines);
        }
  // Inside the blueprints, the pipe goes on from copy to copy.
  for (let i = 0; i < stack.columns * stack.lines; i++) {
    const [, row, floor] = stack.spot(i);
    for (const { copies } of stack.taps(port, i)) if (copies < 0) put(row, floor, -copies * q.v);
  }
  return grid;
};
// The row and the floor where each belt or pipe of a lane comes in or goes out, from 0. rows is how many rows one of them serves on a floor.
const gatesOf = (it, stack, q) => {
  const gates = stack.gates(stack.factory.ports.find((p) => p.id === "L" + q.n)),
    at = gates.map((g) => ({ row: Math.floor(g.at[2] / deepOf(it.c)), floor: Math.round((g.at[1] - gates[0].at[1]) / stack.floorHeight), copies: g.copies }));
  return { at, rows: Math.ceil(stack.rows / new Set(at.map((g) => g.row)).size), floors: Math.ceil(stack.floors / new Set(at.map((g) => g.floor)).size) };
};

export {
  MOST,
  atRate,
  faster,
  roomOf,
  shardsIn,
  speedWith,
  frontOf,
  gatesOf,
  hasUpper,
  isFront,
  isRaised,
  lanesOf,
  laneMap,
  laneZ,
  flow,
  longest,
  middleOf,
  openingOf,
  partsOf,
  rowOf,
  stackOf,
};
