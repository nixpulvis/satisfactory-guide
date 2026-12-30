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
// It takes 32 by 28 foundations. Site plan, from above, with the ore at the back (z = 0) and the Storage Hub at the front:
//                        | Storage Hub |
//   Smart Plating Hall   | street      | Versatile Framework Hall
//   Smart Plating Hall   | Motor Hall  | Versatile Framework Hall
//   Automated Wiring Hall | Smelting Hall | Basic Parts Hall
// The halls are a U, and touch each other. The Storage Hub is a building of its own in the opening, and a person comes in there. Bridges join its second floor with the galleries of the halls.
// All storage belts are 5 m above the ground and go to the front of the hub. The ingots are on the floor and go below them.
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
  // doors has the places where a person or a belt goes through a wall of the floors above the first one. A gate there that nothing goes through has a railing.
  // open(x, z) is true where a piece of the roof is left out. low is the lowest floor, for walls that stand on a different building.
  const shell = (W, D, F, gates, show, { open = () => false, doors = {}, low = 0 } = {}) => {
    const p = [],
      // The way through a gate, 0.6 m from the outer edge.
      closed = (side, s, y) => {
        const [a, b] = [s + 1, s + 7],
          out = { front: -7.4, left: -7.4, back: D + 7.4, right: W + 7.4 }[side];
        return ["rail", ...(/left|right/.test(side) ? [out, a, out, b] : [a, out, b, out]), y];
      };
    for (let f = low; f < F; f++) {
      const q = around(W, D, FLOOR * f),
        y = FLOOR * f + 1;
      p.push(...q.corners("fcorner"));
      for (const [side, list] of Object.entries(gates)) {
        const mine = doors[side] ?? [];
        let s = 0;
        for (const n of f ? gatesAt(/left|right/.test(side) ? D : W, mine) : list) {
          const [key, w] = n === "w" ? ["fwall", 16] : ["fgate", 8];
          p.push(q[side](key, s, w));
          if (f && n === "g" && !mine.some((v) => v >= s && v < s + 8)) p.push(closed(side, s, y));
          s += w;
        }
      }
      if (f > low) p.push(["rail", 0, -0.3, W, -0.3, y], ["rail", 0, D + 0.3, W, D + 0.3, y], ["rail", -0.3, 0, -0.3, D, y], ["rail", W + 0.3, 0, W + 0.3, D, y]);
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
  // The storage belt goes along the front, at z = -4 and 11 m above the floor. At out, which is a place on the front, it goes down to 5 m and through a gate. dir is its way along the front.
  // feed has the belts from the gates to the rows, and doors has the places of the gates on each side.
  const FRONT = -4,
    hall = ({ W, D, p, aisle = [], m, outs, feed, doors, out, dir = -1, ...o }) => {
      const t = { b: [], s: [], l: [] },
        { at, v } = gather(t, outs, FRONT, dir);
      // Room for a wall of 16 m on each side.
      [W, D] = [W, D].map((n) => 16 * Math.ceil(n / 16));
      const exit = [...(at[0] === out - dir ? [] : [belt(1, v, at, [out - dir, FRONT])]), lift(out, FRONT, 1, 2, v), belt(2, v, [out, FRONT - 1], [out, -RIM])];
      return {
        ...o,
        W,
        D,
        F: 2,
        out: v,
        outx: out,
        doors: { back: [], right: [], left: [], ...doors, front: [out, ...(doors.front ?? [])] },
        list: () => [...p, ...fill(0, 0, W, D, area(p)), ...aisle, ...asParts(m), ...asParts(t), ...feed, ...exit],
      };
    };
  // The walls of a hall. more has the gates that only the whole site needs, and up has those of the second floor.
  const wallsOf = (b, show, more = {}, up = {}) =>
    shell(b.W, b.D, b.F, Object.fromEntries(Object.entries(b.doors).map(([k, l]) => [k, gatesAt(/left|right/.test(k) ? b.D : b.W, [...l, ...(more[k] ?? [])])])), show, {
      doors: up,
    });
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
  // The basic parts: three rows, and all of them go to the storage. BASICZ is the gate for the ingots, right at the smelter that makes them.
  const BASICZ = 50;
  const basic = () => {
    const rows = [
        ["iron-plate", 2],
        ["iron-rod", 2],
        ["screws", 4],
      ],
      ax = 32,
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
    // The ingots come in at the end of the rows, and go around behind the last one. W is one foundation more than the rows need, thus the ingots have room to go past.
    const W = 48;
    return hall({
      W,
      D,
      out: 42,
      dir: 1,
      ins,
      store,
      p,
      m,
      outs,
      feed: along([...ins].reverse(), -4, [W + RIM, BASICZ], [W + 4, BASICZ], [W + 4, D + 4], [-4, D + 4]),
      doors: { right: [BASICZ] },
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
          { item: "Iron Ingot", v: SPARE, z: 2, x: 0, level: 2 },
          { item: "Copper Ingot", v: flow(sheet).i["Copper Ingot"], z: SZ + 2, x: 24, level: 2 },
          { item: "Stator", v: rotors, level: 2, back: STATOR },
        ];
      return hall({
        W: 56,
        D,
        out: 20,
        made,
        ins,
        doors: { left: [2, SZ + 2], back: [STATOR] },
        // The ingots come in 5 m up too, because they go over other belts in the Smelting Hall.
        feed: [
          ...ins.slice(0, 2).flatMap((q) => [belt(2, q.v, [-RIM, q.z], [-5, q.z]), lift(-4, q.z, 2, 0, q.v), belt(0, q.v, [-3, q.z], [q.x, q.z])]),
          belt(2, rotors, [STATOR, D + RIM], [STATOR, 4], [MX, 4]),
        ],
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
    // The iron comes in at the front, and goes along the wall to the start of the rows.
    plating: fromPlan("smart-plating", 1, {}, (ins) => ({ out: 20, feed: along(ins, -4, [11, -RIM], [11, -4], [-4, -4]), doors: { front: [11] } })),
    // The steel stays outside of the iron, thus they do not cross.
    framework: fromPlan("versatile-framework", 0, { "steel-beam": 1 }, ([iron, steel]) => ({
      out: 20,
      feed: [belt(0, iron.v, [18, -RIM], [18, -3], [-3, -3], [-3, iron.z], [iron.x, iron.z]), belt(0, steel.v, [11, -RIM], [11, -6], [-6, -6], [-6, steel.z], [steel.x, steel.z])],
      doors: { front: [11] },
    })),
    // The stators and the cable are 8 m closer to the front than in the design, thus the hall is 64 m deep.
    wiring: fromPlan(
      "automated-wiring",
      0,
      { "steel-pipe": 1 },
      (ins) => ({ out: 4, feed: ins.map((q) => belt(0, q.v, [-RIM, q.z], [q.x, q.z])), doors: { left: ins.map((q) => q.z) } }),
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
  // The smelters. The ore comes in at the front of this hall, down the middle. The steel and the copper are at the left, with the Automated Wiring Hall on that side, and the iron is at the right, with the Basic Parts Hall on that side.
  // Each ore belt ends at the smelters before the next one turns off, thus they never cross. All other ingots leave at the back. The iron for the smart plating is at the wrong side, thus it goes over all others, 11 m up.
  const SMELT = { W: 96, D: 64 },
    // The ore belts, from the left. The limestone goes up to the second floor.
    ORE = { copper: 50, coal: 54, steel: 58, framework: 66, left: 70, lime: 90 },
    // The gates at the back.
    BACKS = { plating: 4, copper: 30, iron: 62, steel: 75, framework: 82 },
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
        belt(0, IRON.basic, [96, 14], [SMELT.W + RIM, 14]),
        belt(0, IRON.plating, [96, 30], [101, 30], [101, 69], [91, 69]),
        lift(90, 69, 0, 1, IRON.plating),
        belt(1, IRON.plating, [89, 69], [BACKS.plating + 1, 69]),
        lift(BACKS.plating, 69, 1, 0, IRON.plating),
        belt(0, IRON.plating, [BACKS.plating, 70], [BACKS.plating, END]),
        ...(motor
          ? [
              belt(0, FRAME, [96, 46], [98, 46], [98, 66], [BACKS.framework + 2, 66]),
              split(BACKS.framework, 0, 66),
              belt(0, IRON.framework, [BACKS.framework, 68], [BACKS.framework, END]),
              belt(0, MORE.iron, [BACKS.framework - 2, 66], [79, 66]),
              lift(78, 66, 0, 2, MORE.iron),
              belt(2, MORE.iron, [77, 66], [BACKS.iron, 66], [BACKS.iron, END]),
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
              belt(2, MORE.copper, [18, 7], [-3, 7], [-3, 66], [BACKS.copper, 66], [BACKS.copper, END]),
            ]
          : [belt(0, WIRES, [24, 2], [2, 2], [2, COPPERS[1] - 2])]),
        split(2, 0, COPPERS[1]),
        belt(0, toCable, [0, COPPERS[1]], [-RIM, COPPERS[1]]),
        belt(0, toWire, [2, COPPERS[1] + 2], [2, COPPERS[0]], [-RIM, COPPERS[0]]),
      ];
    };
  // The walls of the Smelting Hall. With the concrete, a part of it has a second floor. UPPER is that part, without its ring: it is at the corner next to the Basic Parts Hall, and the roof of the first floor goes around it.
  // Its gates are for the steel beams and the concrete at the back, and for a person at the right.
  const UPPER = { x: 48, z: 16, W: 48, D: 48, doors: { back: [28, 36], right: [20] } },
    smeltShell = (show, motor, concrete) => {
      const first = shell(
        SMELT.W,
        SMELT.D,
        1,
        {
          front: gatesAt(SMELT.W, [ORE.copper, ORE.coal, ORE.steel, ORE.framework, ORE.left, ...(concrete ? [ORE.lime] : [])]),
          back: gatesAt(SMELT.W, [BACKS.plating, BACKS.steel, BACKS.framework, ...(motor ? [BACKS.iron, BACKS.copper] : [])]),
          left: gatesAt(SMELT.D, [PIPEZ, ...COPPERS]),
          right: gatesAt(SMELT.D, [14]),
        },
        show,
        { open: (x, z) => concrete && x >= UPPER.x - RIM && z >= UPPER.z - RIM },
      );
      if (!concrete) return first;
      const { W, D, doors } = UPPER,
        second = shell(W, D, 2, { front: "", back: "", left: "", right: "" }, show, { doors, low: 1 });
      return Object.fromEntries(["all", "seen"].map((k) => [k, [...first[k], turnedTo(second[k], UPPER.x, UPPER.z, 0)]]));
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
            ? [11, 3, -RIM]
            : k === "basic"
              ? [b.W + RIM, 3, BASICZ]
              : k === "framework"
                ? [q.item === "Iron Ingot" ? 18 : 11, 3, -RIM]
                : [-RIM, q.level ? 8 : 3, q.z],
      way = b.F ? [b.outx, 8, -RIM] : [b.at, 13.5, FRONT];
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
        "Bring in the iron ingots at the front, and take them along the wall to the start of the rows.",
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
        "Where the storage belt goes past this hall, put a Smart Splitter: Stator to the side, and Overflow straight on.",
        "Bring in the ingots and the stators 5 m up. Inside, lifts take the ingots down to the floor.",
      ],
      how: "When the motors are full, all the stators go to storage again.",
    }),
    concrete: (b, fast) => ({
      n: "Concrete Floor",
      use: `Optional. Makes concrete from limestone, and ${num2(b.made * fast)} encased beams/min from some of it and the steel beams that are left.`,
      steps: [
        "Build it on the second floor of the Smelting Hall. It takes a part of the roof, and has walls of its own. The way in is a gate to the gallery of the Basic Parts Hall.",
        "Stamp the two rows, with an Overflow Splitter behind the concrete.",
        `Set the assembler to ${speed(0.5 * fast)}. At twice that, it takes almost all the steel beams that go to storage.`,
        "In the storage belt right outside of the Versatile Framework Hall, put a Smart Splitter: Steel Beam to the side, and Overflow straight on. A lift takes the beams up to a gate.",
        "Bring up the limestone with a lift through the floor, right at the start of its row. Any node works, because nothing else needs it.",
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
        ["Iron Ingots Out", BACKS.plating, 3, END],
        ["Iron Ingots Out", SMELT.W + RIM, 3, 14],
        ["Copper Ingots Out", -RIM, 3, COPPERS[1]],
      ],
    };
  };
  // The whole site.
  const [WIDE, DEEP] = [256, 224],
    // The place of each hall, and how many quarter turns it has.
    AT = { smelt: [88, 8, 0], wiring: [72, 72, 2], motor: [152, 88, 3], plating: [72, 88, 3], framework: [184, 184, 1], basic: [248, 72, 2], concrete: [184, 72, 2] },
    // The middle of the storage hub, and the end of its hall at the entrance. It grows toward the smelters.
    HUB = [128, 216],
    // The storage belts of the two streets, and the lane behind the hub where the one from the right goes to the left. The bridges are above that lane.
    [WEST, EAST, LANE] = [84, 164, 164],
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
  // The gates that only the site needs: for the storage belt of the hall next door, and on the second floor for a person, from hall to hall and to the bridges.
  const MOREGATES = { plating: { left: [4], front: [4] }, framework: { right: [22], front: [92] } },
    UPGATES = (concrete) => ({
      plating: { front: [76], left: [36] },
      wiring: { front: [36] },
      framework: { front: [20], right: [44] },
      basic: { front: [20], right: concrete ? [28] : [] },
      motor: { right: [36] },
    });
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
      // The flows of the storage belts: in the left street before and after the place where the stators leave, and in the right one.
      left = B.wiring.out + B.plating.out,
      near = left - stators,
      first = concrete ? B.concrete.out + B.basic.out : B.basic.out,
      far = first + (motor ? B.motor.out : 0),
      frames = B.framework.out - taken,
      total = near + far + frames,
      // Two storage belts go through the hall next door, 5 m up.
      through = {
        plating: [belt(2, B.wiring.out, [-RIM, 4], [4, 4], [4, -RIM])],
        framework: [belt(2, B.basic.out, [104, 22], [92, 22], [92, -RIM])],
      },
      storage = [
        // The left street: the automated wiring, then the smart plating.
        belt(2, B.wiring.out, [80, 92], [WEST, 92], [WEST, 106]),
        belt(2, B.plating.out, [80, 108], [WEST - 2, 108]),
        merge(WEST, 2, 108),
        ...(motor
          ? [...line("z", WEST, 110, 124, left, [120]), smart(WEST, 2, 126), belt(2, stators, [WEST + 2, 126], [96, 126]), ...line("z", WEST, 128, LANE - 2, near, [160])]
          : line("z", WEST, 110, LANE - 2, near, [160])),
        // The right street: the concrete, the basic parts, the motors and the versatile frameworks.
        ...(concrete ? [belt(2, B.basic.out, [176, 92], [EAST + 2, 92]), merge(EAST, 2, 92)] : [belt(2, B.basic.out, [176, 92], [EAST, 92], [EAST, 94])]),
        ...(motor
          ? [belt(2, first, [EAST, 94], [EAST, 106]), belt(2, B.motor.out, [160, 108], [EAST - 2, 108]), merge(EAST, 2, 108), ...line("z", EAST, 110, LANE - 2, far, [160])]
          : line("z", EAST, 94, LANE - 2, far, [160])),
        ...(concrete
          ? [belt(2, B.framework.out, [176, LANE], [174, LANE]), smart(172, 2, LANE), belt(2, frames, [170, LANE], [EAST + 2, LANE])]
          : [belt(2, frames, [176, LANE], [EAST + 2, LANE])]),
        merge(EAST, 2, LANE),
        // Behind the hub, and then along its side to the front.
        ...line("x", LANE, EAST - 2, WEST + 2, far + frames, [80, 88]),
        merge(WEST, 2, LANE),
        ...line("z", WEST, LANE + 2, 216, total),
        belt(2, total, [WEST, 216], [WEST, 220], [99, 220]),
        lift(100, 220, 2, 0, total),
        belt(0, total, [100, 219], [100, HUB[1]]),
      ],
      ingots = [
        belt(0, IRON.plating, [SX + BACKS.plating, 80], [SX + BACKS.plating, 99], [80, 99]),
        belt(0, BEAMS, [SX + BACKS.steel, 80], [SX + BACKS.steel, 173], [176, 173]),
        belt(0, IRON.framework, [SX + BACKS.framework, 80], [SX + BACKS.framework, 166], [176, 166]),
      ],
      [CX, CZ] = [AT.concrete[0] - SX, AT.concrete[1] - SZ],
      up = (...l) => ["use", l, 0, FLOOR, 0, 0],
      second = concrete
        ? [
            put("concrete", B.concrete.list(), FLOOR),
            // The steel beams go up in the street and over the other belts, and in through a gate.
            ...line("z", 172, LANE - 2, 101, taken, [160]),
            riser(172, 100, HIGH[2], FLOOR + HIGH[0]),
            up(belt(0, taken, [172, 99], [172, 70], [152, 70])),
            // The limestone goes over the iron ingots, and up through the floor right at the start of its row.
            belt(0, lime, [SX + ORE.lime, 0], [SX + ORE.lime, 4], [187, 4]),
            lift(188, 4, 0, 2, lime),
            belt(2, lime, [188, 5], [188, 45]),
            riser(188, 46, HIGH[2], FLOOR + HIGH[0]),
            up(belt(0, lime, [187, 46], [AT.concrete[0], 46])),
            // The concrete and the encased beams come out through a gate, and down to the storage belt.
            up(lift(EAST, 76, 1, 2, B.concrete.out), belt(2, B.concrete.out, [EAST, 77], [EAST, 82])),
            riser(EAST, 83, FLOOR + HIGH[2], HIGH[2]),
            belt(2, B.concrete.out, [EAST, 84], [EAST, 90]),
          ]
        : [],
      // Everything on the storage belt. The optional parts take some of the stators and the steel beams.
      stored = [B.plating, B.basic, B.framework, B.wiring, ...(motor ? [B.motor] : []), ...(concrete ? [B.concrete] : [])]
        .flatMap((q) => q.store)
        .map(([n, v]) => [n, v - (n === "Stator" ? stators : n === "Steel Beam" ? taken : 0)]),
      items = stored.length,
      bays = Math.max(16, items),
      // The hub has a floor more if two are not enough for 16 m of bays on each side. BACK is the end of its second floor.
      HUBF = bays > 16 ? 3 : 2,
      BACK = HUB[1] - 4 * 2 * Math.ceil(bays / (2 * HUBF)),
      // The bridges are at the second floor, from hall to hall behind the hub. The one to the hub has a step over the belt that goes around its containers.
      flat = (y, z0, z1, y1 = y) => ["quad", [122, y, z0], [126, y, z0], [126, y1, z1], [122, y1, z1], "path"],
      side = (y, z0, z1, y1 = y) => [122.1, 125.9].map((x) => ["beam", [x, y + 1, z0], [x, y1 + 1, z1], 0.16, "or"]),
      steps = [
        [17, 168, BACK - 12, 17],
        [17, BACK - 12, BACK - 8, 19],
        [19, BACK - 8, BACK - 4, 19],
        [19, BACK - 4, BACK, 17],
      ].filter(([, a, b]) => b > a),
      bridges = [
        // They are turned, thus their lamps are on the side of the hub.
        ...[80, 96, 128, 144, 160].map((x) => ["use", "walk", x + 16, FLOOR, 168, 2]),
        ...[112, 120].map((x) => ["use", "wcross", x + 8, FLOOR, 168, 2]),
        ["rail", 112, 167.7, 122, 167.7, FLOOR + 1],
        ["rail", 126, 167.7, 128, 167.7, FLOOR + 1],
        // The gate of the Motor Hall is at x = 112 to 120.
        ["rail", motor ? 120 : 112, 160.3, 128, 160.3, FLOOR + 1],
        ...steps.flatMap(([y, a, b, y1]) => [flat(y, a, b, y1), ...side(y, a, b, y1)]),
      ],
      // The storage hub without its stop.
      hubP = hub(bays, HUBF).p.filter((q) => q[0] !== "path" && q[1] !== "platform"),
      halls = ["wiring", "plating", "framework", "basic", ...(motor ? ["motor"] : [])],
      core = [
        put("smelt", smelters(motor)),
        ...halls.map((k) => put(k, [...B[k].list(), ...(through[k] ?? [])])),
        ...ingots,
        ...storage,
        ...second,
        ...bridges,
        turnedTo(hubP, ...HUB, 1),
        // The floor of the two streets and around the hub.
        ...[80, 160].flatMap((x) => tiles(x, 80, x + 16, DEEP, 1, "path")),
        ...tiles(96, 160, 160, HUB[1] - 4 * 2 * Math.ceil(bays / (2 * HUBF)), 1, "path"),
        ...tiles(96, HUB[1], 120, DEEP, 1, "path"),
        ...tiles(136, HUB[1], 160, DEEP, 1, "path"),
      ],
      shells = [["smelt", smeltShell(show, motor, concrete)], ...halls.map((k) => [k, wallsOf(B[k], show, MOREGATES[k], UPGATES(concrete)[k])])],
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
      use: "All three parts from ore. The halls stand in a U, and the Storage Hub in its opening is the way in, with bridges from its second floor to the halls. Everything is made a little faster than it's used, and the rest goes to storage. Motors adds a hall for motors and copper sheets, and Concrete adds a small second floor to the Smelting Hall, for concrete and encased beams.",
      ...((q) => ({
        uses: hide(q.uses, show),
        hand: [...q.hand, [(BACK - 172) / 4, "Straight Catwalk, from the bridge to the Storage Hub"], [2, "Catwalk Ramp, up and down over the belt there"]],
      }))(lists([...core, ...walls("all")])),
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
      hub: [HUB[0], HUB[1] - 16],
      fast,
      stored: [...stored.map(([n, v]) => [n, `${rate(v)}/min`]), ["All of it, on the storage belt", `${rate(total)}/min`]],
      steps: [
        "Mark the ground first: the Storage Hub goes at the front in the middle, with a street of two foundations on each side of it.",
        "Start with the Smart Plating Hall and its smelter, because that part takes the longest.",
        'Run the storage belts on <a href="#logistics">racks</a> to the entrance of the Storage Hub, and finish in a Sink. The ingots stay on the floor below them.',
        "Add the other halls one at a time. None of them needs another one, only its ingots.",
        ...(motor || concrete
          ? [
              `Add the ${[motor && "motors", concrete && "concrete"].filter(Boolean).join(" and the ")} whenever you like. The rest runs without ${motor && concrete ? "them" : "it"}. Their own cards say how they join.`,
            ]
          : []),
        'Put up the walls and roofs last, or leave them off. The bridges are <a href="#walkways">Walkways</a>, and need the walls because they end at a gate on the second floor.',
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
        ["Storage Hub", "", HUB[0], 22 + 8 * HUBF * 2, HUB[1] - 16],
        ...(motor ? [label("Motor Hall", "motor")] : []),
      ],
      t: [
        ["Ore and coal In", SX + ORE.coal, 4, -2],
        ...(concrete ? [["Limestone In", SX + ORE.lime, 6, -2]] : []),
        ["Ingots", 170, 3, 130],
        ["Storage belt", WEST, 8, 190],
        ["Bridge", 104, FLOOR + 3, LANE],
      ],
    };
  };
  PHASE2.phase2 = site("Walls");
  PHASE2.smeltb = smelting("Machines");
  for (const k of ["plating", "framework", "wiring", "basic", "motor", "concrete"]) PHASE2[k + "b"] = one(k, "Machines", TEXT[k]);
}

export { PHASE2 };
