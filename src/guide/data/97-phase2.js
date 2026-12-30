import { BELTS, markFor, powerAt, shardsFor } from "satisfactory-blueprint-viewer/plan";
import { BLUEPRINTS, HIGH, MW, SIZES, deepOf, inFoundations, wide } from "./1-blueprints.js";
import { clock, sized } from "./3-items.js";
import { itemOf, product } from "./35-alternates.js";
import { flow, laneMap, lanesOf, speedWith } from "./4-lanes.js";
import { SPILL, floorOf, gather, linkParts, onGrid, rowsOf, spillAt, stamped, withStorage } from "./5-designs.js";
import { around } from "./94-buildings.js";
import { FLOOR, STORE, hub } from "./91-storage.js";
import { blueprintName } from "./93-folders.js";
import { GENERAL } from "./92-general.js";
import { STOPS, tiles } from "./7-hypertubes.js";
import { RACKUP, onRack, rack } from "./955-racks.js";
import { laneChange } from "./952-balancers.js";

// The factory for Phase 2, which is a part of the Phases chapter. This file is after the other data files, because it uses the wall pieces, the racks, the storage hub and the factory designs.
// Site plan, from above: the smelters are in the middle, and there are two buildings on each side. The ore comes in at the back, and the storage hub is at the front (z = 0).
// Two more buildings are optional, for the parts that the others leave out. They stand in front of the halls, beside the storage hub: motors and copper sheets at the right, concrete at the left.
// The buildings at the left are the same as those at the right, but turned by half. Thus each side is made in the same coordinates (a frame), and side() turns the left one.
const PHASE2 = {};
{
  const RIM = 8,
    seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)),
    belt = (d, v, ...p) => ["belt", d, p, v],
    lift = (x, z, a, b, v) => ["lift", x, z, a, b, v],
    split = (x, d, z) => ["split4", x, HIGH[d], z],
    merge = (x, d, z) => ["merge4", x, HIGH[d], z],
    turnedTo = (list, x, z, q) => ["use", list, x, 0, z, q];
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
          .map((l) => ({ item: l.item, v: l.v, z: r.z + 2, x: Math.min(...s.stamps.filter((u) => u[1] === r.z && u[2] === r.t.id).map((u) => u[0])) + dx })),
      ),
    };
  };
  // A building around W x D with F floors. sides has the pieces of each side, from its start: w is a wall of 16 m and g is a gate of 8 m. The floors above the first one have only walls.
  const shell = (W, D, F, sides, show) => {
    const wall = (n) => (n === "w" ? ["fwall", 16] : ["fgate", 8]),
      p = [];
    for (let f = 0; f < F; f++) {
      const q = around(W, D, FLOOR * f);
      p.push(...q.corners("fcorner"));
      for (const [side, list] of Object.entries(sides)) {
        let s = 0;
        for (const n of f ? "w".repeat((/left|right/.test(side) ? D : W) / 16) : list) {
          const [key, w] = wall(n);
          p.push(q[side](key, s, w));
          s += w;
        }
      }
      if (f) {
        const y = FLOOR * f + 1;
        p.push(["rail", 0, -0.3, W, -0.3, y], ["rail", 0, D + 0.3, W, D + 0.3, y], ["rail", -0.3, 0, -0.3, D, y], ["rail", W + 0.3, 0, W + 0.3, D, y]);
      }
    }
    const roof = seq(Math.ceil((W + 16) / 16), (i) => seq(Math.ceil((D + 16) / 16), (k) => ["use", "froof", 16 * i - 8, FLOOR * F, 16 * k - 8])).flat();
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
  // The way out for the storage belt of a building: along the front, down to 5 m above the floor, then through the first gate at the left.
  // The storage belt goes through the gate at the second place of a merger.
  const OUTZ = 6,
    way = (x, v, z = OUTZ) => [belt(1, v, [x, -4], [-3, -4]), lift(-4, -4, 1, 2, v), belt(2, v, [-4, -3], [-4, z], [-RIM, z])],
    // A side of a building is made of pieces of 16 m.
    whole = (v) => 16 * Math.ceil(v / 16);
  // A building with one of the factory designs, moved by whole foundations. The last aisle is 8 m, and the end product goes up there to the storage belt.
  const building = (id, i, extra) => {
    const base = withStorage(id, i, extra),
      end = base.stamps.at(-1),
      ex = end[0] + wide(stamped(end).c),
      W = whole(onGrid(ex) + 8 - Math.min(...base.stamps.map((u) => u[0]))),
      D = whole(Math.max(...base.stamps.map((u) => u[1] + deepOf(stamped(u).c)))),
      dx = W - 8 - onGrid(ex),
      made = base.rate,
      z = end[1] + deepOf(stamped(end).c) - 2,
      // The parts by hand in the aisles, but not the storage belt of the design. That one goes to the other side here.
      m = { b: [...base.aisle.b, [0, [ex, z], [ex + SPILL - 1, z], made]], s: [...base.aisle.s], l: [...base.aisle.l, [ex + SPILL, z, 0, 1, made]] },
      trunk = gather(m, [...base.outs.map((o) => ({ ...o, a: o.z + 1, b: o.z - 3 })), { x: ex, w: made, b: z - 1 }], -4, -1),
      { stamps, ins } = fromDesign(id, base, dx),
      spills = base.spills.map(([x, q]) => spillFloor(x + dx, q));
    return {
      W,
      D,
      ins,
      made,
      out: trunk.v,
      store: [...base.store, [product(itemOf(id)), made]],
      p: [
        ...stamps,
        ...spills,
        ...fill(0, 0, W, D, [...area(stamps), ...area(spills)]),
        ["use", asParts(m), dx, 0, 0],
        ...way(trunk.at[0] + dx, trunk.v),
        ...ins.map((q) => belt(0, q.v, [-RIM, q.z], [q.x, q.z])),
      ],
    };
  };
  // The building for the basic parts: three rows, and all of them go to the storage.
  const basic = () => {
    const W = 48,
      rows = [
        ["iron-plate", 2],
        ["iron-rod", 2],
        ["screws", 4],
      ],
      ax = W - 8,
      p = [],
      ins = [],
      m = { b: [], s: [], l: [] },
      outs = [];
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
      outs.push({ x: ax, w: v, a: z + 2, b: z - (last ? 1 : 2), name: it.n });
      D += deepOf(it.c);
    });
    const trunk = gather(m, outs, -4, -1);
    return {
      W,
      D,
      ins,
      out: trunk.v,
      store: outs.map((o) => [o.name, o.w]),
      p: [...p, ...fill(0, 0, W, D, area(p)), ...asParts(m), ...way(trunk.at[0], trunk.v), ...ins.map((q) => belt(0, q.v, [-RIM, q.z], [q.x, q.z]))],
    };
  };
  // The optional building for motors and copper sheets. It only takes what the factory has left: the ingots that the smelters can make more of, and the stators that go to the storage.
  // The smelter of the versatile frameworks makes 24 more iron ingots, and that sets the number of rotors. The smelter for copper has enough for one constructor.
  const SPARE = 24,
    motors = () => {
      const W = 64,
        D = 64,
        rotor = itemOf("rotor"),
        used = SPARE / flow(rotor).i["Iron Ingot"],
        rotors = rotor.o * used,
        one = sized(itemOf("motor"), 1),
        // A motor takes 2 rotors and 2 stators.
        made = rotors / 2,
        sheet = sized(itemOf("copper-sheet"), 1),
        [RZ, MZ, SZ] = [8, 40, 48],
        STATOR = MZ + 6,
        p = [stamp("rotor", 0, RZ, undefined, used, used), stamp("motor", 40, MZ, 1, made / one.o, made / one.o), stamp("copper-sheet", 24, SZ, 1)],
        z = MZ + 22,
        m = { b: [], s: [], l: [] },
        ins = [
          { item: "Iron Ingot", v: SPARE, z: RZ + 2, x: 0 },
          { item: "Copper Ingot", v: flow(sheet).i["Copper Ingot"], z: SZ + 2, x: 24 },
          // The stators come in 5 m up, the same as lane 4 of the motors.
          { item: "Stator", v: rotors, z: STATOR, x: 40, level: 2, path: [[36, STATOR], ...laneChange([36, STATOR], [40, MZ + 4])] },
        ];
      for (const [x, v] of [
        [32, sheet.o],
        [50, made],
      ]) {
        m.b.push([0, [x, z], [x + SPILL - 1, z], v]);
        m.l.push([x + SPILL, z, 0, 1, v]);
      }
      const trunk = gather(
        m,
        [50, 32].map((x) => ({ x, w: x === 32 ? sheet.o : made, b: z - 1 })),
        -4,
        -1,
      );
      return {
        W,
        D,
        ins,
        made,
        outz: 4,
        out: trunk.v,
        store: [
          ["Motor", made],
          ["Copper Sheet", sheet.o],
        ],
        p: [
          ...p,
          ...fill(0, 0, W, D, area(p)),
          ...asParts(m),
          // The rotors go around to lane 1 of the motors.
          belt(0, rotors, [32, RZ + 30], [38, RZ + 30], [38, MZ + 2], [40, MZ + 2]),
          ...way(trunk.at[0], trunk.v, 4),
          ...ins.map((q) => belt(q.level ?? 0, q.v, [-RIM, q.z], ...(q.path ?? [[q.x, q.z]]))),
        ],
      };
    },
    // The optional building for concrete and encased beams. It takes limestone, and some of the steel beams that go to the storage.
    // The assembler runs at half speed, thus most of the steel beams that are left still get to the storage. More concrete than this does not fit on the storage belt (Mk.3).
    concrete = () => {
      const W = 48,
        D = 48,
        HALFWAY = 0.5,
        c = sized(itemOf("concrete"), 3),
        e = partOf(sized(itemOf("encased-beam"), 1), HALFWAY),
        CZ = 24,
        out = CZ + 14,
        p = [stamp("encased-beam", 32, 0, 1, HALFWAY, HALFWAY), stamp("concrete", 0, CZ, 3)],
        rest = c.o - e.i.Concrete,
        spill = spillAt(24, out, c.o, rest),
        link = linkParts({ x: 24, z: out, to: 4, level: 2 }, e.i.Concrete, true),
        m = { b: [...link.b, [0, [42, 22], [42 + SPILL - 1, 22], e.out]], s: spill.s, l: [...spill.l, ...link.l, [42 + SPILL, 22, 0, 1, e.out]] },
        trunk = gather(
          m,
          [
            { x: 42, w: e.out, b: 21 },
            { x: 24, w: rest, a: out + 1, b: out - 3 },
          ],
          -4,
          -1,
        ),
        floor = spillFloor(24, out - 6),
        ins = [
          { item: "Steel Beam", v: e.i["Steel Beam"], z: 2, x: 32 },
          { item: "Limestone", v: flow(c).i.Limestone, z: CZ + 2, x: 0 },
        ];
      return {
        W,
        D,
        ins,
        made: e.out,
        outz: 12,
        out: trunk.v,
        store: [
          ["Concrete", rest],
          ["Encased Beam", e.out],
        ],
        p: [
          ...p,
          floor,
          ...fill(0, 0, W, D, [...area(p), ...area([floor])]),
          ...asParts(m),
          ...way(trunk.at[0], trunk.v, 12),
          ...ins.map((q) => belt(0, q.v, [-RIM, q.z], [q.x, q.z])),
        ],
      };
    },
    // What goes in and out of a blueprint at a part of its speed.
    partOf = (it, k) => {
      const { i, out } = flow(it);
      return { i: Object.fromEntries(Object.entries(i).map(([n, v]) => [n, v * k])), out: out * k };
    };
  const BUILT = {
    plating: building("smart-plating", 1, {}),
    framework: building("versatile-framework", 0, { "steel-beam": 1 }),
    wiring: building("automated-wiring", 0, { "steel-pipe": 1 }),
    basic: basic(),
    motor: motors(),
    concrete: concrete(),
  };
  const need = (k, item) => BUILT[k].ins.filter((q) => q.item === item).reduce((a, q) => a + q.v, 0),
    IRON = { framework: need("framework", "Iron Ingot"), plating: need("plating", "Iron Ingot"), basic: need("basic", "Iron Ingot") },
    COPPER = need("wiring", "Copper Ingot"),
    BEAMS = need("framework", "Steel Ingot"),
    PIPES = need("wiring", "Steel Ingot"),
    STEEL = BEAMS + PIPES,
    LEFT = IRON.plating + IRON.basic,
    // What the optional building for motors and copper sheets takes from the smelters.
    MORE = { iron: need("motor", "Iron Ingot"), copper: need("motor", "Copper Ingot") };
  // The smelters. The ore comes from the back, down the middle. DEEP is how deep the four rows on the right are together.
  // All ingots use one rack. Thus each smelter is at a place where its belt does not have to pass the belt of a different one.
  const HALF = 44,
    DEEP = 80,
    BACK = DEEP + RIM,
    // The start of the rows of smelters and foundries on the right, which end at x = HALF.
    [SX, FX] = ["iron-ingot", "steel-ingot"].map((id) => HALF - wide(itemOf(id).c)),
    // The place of the ingots of each row.
    INGOT = { framework: 14, steel: [38, 62], copper: 78, plating: 14, basic: 78 },
    smelters = (motor) => {
      const FRAME = IRON.framework + (motor ? MORE.iron : 0),
        WIRES = COPPER + (motor ? MORE.copper : 0),
        leftP = [stamp("iron-ingot", SX, 0, 4, IRON.plating / 120), stamp("iron-ingot", SX, 64, 4, IRON.basic / 120)],
        rightP = [
          stamp("iron-ingot", SX, 0, 4, FRAME / 120),
          stamp("steel-ingot", FX, 20, 3, STEEL / 240),
          stamp("steel-ingot", FX, 44, 3, STEEL / 240),
          stamp("copper-ingot", SX, 64, 4, WIRES / 120),
        ],
        smeltP = [...rightP, turnedTo(leftP, 0, DEEP, 2)],
        smeltFloor = fill(-HALF, 0, HALF, DEEP, [...area(rightP), ...area(leftP).map(([a, b, c, d]) => [-b, -a, DEEP - d, DEEP - c])]),
        oreP = [
          belt(0, WIRES, [10, BACK], [10, 66], [SX, 66]),
          // The coal is 5 m up, the same as lane 4 of the foundries. Thus it goes over the iron ore.
          belt(2, STEEL, [6, BACK], [6, 50]),
          split(6, 2, 48),
          belt(2, STEEL / 2, [8, 48], [FX, 48]),
          belt(2, STEEL / 2, [6, 46], [6, 24], [FX, 24]),
          belt(0, STEEL, [2, BACK], [2, 48]),
          split(2, 0, 46),
          belt(0, STEEL / 2, [4, 46], [FX, 46]),
          belt(0, STEEL / 2, [2, 44], [2, 22], [FX, 22]),
          belt(0, FRAME, [-2, BACK], [-2, 2], [SX, 2]),
          belt(0, LEFT, [-8, BACK], [-8, 80]),
          split(-8, 0, 78),
          belt(0, IRON.plating, [-10, 78], [-SX, 78]),
          belt(0, IRON.basic, [-8, 76], [-8, 14], [-SX, 14]),
        ],
        // The ingots leave through the gates.
        outR = (z, v) => belt(0, v, [HALF, z], [HALF + RIM, z]),
        smeltOut = [
          outR(INGOT.framework, FRAME),
          ...INGOT.steel.map((z) => outR(z, STEEL / 2)),
          // The copper for the copper sheets parts from the rest right behind the smelter.
          ...(motor
            ? [
                split(HALF + 2, 0, INGOT.copper),
                belt(0, COPPER, [HALF + 4, INGOT.copper], [HALF + RIM, INGOT.copper]),
                belt(0, MORE.copper, [HALF + 2, 76], [HALF + 2, 74], [HALF + RIM, 74]),
              ]
            : [outR(INGOT.copper, WIRES)]),
          turnedTo([outR(INGOT.plating, IRON.plating), outR(INGOT.basic, IRON.basic)], 0, DEEP, 2),
        ];
      return [...smeltP, ...smeltFloor, ...oreP, ...smeltOut];
    };
  const smeltShell = (show) => {
    const s = shell(
      2 * HALF,
      DEEP,
      1,
      {
        front: "wwgggww",
        back: "wwgggww",
        left: gatesAt(DEEP, [DEEP - INGOT.plating, DEEP - INGOT.basic]),
        right: gatesAt(DEEP, [INGOT.framework, ...INGOT.steel, INGOT.copper]),
      },
      show,
    );
    return { all: [turnedTo(s.all, -HALF, 0, 0)], seen: [turnedTo(s.seen, -HALF, 0, 0)] };
  };
  // Some rows have machines on an upper deck, thus these buildings have two floors.
  const sidesOf = ({ W, D, ins, outz = OUTZ }, show) =>
    shell(W, D, 2, { front: "w".repeat(W / 16), back: "w".repeat(W / 16), left: gatesAt(D, [outz, ...ins.map((q) => q.z)]), right: "w".repeat(D / 16) }, show);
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
  // One building as a design of its own.
  const one = (k, show, text, shards = 0) => {
    const b = BUILT[k],
      fast = speedWith(shards),
      sh = sidesOf(b, show);
    return {
      ex: 1,
      open: 0,
      routes: 0,
      az: -0.7,
      el: 0.42,
      dist: 96 + 0.62 * (b.W + b.D),
      cx: b.W / 2,
      cy: 8,
      cz: b.D / 2,
      opts: [["Show", SHOW, show]],
      make: (s) => one(k, s, text, shards),
      withShards: (n) => one(k, show, text, n),
      ...text(b, fast),
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...b.p, ...sh.all])),
      facts: [
        ...Object.entries(b.ins.reduce((o, q) => ({ ...o, [q.item]: (o[q.item] || 0) + q.v }), {})).map(([n, v]) => [`${n} In`, `${num2(v * fast)}/min`]),
        ...b.store.map(([n, v]) => [`${n} to storage`, `${num2(v * fast)}/min`]),
        ...powerFacts(b.p, fast),
        ["Ground you need", inFoundations(b.W + 16, b.D + 16)],
        ["Unlocks at", k === "motor" ? "Tier 4" : "Tier 4, and caterium research in the MAM"],
      ],
      p: [...boosted(b.p, fast), ...sh.seen],
      l: [],
      t: [...b.ins.map((q) => [`${q.item} In`, -RIM, q.level ? 8 : 3, q.z]), ["Storage belt Out", -RIM, 8, (b.outz ?? OUTZ) + 1]],
    };
  };
  const IRONNOTE = "What the next row doesn't take goes to storage, and so does the end product.";
  const TEXT = {
    plating: (b, fast) => ({
      n: "Smart Plating Hall",
      use: `Makes ${num2(b.made * fast)} smart plating/min, 1,000 in ${fast > 1 ? timeFor(1000, b.made * fast) : "a little over four hours"}.`,
      steps: ["Stamp the last row first, then the aisle with its Overflow Splitters, then the two rows before it.", "Bring in the iron ingots at the gates where the rows start."],
      how: `${IRONNOTE} There's room for a second Reinforced Plate Assembler before the first one.`,
    }),
    framework: (b, fast) => ({
      n: "Versatile Framework Hall",
      use: `Makes ${num2(b.made * fast)} versatile frameworks/min, 1,000 in ${fast > 1 ? timeFor(1000, b.made * fast) : "a bit over three hours"}.`,
      steps: [
        "Stamp the last row first, then the aisle with its Overflow Splitters, then the two rows before it.",
        "Bring in the iron ingots and the steel ingots at the gates where the rows start.",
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
      use: "Iron plates, iron rods and screws for building. The other buildings use up their own.",
      steps: ["Stamp the three rows, with their ends in line.", "Join their products to one belt along the aisle.", "Bring in the iron ingots at the gates where the rows start."],
      how: "For more parts, put another row behind these three and make the building two foundations longer. Concrete and copper sheets have buildings of their own.",
    }),
    motor: (b, fast) => ({
      n: "Motor Hall",
      use: `Optional. Makes ${num2(b.made * fast)} motors/min and ${num2(b.store[1][1] * fast)} copper sheets/min, from what the smelters and the Automated Wiring Hall have left.`,
      steps: [
        `Set the smelter for the versatile frameworks to ${speed(fast)}, and the one for copper to ${speed(((COPPER + MORE.copper) / 120) * fast)}.`,
        "Stamp the three rows, and take the rotors across the aisle to lane 1 of the motors.",
        "In the storage belt next to the Versatile Framework Hall, put a Smart Splitter: Stator to the side, and Overflow straight on.",
        "Bring in the ingots on the floor, and the stators 5 m up.",
      ],
      how: "When the motors are full, all the stators go to storage again.",
    }),
    concrete: (b, fast) => ({
      n: "Concrete Hall",
      use: `Optional. Makes concrete from limestone, and ${num2(b.made * fast)} encased beams/min from some of it and the steel beams that are left.`,
      steps: [
        "Stamp the two rows, with an Overflow Splitter behind the concrete.",
        `Set the assembler to ${speed(0.5 * fast)}. At twice that, it takes almost all the steel beams that go to storage.`,
        "In the storage belt in front of the Storage Hub, put a Smart Splitter: Steel Beam to the side, and Overflow straight on.",
        "Bring in the limestone on the floor. Any node works, because nothing else needs it.",
      ],
      how: "What the encased beams don't take goes to storage as concrete.",
    }),
  };
  const smelting = (show, shards = 0) => {
    const fast = speedWith(shards),
      rate = (v) => num2(v * fast);
    const sh = smeltShell(show),
      p = smelters();
    return {
      n: "Smelting Hall",
      ex: 1,
      open: 0,
      routes: 0,
      az: 2.5,
      el: 0.46,
      dist: 170,
      cx: 0,
      cy: 5,
      cz: DEEP / 2,
      opts: [["Show", SHOW, show]],
      make: (s) => smelting(s, shards),
      withShards: (n) => smelting(show, n),
      use: "All the smelting, with the ore down the middle and the ingots out at both sides. Each building has its own iron, so nothing has to be balanced.",
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...p, ...sh.all])),
      facts: [
        ["Iron Ore In", `${rate(LEFT + IRON.framework + STEEL)}/min, on 3 belts`],
        ["Coal In", `${rate(STEEL)}/min`],
        ["Copper Ore In", `${rate(COPPER)}/min`],
        ["Iron ingots", `${rate(IRON.plating)}, ${rate(IRON.framework)} and ${rate(IRON.basic)}/min`],
        ["Steel ingots", `${rate(STEEL)}/min`],
        ["Copper ingots", `${rate(COPPER)}/min`],
        ...powerFacts(p, fast),
        ["Ground you need", inFoundations(2 * HALF + 16, DEEP + 16)],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Stamp the smelters and foundries on both sides of the aisle, with their inputs toward it.",
        `Set the smelters to these speeds: ${speed((IRON.plating / 120) * fast)} for smart plating, ${speed((IRON.framework / 120) * fast)} for the versatile frameworks, ${speed((IRON.basic / 120) * fast)} for the basic parts, and ${speed((COPPER / 120) * fast)} for the copper.${shards ? "" : " Leaving them at 100% works too."}`,
        "Lay the ore belts in the order you see here. Each one turns off before the next, so they never cross. The coal runs 5 m up, over the iron ore.",
      ],
      how: "Two places next to the iron are free, for more ingots. When you get trains, only this building changes: bring the ore to the same five belts.",
      p: [...boosted(p, fast), ...sh.seen],
      l: [
        ["For the versatile frameworks", "", 32, 12, 8],
        ["For the smart plating", "", -32, 12, 72],
        ["For the basic parts", "", -32, 12, 8],
      ],
      t: [
        [`Copper Ore In, ${rate(COPPER)}`, 10, 3, BACK],
        [`Coal In, ${rate(STEEL)}`, 6, 8, BACK],
        [`Iron Ore In, ${rate(STEEL)}`, 2, 3, BACK],
        [`Iron Ore In, ${rate(IRON.framework)}`, -2, 3, BACK],
        [`Iron Ore In, ${rate(LEFT)}`, -8, 3, BACK],
      ],
    };
  };
  // The whole site. A stack of two racks is on both sides of the smelters: the storage belt is on the first one and the ingots are on the second one.
  const site = (show, shards = 0, motor = false, concrete = false) => {
    const fast = speedWith(shards),
      rate = (v) => num2(v * fast);
    // A rack piece with a Smart Splitter in the place of its splitter at z.
    const smartAt = ([t, l, ...o], z) => [
      t,
      Object.assign(
        l.map((q) => (q[0] === "split4" && q[3] === z ? [...q, "side"] : q)),
        { nm: l.nm, box: l.box },
      ),
      ...o,
    ];
    // Each side has two halls, PITCH apart. SITE is the length of a side, and SMELT is the start of the Smelting Hall.
    const PITCH = BUILT.plating.D + 2 * RIM,
      SITE = PITCH + BUILT.basic.D,
      SMELT = 16,
      X0 = HALF + RIM,
      HX = X0 + 8 + RIM,
      T = X0 + 4,
      R = [BUILT.framework, BUILT.wiring],
      L = [BUILT.plating, BUILT.basic],
      beams = BUILT.framework.ins.find((q) => q.item === "Steel Ingot").v,
      wire = BUILT.wiring.ins.filter((q) => q.item === "Copper Ingot").map((q) => q.v),
      [plate, rotor] = BUILT.plating.ins.map((q) => q.v),
      [bp, br, bs] = BUILT.basic.ins.map((q) => q.v),
      // A piece on rack k. Rack 1 has the storage belt, and rack 2 has the ingots.
      at = (k, z, ...q) => onRack(k, X0, z, ...q),
      // The ingots come out of a smelter at z on the floor, and a lift takes them up to rack 2. They go down to a row from the splitter at z.
      from = (z, v) => lift(X0 + 1, z, 0, 1, v),
      down = (z, v) => lift(X0 + 7, z, 1, 0, v),
      // A splitter that is turned sideways, on a Short Belt Rack without a belt: it sends the ingots both ways. v is what goes toward -z.
      both = (z, v) => [split(T, 1, z), belt(1, v, [T, z - 2], [T, z - 6])],
      keep = (z, v) => belt(2, v, [X0 + 8, z], [X0 + 6, z]),
      // The steel is balanced: a part of the second foundry goes to the pipes, and the rest joins the first one.
      rest = STEEL / 2 - PIPES,
      M = BUILT.motor,
      C = BUILT.concrete,
      into = (b, item) => b.ins.find((q) => q.item === item).v,
      stators = motor ? into(M, "Stator") : 0,
      taken = concrete ? into(C, "Steel Beam") : 0,
      // The iron and the copper for the optional building.
      iron = motor ? MORE.iron : 0,
      copper = motor ? MORE.copper : 0,
      halls2 = R[0].out + R[1].out,
      // What the storage belt at the right has at the front.
      extra = halls2 - stators + (motor ? M.out : 0),
      leftOut = L[0].out + L[1].out + (concrete ? C.out : 0),
      right = [
        at(2, 0, "split"),
        at(2, 8, "rack", -1, IRON.framework + iron),
        at(2, 24, "merge"),
        at(2, 32, "split"),
        at(2, 40, "short", -1, beams),
        at(2, 48, "merge"),
        at(2, 56, "rack", -1, rest),
        at(2, 72, "short"),
        ...both(78, rest),
        // The steel for the pipes ends here, thus it needs no splitter.
        at(2, 80, "short"),
        belt(1, PIPES, [T, 80], [T, 82], [X0 + 6, 82]),
        at(2, 88, "merge"),
        at(2, 96, "split"),
        at(2, 104, "rack", 1, wire[1]),
        at(2, 120, "split"),
        from(30, IRON.framework + iron),
        from(54, STEEL / 2),
        from(78, STEEL / 2),
        from(94, COPPER),
        down(2, IRON.framework),
        down(34, beams),
        down(82, PIPES),
        down(98, wire[0]),
        down(122, wire[1]),
        // Rack 1. Behind the last storage belt, it only holds up rack 2.
        at(1, 88, "rack"),
        at(1, 104, "rack"),
        at(1, 120, "short"),
        keep(PITCH + OUTZ, R[1].out),
        keep(OUTZ, R[0].out),
        at(1, 80, "merge"),
        ...[64, 48, 32, 16].map((z) => at(1, z, "rack", -1, R[1].out)),
        at(1, 8, "short", -1, R[1].out),
        at(1, 0, "merge"),
        // The stators part from the storage belt here, on their way to the motors.
        motor ? smartAt(at(1, -8, "split"), 2) : at(1, -8, "short", -1, extra),
        ...(motor ? [] : [["use", rack("turn", -1, extra), X0 + 8, 0, -8, 2]]),
      ],
      left = [
        at(2, 0, "split"),
        at(2, 8, "rack", -1, plate),
        at(2, 24, "short", -1, plate),
        at(2, 32, "split"),
        at(2, 40, "rack", -1, IRON.plating),
        at(2, 56, "merge"),
        at(2, 80, "split"),
        at(2, 88, "short", -1, bp),
        at(2, 96, "split"),
        at(2, 104, "short", -1, bp + br),
        at(2, 112, "split"),
        at(2, 120, "merge"),
        from(62, IRON.plating),
        from(126, IRON.basic),
        down(2, plate),
        down(34, rotor),
        down(82, bp),
        down(98, br),
        down(114, bs),
        keep(OUTZ, L[0].out),
        keep(PITCH + OUTZ, L[1].out),
        at(1, 0, "merge"),
        ...[8, 24, 40, 56].map((z) => at(1, z, "rack", 1, L[0].out)),
        at(1, 72, "short", 1, L[0].out),
        at(1, 80, "merge"),
        ...seq(4, (i) => at(1, 88 + 16 * i, "rack", 1, L[0].out + L[1].out)),
        ...(concrete ? [] : [at(1, SITE + 8, "turn", 1, L[0].out + L[1].out)]),
      ],
      // The optional buildings are in front of the halls. FZ is where they end, the same distance from the halls as the halls from each other.
      FZ = -2 * RIM,
      // The start of the storage hub.
      HUBZ = -24,
      MX = FZ - M.D,
      // A corner of a rack with its middle at x and z, turned q times. d and v are those of the corner.
      corner = (k, x, z, q, d, v, more = []) => {
        const l = rack("turn", d, v),
          [u, w] = [
            [-4, -4],
            [-4, 4],
            [4, 4],
            [4, -4],
          ][q];
        return ["use", Object.assign([...l, ...more], { nm: l.nm, box: l.box }), x + u, RACKUP * (k - 1), z + w, q];
      },
      // A Rack Corner with a merger instead of its belt: two storage belts come in from the sides, and one leaves along the front. d is the way out.
      meet = (x, d, a, b) => [
        corner(1, x, -12, 0, 1, 0),
        merge(x, 2, -12),
        belt(2, a, [x, -8], [x, -10]),
        belt(2, b, [x, -16], [x, -14]),
        belt(2, a + b, [x + 2 * d, -12], [x + 4 * d, -12]),
      ],
      // A Rack Corner with a straight belt toward the front, because it stands on one with the corner posts.
      through = (k, v) => corner(k, T, -12, 0, 1, 0, [belt(2, v, [4, 8], [4, 0])]),
      motorP = motor
        ? [
            ...meet(T, -1, halls2 - stators, M.out),
            // The storage belt from the building.
            corner(1, T, MX + 4, 3, -1, M.out),
            ...[8, 24, 40].map((z) => at(1, MX + z, "rack", 1, M.out)),
            at(1, FZ - 8, "short", 1, M.out),
            // The iron ingots go on past the versatile frameworks.
            at(2, -8, "short", -1, iron),
            through(2, iron),
            ...[16, 32, 48].map((z) => at(2, FZ - z, "rack", -1, iron)),
            at(2, MX + 8, "split"),
            down(MX + 10, iron),
            // The copper ingots are on a third rack.
            lift(X0 + 1, SMELT + 74, 0, 5, copper),
            at(3, 88, "merge"),
            ...[72, 56, 40, 24, 8, -8].map((z) => at(3, z, "rack", -1, copper)),
            through(3, copper),
            at(3, FZ - 8, "short", -1, copper),
            at(3, FZ - 16, "split"),
            lift(X0 + 7, MX + 50, 5, 0, copper),
            // The stators go down and below the racks, because the storage belt has their height.
            lift(X0 + 7, -6, 2, 0, stators),
            belt(0, stators, [X0 + 6, -6], [T, -6], [T, MX + 46], [X0 + 6, MX + 46]),
            lift(X0 + 7, MX + 46, 0, 2, stators),
            ...tiles(X0, MX - RIM, X0 + 8, HUBZ, 1, "path"),
          ]
        : [],
      // A piece at the left, in front of the corner. d is the direction of its belt.
      atL = (k, z, ...q) => onRack(k, -X0 - 8, z, ...q),
      lime = concrete ? into(C, "Limestone") : 0,
      concreteP = concrete
        ? [
            ...meet(-T, 1, L[0].out + L[1].out, C.out),
            corner(1, -T, FZ - 12, 1, 1, C.out),
            atL(1, FZ - 8, "short", 1, C.out),
            // The steel beams go along the front above the storage belt, and down at the building.
            lift(-22, -15, 2, 1, taken),
            ...[
              ["merge", -28],
              ["short", -36],
              ["rack", -52],
            ].map(([kind, x]) => ["use", rack(kind, -1, taken), x, RACKUP, -8, 1]),
            corner(2, -T, -12, 3, 1, taken),
            atL(2, FZ - 8, "split"),
            lift(-X0 - 7, FZ - 2, 1, 0, taken),
            // The limestone comes on the ground, from the front.
            belt(0, lime, [-T, FZ - C.D - RIM], [-T, FZ - 26], [-X0 - 8, FZ - 26]),
            ...tiles(-X0 - 8, FZ - C.D - RIM, -X0, HUBZ, 1, "path"),
          ]
        : [],
      // The rack along the front of the smelters. The storage belts of the two sides meet in front of the hub, in a merger that is turned sideways.
      along = (x, kind, d, v) => ["use", rack(kind, d, v), x, 0, -8, 1],
      front = [
        along(-52, "rack", 1, leftOut),
        along(-36, "short"),
        // The steel beams for the encased beams part from the storage belt at x = -22.
        ...(concrete ? [smartAt(along(-28, "split"), 6), along(-20, "short", -1, extra)] : [along(-28, "rack", -1, extra)]),
        ...seq(4, (i) => along(-12 + 16 * i, "rack", -1, extra)),
        belt(2, leftOut, [-36, -12], [-32, -12]),
        merge(-30, 2, -12),
      ],
      total = extra + leftOut - taken,
      // Everything on the storage belt. The optional buildings take a part of the stators and the steel beams.
      stored = [...L, ...R, ...(motor ? [M] : []), ...(concrete ? [C] : [])]
        .flatMap((b) => b.store)
        .map(([n, v]) => [n, v - (n === "Stator" ? stators : n === "Steel Beam" ? taken : 0)]),
      items = stored.length,
      bays = Math.max(16, items),
      h = hub(bays, 2),
      // The storage hub without its stop. It grows away from the factory.
      hubP = h.p.filter((q) => q[0] !== "path" && q[1] !== "platform"),
      halls = (which) =>
        [
          [R, 0],
          [L, 2],
        ]
          .map(([l, q]) =>
            turnedTo(
              l.map((b, i) => turnedTo(which(b), HX, PITCH * i, 0)),
              0,
              q ? SITE : 0,
              q,
            ),
          )
          .concat(motor ? [turnedTo(which(M), HX, MX, 0)] : [], concrete ? [turnedTo(which(C), -HX, FZ, 2)] : []),
      core = [
        turnedTo(smelters(motor), 0, SMELT, 0),
        ...right,
        turnedTo(left, 0, SITE, 2),
        ...front,
        ...motorP,
        ...concreteP,
        lift(-30, -15, 2, 0, total),
        belt(0, total, [-30, -16], [-30, -18], [-28, -22], [-28, HUBZ]),
        turnedTo(hubP, 0, HUBZ, 1),
        ...tiles(-X0 - 8, HUBZ, X0 + 8, -8, 1, "path"),
        ...tiles(-X0, -8, X0, SMELT - RIM, 1, "path"),
        ...[X0, -X0 - 8].flatMap((x) => tiles(x, -8, x + 8, SITE + 8, 1, "path")),
        ...halls((b) => b.p),
      ],
      walls = (k) => [turnedTo(smeltShell(show)[k], 0, SMELT, 0), ...halls((b) => sidesOf(b, show)[k])];
    return {
      n: "Phase 2 Factory",
      ex: 1,
      open: 0,
      routes: 0,
      az: 2.75,
      el: 0.66,
      dist: 450,
      cx: (Math.max(...R.map((b) => b.W)) - Math.max(...L.map((b) => b.W))) / 2,
      cy: 0,
      cz: 44,
      opts: [
        ["Show", SHOW, show],
        ["Motor Hall", ["Off", "On"], motor ? "On" : "Off"],
        ["Concrete Hall", ["Off", "On"], concrete ? "On" : "Off"],
      ],
      make: (s, m = "Off", c = "Off") => site(s, shards, m === "On", c === "On"),
      withShards: (n) => site(show, n, motor, concrete),
      use: "All three parts from ore. Everything is made a little faster than it's used, and the rest goes to the Storage Hub in front. The Motor Hall adds motors and copper sheets, and the Concrete Hall adds concrete and encased beams.",
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...core, ...walls("all")])),
      facts: [
        ["Smart plating", `${rate(BUILT.plating.made)}/min, 1,000 in ${timeFor(1000, BUILT.plating.made * fast)}`],
        ["Versatile frameworks", `${rate(BUILT.framework.made)}/min, 1,000 in ${timeFor(1000, BUILT.framework.made * fast)}`],
        ["Automated wiring", `${rate(BUILT.wiring.made)}/min, 100 in ${timeFor(100, BUILT.wiring.made * fast)}`],
        ["Iron ore", `${rate(LEFT + IRON.framework + iron + STEEL)}/min`],
        ["Coal", `${rate(STEEL)}/min`],
        ["Copper ore", `${rate(COPPER + copper)}/min`],
        ...(concrete ? [["Limestone", `${rate(lime)}/min`]] : []),
        ...powerFacts(core, fast, ", without the miners"),
        ["Fastest belt in the factory", `Mk.${markFor(busiest(core) * fast)}`],
        [
          "Ground you need",
          inFoundations(
            2 * HX + 2 * RIM + Math.max(...R.map((b) => b.W)) + Math.max(...L.map((b) => b.W)),
            PITCH + BUILT.wiring.D + RIM + Math.max(40 + 8 * Math.ceil(bays / 4), motor ? RIM - MX : 0),
          ),
        ],
        ["Unlocks at", "Tier 4, and caterium research in the MAM"],
      ],
      // For the link to Composer: the middle of the storage hub, and the clock speed.
      hub: [0, HUBZ - 8],
      fast,
      stored: [...stored.map(([n, v]) => [n, `${rate(v)}/min`]), ["All of it, on the storage belt", `${rate(total)}/min`]],
      steps: [
        "Start with the Smart Plating Hall and its smelter, because that part takes the longest.",
        'Run the <a href="#logistics">racks</a> between the buildings, two high. The storage belt goes on the first one, and the ingots go on the second one.',
        "Put the Storage Hub in front, at the end of the storage belt, and finish in a Sink.",
        "Add the other buildings one at a time. None of them needs another one, only its ingots.",
        ...(motor || concrete
          ? [
              `Add the ${[motor && "Motor Hall", concrete && "Concrete Hall"].filter(Boolean).join(" and the ")} whenever you like. The rest runs without ${motor && concrete ? "them" : "it"}. Their own cards say how they join.`,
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
        ["Smelting Hall", "", 0, 20, SMELT + DEEP / 2],
        ["Versatile Framework Hall", "", HX + R[0].W / 2, 36, 32],
        ["Automated Wiring Hall", "", HX + R[1].W / 2, 36, PITCH + 32],
        ["Smart Plating Hall", "", -HX - L[0].W / 2, 36, PITCH + 32],
        ["Basic Parts Hall", "", -HX - L[1].W / 2, 36, 32],
        ["Storage Hub", "", 0, 38, HUBZ - 16],
        ...(motor ? [["Motor Hall", "", HX + M.W / 2, 36, MX + M.D / 2]] : []),
        ...(concrete ? [["Concrete Hall", "", -HX - C.W / 2, 36, FZ - C.D / 2]] : []),
      ],
      t: [...(concrete ? [["Limestone In", -T, 4, FZ - C.D - RIM]] : []), ["Ore and coal In", 0, 4, SMELT + BACK + 2], ["Ingots", T, 14, 48], ["Storage belt", 36, 8, -12]],
    };
  };
  PHASE2.phase2 = site("Walls");
  PHASE2.smeltb = smelting("Machines");
  for (const k of ["plating", "framework", "wiring", "basic", "motor", "concrete"]) PHASE2[k + "b"] = one(k, "Machines", TEXT[k]);
}

export { PHASE2 };
