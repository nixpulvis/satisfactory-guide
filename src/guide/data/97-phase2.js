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
// It is one building of 32 by 20 foundations, with its walls. Site plan, from above: a street of 16 m goes along the middle, with two lines of racks. Its line at z = 76 has the storage belt
// of the sections behind it, and the line at z = 68 has that of the sections in front of it.
// Behind the street (z = 80 to 144) are the smart plating, the basic parts and the versatile frameworks. In front of it (z = 0 to 64) are the storage hub, the automated wiring and the smelters.
// The motors and the concrete are optional. They are on a second floor, above the smelters.
// The front of each section is at the street. The ingots come in through the gap of 8 m beside a section. A section is made in its own coordinates: x is along its rows, and z = 0 is its front.
// The sections in front of the street are turned by half, thus their belts still come in at the start of the rows.
const PHASE2 = {};
{
  const RIM = 8,
    // Inside the walls.
    [SW, SD] = [240, 144],
    // The street, and the two lines of racks in it.
    [S0, S1] = [64, 80],
    NEAR = 68,
    FAR = 76,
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
  // The building: W by D inside, with F floors of walls. gates has the pieces of each side of the first floor, from its start: w is a wall of 16 m and g is a gate of 8 m. The floors above it have only walls.
  // rails has the railings of the gallery on each floor above the first one.
  const shell = (W, D, F, gates, rails, show) => {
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
      if (f) p.push(...rails(f).map((r) => ["rail", ...r, FLOOR * f + 1]));
    }
    const roof = seq((W + 16) / 16, (i) => seq((D + 16) / 16, (k) => ["use", "froof", 16 * i - 8, FLOOR * F, 16 * k - 8])).flat();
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
  // A section has its rows, the belts between them, and what goes to the storage. dir is the way of its storage belt along the front, at z = -4 and 11 m above the floor.
  // front() has that belt with the flow that is already on it, and the place where it leaves the section.
  const FRONT = -4,
    section = ({ W, D, dir, p, m, outs, ...o }) => ({
      ...o,
      W,
      D,
      p: [...p, ...fill(0, 0, W, D, area(p)), ...asParts(m)],
      out: sumOf(outs.map((q) => q.w)),
      front: (more = 0) => {
        const t = { b: [], s: [], l: [] },
          { at, v } = gather(t, outs, FRONT, dir, more);
        return { p: asParts(t), at: at[0], v };
      },
      // Where the storage belt of the sections before this one joins it.
      joins: (dir > 0 ? Math.min : Math.max)(...outs.map((q) => q.x)) + SPILL - 2 * dir,
    });
  // A section with one of the factory designs, moved so that its first row starts at x = 0.
  const fromPlan = (id, i, extra, dir, place) => {
    const base = withStorage(id, i, extra, 0, place),
      end = base.stamps.at(-1),
      dx = -Math.min(...base.stamps.map((u) => u[0])),
      ex = end[0] + wide(stamped(end).c) + dx,
      made = base.rate,
      z = end[1] + deepOf(stamped(end).c) - 2,
      { stamps, ins } = fromDesign(id, base, dx),
      moved = (l) =>
        l.map(([t, ...a]) => (t === "belt" ? [t, a[0], a[1].map(([x, w]) => [x + dx, w]), a[2]] : t === "lift" ? [t, a[0] + dx, ...a.slice(1)] : [t, a[0] + dx, ...a.slice(1)]));
    const s = section({
      W: 8 * Math.ceil((ex + SPILL + 1) / 8),
      D: 8 * Math.ceil(Math.max(...base.stamps.map((u) => u[1] + deepOf(stamped(u).c))) / 8),
      dir,
      ins,
      made,
      store: [...base.store, [product(itemOf(id)), made]],
      p: [...stamps, ...base.spills.map(([x, q]) => spillFloor(x + dx, q))],
      // The product of the last row goes up right behind it.
      m: { b: [[0, [ex, z], [ex + SPILL - 1, z], made]], s: [], l: [[ex + SPILL, z, 0, 1, made]] },
      outs: [...base.outs.map((o) => ({ ...o, x: o.x + dx, a: o.z + 1, b: o.z - 3 })), { x: ex, w: made, b: z - 1 }],
    });
    s.p.push(...moved(asParts(base.aisle)));
    return s;
  };
  // The basic parts: three rows, and all of them go to the storage.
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
    return section({ W: ax + 8, D, dir: -1, ins, store, p, m, outs });
  };
  // The optional section for motors and copper sheets. It only takes what the factory has left: the ingots that the smelters can make more of, and the stators that go to the storage.
  // The smelter of the versatile frameworks makes 24 more iron ingots, and that sets the number of rotors. The smelter for copper has enough for one constructor.
  const SPARE = 24,
    // Where the stators come over the front, and lane 4 of the motors.
    STATOR = [36, 4],
    motors = () => {
      const rotor = itemOf("rotor"),
        used = SPARE / flow(rotor).i["Iron Ingot"],
        rotors = rotor.o * used,
        one = sized(itemOf("motor"), 1),
        // A motor takes 2 rotors and 2 stators.
        made = rotors / 2,
        sheet = sized(itemOf("copper-sheet"), 1),
        MX = 40,
        SZ = 40,
        out = SZ + 14;
      return section({
        W: 56,
        D: 64,
        dir: 1,
        made,
        ins: [
          { item: "Iron Ingot", v: SPARE, z: 2, x: 0 },
          { item: "Copper Ingot", v: flow(sheet).i["Copper Ingot"], z: SZ + 2, x: 24 },
          // The stators come in 5 m up, the same as lane 4 of the motors.
          { item: "Stator", v: rotors, level: 2, path: [[STATOR[0], -RIM], STATOR, [MX, STATOR[1]]] },
        ],
        store: [
          ["Motor", made],
          ["Copper Sheet", sheet.o],
        ],
        p: [stamp("rotor", 0, 0, undefined, used, used), stamp("motor", MX, 0, 1, made / one.o, made / one.o), stamp("copper-sheet", 24, SZ, 1)],
        m: {
          b: [
            // The rotors go to lane 1 of the motors.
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
    // The optional section for concrete and encased beams. It takes limestone, and some of the steel beams that go to the storage.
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
      return section({
        W: 48,
        D: 64,
        dir: 1,
        made: e.out,
        ins: [
          { item: "Steel Beam", v: e.i["Steel Beam"], z: 2, x: 32 },
          { item: "Limestone", v: flow(c).i.Limestone, z: CZ + 2, x: 0 },
        ],
        store: [
          ["Concrete", rest],
          ["Encased Beam", e.out],
        ],
        p: [stamp("encased-beam", 32, 0, 1, HALFWAY, HALFWAY), stamp("concrete", 0, CZ, 3), spillFloor(24, out - 6)],
        m: { b: [...link.b, [0, [42, 22], [42 + SPILL - 1, 22], e.out]], s: spill.s, l: [...spill.l, ...link.l, [42 + SPILL, 22, 0, 1, e.out]] },
        outs: [
          { x: 42, w: e.out, b: 21 },
          { x: 24, w: rest, a: out + 1, b: out - 3 },
        ],
      });
    },
    // What goes in and out of a blueprint at a part of its speed.
    partOf = (it, k) => {
      const { i, out } = flow(it);
      return { i: Object.fromEntries(Object.entries(i).map(([n, v]) => [n, v * k])), out: out * k };
    };
  const BUILT = {
    plating: fromPlan("smart-plating", 1, {}, -1),
    framework: fromPlan("versatile-framework", 0, { "steel-beam": 1 }, -1),
    // The stators and the cable are 8 m closer to the front than in the design, because there are 64 m between the street and the wall.
    wiring: fromPlan("automated-wiring", 0, { "steel-pipe": 1 }, 1, wiringAt(8, 32)),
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
    // What the optional section for motors and copper sheets takes from the smelters.
    MORE = { iron: need("motor", "Iron Ingot"), copper: need("motor", "Copper Ingot") };
  // The smelters. This section is not turned: its front with the ore is at the wall, and the ingots leave toward the street. The steel and the copper are at the left, with the automated wiring beside them.
  // Each ore belt ends at the smelters before the next one turns off, thus they never cross, and the same is true for the ingots.
  const SMELT = { W: 112, D: 64 },
    // The ore belts, from the left. The limestone goes up to the second floor.
    ORE = { copper: 50, coal: 54, steel: 58, lime: 62, left: 66, framework: 70 },
    // The way of the ingots to the street.
    WAY = { steel: 10, plating: 98, basic: 102, framework: 106 },
    // The lifts to the racks and to the second floor.
    UP = { rack: 58, iron: [116, 50], copper: [19, 5] },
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
        right = [stamp("iron-ingot", 72, 0, 4, FRAME / 120), stamp("iron-ingot", 72, 16, 4, IRON.basic / 120), stamp("iron-ingot", 72, 32, 4, IRON.plating / 120)];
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
        belt(0, FRAME, [ORE.framework, -RIM], [ORE.framework, 2], [72, 2]),
        belt(0, LEFT, [ORE.left, -RIM], [ORE.left, 16]),
        split(ORE.left, 0, 18),
        belt(0, IRON.basic, [ORE.left + 2, 18], [72, 18]),
        belt(0, IRON.plating, [ORE.left, 20], [ORE.left, 34], [72, 34]),
        // The iron ingots. Two of the belts go up to the racks.
        ...(motor
          ? [
              belt(0, FRAME, [96, 14], [WAY.framework, 14], [WAY.framework, 48]),
              split(WAY.framework, 0, 50),
              belt(0, IRON.framework, [WAY.framework, 52], [WAY.framework, 64]),
              belt(0, MORE.iron, [WAY.framework + 2, 50], [UP.iron[0] - 1, 50]),
            ]
          : [belt(0, FRAME, [96, 14], [WAY.framework, 14], [WAY.framework, 64])]),
        ...[
          [WAY.basic, 30, IRON.basic],
          [WAY.plating, 46, IRON.plating],
        ].flatMap(([x, z, v]) => [belt(0, v, [96, z], [x, z], [x, UP.rack - 1]), lift(x, UP.rack, 0, 2, v), belt(2, v, [x, UP.rack + 1], [x, 64])]),
        // The steel is balanced: half of the first foundry goes to the pipes, and the rest joins the second one.
        belt(0, STEEL / 2, [16, 22], [WAY.steel + 2, 22]),
        split(WAY.steel, 0, 22),
        belt(0, PIPES, [WAY.steel - 2, 22], [6, 22], [6, 62], [0, 62]),
        belt(0, STEEL / 2 - PIPES, [WAY.steel, 24], [WAY.steel, 44]),
        belt(0, STEEL / 2, [16, 46], [WAY.steel + 2, 46]),
        merge(WAY.steel, 0, 46),
        belt(0, BEAMS, [WAY.steel, 48], [WAY.steel, 64]),
        // The copper. The part for the copper sheets goes up right behind the smelter.
        ...(motor
          ? [belt(0, WIRES, [24, 2], [UP.copper[0] + 2, 2]), split(UP.copper[0], 0, 2), belt(0, COPPER, [UP.copper[0] - 2, 2], [2, 2], [2, 28])]
          : [belt(0, WIRES, [24, 2], [2, 2], [2, 28])]),
        split(2, 0, 30),
        belt(0, toCable, [0, 30], [-8, 30]),
        belt(0, toWire, [2, 32], [2, 46], [0, 46]),
      ];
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
  // One section as a design of its own.
  const one = (k, text, shards = 0) => {
    const b = BUILT[k],
      fast = speedWith(shards),
      { p: along, at } = b.front(),
      p = [...b.p, ...along, ...b.ins.map((q) => belt(q.level ?? 0, q.v, ...(q.path ?? [[-RIM, q.z], [q.x, q.z]])))]; // prettier-ignore
    return {
      ex: 1,
      open: 0,
      routes: 0,
      az: -0.7,
      el: 0.42,
      dist: 70 + 0.6 * (b.W + b.D),
      cx: b.W / 2 - 4,
      cy: 6,
      cz: b.D / 2,
      withShards: (n) => one(k, text, n),
      ...text(b, fast),
      ...lists(p),
      facts: [
        ...Object.entries(b.ins.reduce((o, q) => ({ ...o, [q.item]: (o[q.item] || 0) + q.v }), {})).map(([n, v]) => [`${n} In`, `${num2(v * fast)}/min`]),
        ...b.store.map(([n, v]) => [`${n} to storage`, `${num2(v * fast)}/min`]),
        ...powerFacts(p, fast),
        ["Ground you need", `${inFoundations(b.W + RIM, b.D)}, with the gap for the ingots`],
        ["Unlocks at", k === "motor" ? "Tier 4" : "Tier 4, and caterium research in the MAM"],
      ],
      p: boosted(p, fast),
      l: [],
      t: [...b.ins.map((q) => [`${q.item} In`, q.path?.[0][0] ?? -RIM, q.level ? 8 : 3, q.path?.[0][1] ?? q.z]), ["Storage belt Out", at, 13.5, FRONT]],
    };
  };
  const IRONNOTE = "What the next row doesn't take goes to storage, and so does the end product.";
  const TEXT = {
    plating: (b, fast) => ({
      n: "Smart Plating Section",
      use: `Makes ${num2(b.made * fast)} smart plating/min, 1,000 in ${fast > 1 ? timeFor(1000, b.made * fast) : "a little over four hours"}.`,
      steps: [
        "Stamp the last row first, then the aisle with its Overflow Splitters, then the two rows before it.",
        "Bring in the iron ingots along the gap at the start of the rows.",
      ],
      how: `${IRONNOTE} There's room for a second Reinforced Plate Assembler before the first one.`,
    }),
    framework: (b, fast) => ({
      n: "Versatile Framework Section",
      use: `Makes ${num2(b.made * fast)} versatile frameworks/min, 1,000 in ${fast > 1 ? timeFor(1000, b.made * fast) : "a bit over three hours"}.`,
      steps: [
        "Stamp the last row first, then the aisle with its Overflow Splitters, then the two rows before it.",
        "Bring in the iron ingots and the steel ingots along the gap at the start of the rows.",
      ],
      how: `${IRONNOTE} The steel beam row has one more constructor than it needs, because you build with a lot of them.`,
    }),
    wiring: (b, fast) => ({
      n: "Automated Wiring Section",
      use: `Makes ${num2(b.made * fast)} automated wiring/min with one assembler, 100 in ${fast > 1 ? timeFor(100, b.made * fast) : "40 minutes"}.`,
      steps: [
        "Stamp the cable and the automated wiring first, then work back to the stator, the wire and the steel pipes.",
        "Bring in the steel ingots and the copper ingots along the gap at the start of the rows.",
      ],
      how: `${IRONNOTE} It also keeps you in wire, cable, pipes, and stators for motors.`,
    }),
    basic: () => ({
      n: "Basic Parts Section",
      use: "Iron plates, iron rods and screws for building. The other sections use up their own.",
      steps: [
        "Stamp the three rows, with their ends in line.",
        "Join their products to one belt along the aisle.",
        "Bring in the iron ingots along the gap at the start of the rows.",
      ],
      how: "Concrete and copper sheets are on the second floor of the factory.",
    }),
    motor: (b, fast) => ({
      n: "Motor Section",
      use: `Optional. Makes ${num2(b.made * fast)} motors/min and ${num2(b.store[1][1] * fast)} copper sheets/min, from what the smelters and the automated wiring have left.`,
      steps: [
        "Build it on the second floor, above the smelters.",
        `Set the smelter for the versatile frameworks to ${speed(fast)}, and the one for copper to ${speed(((COPPER + MORE.copper) / 120) * fast)}.`,
        "Stamp the three rows, and take the rotors across the aisle to lane 1 of the motors.",
        "Where the storage belt leaves the automated wiring, put a Smart Splitter: Stator to the side, and Overflow straight on.",
        "Bring up the ingots with lifts through the floor, and the stators from the third rack, 5 m above the floor.",
      ],
      how: "When the motors are full, all the stators go to storage again.",
    }),
    concrete: (b, fast) => ({
      n: "Concrete Section",
      use: `Optional. Makes concrete from limestone, and ${num2(b.made * fast)} encased beams/min from some of it and the steel beams that are left.`,
      steps: [
        "Build it on the second floor, above the smelters.",
        "Stamp the two rows, with an Overflow Splitter behind the concrete.",
        `Set the assembler to ${speed(0.5 * fast)}. At twice that, it takes almost all the steel beams that go to storage.`,
        "Where the storage belt leaves the versatile frameworks, put a Smart Splitter: Steel Beam to the side, and Overflow straight on.",
        "Bring up the limestone with a lift through the floor. Any node works, because nothing else needs it.",
      ],
      how: "What the encased beams don't take goes to storage as concrete.",
    }),
  };
  const smelting = (shards = 0) => {
    const fast = speedWith(shards),
      rate = (v) => num2(v * fast),
      p = smelters(),
      ore = [
        ["Copper Ore", ORE.copper, COPPER],
        ["Coal", ORE.coal, STEEL],
        ["Iron Ore", ORE.steel, STEEL],
        ["Iron Ore", ORE.left, LEFT],
        ["Iron Ore", ORE.framework, IRON.framework],
      ];
    return {
      n: "Smelting Section",
      ex: 1,
      open: 0,
      routes: 0,
      az: 2.5,
      el: 0.46,
      dist: 150,
      cx: SMELT.W / 2,
      cy: 4,
      cz: SMELT.D / 2,
      withShards: (n) => smelting(n),
      use: "All the smelting, with the ore down the middle. The steel and the copper leave on one side and the iron on the other. Each section has its own iron, so nothing has to be balanced.",
      ...lists(p),
      facts: [
        ["Iron Ore In", `${rate(LEFT + IRON.framework + STEEL)}/min, on 3 belts`],
        ["Coal In", `${rate(STEEL)}/min`],
        ["Copper Ore In", `${rate(COPPER)}/min`],
        ["Iron ingots", `${rate(IRON.plating)}, ${rate(IRON.framework)} and ${rate(IRON.basic)}/min`],
        ["Steel ingots", `${rate(STEEL)}/min`],
        ["Copper ingots", `${rate(COPPER)}/min`],
        ...powerFacts(p, fast),
        ["Ground you need", inFoundations(SMELT.W, SMELT.D)],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Stamp the smelters and foundries on both sides of the aisle, with their inputs toward it.",
        `Set the smelters to these speeds: ${speed((IRON.framework / 120) * fast)} for the versatile frameworks, ${speed((IRON.basic / 120) * fast)} for the basic parts, ${speed((IRON.plating / 120) * fast)} for smart plating, and ${speed((COPPER / 120) * fast)} for the copper.${shards ? "" : " Leaving them at 100% works too."}`,
        "Lay the ore belts in the order you see here. Each one ends before the next one turns off, so they never cross. The coal runs 5 m up, over the iron ore.",
      ],
      how: "One place next to the iron is free, for more ingots. When you get trains, only this section changes: bring the ore to the same five belts.",
      p: boosted(p, fast),
      l: [
        ["For the versatile frameworks", "", 84, 12, 8],
        ["For the basic parts", "", 84, 12, 24],
        ["For the smart plating", "", 84, 12, 40],
      ],
      t: [...ore.map(([n, x, v]) => [`${n} In, ${rate(v)}`, x, n === "Coal" ? 8 : 3, -RIM]), ["Steel Ingots Out", WAY.steel, 3, 64], ["Iron Ingots Out", WAY.basic, 8, 64]],
    };
  };
  // The whole site.
  const site = (show, shards = 0, motor = false, concrete = false) => {
    const fast = speedWith(shards),
      rate = (v) => num2(v * fast),
      B = BUILT,
      // The start of the sections behind the street, and the right end of those in front of it.
      X = { plating: 0, basic: 104, framework: 152, smelt: 128, wiring: 128, motor: SW, concrete: SW - B.motor.W },
      upper = motor || concrete,
      floors = upper ? 3 : 2,
      // From the coordinates of a section to those of the site.
      ahead = (k) => (x) => X[k] - x,
      into = (k, item) => B[k].ins.find((q) => q.item === item).v,
      stators = motor ? into("motor", "Stator") : 0,
      taken = concrete ? into("concrete", "Steel Beam") : 0,
      lime = concrete ? into("concrete", "Limestone") : 0,
      iron = motor ? MORE.iron : 0,
      copper = motor ? MORE.copper : 0,
      // The storage belt behind the street, from the right to the left.
      BEAM = 162,
      f = B.framework.front(),
      b = B.basic.front(f.v - taken),
      p = B.plating.front(b.v),
      // The one in front of the street. The optional sections are on the second floor, thus theirs comes down first.
      DROP = 132,
      m = motor ? B.motor.front() : { p: [], v: 0 },
      c = concrete ? B.concrete.front(m.v) : { p: [], v: m.v },
      w = B.wiring.front(c.v),
      TAKE = 57,
      near = w.v - stators,
      total = p.v + near,
      // The runs of the belts in the street: the line, the rack, the start, the end and the flow.
      runs = [
        [FAR, 2, X.framework + f.at, concrete ? BEAM + 2 : X.basic + B.basic.joins, f.v],
        ...(concrete ? [[FAR, 2, BEAM - 2, X.basic + B.basic.joins, f.v - taken]] : []),
        [FAR, 2, X.basic + b.at, B.plating.joins, b.v],
        [FAR, 2, p.at, 8, p.v],
        ...(upper ? [[NEAR, 2, DROP - 1, ahead("wiring")(B.wiring.joins), c.v]] : []),
        [NEAR, 2, ahead("wiring")(w.at), motor ? TAKE + 2 : 6, w.v],
        ...(motor ? [[NEAR, 2, TAKE - 2, 6, near]] : []),
        [NEAR, 1, 224, 0, IRON.plating],
        [FAR, 1, 224, 104, IRON.basic],
        ...(motor ? [[NEAR, 3, 64, 200, stators]] : []),
      ],
      // The racks, on the foundations of the street. A place where a belt turns, joins or comes past has no rack, because the posts are in its way. open has those places.
      open = {
        [FAR]: [0, 64, 88, 96, 136, 216, 232, ...(concrete ? [160] : [])],
        [NEAR]: [0, 64, 80, 104, ...(upper ? [128] : []), ...(motor ? [56, 200] : [])],
      },
      street = [FAR, NEAR].flatMap((z) => {
        const mine = runs.filter((r) => r[0] === z).map(([, k, a, e, v]) => ({ k, lo: Math.min(a, e), hi: Math.max(a, e), d: Math.sign(e - a), v })),
          // What is in a place of 8 m: the racks, one on the other, each with its belt or without one.
          at = (x) => {
            if (open[z].includes(x)) return [];
            const top = Math.max(0, ...mine.filter((r) => r.lo < x + 8 && r.hi > x).map((r) => r.k));
            return seq(top, (i) => mine.find((r) => r.k === i + 1 && r.lo <= x && r.hi >= x + 8));
          },
          same = (p, q) => p.length && p.length === q.length && p.every((r, i) => r === q[i]),
          l = [];
        for (let x = 0; x < SW; x += 8) {
          const q = at(x),
            long = x + 8 < SW && same(q, at(x + 8));
          q.forEach((r, i) => l.push(["use", rack(long ? "rack" : "short", r?.d, r?.v), x, RACKUP * i, z + 4, 1]));
          // The parts of the belts that are not on a rack.
          if (long) x += 8;
        }
        const level = [2, 1, 5];
        for (const r of mine) {
          // The places where the rack has this belt.
          let from = null;
          const add = (a, e) => e - a > 1e-6 && l.push(belt(level[r.k - 1], r.v, ...(r.d > 0 ? [a, e] : [e, a]).map((x) => [x, z])));
          for (let x = 0; x < SW; x += 8) {
            const on = at(x)[r.k - 1] === r && r.lo <= x && r.hi >= x + 8;
            if (r.hi <= x || r.lo >= x + 8) continue;
            if (on) {
              if (from !== null) add(from, x);
              from = null;
            } else from ??= Math.max(r.lo, x);
          }
          if (from !== null) add(from, r.hi);
        }
        return l;
      }),
      // The ingots, from the smelters to the sections behind the street.
      way = Object.fromEntries(Object.entries(WAY).map(([k, x]) => [k, X.smelt + x])),
      // Along the gap beside a section. Each row but the last one has a splitter in front of it.
      along = (k, x) => {
        const l = B[k].ins;
        let v = sumOf(l.map((q) => q.v));
        return l.flatMap((q, i) => {
          const z = S1 + q.z,
            next = l[i + 1];
          if (!next) return i ? [belt(0, v, [x, S1 + l[i - 1].z + 2], [x, z], [X[k] + q.x, z])] : [];
          const more = i ? [belt(0, v, [x, S1 + l[i - 1].z + 2], [x, z - 2])] : [];
          v -= q.v;
          return [...more, split(x, 0, z), belt(0, q.v, [x + 2, z], [X[k] + q.x, z])];
        });
      },
      gap = { plating: -4, basic: 100 },
      ingots = [
        belt(2, IRON.plating, [way.plating, S0], [way.plating, NEAR], [224, NEAR]),
        belt(2, IRON.plating, [0, NEAR], [gap.plating, NEAR], [gap.plating, S1 - 2]),
        belt(2, IRON.basic, [way.basic, S0], [way.basic, FAR], [224, FAR]),
        belt(2, IRON.basic, [104, FAR], [gap.basic, FAR], [gap.basic, S1 - 2]),
        lift(gap.plating, S1 - 1, 2, 0, IRON.plating),
        lift(gap.basic, S1 - 1, 2, 0, IRON.basic),
        ...along("plating", gap.plating),
        ...along("basic", gap.basic),
        // The ingots for the versatile frameworks stay on the floor, below the racks.
        belt(0, IRON.framework, [way.framework, S0], [way.framework, NEAR], [150, NEAR], [150, S1 + 2], [X.framework, S1 + 2]),
        belt(0, BEAMS, [way.steel, S0], [way.steel, FAR], [146, FAR], [146, S1 + 34], [X.framework + B.framework.ins[1].x, S1 + 34]),
      ],
      // The two storage belts meet in front of the hub, and a lift takes them down to it.
      HUBZ = 56,
      end = [belt(1, p.v, [8, FAR], [4, FAR], [4, NEAR + 2]), merge(4, 1, NEAR), lift(4, NEAR - 3, 1, 0, total), belt(0, total, [4, NEAR - 4], [4, HUBZ])],
      // The second floor. up has its parts, from its own floor.
      up = (...l) => ["use", l, 0, FLOOR, 0, 0],
      second = [
        ...(upper
          ? [
              ...(m.v && !concrete ? [up(belt(1, m.v, [ahead("motor")(m.at), NEAR], [DROP + 1, NEAR]))] : []),
              ...(m.v && concrete ? [up(belt(1, m.v, [ahead("motor")(m.at), NEAR], [ahead("concrete")(B.concrete.joins), NEAR]))] : []),
              // The belt of the concrete ends right at the lift.
              riser(DROP, NEAR, FLOOR + HIGH[1], HIGH[1]),
              // The rest of the floor.
              up(
                ...fill(X.smelt + 8, 0, SW, S0, [...(motor ? [[X.motor - B.motor.W, X.motor, 0, S0]] : []), ...(concrete ? [[X.concrete - B.concrete.W, X.concrete, 0, S0]] : [])]),
              ),
              // The way up is in front of the hub's far end, from the floor to the gallery behind the walls.
              ["use", "stairs", 8, 0, 8, 1],
            ]
          : []),
        ...(motor
          ? [
              // The stators part from the storage belt here, and go back along the third rack.
              smart(TAKE, 1, NEAR),
              riser(TAKE, NEAR + 3, HIGH[1], HIGH[5]),
              belt(5, stators, [TAKE + 1, NEAR + 3], [62, NEAR + 3], [62, NEAR], [64, NEAR]),
              belt(5, stators, [200, NEAR], [203, NEAR]),
              riser(204, NEAR, HIGH[5], FLOOR + HIGH[2]),
              up(belt(2, stators, [204, NEAR - 1], [204, S0 - STATOR[1]], [ahead("motor")(40), S0 - STATOR[1]])),
              // The ingots come up through the floor.
              riser(X.smelt + UP.iron[0], UP.iron[1], HIGH[0], FLOOR + HIGH[0]),
              riser(X.smelt + UP.copper[0], UP.copper[1], HIGH[0], FLOOR + HIGH[0]),
              up(
                belt(0, iron, [X.smelt + UP.iron[0], UP.iron[1] + 1], [X.smelt + UP.iron[0], S0 - 2], [SW, S0 - 2]),
                belt(0, copper, [X.smelt + UP.copper[0] + 1, UP.copper[1]], [222, UP.copper[1]], [222, 22], [216, 22]),
              ),
            ]
          : []),
        ...(concrete
          ? [
              smart(BEAM, 1, FAR),
              belt(1, taken, [BEAM, FAR - 2], [BEAM, S0 + 2]),
              riser(BEAM, S0 + 1, HIGH[1], FLOOR + HIGH[0]),
              belt(0, lime, [X.smelt + ORE.lime, -RIM], [X.smelt + ORE.lime, 10]),
              riser(X.smelt + ORE.lime, 11, HIGH[0], FLOOR + HIGH[0]),
              up(
                belt(0, taken, [BEAM, S0], [BEAM, S0 - 2], [ahead("concrete")(32), S0 - 2]),
                belt(0, lime, [X.smelt + ORE.lime, 12], [X.smelt + ORE.lime, S0 - 26], [X.concrete, S0 - 26]),
              ),
            ]
          : []),
      ],
      // Everything on the storage belt. The optional sections take a part of the stators and the steel beams.
      stored = [B.plating, B.basic, B.framework, B.wiring, ...(motor ? [B.motor] : []), ...(concrete ? [B.concrete] : [])]
        .flatMap((q) => q.store)
        .map(([n, v]) => [n, v - (n === "Stator" ? stators : n === "Steel Beam" ? taken : 0)]),
      items = stored.length,
      bays = Math.max(16, items),
      // The storage hub without its stop and its roof, because it is inside. It grows away from the street.
      hubP = hub(bays, 2).p.filter((q) => q[0] !== "path" && !["platform", "roof"].includes(q[1])),
      behind = (k, along) => turnedTo([...B[k].p, ...along], X[k], S1, 0),
      before = (k, along, y = 0) => turnedTo([...B[k].p, ...along], X[k], S0, 2, y),
      core = [
        turnedTo(smelters(motor), X.smelt, 0, 0),
        behind("plating", p.p),
        behind("basic", b.p),
        behind("framework", f.p),
        before("wiring", w.p),
        ...(motor ? [before("motor", m.p, FLOOR)] : []),
        ...(concrete ? [before("concrete", c.p, FLOOR)] : []),
        ...street,
        ...ingots,
        ...end,
        ...second,
        turnedTo(hubP, 32, HUBZ, 1),
        // The floor of the street, of the gaps and around the hub.
        ...tiles(0, S0, SW, S1, 1, "path"),
        ["use", ["plating", "basic", "framework"].flatMap((k) => tiles(X[k], S1 + B[k].D, X[k] + B[k].W, SD, 1)), 0, 0, 0],
        ...["basic", "framework"].flatMap((k) => tiles(X[k] - 8, S1, X[k], SD, 1, "path")),
        ...tiles(0, 0, 64, HUBZ - 4 * Math.ceil(bays / 4) * 2, 1, "path"),
        ...tiles(0, HUBZ, 24, S0, 1, "path"),
        ...tiles(40, HUBZ, 64, S0, 1, "path"),
      ],
      ores = ["copper", "coal", "steel", ...(concrete ? ["lime"] : []), "left", "framework"].map((k) => X.smelt + ORE[k]),
      // The gallery. It is open where it joins the second floor and the stairs.
      rails = (n) =>
        upper && n === 1
          ? [
              [24, -0.3, X.smelt + 8, -0.3],
              [X.smelt + 8, 0, X.smelt + 8, S0],
              [0, SD + 0.3, SW, SD + 0.3],
              [-0.3, 0, -0.3, SD],
              [SW + 0.3, S0, SW + 0.3, SD],
            ]
          : [
              [0, -0.3, SW, -0.3],
              [0, SD + 0.3, SW, SD + 0.3],
              [-0.3, 0, -0.3, SD],
              [SW + 0.3, 0, SW + 0.3, SD],
            ],
      ends = gatesAt(SD, [S0, S1 - 1]),
      walls = shell(SW, SD, floors, { front: gatesAt(SW, ores), back: gatesAt(SW, []), left: ends, right: ends }, rails, show),
      over = (k, x) => X[k] - x;
    return {
      n: "Phase 2 Factory",
      ex: 1,
      open: 0,
      routes: 0,
      az: 2.75,
      el: 0.75,
      dist: 335,
      cx: SW / 2,
      cy: 0,
      cz: SD / 2,
      opts: [
        ["Show", SHOW, show],
        ["Motors", ["Off", "On"], motor ? "On" : "Off"],
        ["Concrete", ["Off", "On"], concrete ? "On" : "Off"],
      ],
      make: (s, m = "Off", c = "Off") => site(s, shards, m === "On", c === "On"),
      withShards: (n) => site(show, n, motor, concrete),
      use: "All three parts from ore, in one building. Everything is made a little faster than it's used, and the rest goes to the Storage Hub inside. Motors adds motors and copper sheets, and Concrete adds concrete and encased beams. Both go on a second floor above the smelters, so the building takes no more ground.",
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...core, ...walls.all])),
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
        ["Ground you need", inFoundations(SW + 2 * RIM, SD + 2 * RIM)],
        ["Height", `${FLOOR * floors} m, without the roof`],
        ["Unlocks at", "Tier 4, and caterium research in the MAM"],
      ],
      // For the link to Composer: the middle of the storage hub, and the clock speed.
      hub: [32, HUBZ - 20],
      fast,
      stored: [...stored.map(([n, v]) => [n, `${rate(v)}/min`]), ["All of it, on the storage belt", `${rate(total)}/min`]],
      steps: [
        "Lay the whole floor first, and mark the street in the middle, two foundations wide.",
        "Start with the smart plating and its smelter, because that part takes the longest.",
        'Run the <a href="#logistics">racks</a> along the street. The ingots go on the first one, and the storage belt goes on the second one.',
        "Put the Storage Hub at the end of the storage belt, and finish in a Sink.",
        "Add the other sections one at a time. None of them needs another one, only its ingots.",
        ...(upper
          ? [
              `Build the second floor for the ${[motor && "motors", concrete && "concrete"].filter(Boolean).join(" and the ")} whenever you like. The rest runs without ${motor && concrete ? "them" : "it"}. Their own cards say how they join.`,
            ]
          : []),
        "Put up the walls and roof last, or leave them off.",
      ],
      how:
        "Keep it after Phase 2: Phase 3 takes another 1,000 smart plating, 2,500 versatile frameworks and 500 automated wiring. The Storage Hub here has " +
        bays +
        " bays, and the factory makes " +
        items +
        ' items. To use the storage at your Hub Home instead, take the belt there over a <a href="#bridges" data-go="bridges ubridge 1,0,Off">Belt Deck</a>.',
      p: [...boosted(core, fast), ...walls.seen],
      l: [
        ["Smelting", "", 184, 12, 24],
        ["Versatile frameworks", "", X.framework + B.framework.W / 2, 28, 112],
        ["Automated wiring", "", X.wiring - B.wiring.W / 2, 28, 32],
        ["Smart plating", "", B.plating.W / 2, 28, 112],
        ["Basic parts", "", X.basic + B.basic.W / 2, 28, 112],
        ["Storage Hub", "", 32, 34, 32],
        ...(motor ? [["Motors", "", over("motor", B.motor.W / 2), 44, 32]] : []),
        ...(concrete ? [["Concrete", "", over("concrete", B.concrete.W / 2), 34, 32]] : []),
      ],
      t: [["Ore and coal In", 184, 4, -10], ...(concrete ? [["Limestone In", X.smelt + ORE.lime, 6, -10]] : []), ["Ingots", 180, 8, NEAR], ["Storage belt", 120, 14, FAR]],
    };
  };
  PHASE2.phase2 = site("Walls");
  PHASE2.smeltb = smelting();
  for (const k of ["plating", "framework", "wiring", "basic", "motor", "concrete"]) PHASE2[k + "b"] = one(k, TEXT[k]);
}

export { PHASE2 };
