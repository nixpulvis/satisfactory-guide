import { sized, slots } from "./3-items.js";
import { itemOf, product } from "./35-alternates.js";
import { BLUEPRINTS, CARRY, SIZES, deepOf, wide } from "./1-blueprints.js";
import { atRate, faster, flow, laneMap, laneZ, lanesOf } from "./4-lanes.js";
import { RC, isFluid, makes } from "./2-recipes.js";
import { Belt, Pipe } from "satisfactory-engine/factory";

// The factory designs. A stamp is one blueprint in a design: [x, z, item id, n, k]. n is the number of machines, for a blueprint that comes in sizes. k is how fast they are, if they have Power Shards.
const stamped = ([, , id, n, k = 1]) => atRate(sized(itemOf(id), n), k);
// The copies that touch a stamp in its row: [the one before, the one after].
const besides = (l, [x, z, id, n]) => {
  const w = (q) => wide(stamped(q).c),
    same = l.filter((q) => q[1] === z && q[2] === id);
  return [same.some((q) => q[0] + w(q) === x), same.some((q) => q[0] === x + w([x, z, id, n]))];
};
// The floor below the factory blueprints, which is not in them: how many foundations a list of stamps needs, as a line for the list of parts by hand.
const TILE = 8,
  tilesIn = (v) => Math.ceil(v / TILE),
  /** The next place on the grid of the foundations. */
  onGrid = (x) => TILE * tilesIn(x),
  floorUnder = (l) => [l.reduce((n, q) => n + tilesIn(wide(stamped(q).c)) * tilesIn(deepOf(stamped(q).c)), 0), "Foundation, 1 m, under the factory blueprints"];
/** The foundations below some areas, [x0, x1, z0, z1]. Each foundation is [x, z]. A blueprint can start and end inside a foundation. from is a corner of one of them. */
const tilesBelow = (areas, [u, w] = [0, 0]) => {
  const all = new Map(),
    down = (v, o) => o + TILE * Math.floor((v - o) / TILE);
  for (const [x0, x1, z0, z1] of areas) for (let x = down(x0, u); x < x1; x += TILE) for (let z = down(z0, w); z < z1; z += TILE) all.set(x + " " + z, [x, z]);
  return [...all.values()];
};
/**
 * The foundations below the blueprints in a list of parts. A blueprint that fills whole foundations has its own ones. Any other is in line with the other
 * foundations of the list.
 */
const floorOf = (list) => {
  const l = list.filter((q) => q[0] === "blueprint"),
    [, u, , w] = list.find((q) => q[0] === "b" && q[7] === "conc" && q[4] - q[1] === TILE) ?? [0, l[0]?.[2], 0, l[0]?.[3]],
    all = l.flatMap(([, id, x, z, , , n]) => {
      const [W, Q] = [wide(stamped([x, z, id, n]).c), deepOf(itemOf(id).c)];
      return tilesBelow([[x, x + W, z, z + Q]], [W % TILE ? u : x, Q % TILE ? w : z]);
    });
  return [...new Map(all.map((q) => [q.join(), q])).values()];
};
/** The foundations of a whole design, with those between its rows. */
const floorTiles = ({ stamps, floor }) =>
  tilesBelow([...stamps.map((q) => [q[0], q[0] + wide(stamped(q).c), q[1], q[1] + deepOf(stamped(q).c)]), ...floor.map(([x, a, b]) => [x, x + TILE, a, b])]);
// A row of n machines that ends at x. The full blueprints are at the end, and the smaller one is at the start.
const row = (x, z, id, n) => {
  const c = itemOf(id).c,
    max = SIZES[c].length,
    o = [];
  while (n > 0) {
    const k = Math.min(n, max);
    x -= wide(SIZES[c][k - 1]);
    o.push([x, z, id, k]);
    n -= k;
  }
  return o;
};
// How fast each blueprint of a design is, from its id, with up to this number of Power Shards in each machine.
const speeds =
  (shards = 0) =>
  (id) =>
    faster(itemOf(id), shards).boost ?? 1;
