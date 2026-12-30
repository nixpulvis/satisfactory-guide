import { BELTS, markFor, powerAt, shardsFor } from "satisfactory-blueprint-viewer/plan";
import { BLUEPRINTS, HIGH, MW, SIZES, deepOf, inFoundations, wide } from "./1-blueprints.js";
import { clock, sized } from "./3-items.js";
import { itemOf, product } from "./35-alternates.js";
import { flow, laneMap, lanesOf, speedWith } from "./4-lanes.js";
import { SPILL, floorOf, gather, linkParts, onGrid, rowsOf, spillAt, stamped, wiringAt, withStorage } from "./5-designs.js";
import { around } from "./94-buildings.js";
import { FLOOR, STORE, hub } from "./91-storage.js";
import { blueprintName } from "./93-folders.js";
import { GENERAL } from "./92-general.js";
import { STOPS, tiles } from "./7-hypertubes.js";
import { RACKUP, rack } from "./955-racks.js";

// The factory for Phase 2, which is a part of the Phases chapter. This file is after the other data files, because it uses the wall pieces, the racks, the storage hub and the factory designs.
// It takes 32 by 28 foundations. Site plan, from above, with the ore at the front (z = 0) and the Storage Hub in the middle:
//   Smart Plating Hall | court                         | Versatile Framework Hall
//   Motor Hall         | street | Storage Hub | street | Basic Parts Hall
//   Automated Wiring Hall       | gap         | Smelting Hall
// The halls at the left are turned by half, thus the starts of their rows look at the hub too. The hub looks at the court.
// All storage belts are 5 m above the ground and meet at the entrance of the hub. The ingots are on the floor and go below them.
// The motors and the concrete are optional. The Motor Hall is a building of its own, and the concrete is on a second floor of the Smelting Hall.
const PHASE2 = {};
{
  const RIM = 8,
    seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
    sumOf = (l) => l.reduce((a, b) => a + b, 0),
    belt = (d, v, ...p) => ["belt", d, p, v],
    lift = (x, z, a, b, v) => ["lift", x, z, a, b, v],
    // A lift between two heights that are not both on the levels of one floor.
    riser = (x, z, y0, y1) => ["riser", x, z, y0 + 0.6, y1 + 0.6],
    split = (x, d, z) => ["split4", x, HIGH[d], z],
    smart = (x, d, z) => [...split(x, d, z), "side"],
    merge = (x, d, z) => ["merge4", x, HIGH[d], z],
    turnedTo = (list, x, z, q, y = 0) => ["use", list, x, y, z, q];
  // One factory blueprint with n machines. The rate is what it makes, which sets the color of its belts.
  // speed is the clock speed, for machines that must not take more than their part.
  const stamp = (id, x, z, n, share = 1, speed) => {
    const it = sized(itemOf(id), n);
    return [
      "blueprint",
      id,
      x,
      z,
      Object.fromEntries(Object.entries(laneMap(lanesOf(it))).map(([k, v]) => [k, v * share])),
      0,
      SIZES[itemOf(id).c] ? n : undefined,
      ...(speed ? [undefined, speed] : []),
    ];
  };
  // The parts of a factory design. laneAt has the flows of a row.
  const fromDesign = (id, s, dx) => {
    const rows = rowsOf(id, s);
    return {
      stamps: s.stamps.map((u) => {
        const r = rows.find((q) => q.z === u[1] && q.t.id === u[2]);
        return ["blueprint", u[2], u[0] + dx, u[1], r.lanes, 0, SIZES[itemOf(u[2]).c] ? u[3] : undefined];
      }),
      // What each row takes from outside: its lane 1 and the start of the row.
      ins: rows.flatMap((r) =>
        r.list
          .filter((l) => l.way === "In" && l.n === 1 && / Ingot$/.test(l.item))
          .map((l) => ({ id: r.t.id, item: l.item, v: l.v, z: r.z + 2, x: Math.min(...s.stamps.filter((u) => u[1] === r.z && u[2] === r.t.id).map((u) => u[0])) + dx })),
      ),
    };
  };
  // The building: W by D inside, with F floors of walls. gates has the pieces of each side of the first floor, from its start: w is a wall of 16 m and g is a gate of 8 m. The floors above it have walls.
  // open(x, z) is true where a piece of the roof is left out.
  const shell = (W, D, F, gates, show, open = () => false) => {
    const p = [];
    for (let f = 0; f < F; f++) {
      const q = around(W, D, FLOOR * f);
      p.push(...q.corners("fcorner"));
      for (const [side, list] of Object.entries(gates)) {
        let s = 0;
        for (const n of f ? "w".repeat((/left|right/.test(side) ? D : W) / 16) : list) {
          const [key, w] = n === "w" ? ["fwall", 16] : ["fgate", 8];
          p.push(q[side](key, s, w));
          s += w;
        }
      }
      const y = FLOOR * f + 1;
      if (f) p.push(["rail", 0, -0.3, W, -0.3, y], ["rail", 0, D + 0.3, W, D + 0.3, y], ["rail", -0.3, 0, -0.3, D, y], ["rail", W + 0.3, 0, W + 0.3, D, y]);
    }
    const roof = seq((W + 16) / 16, (i) => seq((D + 16) / 16, (k) => ["use", "froof", 16 * i - 8, FLOOR * F, 16 * k - 8]))
      .flat()
      .filter(([, , x, , z]) => !open(x, z));
    return { all: [...p, ...roof], seen: show === "Machines" ? [] : show === "Walls" ? p : [...p, ...roof] };
  };
  // The pieces of a side that is D long, with a gate at each of the places in l. The rest is walls, and gates where a wall does not fit.
  const gatesAt = (D, l) => {
    const gates = new Set(l.map((z) => Math.floor(z / 8)));
    let list = "";
    for (let k = 0; k < D / 8; k++) {
      const wall = k + 1 < D / 8 && !gates.has(k) && !gates.has(k + 1);
      list += wall ? "w" : "g";
      if (wall) k++;
    }
    return list;
  };
  // The parts of the list that are blueprints, with how many there are of each. The names are in the order of the list.
  const countOf = (list, by = {}) => {
    for (const [t, ...a] of list) {
      if (t === "blueprint") {
        const n = blueprintName(sized(itemOf(a[0]), a[5]));
        by[n] = (by[n] || 0) + 1;
      } else if (t === "use") {
        const n = Array.isArray(a[0]) ? a[0].nm : [GENERAL, STORE, STOPS].find((all) => all[a[0]])[a[0]].n;
        if (n) by[n] = (by[n] || 0) + 1;
        else countOf(a[0], by);
      }
    }
    return by;
  };
  // The parts to build by hand: all that is not in a blueprint. A row of foundations is one long box.
  const byHand = (list, by = { floor: 0, lift: 0, split4: 0, merge4: 0 }) => {
    by.floor += floorOf(list).length;
    for (const [t, ...a] of list) {
      if (t === "use" && Array.isArray(a[0]) && !a[0].nm) byHand(a[0], by);
      else if (t === "b") by.floor++;
      else if (t in by) by[t]++;
      else if (t === "riser") by.lift++;
    }
    return by;
  };
  // A floor of foundations that leaves out the places of the blueprints.
  const fill = (x0, z0, x1, z1, taken, mat) => tiles(x0, z0, x1, z1, 1, mat).filter(([, x, , z]) => !taken.some(([a, b, c, d]) => x + 8 > a && x < b && z + 8 > c && z < d));
  const area = (list) =>
    list.map((q) => (q[0] === "blueprint" ? [q[2], q[2] + wide(sized(itemOf(q[1]), q[6]).c), q[3], q[3] + deepOf(itemOf(q[1]).c)] : [q[2], q[2] + 8, q[4], q[4] + 8]));
  const spillFloor = (x, z) => ["use", Object.assign(tiles(0, 0, 8, 8, 1), { nm: "Overflow Splitter", box: [8, 14, 8] }), x, 0, z];
  const asParts = (m) => [
    ...m.b.map(([d, ...q]) => ["belt", d, q.slice(0, -1), q.at(-1)]),
    ...m.s.map(([d, x, z, kind]) => (kind === "smart" ? ["split4", x, HIGH[d], z, "side"] : kind === "merger" ? merge(x, d, z) : split(x, d, z))),
    ...m.l.map((q) => ["lift", ...q]),
  ];
  // The way of a flow past the starts of some rows, along x = gx. from has the points before the first row. Each row but the last one has a splitter in front of it.
  const along = (rows, gx, ...from) => {
    const way = Math.sign(rows.at(-1).z - rows[0].z);
    let v = sumOf(rows.map((q) => q.v)),
      path = from;
    return rows.flatMap((q, i) => {
      if (i === rows.length - 1) return [belt(0, v, ...path, [gx, q.z], [q.x, q.z])];
      const p = [belt(0, v, ...path, [gx, q.z - 2 * way]), split(gx, 0, q.z), belt(0, q.v, [gx + 2, q.z], [q.x, q.z])];
      v -= q.v;
      path = [[gx, q.z + 2 * way]];
      return p;
    });
  };
  // A hall has its rows, the belts between them, and what goes to the storage. All of that is inside the ring of the walls, which is 8 m wide, and only the gates have belts through them.
  // The storage belt goes along the front, at z = -4 and 11 m above the floor. Then it goes down to 5 m, and out: at the front if out is a place on it, or else at the start of the rows, at z = outz.
  // feed has the belts from the gates to the rows, and doors has the places of the gates on each side. In a Smart Plating Hall, the ingots come in at the back, for example.
  // tap is a place in front of the rows where a Smart Splitter takes some of the storage belt out through the front.
  const FRONT = -4,
    hall = ({ W, D, p, aisle = [], m, outs, feed, doors, out, outz = 6, ...o }) => {
      const t = { b: [], s: [], l: [] },
        { at, v } = gather(t, outs, FRONT, -1);
      // Room for a wall of 16 m on each side.
      [W, D] = [W, D].map((n) => 16 * Math.ceil(n / 16));
      const exit = (tap) =>
        out
          ? [belt(1, v, at, [out + 1, FRONT]), lift(out, FRONT, 1, 2, v), belt(2, v, [out, FRONT - 1], [out, -RIM])]
          : [
              ...(tap ? [belt(1, v, at, [tap.x + 2, FRONT]), smart(tap.x, 1, FRONT), belt(1, v - tap.v, [tap.x - 2, FRONT], [-3, FRONT])] : [belt(1, v, at, [-3, FRONT])]),
              lift(-4, FRONT, 1, 2, v - (tap?.v ?? 0)),
              belt(2, v - (tap?.v ?? 0), [-4, FRONT + 1], [-4, outz], [-RIM, outz]),
            ];
      return {
        ...o,
        W,
        D,
        F: 2,
        out: v,
        outz: out ? undefined : outz,
        outx: out,
        doors: { front: out ? [out] : [], back: [], right: [], ...doors, left: [...(out ? [] : [outz]), ...(doors.left ?? [])] },
        list: (tap) => [...p, ...fill(0, 0, W, D, area(p)), ...aisle, ...asParts(m), ...asParts(t), ...feed, ...exit(tap)],
      };
    };
  const wallsOf = (b, show, more = {}) =>
    shell(b.W, b.D, b.F, Object.fromEntries(Object.entries(b.doors).map(([k, l]) => [k, gatesAt(/left|right/.test(k) ? b.D : b.W, [...l, ...(more[k] ?? [])])])), show);
  // A hall with one of the factory designs, moved so that its first row starts at x = 0. way makes the feed and the gates from what the rows take.
  const fromPlan = (id, i, extra, way, place) => {
    const base = withStorage(id, i, extra, 0, place),
      end = base.stamps.at(-1),
      dx = -Math.min(...base.stamps.map((u) => u[0])),
      ex = end[0] + wide(stamped(end).c) + dx,
      made = base.rate,
      z = end[1] + deepOf(stamped(end).c) - 2,
      { stamps, ins } = fromDesign(id, base, dx),
      moved = (l) =>
        l.map(([t, ...a]) => (t === "belt" ? [t, a[0], a[1].map(([x, w]) => [x + dx, w]), a[2]] : t === "lift" ? [t, a[0] + dx, ...a.slice(1)] : [t, a[0] + dx, ...a.slice(1)]));
    return hall({
      ...way(ins),
      W: ex + SPILL + 1,
      D: Math.max(...base.stamps.map((u) => u[1] + deepOf(stamped(u).c))),
      ins,
      made,
      store: [...base.store, [product(itemOf(id)), made]],
      p: [...stamps, ...base.spills.map(([x, q]) => spillFloor(x + dx, q))],
      aisle: moved(asParts(base.aisle)),
      // The product of the last row goes up right behind it.
      m: { b: [[0, [ex, z], [ex + SPILL - 1, z], made]], s: [], l: [[ex + SPILL, z, 0, 1, made]] },
      outs: [...base.outs.map((o) => ({ ...o, x: o.x + dx, a: o.z + 1, b: o.z - 3 })), { x: ex, w: made, b: z - 1 }],
    });
  };
  // The basic parts: three rows, and all of them go to the storage.
  const basic = () => {
    const rows = [
        ["iron-plate", 2],
        ["iron-rod", 2],
        ["screws", 4],
      ],
      ax = 40,
      p = [],
      ins = [],
      m = { b: [], s: [], l: [] },
      outs = [],
      store = [];
    let D = 0;
    rows.forEach(([id, n], k) => {
      const it = sized(itemOf(id), SIZES[itemOf(id).c] ? n : undefined),
        x = ax - wide(it.c),
        z = D + deepOf(it.c) - 2,
        v = it.o,
        // The product goes up beside the storage belt and joins it from the side. The last row starts the belt.
        last = k === rows.length - 1,
        up = ax + (last ? SPILL : SPILL - 1);
      p.push(stamp(id, x, D, n));
      ins.push({ item: "Iron Ingot", v: flow(it).i["Iron Ingot"], z: D + 2, x });
      m.b.push([0, [ax, z], [up - 1, z], v]);
      m.l.push([up, z, 0, 1, v]);
      if (!last) m.s.push([1, ax + SPILL, z, "merger"]);
      outs.push({ x: ax, w: v, a: z + 2, b: z - (last ? 1 : 2) });
      store.push([it.n, v]);
      D += deepOf(it.c);
    });
    // The ingots come in at the end of the rows, and go around behind the last one.
    return hall({
      W: ax + 8,
      D,
      out: 4,
      ins,
      store,
      p,
      m,
      outs,
      feed: along([...ins].reverse(), -4, [ax + 16, D - 6], [ax + 12, D - 6], [ax + 12, D + 4], [-4, D + 4]),
      doors: { right: [D - 6] },
    });
  };
  // The optional hall for motors and copper sheets. It only takes what the factory has left: the ingots that the smelters can make more of, and the stators that go to the storage.
  // The smelter of the versatile frameworks makes 24 more iron ingots, and that sets the number of rotors. The smelter for copper has enough for one constructor.
  const SPARE = 24,
    // Where the stators come in at the back, 5 m up, the same as lane 4 of the motors.
    STATOR = 38,
    motors = () => {
      const rotor = itemOf("rotor"),
        used = SPARE / flow(rotor).i["Iron Ingot"],
        rotors = rotor.o * used,
        one = sized(itemOf("motor"), 1),
        // A motor takes 2 rotors and 2 stators.
        made = rotors / 2,
        sheet = sized(itemOf("copper-sheet"), 1),
        MX = 40,
        SZ = 32,
        D = SZ + 16,
        out = SZ + 14,
        ins = [
          { item: "Iron Ingot", v: SPARE, z: 2, x: 0 },
          { item: "Copper Ingot", v: flow(sheet).i["Copper Ingot"], z: SZ + 2, x: 24 },
          { item: "Stator", v: rotors, level: 2, back: STATOR },
        ];
      return hall({
        W: 56,
        D,
        outz: 4,
        made,
        ins,
        doors: { left: [2, SZ + 2], back: [STATOR] },
        feed: [...ins.slice(0, 2).map((q) => belt(0, q.v, [-RIM, q.z], [q.x, q.z])), belt(2, rotors, [STATOR, D + RIM], [STATOR, 4], [MX, 4])],
        store: [
          ["Motor", made],
          ["Copper Sheet", sheet.o],
        ],
        p: [stamp("rotor", 0, 0, undefined, used, used), stamp("motor", MX, 0, 1, made / one.o, made / one.o), stamp("copper-sheet", 24, SZ, 1)],
        m: {
          b: [
            // The rotors go to lane 1 of the motors, below the stators.
            [0, [32, 30], [38, 30], [38, 2], [MX, 2], rotors],
            [0, [32, out], [32 + SPILL - 1, out], sheet.o],
            [0, [50, 22], [50 + SPILL - 1, 22], made],
          ],
          s: [],
          l: [
            [32 + SPILL, out, 0, 1, sheet.o],
            [50 + SPILL, 22, 0, 1, made],
          ],
        },
        outs: [
          { x: 32, w: sheet.o, b: out - 1 },
          { x: 50, w: made, b: 21 },
        ],
      });
    },
    // The optional concrete and encased beams, on the second floor of the Smelting Hall. It takes limestone, and some of the steel beams that go to the storage.
    // The assembler runs at half speed, thus most of the steel beams that are left still get to the storage. More concrete than this does not fit on the storage belt (Mk.3).
    concrete = () => {
      const HALFWAY = 0.5,
        c = sized(itemOf("concrete"), 3),
        e = partOf(sized(itemOf("encased-beam"), 1), HALFWAY),
        CZ = 24,
        out = CZ + 14,
        rest = c.o - e.i.Concrete,
        spill = spillAt(24, out, c.o, rest),
        link = linkParts({ x: 24, z: out, to: 4, level: 2 }, e.i.Concrete, true);
      const p = [stamp("encased-beam", 32, 0, 1, HALFWAY, HALFWAY), stamp("concrete", 0, CZ, 3), spillFloor(24, out - 6)],
        t = { b: [...link.b, [0, [42, 22], [42 + SPILL - 1, 22], e.out]], s: spill.s, l: [...spill.l, ...link.l, [42 + SPILL, 22, 0, 1, e.out]] },
        { at, v } = gather(
          t,
          [
            { x: 42, w: e.out, b: 21 },
            { x: 24, w: rest, a: out + 1, b: out - 3 },
          ],
          FRONT,
          -1,
        );
      return {
        W: 48,
        D: 48,
        made: e.out,
        out: v,
        at: at[0],
        ins: [
          { item: "Steel Beam", v: e.i["Steel Beam"], z: 2, x: 32 },
          { item: "Limestone", v: flow(c).i.Limestone, z: CZ + 2, x: 0 },
        ],
        store: [
          ["Concrete", rest],
          ["Encased Beam", e.out],
        ],
        p,
        list: () => [...p, ...fill(0, 0, 48, 48, area(p)), ...asParts(t)],
      };
    },
    // What goes in and out of a blueprint at a part of its speed.
    partOf = (it, k) => {
      const { i, out } = flow(it);
      return { i: Object.fromEntries(Object.entries(i).map(([n, v]) => [n, v * k])), out: out * k };
    };
  const BUILT = {
    // The iron comes in at the back, and passes the last row first.
    plating: fromPlan("smart-plating", 1, {}, (ins) => ({ feed: along([...ins].reverse(), -4, [14, 72], [14, 68], [-4, 68]), doors: { back: [14] } })),
    // The iron and the steel come in at the front. The steel stays outside of the iron, thus they do not cross.
    framework: fromPlan("versatile-framework", 0, { "steel-beam": 1 }, ([iron, steel]) => ({
      out: 20,
      feed: [belt(0, iron.v, [18, -RIM], [18, -3], [-3, -3], [-3, iron.z], [iron.x, iron.z]), belt(0, steel.v, [11, -RIM], [11, -6], [-6, -6], [-6, steel.z], [steel.x, steel.z])],
      doors: { front: [11, 20] },
    })),
    // The stators and the cable are 8 m closer to the front than in the design, thus the hall is 64 m deep.
    wiring: fromPlan(
      "automated-wiring",
      0,
      { "steel-pipe": 1 },
      (ins) => ({ feed: ins.map((q) => belt(0, q.v, [-RIM, q.z], [q.x, q.z])), doors: { left: ins.map((q) => q.z) } }),
      wiringAt(8, 32),
    ),
    basic: basic(),
    motor: motors(),
    concrete: concrete(),
  };
  const need = (k, item) => sumOf(BUILT[k].ins.filter((q) => q.item === item).map((q) => q.v)),
    IRON = { framework: need("framework", "Iron Ingot"), plating: need("plating", "Iron Ingot"), basic: need("basic", "Iron Ingot") },
    COPPER = need("wiring", "Copper Ingot"),
    BEAMS = need("framework", "Steel Ingot"),
    PIPES = need("wiring", "Steel Ingot"),
    STEEL = BEAMS + PIPES,
    LEFT = IRON.plating + IRON.basic,
    // What the optional hall for motors and copper sheets takes from the smelters.
    MORE = { iron: need("motor", "Iron Ingot"), copper: need("motor", "Copper Ingot") };
  // The smelters. The ore comes in at the front, down the middle. The steel and the copper are at the left, with the Automated Wiring Hall on that side, and the iron is at the right.
  // Each ore belt ends at the smelters before the next one turns off, thus they never cross. The iron for the smart plating and the motors leaves at the left too: it goes over the steel, 5 m up.
  const SMELT = { W: 112, D: 64 },
    // The ore belts, from the left. The limestone goes up to the second floor.
    ORE = { copper: 50, coal: 54, steel: 58, lime: 61, framework: 66, left: 70 },
    // The gates for the ingots: the places at the back, and those at the left.
    BACKS = { steel: 27, framework: 34, basic: 106 },
    LEFTS = { plating: 62, iron: 58, copper: 52 },
    COPPERS = BUILT.wiring.ins.filter((q) => q.item === "Copper Ingot").map((q) => SMELT.D - q.z),
    PIPEZ = SMELT.D - BUILT.wiring.ins.find((q) => q.item === "Steel Ingot").z,
    END = SMELT.D + RIM,
    smelters = (motor) => {
      const FRAME = IRON.framework + (motor ? MORE.iron : 0),
        WIRES = COPPER + (motor ? MORE.copper : 0),
        [toCable, toWire] = ["cable", "wire"].map((id) => BUILT.wiring.ins.find((q) => q.id === id).v),
        // The rows at the left are turned by half: their lanes start at the right. HALF is how wide that part is.
        HALF = 48,
        left = [
          ["copper-ingot", 4, 24, 0, WIRES / 120],
          ["steel-ingot", 3, 16, 20, STEEL / 240],
          ["steel-ingot", 3, 16, 44, STEEL / 240],
        ].map(([id, n, x, z, share]) => stamp(id, HALF - x - wide(itemOf(id).c), SMELT.D - z - deepOf(itemOf(id).c), n, share)),
        right = [stamp("iron-ingot", 72, 0, 4, IRON.basic / 120), stamp("iron-ingot", 72, 16, 4, IRON.plating / 120), stamp("iron-ingot", 72, 32, 4, FRAME / 120)];
      return [
        turnedTo([...left, ...fill(0, 0, HALF, SMELT.D, area(left))], HALF, SMELT.D, 2),
        ...right,
        ...fill(HALF, 0, SMELT.W, SMELT.D, area(right)),
        // The ore.
        belt(0, WIRES, [ORE.copper, -RIM], [ORE.copper, 14], [48, 14]),
        // The coal is 5 m up, the same as lane 4 of the foundries. Thus it goes over the iron ore.
        belt(2, STEEL, [ORE.coal, -RIM], [ORE.coal, 34]),
        split(ORE.coal, 2, 36),
        belt(2, STEEL / 2, [ORE.coal - 2, 36], [46, 36]),
        belt(2, STEEL / 2, [ORE.coal, 38], [ORE.coal, 60], [46, 60]),
        belt(0, STEEL, [ORE.steel, -RIM], [ORE.steel, 36]),
        split(ORE.steel, 0, 38),
        belt(0, STEEL / 2, [ORE.steel - 2, 38], [46, 38]),
        belt(0, STEEL / 2, [ORE.steel, 40], [ORE.steel, 62], [46, 62]),
        belt(0, FRAME, [ORE.framework, -RIM], [ORE.framework, 34], [72, 34]),
        // This splitter is right at the smelters.
        belt(0, LEFT, [ORE.left, -RIM], [ORE.left, 0]),
        split(ORE.left, 0, 2),
        belt(0, IRON.plating, [ORE.left, 4], [ORE.left, 18], [72, 18]),
        // The iron ingots.
        belt(0, IRON.basic, [96, 14], [BACKS.basic, 14], [BACKS.basic, END]),
        belt(0, IRON.plating, [96, 30], [102, 30], [102, 69], [43, 69]),
        lift(42, 69, 0, 2, IRON.plating),
        belt(2, IRON.plating, [41, 69], [-6, 69], [-6, LEFTS.plating], [-RIM, LEFTS.plating]),
        ...(motor
          ? [
              belt(0, FRAME, [96, 46], [98, 46], [98, 66], [BACKS.framework + 2, 66]),
              split(BACKS.framework, 0, 66),
              belt(0, IRON.framework, [BACKS.framework, 68], [BACKS.framework, END]),
              belt(0, MORE.iron, [BACKS.framework - 2, 66], [31, 66]),
              lift(30, 66, 0, 2, MORE.iron),
              belt(2, MORE.iron, [29, 66], [-3, 66], [-3, LEFTS.iron], [-RIM, LEFTS.iron]),
            ]
          : [belt(0, FRAME, [96, 46], [98, 46], [98, 66], [BACKS.framework, 66], [BACKS.framework, END])]),
        // The steel is balanced: half of the first foundry goes to the pipes, and the rest joins the second one.
        belt(0, STEEL / 2, [16, 22], [12, 22]),
        split(10, 0, 22),
        belt(0, PIPES, [8, 22], [6, 22], [6, PIPEZ], [-RIM, PIPEZ]),
        belt(0, STEEL / 2 - PIPES, [10, 24], [10, 44]),
        belt(0, STEEL / 2, [16, 46], [12, 46]),
        merge(10, 0, 46),
        belt(0, BEAMS, [10, 48], [10, 69], [BACKS.steel, 69], [BACKS.steel, END]),
        // The copper. The part for the copper sheets goes up right behind the smelter.
        ...(motor
          ? [
              belt(0, WIRES, [24, 2], [21, 2]),
              split(19, 0, 2),
              belt(0, COPPER, [17, 2], [2, 2], [2, COPPERS[1] - 2]),
              belt(0, MORE.copper, [19, 4], [19, 6]),
              lift(19, 7, 0, 2, MORE.copper),
              belt(2, MORE.copper, [18, 7], [-3, 7], [-3, LEFTS.copper], [-RIM, LEFTS.copper]),
            ]
          : [belt(0, WIRES, [24, 2], [2, 2], [2, COPPERS[1] - 2])]),
        split(2, 0, COPPERS[1]),
        belt(0, toCable, [0, COPPERS[1]], [-RIM, COPPERS[1]]),
        belt(0, toWire, [2, COPPERS[1] + 2], [2, COPPERS[0]], [-RIM, COPPERS[0]]),
      ];
    };
  // The walls of the Smelting Hall. With the concrete, a part of it has a second floor. UPPER is that part, without its ring: it is at the corner next to the hub, and the roof of the first floor goes around it.
  const UPPER = { x: 0, z: 16, W: 64, D: 48, back: [28, 36], left: [4] },
    smeltShell = (show, motor, concrete) => {
      const first = shell(
        SMELT.W,
        SMELT.D,
        1,
        {
          front: gatesAt(SMELT.W, [ORE.copper, ORE.coal, ORE.steel, ...(concrete ? [ORE.lime] : []), ORE.framework, ORE.left]),
          back: gatesAt(SMELT.W, Object.values(BACKS)),
          left: gatesAt(SMELT.D, [PIPEZ, ...COPPERS, LEFTS.plating, ...(motor ? [LEFTS.iron, LEFTS.copper] : [])]),
          right: gatesAt(SMELT.D, []),
        },
        show,
        concrete ? (x, z) => x < UPPER.x + UPPER.W + RIM && z >= UPPER.z - RIM : undefined,
      );
      if (!concrete) return first;
      const { W, D, back, left } = UPPER,
        // A gate that nothing goes through has a railing.
        second = shell(W, D, 1, { front: gatesAt(W, []), back: gatesAt(W, back), left: gatesAt(D, left), right: gatesAt(D, []) }, show),
        rails = [
          ["rail", 17, D + 7.4, 23, D + 7.4, 1],
          ["rail", 57, D + 7.4, 63, D + 7.4, 1],
          ["rail", -7.4, 41, -7.4, 47, 1],
        ];
      return Object.fromEntries(["all", "seen"].map((k) => [k, [...first[k], ["use", [...second[k], ...(second[k].length ? rails : [])], UPPER.x, FLOOR, UPPER.z, 0]]]));
    };
  const SHOW = ["Machines", "Walls", "Roofs"],
    each = (l) => l.map(([n, v]) => `${n} ${num2(v)}`).join(", ");
  function num2(v) {
    return String(+v.toFixed(1));
  }
  // The lists on a card. all has every part, also when the walls are hidden now.
  const lists = (all) => {
    const h = byHand(all),
      by = countOf(all);
    return {
      uses: Object.entries(by).map(([n, q]) => [q, n]),
      hand: [
        [h.floor, "1 m foundation, for the floor under the rows and between them"],
        [h.lift, "Conveyor lift"],
        [h.split4, "Splitter"],
        [h.merge4, "Merger"],
      ].filter(([n]) => n),
    };
  };
  // A piece that hides its walls or its roof has a note, because the number on the card is then not the number in the model.
  const hide = (uses, show) =>
    uses.map(([q, n]) => [q, n, ...((show !== "Roofs" && n === "Factory Roof") || (show === "Machines" && /^Factory (Wall|Gate|Corner)$/.test(n)) ? ["hidden now"] : [])]);
  // The same parts with all machines k times as fast, and k times as much on each belt. The layout stays. A belt of the storage hub is already the fastest one.
  const boosted = (list, k) =>
    k === 1
      ? list
      : list.map((q) => {
          const [t, ...a] = q,
            up = (v) => (v < BELTS.at(-1) ? v * k : v);
          if (t === "use" && Array.isArray(a[0])) return [t, Object.assign(boosted(a[0], k), { nm: a[0].nm, box: a[0].box }), ...a.slice(1)];
          if (t === "belt" || t === "lift") return [t, ...a.slice(0, -1), up(a.at(-1))];
          if (t !== "blueprint") return q;
          const [id, x, z, lanes, tall, n, , own = 1] = a;
          return [t, id, x, z, Object.fromEntries(Object.entries(lanes).map(([key, v]) => [key, v * k])), tall, n, undefined, own * k];
        });
  // The most that one belt carries, without the storage hub.
  const busiest = (list) =>
    Math.max(0, ...list.map(([t, ...a]) => (t === "use" && Array.isArray(a[0]) ? busiest(a[0]) : (t === "belt" || t === "lift") && a.at(-1) < BELTS.at(-1) ? a.at(-1) : 0)));
  // The power and the Power Shards of a list, with all machines k times as fast.
  const powerFacts = (list, k, more = "") => {
    let mw = 0,
      shards = 0;
    const add = (l) => {
      for (const [t, ...a] of l)
        if (t === "use" && Array.isArray(a[0])) add(a[0]);
        else if (t === "blueprint") {
          const it = sized(itemOf(a[0]), a[5]),
            c = BLUEPRINTS[it.c],
            // The part of its full output that a smelter blueprint makes.
            share = a[3].O / it.o;
          for (const [id, u] of Object.entries(it.s)) {
            const speed = +(clock(u) * (/ Ingot$/.test(it.n) ? share : (a[7] ?? 1)) * k).toFixed(6);
            mw += powerAt(MW[c.m.find((m) => m.id === id).k], speed);
            shards += shardsFor(speed);
          }
        }
    };
    add(list);
    return [["Power", `${Math.round(mw)} MW${more}`], ...(shards ? [["Power Shards", String(shards)]] : [])];
  };
  const speed = (v) => Math.round(100 * v) + "%";
  // The time to make n of a part, such as 4 h 10 min.
  const timeFor = (n, rate) => {
    const m = Math.round(n / rate),
      h = Math.floor(m / 60);
    return [h && h + " h", m % 60 && (m % 60) + " min"].filter(Boolean).join(" ");
  };
  // One hall as a design of its own. The concrete has no walls here, because it is a floor of the Smelting Hall.
  const one = (k, show, text, shards = 0) => {
    const b = BUILT[k],
      fast = speedWith(shards),
      sh = b.F ? wallsOf(b, show) : { all: [], seen: [] },
      p = [...b.list(), ...(b.F ? [] : b.ins.map((q) => belt(0, q.v, [-RIM, q.z], [q.x, q.z])))],
      // Where an item comes in, and where the storage belt leaves.
      into = (q) =>
        q.back
          ? [q.back, 8, b.D + RIM]
          : k === "plating"
            ? [14, 3, b.D + RIM]
            : k === "basic"
              ? [b.W + RIM, 3, b.D - 6]
              : k === "framework"
                ? [q.item === "Iron Ingot" ? 18 : 11, 3, -RIM]
                : [-RIM, 3, q.z],
      way = !b.F ? [b.at, 13.5, FRONT] : b.outx ? [b.outx, 8, -RIM] : [-RIM, 8, b.outz];
    return {
      ex: 1,
      open: 0,
      routes: 0,
      az: -0.7,
      el: 0.42,
      dist: 96 + 0.62 * (b.W + b.D),
      cx: b.W / 2,
      cy: b.F ? 8 : 4,
      cz: b.D / 2,
      ...(b.F && { opts: [["Show", SHOW, show]], make: (s) => one(k, s, text, shards) }),
      withShards: (n) => one(k, show, text, n),
      ...text(b, fast),
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...p, ...sh.all])),
      facts: [
        ...Object.entries(b.ins.reduce((o, q) => ({ ...o, [q.item]: (o[q.item] || 0) + q.v }), {})).map(([n, v]) => [`${n} In`, `${num2(v * fast)}/min`]),
        ...b.store.map(([n, v]) => [`${n} to storage`, `${num2(v * fast)}/min`]),
        ...powerFacts(p, fast),
        ["Ground you need", b.F ? inFoundations(b.W + 2 * RIM, b.D + 2 * RIM) : "None, above the smelters"],
        ["Unlocks at", k === "motor" ? "Tier 4" : "Tier 4, and caterium research in the MAM"],
      ],
      p: [...boosted(p, fast), ...sh.seen],
      l: [],
      t: [...Object.entries(Object.fromEntries(b.ins.map((q) => [into(q).join(), q]))).map(([, q]) => [`${q.item} In`, ...into(q)]), ["Storage belt Out", ...way]],
    };
  };
  const IRONNOTE = "What the next row doesn't take goes to storage, and so does the end product.";
  const TEXT = {
    plating: (b, fast) => ({
      n: "Smart Plating Hall",
      use: `Makes ${num2(b.made * fast)} smart plating/min, 1,000 in ${fast > 1 ? timeFor(1000, b.made * fast) : "a little over four hours"}.`,
      steps: [
        "Stamp the last row first, then the aisle with its Overflow Splitters, then the two rows before it.",
        "Bring in the iron ingots at the back, behind the walls and along the start of the rows. The last row has the first splitter.",
      ],
      how: `${IRONNOTE} There's room for a second Reinforced Plate Assembler before the first one.`,
    }),
    framework: (b, fast) => ({
      n: "Versatile Framework Hall",
      use: `Makes ${num2(b.made * fast)} versatile frameworks/min, 1,000 in ${fast > 1 ? timeFor(1000, b.made * fast) : "a bit over three hours"}.`,
      steps: [
        "Stamp the last row first, then the aisle with its Overflow Splitters, then the two rows before it.",
        "Bring in the iron ingots and the steel ingots at the front, and take them along the wall to the start of their rows.",
      ],
      how: `${IRONNOTE} The steel beam row has one more constructor than it needs, because you build with a lot of them.`,
    }),
    wiring: (b, fast) => ({
      n: "Automated Wiring Hall",
      use: `Makes ${num2(b.made * fast)} automated wiring/min with one assembler, 100 in ${fast > 1 ? timeFor(100, b.made * fast) : "40 minutes"}.`,
      steps: [
        "Stamp the cable and the automated wiring first, then work back to the stator, the wire and the steel pipes.",
        "Bring in the steel ingots and the copper ingots at the gates where the rows start.",
      ],
      how: `${IRONNOTE} It also keeps you in wire, cable, pipes, and stators for motors.`,
    }),
    basic: () => ({
      n: "Basic Parts Hall",
      use: "Iron plates, iron rods and screws for building. The other halls use up their own.",
      steps: [
        "Stamp the three rows, with their ends in line.",
        "Join their products to one belt along the aisle.",
        "Bring in the iron ingots at the end of the rows, and take them around behind the last row to where the rows start.",
      ],
      how: "Copper sheets come from the Motor Hall, and concrete from the second floor of the Smelting Hall.",
    }),
    motor: (b, fast) => ({
      n: "Motor Hall",
      use: `Optional. Makes ${num2(b.made * fast)} motors/min and ${num2(b.store[1][1] * fast)} copper sheets/min, from what the smelters and the Automated Wiring Hall have left.`,
      steps: [
        `Set the smelter for the versatile frameworks to ${speed(fast)}, and the one for copper to ${speed(((COPPER + MORE.copper) / 120) * fast)}.`,
        "Stamp the three rows, and take the rotors across the aisle to lane 1 of the motors.",
        "In the storage belt of the Automated Wiring Hall, just before the lift that takes it down, put a Smart Splitter: Stator to the side, and Overflow straight on.",
        "Bring in the ingots on the floor, and the stators 5 m up, through two gates that are back to back.",
      ],
      how: "When the motors are full, all the stators go to storage again.",
    }),
    concrete: (b, fast) => ({
      n: "Concrete Floor",
      use: `Optional. Makes concrete from limestone, and ${num2(b.made * fast)} encased beams/min from some of it and the steel beams that are left.`,
      steps: [
        "Build it on the second floor of the Smelting Hall. It takes half of the roof, and has walls of its own. The Stairs are outside, and end at a gate.",
        "Stamp the two rows, with an Overflow Splitter behind the concrete.",
        `Set the assembler to ${speed(0.5 * fast)}. At twice that, it takes almost all the steel beams that go to storage.`,
        "In the storage belt between the Versatile Framework Hall and the Storage Hub, put a Smart Splitter: Steel Beam to the side, and Overflow straight on. A lift takes the beams up to a gate.",
        "Bring up the limestone with a lift through the floor. Any node works, because nothing else needs it.",
      ],
      how: "What the encased beams don't take goes to storage as concrete.",
    }),
  };
  const smelting = (show, shards = 0) => {
    const fast = speedWith(shards),
      rate = (v) => num2(v * fast),
      sh = smeltShell(show),
      p = smelters(),
      ore = [
        ["Copper Ore", ORE.copper, COPPER],
        ["Coal", ORE.coal, STEEL],
        ["Iron Ore", ORE.steel, STEEL],
        ["Iron Ore", ORE.framework, IRON.framework],
        ["Iron Ore", ORE.left, LEFT],
      ];
    return {
      n: "Smelting Hall",
      ex: 1,
      open: 0,
      routes: 0,
      az: 2.5,
      el: 0.46,
      dist: 180,
      cx: SMELT.W / 2,
      cy: 4,
      cz: SMELT.D / 2,
      opts: [["Show", SHOW, show]],
      make: (s) => smelting(s, shards),
      withShards: (n) => smelting(show, n),
      use: "All the smelting, with the ore down the middle. Each hall has its own iron, so nothing has to be balanced.",
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...p, ...sh.all])),
      facts: [
        ["Iron Ore In", `${rate(LEFT + IRON.framework + STEEL)}/min, on 3 belts`],
        ["Coal In", `${rate(STEEL)}/min`],
        ["Copper Ore In", `${rate(COPPER)}/min`],
        ["Iron ingots", `${rate(IRON.plating)}, ${rate(IRON.framework)} and ${rate(IRON.basic)}/min`],
        ["Steel ingots", `${rate(STEEL)}/min`],
        ["Copper ingots", `${rate(COPPER)}/min`],
        ...powerFacts(p, fast),
        ["Ground you need", inFoundations(SMELT.W + 2 * RIM, SMELT.D + 2 * RIM)],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Stamp the smelters and foundries on both sides of the aisle, with their inputs toward it.",
        `Set the smelters to these speeds: ${speed((IRON.framework / 120) * fast)} for the versatile frameworks, ${speed((IRON.basic / 120) * fast)} for the basic parts, ${speed((IRON.plating / 120) * fast)} for smart plating, and ${speed((COPPER / 120) * fast)} for the copper.${shards ? "" : " Leaving them at 100% works too."}`,
        "Lay the ore belts in the order you see here. Each one ends before the next one turns off, so they never cross. The coal runs 5 m up, over the iron ore.",
      ],
      how: "One place next to the iron is free, for more ingots. When you get trains, only this hall changes: bring the ore to the same five belts.",
      p: [...boosted(p, fast), ...sh.seen],
      l: [
        ["For the basic parts", "", 84, 12, 8],
        ["For the smart plating", "", 84, 12, 24],
        ["For the versatile frameworks", "", 84, 12, 40],
      ],
      t: [
        ...ore.map(([n, x, v]) => [`${n} In, ${rate(v)}`, x, n === "Coal" ? 8 : 3, -RIM]),
        ["Steel Ingots Out", BACKS.steel, 3, END],
        ["Iron Ingots Out", BACKS.basic, 3, END],
        ["Copper Ingots Out", -RIM, 3, COPPERS[1]],
      ],
    };
  };
  // The whole site.
  const [WIDE, DEEP] = [256, 224],
    // The place of each hall, and how many quarter turns it has.
    AT = { smelt: [136, 8, 0], wiring: [72, 72, 2], motor: [72, 136, 2], plating: [104, 216, 2], framework: [152, 152, 0], basic: [184, 136, 1], concrete: [192, 72, 2] },
    // The middle of the storage hub, and its start. It grows toward the smelters.
    HUB = [128, 128],
    // The lane in front of the hub, where all the storage belts meet.
    LANE = 140,
    // A storage belt on racks, along x or along z. c is its place on the other axis. A place of 8 m that is in open has no rack, because the posts are in the way there.
    line = (axis, c, a, e, v, open = []) => {
      const [lo, hi, d] = [Math.min(a, e), Math.max(a, e), Math.sign(e - a)],
        has = (n) => n >= lo && n + 8 <= hi && !open.includes(n),
        l = [];
      let from = lo;
      const bare = (to) => to > from && l.push(belt(2, v, ...(d > 0 ? [from, to] : [to, from]).map((n) => (axis === "x" ? [n, c] : [c, n]))));
      for (let n = 8 * Math.ceil(lo / 8); n + 8 <= hi; n += 8) {
        if (!has(n)) continue;
        const long = has(n + 8),
          piece = rack(long ? "rack" : "short", d, v);
        bare(n);
        l.push(axis === "x" ? ["use", piece, n, 0, c + 4, 1] : ["use", piece, c - 4, 0, n, 0]);
        if (long) n += 8;
        from = n + 8;
      }
      bare(hi);
      return l;
    };
  const site = (show, shards = 0, motor = false, concrete = false) => {
    const fast = speedWith(shards),
      rate = (v) => num2(v * fast),
      B = BUILT,
      into = (k, item) => B[k].ins.find((q) => q.item === item).v,
      stators = motor ? into("motor", "Stator") : 0,
      taken = concrete ? into("concrete", "Steel Beam") : 0,
      lime = concrete ? into("concrete", "Limestone") : 0,
      iron = motor ? MORE.iron : 0,
      copper = motor ? MORE.copper : 0,
      put = (k, list, y = 0) => turnedTo(list, AT[k][0], AT[k][1], AT[k][2], y),
      [SX, SZ] = AT.smelt,
      // The flows of the storage belts: from the left, and from the right before and after the place where the steel beams leave.
      wires = B.wiring.out - stators,
      west = wires + (motor ? B.motor.out : 0),
      parts = B.basic.out + (concrete ? B.concrete.out : 0),
      east = parts + B.framework.out,
      rest = east - taken,
      total = west + rest + B.plating.out,
      storage = [
        // At the left: the automated wiring, then the motors.
        belt(2, wires, [80, 66], [92, 66], [92, 72]),
        ...(motor
          ? [...line("z", 92, 72, 130, wires, [72]), merge(92, 2, 132), belt(2, B.motor.out, [80, 132], [90, 132]), belt(2, west, [92, 134], [92, LANE], [98, LANE])]
          : [...line("z", 92, 72, 136, west, [72]), belt(2, west, [92, 136], [92, LANE], [98, LANE])]),
        // At the right: the basic parts, then the versatile frameworks.
        ...(concrete
          ? [belt(2, B.basic.out, [176, 132], [174, 132]), merge(172, 2, 132), belt(2, parts, [172, 134], [172, LANE - 2])]
          : [belt(2, parts, [176, 132], [172, 132], [172, LANE - 2])]),
        belt(2, B.framework.out, [172, 144], [172, LANE + 2]),
        merge(172, 2, LANE),
        ...(concrete ? [belt(2, east, [170, LANE], [166, LANE]), smart(164, 2, LANE), ...line("x", LANE, 162, 118, rest)] : line("x", LANE, 170, 118, rest, [160])),
        // The smart plating comes along the court.
        belt(2, B.plating.out, [112, 210], [116, 210], [116, 208]),
        ...line("z", 116, 208, LANE + 2, B.plating.out),
        merge(116, 2, LANE),
        ...line("x", LANE, 114, 102, rest + B.plating.out),
        // All of it goes down to the hub.
        merge(100, 2, LANE),
        lift(100, LANE - 3, 2, 0, total),
        belt(0, total, [100, LANE - 4], [100, HUB[1]]),
      ],
      ingots = [
        ...B.wiring.ins.map((q) => belt(0, q.v, [SX - RIM, AT.wiring[1] - q.z], [80, AT.wiring[1] - q.z])),
        belt(0, BEAMS, [SX + BACKS.steel, 80], [SX + BACKS.steel, 144]),
        belt(0, IRON.framework, [SX + BACKS.framework, 80], [SX + BACKS.framework, 144]),
        // The iron for the smart plating goes over the steel for the pipes, then down to the floor.
        belt(2, IRON.plating, [128, SZ + LEFTS.plating], [124, SZ + LEFTS.plating], [124, 77]),
        lift(124, 78, 2, 0, IRON.plating),
        belt(0, IRON.plating, [123, 78], [90, 78], [90, 144]),
        ...(motor
          ? [
              belt(2, iron, [128, SZ + LEFTS.iron], [120, SZ + LEFTS.iron], [120, 74.5]),
              lift(120, 75.5, 2, 0, iron),
              belt(0, iron, [119, 75.5], [86, 75.5], [86, 134], [80, 134]),
              belt(2, copper, [128, SZ + LEFTS.copper], [116, SZ + LEFTS.copper], [116, 72]),
              lift(116, 73, 2, 0, copper),
              belt(0, copper, [115, 73], [82, 73], [82, 102], [80, 102]),
            ]
          : []),
      ],
      // From the storage belt in the Automated Wiring Hall, through two gates, to the motors.
      tap = motor ? { x: 14, v: stators } : undefined,
      toMotors = motor ? [riser(tap.x, -1, HIGH[1], HIGH[2]), belt(2, stators, [tap.x + 1, -1], [STATOR, -1], [STATOR, -RIM])] : [],
      // The second floor of the Smelting Hall.
      [CX, CZ] = [AT.concrete[0] - SX, AT.concrete[1] - SZ],
      up = (...l) => ["use", l, 0, FLOOR, 0, 0],
      second = concrete
        ? [
            put("concrete", B.concrete.list(), FLOOR),
            up(turnedTo(fill(UPPER.x, UPPER.z, UPPER.x + UPPER.W, UPPER.z + UPPER.D, [[CX - B.concrete.W, CX, CZ - B.concrete.D, CZ]]), SX, SZ, 0)),
            // The stairs are outside, and end at a gate. The landing is at their top.
            ["use", "stairs", SX - RIM, 0, SZ + UPPER.z + 8, 2],
            ["b", SX - 2 * RIM, FLOOR + 0.8, SZ + UPPER.z + 4, SX - RIM, FLOOR + 1, SZ + UPPER.z + 8, "path"],
            // The steel beams go up along the wall, and in through a gate.
            ...line("z", 164, LANE - 2, 84, taken, [136]),
            riser(164, 83, HIGH[2], FLOOR + HIGH[0]),
            up(belt(0, taken, [164, 82], [164, 70], [160, 70])),
            // The limestone goes up through the floor, right at the start of its row.
            belt(0, lime, [SX + ORE.lime, 0], [SX + ORE.lime, 45]),
            riser(SX + ORE.lime, 46, HIGH[0], FLOOR + HIGH[0]),
            up(belt(0, lime, [SX + ORE.lime - 1, 46], [192, 46])),
            // The concrete and the encased beams come out through a gate, and down to the storage belt.
            up(lift(172, 76, 1, 2, B.concrete.out), belt(2, B.concrete.out, [172, 77], [172, 82])),
            riser(172, 83, FLOOR + HIGH[2], HIGH[2]),
            ...line("z", 172, 84, 130, B.concrete.out),
          ]
        : [],
      // Everything on the storage belt. The optional parts take some of the stators and the steel beams.
      stored = [B.plating, B.basic, B.framework, B.wiring, ...(motor ? [B.motor] : []), ...(concrete ? [B.concrete] : [])]
        .flatMap((q) => q.store)
        .map(([n, v]) => [n, v - (n === "Stator" ? stators : n === "Steel Beam" ? taken : 0)]),
      items = stored.length,
      bays = Math.max(16, items),
      // The storage hub without its stop.
      hubP = hub(bays, 2).p.filter((q) => q[0] !== "path" && q[1] !== "platform"),
      halls = ["wiring", "plating", "framework", "basic", ...(motor ? ["motor"] : [])],
      core = [
        put("smelt", smelters(motor)),
        ...halls.map((k) => put(k, [...B[k].list(k === "wiring" ? tap : undefined), ...(k === "wiring" ? toMotors : [])])),
        ...ingots,
        ...storage,
        ...second,
        turnedTo(hubP, ...HUB, 1),
        // The floor between the buildings: the gap, the two streets, the lane, the court and around the hub.
        ...tiles(80, 0, 128, 80, 1, "path"),
        ...[80, 160].flatMap((x) => tiles(x, 80, x + 16, 144, 1, "path")),
        ...tiles(96, 136, 160, 144, 1, "path"),
        ...tiles(112, 144, 144, DEEP, 1, "path"),
        ...tiles(96, HUB[1], 120, 136, 1, "path"),
        ...tiles(136, HUB[1], 160, 136, 1, "path"),
        ...tiles(96, 80, 160, HUB[1] - 8 * Math.ceil(bays / 4), 1, "path"),
      ],
      shells = [["smelt", smeltShell(show, motor, concrete)], ...halls.map((k) => [k, wallsOf(B[k], show, motor && k === "wiring" ? { front: [STATOR] } : {})])],
      walls = (which) => shells.map(([k, q]) => put(k, q[which])),
      // A name over the middle of a hall.
      label = (n, k, w = B[k].W, d = B[k].D, y = 36) => {
        let [x, z] = [w / 2, d / 2];
        for (let i = 0; i < AT[k][2]; i++) [x, z] = [z, -x];
        return [n, "", AT[k][0] + x, y, AT[k][1] + z];
      };
    return {
      n: "Phase 2 Factory",
      ex: 1,
      open: 0,
      routes: 0,
      az: 0.4,
      el: 0.75,
      dist: 370,
      cx: WIDE / 2,
      cy: 0,
      cz: DEEP / 2,
      opts: [
        ["Show", SHOW, show],
        ["Motors", ["Off", "On"], motor ? "On" : "Off"],
        ["Concrete", ["Off", "On"], concrete ? "On" : "Off"],
      ],
      make: (s, m = "Off", c = "Off") => site(s, shards, m === "On", c === "On"),
      withShards: (n) => site(show, n, motor, concrete),
      use: "All three parts from ore, with a building for each one around the Storage Hub. Everything is made a little faster than it's used, and the rest goes to storage. Motors adds a hall for motors and copper sheets, and Concrete adds a small second floor to the Smelting Hall, for concrete and encased beams.",
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...core, ...walls("all")])),
      facts: [
        ["Smart plating", `${rate(B.plating.made)}/min, 1,000 in ${timeFor(1000, B.plating.made * fast)}`],
        ["Versatile frameworks", `${rate(B.framework.made)}/min, 1,000 in ${timeFor(1000, B.framework.made * fast)}`],
        ["Automated wiring", `${rate(B.wiring.made)}/min, 100 in ${timeFor(100, B.wiring.made * fast)}`],
        ["Iron ore", `${rate(LEFT + IRON.framework + iron + STEEL)}/min`],
        ["Coal", `${rate(STEEL)}/min`],
        ["Copper ore", `${rate(COPPER + copper)}/min`],
        ...(concrete ? [["Limestone", `${rate(lime)}/min`]] : []),
        ...powerFacts(core, fast, ", without the miners"),
        ["Fastest belt in the factory", `Mk.${markFor(busiest(core) * fast)}`],
        ["Ground you need", inFoundations(WIDE, DEEP)],
        ["Unlocks at", "Tier 4, and caterium research in the MAM"],
      ],
      // For the link to Composer: the middle of the storage hub, and the clock speed.
      hub: [HUB[0], HUB[1] - 20],
      fast,
      stored: [...stored.map(([n, v]) => [n, `${rate(v)}/min`]), ["All of it, on the storage belt", `${rate(total)}/min`]],
      steps: [
        "Mark the ground first: the Storage Hub goes in the middle, with a street of two foundations on each side of it.",
        "Start with the Smart Plating Hall and its smelter, because that part takes the longest.",
        'Run the storage belts on <a href="#logistics">racks</a> to the entrance of the Storage Hub, and finish in a Sink. The ingots stay on the floor below them.',
        "Add the other halls one at a time. None of them needs another one, only its ingots.",
        ...(motor || concrete
          ? [
              `Add the ${[motor && "motors", concrete && "concrete"].filter(Boolean).join(" and the ")} whenever you like. The rest runs without ${motor && concrete ? "them" : "it"}. Their own cards say how they join.`,
            ]
          : []),
        "Put up the walls and roofs last, or leave them off.",
      ],
      how:
        "Keep it after Phase 2: Phase 3 takes another 1,000 smart plating, 2,500 versatile frameworks and 500 automated wiring. The Storage Hub here has " +
        bays +
        " bays, and the factory makes " +
        items +
        ' items. To use the storage at your Hub Home instead, take the belt there over a <a href="#bridges" data-go="bridges ubridge 1,0,Off">Belt Deck</a>.',
      p: [...boosted(core, fast), ...walls("seen")],
      l: [
        label("Smelting Hall", "smelt", SMELT.W, SMELT.D, concrete ? 36 : 20),
        label("Versatile Framework Hall", "framework"),
        label("Automated Wiring Hall", "wiring"),
        label("Smart Plating Hall", "plating"),
        label("Basic Parts Hall", "basic"),
        ["Storage Hub", "", HUB[0], 38, HUB[1] - 20],
        ...(motor ? [label("Motor Hall", "motor")] : []),
      ],
      t: [["Ore and coal In", SX + ORE.coal, 4, -2], ...(concrete ? [["Limestone In", SX + ORE.lime, 6, -2]] : []), ["Ingots", 90, 3, 112], ["Storage belt", 116, 8, 176]],
    };
  };
  PHASE2.phase2 = site("Walls");
  PHASE2.smeltb = smelting("Machines");
  for (const k of ["plating", "framework", "wiring", "basic", "motor", "concrete"]) PHASE2[k + "b"] = one(k, "Machines", TEXT[k]);
}

export { PHASE2 };
