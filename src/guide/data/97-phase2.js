import { powerAt } from "satisfactory-blueprint-viewer/plan";
import { BLUEPRINTS, HIGH, MW, SIZES, wide } from "./1-blueprints.js";
import { clock, sized } from "./3-items.js";
import { itemOf, product } from "./35-alternates.js";
import { flow, laneMap, lanesOf } from "./4-lanes.js";
import { JOINT, gather, joinCounts, rowsOf, spillAt, stamped, withStorage } from "./5-designs.js";
import { around } from "./94-buildings.js";
import { FLOOR, STORE, hub } from "./91-storage.js";
import { blueprintName } from "./93-folders.js";
import { GENERAL } from "./92-general.js";
import { STOPS, tiles } from "./7-hypertubes.js";
import { onRack, rack } from "./955-racks.js";

// The factory for Phase 2, which is a part of the Phases chapter. This file is after the other data files, because it uses the wall pieces, the racks, the storage hub and the factory designs.
// Site plan, from above: the smelters are in the middle, and there are two buildings on each side. The ore comes in at the back, and the storage hub is at the front (z = 0).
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
  const stamp = (id, x, z, n, share = 1) => {
    const it = sized(itemOf(id), n);
    return ["blueprint", id, x, z, Object.fromEntries(Object.entries(laneMap(lanesOf(it))).map(([k, v]) => [k, v * share])), 0, SIZES[itemOf(id).c] ? n : undefined];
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
  // A building around W x D. sides has the pieces of each side, from its start: w is a wall of 16 m and g is a gate of 8 m. up is the same for the floors above the first one.
  const shell = (W, D, F, sides, up, show) => {
    const wall = (n) => (n === "w" ? ["fwall", 16] : ["fgate", 8]),
      p = [];
    for (let f = 0; f < F; f++) {
      const q = around(W, D, FLOOR * f);
      p.push(...q.corners("fcorner"));
      for (const [side, list] of Object.entries(f ? up : sides)) {
        let s = 0;
        for (const n of list) {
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
  const rowSides = (n) => "gwg".repeat(n);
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
  // The belts between the copies in all rows that are too long for Auto Connect.
  const joints = (list) =>
    list.reduce(
      (n, q) => n + (q[0] === "use" && Array.isArray(q[1]) && !q[1].nm ? joints(q[1]) : 0),
      joinCounts(list.filter((q) => q[0] === "blueprint").map(([, id, x, z, , , n]) => [x, z, id, n]))[1],
    );
  // The parts to build by hand: all that is not in a blueprint. A row of foundations is one long box.
  const byHand = (list, by = { floor: 0, lift: 0, split4: 0, merge4: 0 }) => {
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
  const area = (list) => list.map((q) => (q[0] === "blueprint" ? [q[2], q[2] + wide(sized(itemOf(q[1]), q[6]).c), q[3], q[3] + 32] : [q[2], q[2] + 8, q[4], q[4] + 8]));
  const spillFloor = (x, z) => ["use", Object.assign([...tiles(0, 0, 8, 8, 1), ["b", 0, 11, 4, 8, 12, 8, "conc"]], { nm: "Overflow Splitter", box: [8, 14, 8] }), x, 0, z];
  const asParts = (m) => [
    ...m.b.map(([d, ...q]) => ["belt", d, q.slice(0, -1), q.at(-1)]),
    ...m.s.map(([d, x, z, kind]) => (kind === "smart" ? ["split4", x, HIGH[d], z, 1] : kind === "merger" ? merge(x, d, z) : split(x, d, z))),
    ...m.l.map((q) => ["lift", ...q]),
  ];
  // The way out for the storage belt of a building: along the front, then through the first gate at the left, 5 m up.
  // The storage belt goes through the gate at the second place of a merger.
  const OUTZ = 6,
    way = (x, v) => belt(2, v, [x, -4], [-4, -4], [-4, OUTZ], [-RIM, OUTZ]);
  // A building with one of the factory designs. W is its width. The last aisle is 8 m, and the end product comes down there onto the storage belt.
  const building = (id, i, extra, W) => {
    const base = withStorage(id, i, extra),
      end = base.stamps.at(-1),
      ex = end[0] + wide(stamped(end).c),
      dx = W - 8 - ex,
      D = Math.max(...base.stamps.map((u) => u[1])) + 32,
      m = { b: [], s: [], l: [] },
      made = base.rate,
      z = end[1] + 30;
    // The belts and splitters in the aisles, but not the storage belts of the design. Those go to the other side here.
    for (const o of base.outs) for (const [k, l] of Object.entries(spillAt(o.x, o.z, o.v, o.w))) m[k].push(...l);
    const s = { ...base };
    for (const q of base.more.l) if (!m.l.some((l) => l[0] === q[0] && l[1] === q[1])) m.l.push(q);
    for (const q of base.more.b) if (q[0] === 0) m.b.push(q);
    m.b.push([1, [ex, z], [ex + 2, z], made]);
    m.l.push([ex + 3, z, 1, 2, made]);
    const trunk = gather(m, [...base.outs.map((o) => ({ ...o, a: o.z - 2, b: o.z - 6 })), { x: ex, w: made, b: z - 1 }], -4, -1),
      { stamps, ins } = fromDesign(id, s, dx),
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
        way(trunk.at[0] + dx, trunk.v),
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
    rows.forEach(([id, n], k) => {
      const it = sized(itemOf(id), SIZES[itemOf(id).c] ? n : undefined),
        x = ax - wide(it.c),
        z = 32 * k + 30,
        v = it.o;
      p.push(stamp(id, x, 32 * k, n));
      ins.push({ item: "Iron Ingot", v: flow(it).i["Iron Ingot"], z: 32 * k + 2, x });
      // The product comes down beside the storage belt and joins it from the side. The last row starts the belt.
      const last = k === rows.length - 1;
      m.b.push([1, [ax, z], [ax + (last ? 2 : 5), z], v]);
      m.l.push([ax + (last ? 3 : 6), z, 1, 2, v]);
      if (!last) m.s.push([2, ax + 3, z, "merger"]);
      outs.push({ x: ax, w: v, a: z + 2, b: z - (last ? 1 : 2), name: it.n });
    });
    const trunk = gather(m, outs, -4, -1);
    return {
      W,
      D: 96,
      ins,
      out: trunk.v,
      store: outs.map((o) => [o.name, o.w]),
      p: [...p, ...fill(0, 0, W, 96, area(p)), ...asParts(m), way(trunk.at[0], trunk.v), ...ins.map((q) => belt(0, q.v, [-RIM, q.z], [q.x, q.z]))],
    };
  };
  const BUILT = {
    plating: building("smart-plating", 1, {}, 112),
    framework: building("versatile-framework", 0, { "steel-beam": 1 }, 96),
    wiring: building("automated-wiring", 0, { "steel-pipe": 1 }, 80),
    basic: basic(),
  };
  const need = (k, item) => BUILT[k].ins.filter((q) => q.item === item).reduce((a, q) => a + q.v, 0),
    IRON = { framework: need("framework", "Iron Ingot"), plating: need("plating", "Iron Ingot"), basic: need("basic", "Iron Ingot") },
    COPPER = need("wiring", "Copper Ingot"),
    BEAMS = need("framework", "Steel Ingot"),
    PIPES = need("wiring", "Steel Ingot"),
    STEEL = BEAMS + PIPES,
    LEFT = IRON.plating + IRON.basic;
  // The smelters. The middle aisle is 24 m, from x = -12 to 12, and the four rows on each side are at z = 0 to 128. The ore comes from the back.
  // All ingots use one rack. Thus each smelter is at a place where its belt does not have to pass the belt of a different one.
  const HALF = 44,
    BACK = 136,
    smeltP = [
      stamp("iron-ingot", 12, 0, 4, IRON.framework / 120),
      stamp("steel-ingot", 12, 32, 3, STEEL / 240),
      stamp("steel-ingot", 12, 64, 3, STEEL / 240),
      stamp("copper-ingot", 12, 96, 4, COPPER / 120),
      turnedTo([stamp("iron-ingot", 12, 64, 4, IRON.plating / 120), stamp("iron-ingot", 12, 96, 4, IRON.basic / 120)], 0, 192, 2),
    ],
    smeltFloor = fill(-HALF, 0, HALF, 128, [
      [12, 44, 0, 128],
      [-44, -12, 64, 128],
    ]),
    oreP = [
      belt(0, COPPER, [10, BACK], [10, 98], [12, 98]),
      // The coal is 5 m up, thus it goes over the iron ore.
      belt(2, STEEL, [6, BACK], [6, 96]),
      split(6, 2, 94),
      belt(2, STEEL / 2, [8, 94], [9, 94]),
      lift(10, 94, 2, 0, STEEL / 2),
      belt(0, STEEL / 2, [11, 94], [12, 94]),
      belt(2, STEEL / 2, [6, 92], [6, 62], [9, 62]),
      lift(10, 62, 2, 0, STEEL / 2),
      belt(0, STEEL / 2, [11, 62], [12, 62]),
      belt(0, STEEL, [2, BACK], [2, 68]),
      split(2, 0, 66),
      belt(0, STEEL / 2, [4, 66], [12, 66]),
      belt(0, STEEL / 2, [2, 64], [2, 34], [12, 34]),
      belt(0, IRON.framework, [-2, BACK], [-2, 2], [12, 2]),
      belt(0, LEFT, [-8, BACK], [-8, 128]),
      split(-8, 0, 126),
      belt(0, IRON.plating, [-10, 126], [-12, 126]),
      belt(0, IRON.basic, [-8, 124], [-8, 94], [-12, 94]),
    ],
    // The ingots leave through the gates, on the upper deck.
    outR = (z, v) => belt(1, v, [HALF, z], [HALF + RIM, z]),
    smeltOut = [outR(30, IRON.framework), outR(62, STEEL / 2), outR(94, STEEL / 2), outR(126, COPPER), turnedTo([outR(94, IRON.plating), outR(126, IRON.basic)], 0, 192, 2)];
  const smeltShell = (show) => {
    const s = shell(2 * HALF, 128, 1, { front: "wwgggww", back: "wwgggww", left: rowSides(4), right: rowSides(4) }, {}, show);
    return { all: [turnedTo(s.all, -HALF, 0, 0)], seen: [turnedTo(s.seen, -HALF, 0, 0)] };
  };
  const sidesOf = ({ W, D }, show) =>
    shell(
      W,
      D,
      2,
      { front: "w".repeat(W / 16), back: "w".repeat(W / 16), left: rowSides(D / 32), right: "ww".repeat(D / 32) },
      Object.fromEntries(["front", "back", "left", "right"].map((k) => [k, "w".repeat((k === "left" || k === "right" ? D : W) / 16)])),
      show,
    );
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
        [h.floor, "1 m foundation, for the rest of the floor"],
        [h.lift, "Conveyor lift"],
        [by["Overflow Splitter"], "Conveyor Lift Floor Hole, for the lift down through each Overflow Splitter"],
        [h.split4, "Splitter"],
        [h.merge4, "Merger"],
        [joints(all), JOINT],
      ].filter(([n]) => n),
    };
  };
  // A piece that hides its walls or its roof has a note, because the number on the card is then not the number in the model.
  const hide = (uses, show) =>
    uses.map(([q, n]) => [q, n, ...((show !== "Roofs" && n === "Factory Roof") || (show === "Machines" && /^Factory (Wall|Gate|Corner)$/.test(n)) ? ["hidden now"] : [])]);
  const power = (list) => {
    let mw = 0;
    const add = (l) => {
      for (const [t, ...a] of l)
        if (t === "use" && Array.isArray(a[0])) add(a[0]);
        else if (t === "blueprint") {
          const it = sized(itemOf(a[0]), a[5]),
            c = BLUEPRINTS[it.c],
            // The part of its full output that a smelter blueprint makes.
            share = a[3].O / it.o;
          for (const [k, u] of Object.entries(it.s)) mw += powerAt(MW[c.m.find((m) => m.id === k).k], clock(u) * (/ Ingot$/.test(it.n) ? share : 1));
        }
    };
    add(list);
    return Math.round(mw);
  };
  const speed = (v) => Math.round(100 * v) + "%";
  // One building as a design of its own.
  const one = (k, show, text) => {
    const b = BUILT[k],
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
      make: (s) => one(k, s, text),
      ...text(b),
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...b.p, ...sh.all])),
      facts: [
        ...Object.entries(b.ins.reduce((o, q) => ({ ...o, [q.item]: (o[q.item] || 0) + q.v }), {})).map(([n, v]) => [`${n} In`, `${num2(v)}/min`]),
        ...b.store.map(([n, v]) => [`${n} to storage`, `${num2(v)}/min`]),
        ["Power", `${power(b.p)} MW`],
        ["Ground you need", `${b.W + 16} × ${b.D + 16} m`],
        ["Unlocks at", "Tier 4, and caterium research in the MAM"],
      ],
      p: [...b.p, ...sh.seen],
      l: [],
      t: [...b.ins.map((q) => [`${q.item} In`, -RIM, 3, q.z]), ["Storage belt Out", -RIM, 8, OUTZ + 1]],
    };
  };
  const IRONNOTE = "What the next row doesn't take goes to storage, and so does the end product.";
  const TEXT = {
    plating: (b) => ({
      n: "Smart Plating Hall",
      use: `Makes ${num2(b.made)} smart plating/min, 1,000 in a little over four hours.`,
      steps: ["Stamp the last row first, then the aisle with its Overflow Splitters, then the two rows before it.", "Bring in the iron ingots at the gates where the rows start."],
      how: `${IRONNOTE} There's room for a second Reinforced Plate Assembler before the first one.`,
    }),
    framework: (b) => ({
      n: "Versatile Framework Hall",
      use: `Makes ${num2(b.made)} versatile frameworks/min, 1,000 in a bit over three hours.`,
      steps: [
        "Stamp the last row first, then the aisle with its Overflow Splitters, then the two rows before it.",
        "Bring in the iron ingots and the steel ingots at the gates where the rows start.",
      ],
      how: `${IRONNOTE} The steel beam row has one more constructor than it needs, because you build with a lot of them.`,
    }),
    wiring: (b) => ({
      n: "Automated Wiring Hall",
      use: `Makes ${num2(b.made)} automated wiring/min with one assembler, 100 in 40 minutes.`,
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
      how: "To add concrete or copper sheets, put another row behind these three and make the building 32 m longer.",
    }),
  };
  const smelting = (show) => {
    const sh = smeltShell(show),
      p = [...smeltP, ...smeltFloor, ...oreP, ...smeltOut];
    return {
      n: "Smelting Hall",
      ex: 1,
      open: 0,
      routes: 0,
      az: 2.5,
      el: 0.46,
      dist: 215,
      cx: 0,
      cy: 6,
      cz: 64,
      opts: [["Show", SHOW, show]],
      make: smelting,
      use: "All the smelting, with the ore down the middle and the ingots out at both sides. Each building has its own iron, so nothing has to be balanced.",
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...p, ...sh.all])),
      facts: [
        ["Iron Ore In", `${num2(LEFT + IRON.framework + STEEL)}/min, on 3 belts`],
        ["Coal In", `${num2(STEEL)}/min`],
        ["Copper Ore In", `${num2(COPPER)}/min`],
        ["Iron ingots", `${num2(IRON.plating)}, ${num2(IRON.framework)} and ${num2(IRON.basic)}/min`],
        ["Steel ingots", `${num2(STEEL)}/min`],
        ["Copper ingots", `${num2(COPPER)}/min`],
        ["Power", `${power(p)} MW`],
        ["Ground you need", `${2 * HALF + 16} × 144 m`],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Stamp the smelters and foundries on both sides of the aisle, with their inputs toward it.",
        `Set the smelters to these speeds: ${speed(IRON.plating / 120)} for smart plating, ${speed(IRON.framework / 120)} for the versatile frameworks, ${speed(IRON.basic / 120)} for the basic parts, and ${speed(COPPER / 120)} for the copper. Leaving them at 100% works too.`,
        "Lay the ore belts in the order you see here. Each one turns off before the next, so they never cross. The coal runs 5 m up, over the iron ore.",
      ],
      how: "Two places next to the iron are free, for concrete or more ingots. When you get trains, only this building changes: bring the ore to the same five belts.",
      p: [...p, ...sh.seen],
      l: [
        ["For the versatile frameworks", "", 28, 14, 16],
        ["For the smart plating", "", -28, 14, 112],
        ["For the basic parts", "", -28, 14, 80],
      ],
      t: [
        [`Copper Ore In, ${num2(COPPER)}`, 10, 3, BACK],
        [`Coal In, ${num2(STEEL)}`, 6, 8, BACK],
        [`Iron Ore In, ${num2(STEEL)}`, 2, 3, BACK],
        [`Iron Ore In, ${num2(IRON.framework)}`, -2, 3, BACK],
        [`Iron Ore In, ${num2(LEFT)}`, -8, 3, BACK],
      ],
    };
  };
  // The whole site. A stack of two racks is on both sides of the smelters: the storage belt is on the first one and the ingots are on the second one.
  const site = (show) => {
    const X0 = HALF + RIM,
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
      // The ingots come out of a smelter at z on the height of rack 2, and go down to a row from the splitter at z.
      from = (z, v) => belt(1, v, [X0, z], [X0 + 2, z]),
      down = (z, v) => lift(X0 + 7, z, 1, 0, v),
      // A splitter that is turned sideways, on a Short Belt Rack without a belt: it sends the ingots both ways. v is what goes toward -z.
      both = (z, v) => [split(T, 1, z), belt(1, v, [T, z - 2], [T, z - 6])],
      keep = (z, v) => belt(2, v, [X0 + 8, z], [X0 + 6, z]),
      // The steel is balanced: a part of the second foundry goes to the pipes, and the rest joins the first one.
      rest = STEEL / 2 - PIPES,
      extra = R[0].out + R[1].out,
      right = [
        at(2, 0, "split"),
        at(2, 8, "rack", -1, IRON.framework),
        at(2, 24, "merge"),
        at(2, 32, "split"),
        at(2, 40, "rack", -1, beams),
        at(2, 56, "merge"),
        at(2, 64, "short", -1, rest),
        at(2, 72, "rack", -1, rest),
        at(2, 88, "short"),
        ...both(94, rest),
        at(2, 96, "split"),
        at(2, 120, "merge"),
        at(2, 128, "split"),
        at(2, 136, "rack", 1, wire[1]),
        at(2, 152, "short", 1, wire[1]),
        at(2, 160, "split"),
        from(30, IRON.framework),
        from(62, STEEL / 2),
        from(94, STEEL / 2),
        from(126, COPPER),
        down(2, IRON.framework),
        down(34, beams),
        down(98, PIPES),
        down(130, wire[0]),
        down(162, wire[1]),
        // Rack 1. Behind the last storage belt, it only holds up rack 2.
        ...[120, 136, 152].map((z) => at(1, z, "rack")),
        keep(96 + OUTZ, R[1].out),
        keep(OUTZ, R[0].out),
        at(1, 96, "merge"),
        ...[80, 64, 48, 32, 16].map((z) => at(1, z, "rack", -1, R[1].out)),
        at(1, 8, "short", -1, R[1].out),
        at(1, 0, "merge"),
        at(1, -8, "short", -1, extra),
        ["use", rack("turn", -1, extra), X0 + 8, 0, -8, 2],
      ],
      left = [
        at(2, 0, "split"),
        at(2, 8, "rack", -1, plate),
        at(2, 24, "short", -1, plate),
        at(2, 32, "split"),
        ...[40, 56, 72].map((z) => at(2, z, "rack", -1, IRON.plating)),
        at(2, 88, "merge"),
        at(2, 96, "split"),
        at(2, 104, "rack", -1, bp),
        at(2, 120, "short"),
        ...both(126, bp),
        at(2, 128, "split"),
        at(2, 136, "rack", 1, bs),
        at(2, 152, "short", 1, bs),
        at(2, 160, "split"),
        from(94, IRON.plating),
        from(126, IRON.basic),
        down(2, plate),
        down(34, rotor),
        down(98, bp),
        down(130, br),
        down(162, bs),
        keep(OUTZ, L[0].out),
        keep(96 + OUTZ, L[1].out),
        at(1, 0, "merge"),
        ...[8, 24, 40, 56, 72].map((z) => at(1, z, "rack", 1, L[0].out)),
        at(1, 88, "short", 1, L[0].out),
        at(1, 96, "merge"),
        ...seq(6, (i) => at(1, 104 + 16 * i, "rack", 1, L[0].out + L[1].out)),
        at(1, 200, "turn", 1, L[0].out + L[1].out),
      ],
      // The rack along the front of the smelters. The storage belts of the two sides meet in front of the hub, in a merger that is turned sideways.
      along = (x, kind, d, v) => ["use", rack(kind, d, v), x, 0, -8, 1],
      front = [
        along(-52, "rack", 1, L[0].out + L[1].out),
        along(-36, "short"),
        ...seq(5, (i) => along(-28 + 16 * i, "rack", -1, extra)),
        belt(2, L[0].out + L[1].out, [-36, -12], [-32, -12]),

        merge(-30, 2, -12),
      ],
      total = [...R, ...L].reduce((a, b) => a + b.out, 0),
      HUBZ = -24,
      h = hub(16, 2),
      // The storage hub without its stop. It grows away from the factory.
      hubP = h.p.filter((q) => q[0] !== "path" && q[1] !== "platform"),
      halls = (which) =>
        [
          [R, 0],
          [L, 2],
        ].map(([l, q]) =>
          turnedTo(
            l.map((b, i) => turnedTo(which(b), HX, 96 * i, 0)),
            0,
            q ? 192 : 0,
            q,
          ),
        ),
      core = [
        ...smeltP,
        ...smeltFloor,
        ...oreP,
        ...smeltOut,
        ...right,
        turnedTo(left, 0, 192, 2),
        ...front,
        lift(-30, -15, 2, 0, total),
        belt(0, total, [-30, -16], [-30, -18], [-28, -22], [-28, HUBZ]),
        turnedTo(hubP, 0, HUBZ, 1),
        ...tiles(-X0 - 8, HUBZ, X0 + 8, -8, 1, "path"),
        ...[X0, -X0 - 8].flatMap((x) => tiles(x, -8, x + 8, 200, 1, "path")),
        ...halls((b) => b.p),
      ],
      walls = (k) => [...smeltShell(show)[k], ...halls((b) => sidesOf(b, show)[k])],
      mw = power(core);
    return {
      n: "Phase 2 Factory",
      ex: 1,
      open: 0,
      routes: 0,
      az: 2.75,
      el: 0.66,
      dist: 500,
      cx: -8,
      cy: 0,
      cz: 72,
      opts: [["Show", SHOW, show]],
      make: site,
      use: "All three parts from ore. Everything is made a little faster than it's used, and the rest goes to the Storage Hub in front.",
      ...((q) => ({ ...q, uses: hide(q.uses, show) }))(lists([...core, ...walls("all")])),
      facts: [
        ["Smart plating", `${num2(BUILT.plating.made)}/min, 1,000 in 4 h 10 min`],
        ["Versatile frameworks", `${num2(BUILT.framework.made)}/min, 1,000 in 3 h 20 min`],
        ["Automated wiring", `${num2(BUILT.wiring.made)}/min, 100 in 40 min`],
        ["Iron ore", `${num2(LEFT + IRON.framework + STEEL)}/min`],
        ["Coal", `${num2(STEEL)}/min`],
        ["Copper ore", `${num2(COPPER)}/min`],
        ["Power", `${mw} MW, without the miners`],
        ["Fastest belt in the factory", "Mk.3"],
        ["Ground you need", "360 × 272 m"],
        ["Unlocks at", "Tier 4, and caterium research in the MAM"],
      ],
      steps: [
        "Start with the Smart Plating Hall and its smelter, because that part takes the longest.",
        'Run the <a href="#logistics">racks</a> between the buildings, two high. The storage belt goes on the first one, and the ingots go on the second one.',
        "Put the Storage Hub in front, at the end of the storage belt, and finish in a Sink.",
        "Add the other buildings one at a time. None of them needs another one, only its ingots.",
        "Put up the walls and roofs last, or leave them off.",
      ],
      how: 'Keep it after Phase 2: Phase 3 takes another 1,000 smart plating, 2,500 versatile frameworks and 500 automated wiring. The Storage Hub here has 16 bays, and the factory makes 14 items. To use the storage at your Hub Home instead, take the belt there over a <a href="#logistics" data-go="logistics bridge ">Belt Bridge</a>.',
      p: [...core, ...walls("seen")],
      l: [
        ["Smelting Hall", "", 0, 20, 96],
        ["Versatile Framework Hall", "", HX + 48, 36, 32],
        ["Automated Wiring Hall", "", HX + 40, 36, 144],
        ["Smart Plating Hall", "", -HX - 56, 36, 160],
        ["Basic Parts Hall", "", -HX - 24, 36, 48],
        ["Storage Hub", "", 0, 38, HUBZ - 16],
      ],
      t: [
        ["Ore and coal In", 0, 4, BACK + 2],
        ["Ingots", T, 14, 48],
        ["Storage belt", 20, 8, -12],
      ],
    };
  };
  PHASE2.phase2 = site("Walls");
  PHASE2.smeltb = smelting("Machines");
  for (const k of ["plating", "framework", "wiring", "basic"]) PHASE2[k + "b"] = one(k, "Machines", TEXT[k]);
}

export { PHASE2 };