// The smallest row that ends at x and makes v of an item each minute. If it can make more, all its machines run slower (speed in rowsOf).
const fill = (x, z, id, v, fast) => {
  const t = atRate(itemOf(id), fast(id)),
    up = (k) => Math.ceil(k - 1e-9);
  if (SIZES[t.c]) return row(x, z, id, up((v / t.o) * slots(t)));
  return Array.from({ length: up(v / t.o) }, (_, i) => [x - wide(t.c) * (i + 1), z, id]);
};
// A row of n machines that starts at x, in the order of its belts.
const rowFrom = (x, z, id, n) => {
  const l = row(0, z, id, n).reverse(),
    start = l[0][0];
  return l.map(([u, ...q]) => [u - start + x, ...q]);
};
const deep = (id) => deepOf(itemOf(id).c),
  endOf = (l) => Math.max(...l.map((u) => u[0] + wide(stamped(u).c))),
  // The place of the lane where the product of a row leaves.
  outZ = (id, z) => z + deep(id) - 2,
  // The place of lane 4 of a row.
  upperZ = (id, z) => z + laneZ(itemOf(id).c, 4);
// The aisle at the end of a row is 8 m wide. An Overflow Splitter takes its first 4 m, if there is one.
// A link takes the product of a row across the aisle to a lane of the next row. x is the start of the aisle, z is where the product leaves, and to is the
// place of the lane. gap is the room between the aisle and the next row, if that starts inside a foundation. level is that of the lane: 0 is the floor, and 2 is lane 4, which is 5 m up. from is 1 if the product leaves on the upper deck (lane 6).
const linkParts = ({ x, z, to, level = 0, from = 0, gap = 0 }, v, spilled) => {
  const end = x + 8 + gap,
    start = spilled ? x + 4 : x,
    way = Math.sign(to - z);
  if (from) return { b: [[1, [x, z], [x + 2, z], v], [0, [x + 4, z], [x + 6, z], [x + 6, to], [end, to], v]], l: [[x + 3, z, 1, 0, v]] }; // prettier-ignore
  if (level) return { b: [...(spilled ? [] : [[0, [x, z], [x + 4, z], v]]), [level, [x + 5, z + way], [x + 5, to], [end, to], v]], l: [[x + 5, z, 0, level, v]] }; // prettier-ignore
  return { b: [way ? [0, [start, z], [x + 6, z], [x + 6, to], [end, to], v] : [0, [start, z], [end, z], v]], l: [] };
};
// Each design is a function of n, the number of machines at its end. 'need' gives the flow of each item for that number, and 'fast' the speed of each blueprint (speeds). The last stamp in the list is the one at the end.
// Two rows, one behind the other, that feed the last row.
const pair2 = (a, b, end) => (n, need, fast) => {
  const z = deep(a);
  return {
    stamps: [...fill(64, 0, a, need[a], fast), ...fill(64, z, b, need[b], fast), ...rowFrom(72, z, end, n)],
    links: [
      { id: a, x: 64, z: outZ(a, 0), to: z + 2 },
      { id: b, x: 64, z: outZ(b, z), to: upperZ(end, z), level: 2 },
    ],
    floor: [[64, z - 8, z + Math.max(deep(b), deep(end))]],
  };
};
// The automated wiring. The steel pipes and the wire feed the stators, and those and the cable feed the last row. s is where the stators start, and y is where the cable starts.
// e is the end of the stator row. That row starts after the aisle, which ends at x = 40, and it ends where a foundation ends.
const wiringAt = (s, y) => (n, need, fast) => {
  const z = deep("steel-pipe"),
    first = rowFrom(40, s, "stator", Math.ceil(need.stator / (5 * fast("stator")) - 1e-9)),
    e = onGrid(endOf(first)),
    gap = e - endOf(first);
  return {
    stamps: [
      ...fill(32, 0, "steel-pipe", need["steel-pipe"], fast),
      ...fill(32, z, "wire", need.wire, fast),
      ...first.map(([x, ...q]) => [x + gap, ...q]),
      ...fill(e, y, "cable", need.cable, fast),
      ...rowFrom(e + 8, y, "automated-wiring", n),
    ],
    links: [
      { id: "steel-pipe", x: 32, z: outZ("steel-pipe", 0), to: s + 2, gap },
      { id: "wire", x: 32, z: outZ("wire", z), to: upperZ("stator", s), level: 2, gap },
      { id: "stator", x: e, z: outZ("stator", s), to: y + 2 },
      { id: "cable", x: e, z: outZ("cable", y), to: upperZ("automated-wiring", y), level: 2 },
    ],
    floor: [
      [32, z - 8, Math.max(2 * z, s + deep("stator"))],
      [e, y - 8, y + deep("cable")],
    ],
  };
};
// links has the way of the product of each row to the next one. outs has the rows that need more than that: the belts for those are in more.
// If a design also fills the storage, at() gets store: the flow of each item that the next rows use.
const PLAN = {
  "smart-plating": { goal: 1000, max: 8, rows: ["reinforced-plate", "rotor"], at: pair2("reinforced-plate", "rotor", "smart-plating") },
  "versatile-framework": { goal: 1000, max: 8, rows: ["modular-frame", "steel-beam"], at: pair2("modular-frame", "steel-beam", "versatile-framework") },
  "automated-wiring": {
    goal: 100,
    max: 8,
    rows: ["steel-pipe", "wire", "stator", "cable"],
    at: wiringAt(16, 40),
  },
  computer: {
    goal: 200,
    max: 4,
    rows: ["copper-sheet", "plastic", "circuit-board", "cable"],
    note: "Plastic splits in the aisle. Some of it goes on between the circuit board row and the cable row, to reach the computers.",
    // y is the start of the computers. The plastic goes to them in the 8 m between the two rows.
    at: (n, need, fast, store) => {
      const z = deep("copper-sheet"),
        y = z + deep("circuit-board"),
        s = fill(0, z, "circuit-board", need["circuit-board"], fast),
        // The end of the circuit boards, and the start.
        e = onGrid(40 - s.at(-1)[0]),
        o = e + s.at(-1)[0],
        w = outZ("plastic", z),
        // One computer takes 16 plastic.
        p = 16 * need.computer,
        // The rest of the plastic, for the circuit boards.
        c = store ? store.plastic - p : p,
        all = need.plastic;
      return {
        stamps: [
          ...fill(32, 0, "copper-sheet", need["copper-sheet"], fast),
          ...fill(24, z, "plastic", need.plastic, fast),
          ...s.map(([x, ...q]) => [x + e, ...q]),
          ...fill(e, y + 8, "cable", need.cable, fast),
          ...Array.from({ length: n }, (_, i) => [e + 8 + 32 * i, y, "computer"]),
        ],
        links: [
          { id: "copper-sheet", x: 32, z: outZ("copper-sheet", 0), to: z + 2, gap: o - 40 },
          { id: "circuit-board", x: e, z: outZ("circuit-board", z), to: y + 2 },
          { id: "cable", x: e, z: outZ("cable", y + 8), to: y + 30 },
        ],
        floor: [[24, y, y + 8], [32, z - 8, y + 8], ...Array.from({ length: (e - 40) / 8 }, (_, i) => [40 + 8 * i, y, y + 8]), [e, y - 8, y + 8 + deep("cable")]],
        outs: [{ id: "plastic", x: 32, z: w }],
        more: {
          b: [
            [1, [24, w], [30, w], all],
            ...(store ? [] : [[0, [32, w], [36, w], all]]),
            [2, [38, w - 4], [38, upperZ("circuit-board", z)], [o, upperZ("circuit-board", z)], c],
            [0, [40, w], [e + 4, w], p],
            [2, [e + 5, w - 1], [e + 5, y + 2], [e + 8, y + 2], p],
          ],
          s: [[0, 38, w]],
          l: [
            [31, w, 1, 0, all],
            [38, w - 3, 0, 2, c],
            [e + 5, w, 0, 2, p],
          ],
        },
      };
    },
  },
  "ai-limiter": { max: 8, rows: ["copper-sheet", "quickwire"], at: pair2("copper-sheet", "quickwire", "ai-limiter") },
  "crystal-oscillator": {
    max: 8,
    rows: ["reinforced-plate", "quartz-crystal", "cable"],
    note: "The reinforced plates go over the belt of the quartz crystals to reach lane 4.",
    at: (n, need, fast) => {
      const z = deep("reinforced-plate"),
        y = z + deep("quartz-crystal");
      return {
        stamps: [
          ...fill(32, 0, "reinforced-plate", need["reinforced-plate"], fast),
          ...fill(32, z, "quartz-crystal", need["quartz-crystal"], fast),
          ...fill(32, y, "cable", need.cable, fast),
          ...Array.from({ length: n }, (_, i) => [40 + 32 * i, y, "crystal-oscillator"]),
        ],
        links: [
          { id: "reinforced-plate", x: 32, z: outZ("reinforced-plate", 0), to: y + 2, level: 2 },
          { id: "quartz-crystal", x: 32, z: outZ("quartz-crystal", z), to: y + 2 },
          { id: "cable", x: 32, z: outZ("cable", y), to: y + 30 },
        ],
        floor: [[32, z - 8, y + 32]],
      };
    },
  },
  // Three blueprints in a line, and by is the number of smelters in each step. One full alumina blueprint feeds one scrap blueprint, and that feeds three of smelters.
  // The water that the scrap refineries give back leaves at the start of their lane 3, against the usual direction, and goes around the front to the alumina.
  "pure-aluminum-ingot": {
    max: 3,
    by: 4,
    // The water goes around, thus these rows must stay in balance and have no extra machines.
    even: 1,
    rows: ["sloppy-alumina", "aluminum-scrap"],
    note: "It uses two alternates, so it needs no silica. The scrap refineries give back water, and a pipe takes it to the alumina. Let the fresh water come in from above that junction, so the used water goes first. Then put a valve on the fresh water, and set it to the number below.",
    at: (n) => ({
      stamps: [
        [0, 0, "sloppy-alumina"],
        [40, 32, "aluminum-scrap"],
        ...Array.from({ length: n }, (_, i) => [80 + wide(itemOf("pure-aluminum-ingot").c) * i, 64, "pure-aluminum-ingot"]),
      ],
      links: [{ id: "aluminum-scrap", x: 72, z: 62, to: 66, from: 1 }],
      back: { "aluminum-scrap": "L3" },
      floor: [
        [32, 28, 36],
        [72, 60, 68],
      ],
      more: {
        b: [
          [0, [32, 30], [36, 30], [36, 34], [40, 34], "pipe"],
          [0, [40, 62], [-6, 62], [-6, 2], [0, 2], "pipe"],
          [2, [-6, 2], [-6, -4], "pipe"],
        ],
        s: [],
        l: [[-6, 2, 0, 2, "pipe"]],
      },
    }),
  },
};
// The parts to build by hand in a design: its own ones, and those of its links.
const withLinks = ({ links, more }, flows, spilled) => {
  const m = { b: [...(more?.b ?? [])], s: [...(more?.s ?? [])], l: [...(more?.l ?? [])] };
  for (const q of links) for (const [k, l] of Object.entries(linkParts(q, flows[q.id], spilled))) m[k].push(...l);
  return m;
};
// How fast the blueprints of a design are. If its rows must stay in balance, all of them are as fast as the slowest one.
const speedsOf = (id, shards) => {
  const fast = speeds(shards),
    { even, rows } = PLAN[id];
  return even ? () => Math.min(...[...rows, id].map(fast)) : fast;
};
// The stamps with their speed. A blueprint at 100% needs none.
const withSpeed = (stamps, fast) => stamps.map((q) => (fast(q[2]) === 1 ? q : [...q.slice(0, 3), q[3], fast(q[2])]));
// If a belt or a pipe is fast enough for each flow of a step.
const fits = (id, s) =>
  [...rowsOf(id, s).flatMap((r) => r.list.map((l) => [l.v, isFluid(l.item)])), ...s.more.b.map((q) => [q.at(-1)])].every(
    ([v, fluid]) => v === "pipe" || (fluid ? Pipe : Belt).markFor(v) > 0,
  );
// The steps of a design: one machine at the end, then two, and so on. With Power Shards, a design ends at the step where a lane needs more than the fastest belt or pipe.
const plan = (id, shards) => {
  const { goal, max, rows, note, at, by = 1 } = PLAN[id],
    t = itemOf(id),
    fast = speedsOf(id, shards);
  return Array.from({ length: max }, (_, i) => {
    const rate = +((t.o / slots(t)) * by * (i + 1) * fast(id)).toFixed(6),
      need = needs(id, { rate, stamps: [...rows, id].map((q) => [0, 0, q]) }),
      s = at(i + 1, need, fast);
    return { n: +rate.toFixed(2) + "/min", ends: by * (i + 1), rate, goal, note, shards, ...s, stamps: withSpeed(s.stamps, fast), more: withLinks(s, need) };
  }).filter((s) => !shards || fits(id, s));
};
// The steps of each design at 100%.
const DESIGNS = Object.fromEntries(Object.keys(PLAN).map((id) => [id, plan(id, 0)]));
// An Overflow Splitter at the end of a row. x is the start of the aisle, and z is the lane where the product leaves. v comes in, and w goes to the storage.
// The Smart Splitter is on the floor, so the next row gets its items straight from it. A lift takes the overflow up to the storage belt. It hangs right on the splitter and on the merger, 1 m from their middle. That belt
// is 11 m above the floor (level 1). It is over the aisle, at x + SPILL, so that a person and all belts to the next row go below it.
const SPILL = 3,
  spillAt = (x, z, v, w) => ({
    b: [],
    s: [
      [0, x + 2, z, "smart"],
      [1, x + SPILL, z - 1, "merger"],
    ],
    l: [[x + 2, z - 1, 0, 1, w]],
  });
// The storage belts of a design, on level 1. Each aisle has one belt that goes to the front, and one belt along the front joins them. dir is its direction: 1 is +x, and -1 is -x.
// An entry of outs is one row that joins the belt of its aisle: x is the start of the aisle, w is the flow, a is the side of its merger where the belt comes in, and b is the side where it goes out.
// more is what is already on the belt along the front, from other rows behind these.
function gather(m, outs, front, dir, more = 0) {
  const xs = [...new Set(outs.map((o) => o.x))].sort((p, q) => dir * (p - q));
  let sum = more;
  xs.forEach((x, k) => {
    const l = outs.filter((o) => o.x === x).sort((p, q) => q.b - p.b),
      at = x + SPILL,
      // The merger of the next aisle, or a short end.
      to = xs[k + 1] === undefined ? at + 6 * dir : xs[k + 1] + SPILL - 2 * dir;
    let w = 0;
    l.forEach((o, j) => {
      w += o.w;
      if (l[j + 1]) o.b > l[j + 1].a && m.b.push([1, [at, o.b], [at, l[j + 1].a], w]);
      else if (k || more) m.b.push([1, [at, o.b], [at, front + 2], w]);
      else m.b.push([1, [at, o.b], [at, front], [to, front], w]);
    });
    sum += w;
    if (k || more) {
      m.s.push([1, at, front, "merger"]);
      m.b.push([1, [at + 2 * dir, front], [to, front], sum]);
    }
  });
  return { v: sum, at: [xs.at(-1) + SPILL + 6 * dir, front] };
}
// The same design with extra machines in each row before the last one, and their overflow to the storage. All machines run at 100%, or as fast as their Power Shards let them.
// extra is one number for all rows, or an object with a number for some of them.
// place is a different place for the rows, for a building that has no room for the usual one.
function withStorage(id, i, extra, shards = 0, place) {
  const { rows, at = place } = { ...PLAN[id], ...(place && { at: place }) },
    fast = speedsOf(id, shards),
    base = stepsOf(id, 0, shards)[i],
    ids = [...rows, id],
    n = { [id]: base.rate },
    store = {};
  for (const k of [...ids].reverse()) {
    const t = atRate(itemOf(k), fast(k)),
      one = SIZES[t.c] ? t.o / slots(t) : t.o;
    if (k !== id) {
      store[k] = n[k];
      n[k] = one * (Math.ceil(n[k] / one - 1e-9) + (extra[k] ?? (+extra || 0)));
    }
    if (new Set(Object.values(t.s).map((u) => u[0])).size > 1) continue;
    for (const [q, v] of Object.entries(RC[t.n][0])) {
      const p = ids.find((r) => product(itemOf(r)) === q);
      if (p) n[p] = (n[p] || 0) + (v * n[k]) / RC[t.n][1];
    }
  }
  const laid = at(i + 1, n, fast, store),
    s = { ...base, more: undefined, ...laid, stamps: withSpeed(laid.stamps, fast), full: n, extra, used: store },
    // The links take what the next rows use, and the Overflow Splitters the rest.
    m = withLinks(s, store, true),
    outs = [...s.links, ...(s.outs || [])].map(({ x, z, id }) => ({ x, z, id, v: n[id], w: n[id] - store[id] })),
    // The trunk goes along the front, and each aisle joins it.
    front = Math.min(...s.stamps.map((u) => u[1])) - 4;
  for (const { x, z, v, w } of outs) for (const [k, l] of Object.entries(spillAt(x, z, v, w))) m[k].push(...l);
  // The same without the storage belt, for a building that has its own way out for it.
  const aisle = { b: [...m.b], s: [...m.s], l: [...m.l] };
  const trunk = gather(
    m,
    outs.map((o) => ({ ...o, a: o.z + 1, b: o.z - 3 })),
    front,
    1,
  );
  return {
    ...s,
    more: m,
    spills: outs.map((o) => [o.x, o.z - 6]),
    floor: s.floor.map(([x, a, b]) => [x, Math.min(a, ...outs.filter((o) => o.x === x).map((o) => o.z - 6)), b]),
    // What goes to the storage, and where that belt ends.
    store: outs.map((o) => [product(itemOf(o.id)), o.w]),
    outs,
    trunk,
    aisle,
  };
}
// The steps of a design with this number of extra machines, and with up to this number of Power Shards in each machine. 0 extra is the design without the storage.
const EXTRA = 4,
  known = {};
function stepsOf(id, extra = 0, shards = 0) {
  if (PLAN[id].even) extra = 0;
  if (!shards && !extra) return DESIGNS[id];
  return (known[[id, extra, shards]] ??= extra
    ? stepsOf(id, 0, shards)
        .map((_, i) => withStorage(id, i, extra, shards))
        .filter((s) => !shards || fits(id, s))
    : plan(id, shards));
}
// How much of each item a design moves: the rate at the end, then what each blueprint before it needs to keep up.
function needs(id, s) {
  if (s.full) return s.full;
  const n = { [id]: s.rate },
    ids = [...new Set(s.stamps.map((c) => c[2]))].reverse();
  for (const i of ids) {
    const t = itemOf(i);
    // A blueprint that makes one of its own ingredients does not take that from another one.
    if (new Set(Object.values(t.s).map((u) => u[0])).size > 1) continue;
    for (const [k, v] of Object.entries(RC[t.n][0])) {
      const p = ids.map(itemOf).find((q) => product(q) === k);
      if (p) n[p.id] = (n[p.id] || 0) + (v * n[i]) / RC[t.n][1];
    }
  }
  return n;
}
// Each row in a design, with its stamps and the flow on each lane.
function rowsOf(id, s) {
  const n = needs(id, s),
    rows = {};
  for (const q of s.stamps) {
    const [, z, i] = q,
      t = itemOf(i),
      sub = stamped(q);
    (rows[z + i] = rows[z + i] || { t, z, sub: [] }).sub.push(sub);
  }
  return Object.values(rows).map((r) => {
    const cap = r.sub.reduce((a, q) => a + flow(q).out, 0),
      k = Math.min(1, n[r.t.id] / cap),
      sum = {};
    for (const q of r.sub)
      for (const l of lanesOf(q)) {
        const w = (sum[l.n] = sum[l.n] || { ...l, v: 0 });
        w.v += l.v * k;
      }
    const list = Object.values(sum).sort((a, b) => a.n - b.n);
    return { ...r, list, speed: k, lanes: laneMap(list) };
  });
}
// What the design itself makes, with the recipe for each item. Anything else counts as an input to the design.
const madeIn = (s) => new Map(s.stamps.flatMap((c) => Object.values(itemOf(c[2]).s).map((u) => [makes(u[0]), u[0]])));
// Demand: what one item rate needs, all the way down to ingots.
function demand(item, rate, made, all = {}) {
  all[item] = (all[item] || 0) + rate;
  const r = RC[made.get(item)];
  if (r) for (const k in r[0]) demand(k, (r[0][k] * rate) / r[1], made, all);
  return all;
}

// The lanes that a design shows as it grows: each lane that goes into a row, and each output that does not go into one row with the same flow. The flow is a list with one value for each step.
function growth(id, extra = 0, shards = 0) {
  const S = stepsOf(id, extra, shards).map((s) => rowsOf(id, s)),
    last = S.at(-1),
    ins = last.flatMap((r) => r.list.filter((l) => l.way === "In"));
  return S[0].map((r) => ({
    t: r.t,
    lanes: r.list
      .map((l) => ({ ...l, flow: S.map((q) => q.find((u) => u.t.id === r.t.id && u.z === r.z).list.find((u) => u.n === l.n).v) }))
      .filter((l) => l.way === "In" || !ins.some((u) => u.item === l.item && Math.abs(u.v - l.flow.at(-1)) < 0.01)),
  }));
}

export {
  stamped,
  besides,
  floorOf,
  floorTiles,
  floorUnder,
  onGrid,
  PLAN,
  wiringAt,
  DESIGNS,
  SPILL,
  linkParts,
  spillAt,
  gather,
  withStorage,
  EXTRA,
  stepsOf,
  needs,
  rowsOf,
  madeIn,
  demand,
  growth,
};
