import { machinePower } from "satisfactory-blueprint-viewer/plan";
import { RC, isFluid, makes } from "./2-recipes.js";

// Units are meters. x runs along the belts, z runs front to back. deep is the depth of a blueprint that is not a square.
// Level 0 is the lower deck (y=1). Level 1 is the upper deck (y=12). Level 2 is a belt level between them (y=6). Level 7 (y=4) is only for a pipe that goes over a different pipe: two junctions need 2 m, and the pipe between them 1 m. Level 4 (y=5) is only for the upper openings of a train platform.
// Fluids always go on the floor, because each meter up costs head lift. The openings of the machines are the real ones, from the public modding project.
// The name of a blueprint is the machine that makes the product. If there is more than one version, put a word before it.
// Machine kinds: e = smelter, f = foundry, c = constructor, a = assembler, n = manufacturer, r = refinery, b = blender, s = splitter, m = merger, p = power pole.
// A lift is [x, z] from level 0 to level 1, or [x, z, from, to]. A belt with 'pipe' as its last entry is a pipe.
const MACHINE = { e: "SmelterMk1", f: "FoundryMk1", c: "ConstructorMk1", a: "AssemblerMk1", n: "ManufacturerMk1", r: "OilRefinery", b: "Blender" },
  // The power of each machine at 100%.
  MW = Object.fromEntries(Object.entries(MACHINE).map(([k, type]) => [k, machinePower(type)])),
  HIGH = [1, 12, 6, 3, 5, 18, 24, 4];
const con = (id, d, x, z) => ({ id, k: "c", d, x, z, w: 8, l: 10, h: 8.5 });
const asm = (id, d, x, z) => ({ id, k: "a", d, x, z, w: 9, l: 16, h: 11 });
const spl = (d, x, z) => ({ k: "s", d, x, z, w: 4, l: 4, h: 2 }),
  mer = (d, x, z) => ({ k: "m", d, x, z, w: 4, l: 4, h: 2 }),
  pole = (d, x, z) => ({ k: "p", d, x, z, w: 1, l: 1, h: 7 });
const row4 = [4, 12, 20, 28];
// A lane from one side of a blueprint to the other, through a splitter or a merger at each x.
const lane = (d, z, xs, W) => {
  const ends = [0, ...xs.flatMap((x) => [x - 2, x + 2]), W];
  return [...xs, W].map((_, i) => [d, [ends[2 * i], z], [ends[2 * i + 1], z]]).filter(([, [x0], [x1]]) => x1 > x0);
};
const upto = (n, k, f) => Array.from({ length: n }, (_, i) => f(k * i, i));
// The smallest layouts have one floor. The splitters and the mergers are as near to the machines as players put them in the game, and the product
// leaves on the floor at the back (lane 2). A second input comes in 5 m above the first one (lane 3), with a lift right on each machine.
// xs are the places of the machines. Each of the parts in b and l has what it carries, which goes to CARRY below.
const compact = ({ of, note, k, box, xs, W, deep, z, ends: [front, back], two, out = 0, poles }) => {
  const ids = xs.map((_, i) => k + (i + 1)),
    one = two ? -2 : 0,
    far = deep - 2,
    lanes = [
      ...lane(0, 2, xs.map((x) => x + one), W).map((q) => [q, "L1"]), // prettier-ignore
      ...(two ? lane(2, 2, xs.map((x) => x + 2), W).map((q) => [q, "L3"]) : []), // prettier-ignore
      ...lane(0, far, xs.map((x) => x + out), W).map((q) => [q, "O"]), // prettier-ignore
    ],
    parts = xs.flatMap((x, i) => [
      [[0, [x + one, 3], [x + one, z - front]], `in ${ids[i]}${two ? " 0" : ""}`],
      [[0, [x + out, z + back], [x + out, far - 1]], "out " + ids[i]],
    ]);
  return {
    name: of,
    note,
    w: W,
    deep,
    lanes: { belt: [1, 3], made: 2 },
    m: [
      ...xs.map((x, i) => ({ id: ids[i], k, d: 0, x, z, ...box })),
      ...xs.map((x) => spl(0, x + one, 2)),
      ...(two ? xs.map((x) => spl(2, x + 2, 2)) : []),
      ...xs.map((x) => mer(0, x + out, far)),
      ...poles.map((p) => pole(0, ...p)),
    ],
    b: [...lanes, ...parts].map(([q]) => q),
    l: two ? xs.map((x) => [x + 2, 5, 2, 0]) : [],
    carry: { b: [...lanes, ...parts].map(([, flow]) => flow), l: two ? ids.map((id) => `in ${id} 1`) : [] },
  };
};
// The Constructor and the Assembler come in sizes. n is the number of machines.
const conRow = (n) => ({
  ...compact({
    of: "Constructor x" + n,
    note: n > 1 ? n + " constructors side by side, between the lane that feeds them and the lane that takes the product." : "One constructor on a strip 8 m wide.",
    ...{ k: "c", box: { w: 8, l: 10, h: 8.5 }, xs: row4.slice(0, n), W: 8 * n, deep: 16, z: 8, ends: [3, 3] },
    // In front of the lane, in the gap between two splitters.
    poles: n > 1 ? upto(Math.ceil(n / 2), 16, (x) => [Math.min(x + 8, 8 * n - 0.5), 0.5]) : [[0.5, 0.5]],
  }),
  of: "Constructor",
});
const asmRow = (n) => ({
  ...compact({
    of: "Assembler x" + n,
    note: (n > 1 ? "Two assemblers" : "One assembler") + " with a lane for each part. The second lane is 5 m above the first one, with a lift right on each machine.",
    ...{ k: "a", box: { w: 9, l: 16, h: 11 }, xs: n > 1 ? [6, 18] : [8], W: 8 * n + 8, deep: 24, z: 12, ends: [6, 5], two: true },
    poles: [n > 1 ? [12, 12] : [1.5, 12]],
  }),
  of: "Assembler",
});
const BLUEPRINTS = {
  smelt: compact({
    of: "Smelter",
    note: "Four smelters side by side, between the lane that feeds them and the lane that takes the ingots.",
    ...{ k: "e", box: { w: 5, l: 10, h: 8.5 }, xs: [3, 9, 15, 21], W: 24, deep: 16, z: 8, ends: [3, 2] },
    poles: [
      [6, 0.5],
      [18, 0.5],
    ],
  }),
  found: compact({
    of: "Foundry",
    note: "Three foundries with a lane for each input. The second lane is 5 m above the first one, with a lift right on each machine.",
    ...{ k: "f", box: { w: 10, l: 10, h: 9 }, xs: [6, 16, 26], W: 32, deep: 24, z: 11, ends: [3, 2], two: true, out: -2 },
    poles: [
      [11, 18.5],
      [21, 18.5],
    ],
  }),
  one: conRow(4),
  one1: conRow(1),
  one2: conRow(2),
  one3: conRow(3),
  two: {
    name: "Screw and Cable Constructor",
    lanes: { made: 2 },
    deck: [8, 32],
    note: "Each pair of lower machines feeds one machine above it.",
    m: [
      ...row4.map((x, i) => con("c" + (i + 1), 0, x, 15)),
      con("u1", 1, 8, 21),
      con("u2", 1, 24, 21),
      ...row4.map((x) => spl(0, x, 2)),
      mer(0, 8, 24),
      mer(0, 24, 24),
      mer(1, 16, 11),
      mer(0, 16, 30),
      pole(0, 8, 7),
      pole(0, 24, 7),
      pole(1, 13.4, 20),
    ],
    b: [
      ...lane(0, 2, row4, 32),
      ...row4.map((x) => [0, [x, 4], [x, 10]]),
      [0, [4, 20], [4, 24], [6, 24]],
      [0, [12, 20], [12, 24], [10, 24]],
      [0, [20, 20], [20, 24], [22, 24]],
      [0, [28, 20], [28, 24], [26, 24]],
      [1, [8, 16], [8, 11], [14, 11]],
      [1, [24, 16], [24, 11], [18, 11]],
      [1, [16, 13], [16, 26]],
      [0, [0, 30], [14, 30]],
      [0, [18, 30], [32, 30]],
    ],
    l: [
      [8, 27],
      [24, 27],
      [16, 27, 1, 0],
    ],
  },
  screw: {
    name: "Plate and Rotor Assembler",
    lanes: { made: 2 },
    deck: [0, 32],
    note: "Two screw constructors upstairs share one rod constructor, next to the assembler.",
    m: [
      con("c1", 0, 6.5, 15),
      con("c2", 0, 15, 15),
      con("c3", 0, 23, 15),
      con("u1", 1, 17, 18),
      con("u2", 1, 28, 18),
      asm("a1", 1, 8.5, 16),
      spl(0, 15, 2),
      spl(0, 15, 7),
      mer(0, 6.5, 24),
      spl(1, 23, 8),
      mer(1, 17, 26),
      mer(0, 3, 30),
      pole(0, 1.2, 15),
      pole(0, 29, 15),
      pole(1, 14.5, 5.5),
    ],
    b: [
      [0, [0, 2], [13, 2]],
      [0, [17, 2], [32, 2]],
      [0, [15, 4], [15, 5]],
      [0, [15, 9], [15, 10]],
      [0, [13, 7], [6.5, 7], [6.5, 10]],
      [0, [17, 7], [23, 7], [23, 10]],
      [0, [6.5, 20], [6.5, 22]],
      [0, [15, 20], [15, 24], [8.5, 24]],
      [1, [6.5, 26], [6.5, 24]],
      [1, [23, 20], [23, 10]],
      [1, [21, 8], [17, 8], [17, 13]],
      [1, [25, 8], [28, 8], [28, 13]],
      [1, [17, 23], [17, 24]],
      [1, [28, 23], [28, 26], [19, 26]],
      [1, [15, 26], [10.5, 26], [10.5, 24]],
      [1, [8.5, 8], [8.5, 4.5], [3, 4.5], [3, 26]],
      [0, [0, 30], [1, 30]],
      [0, [5, 30], [32, 30]],
    ],
    l: [
      [6.5, 27],
      [23, 21],
      [3, 27, 1, 0],
    ],
  },
  frame: {
    name: "Modular Frame Assembler",
    lanes: { made: 2 },
    deck: [0, 32],
    note: "The whole chain from ingots, on two decks. This is the only blueprint that makes just one thing.",
    m: [
      con("c1", 0, 5.5, 15),
      con("c2", 0, 16, 15),
      con("c3", 0, 26, 15),
      { ...con("c4", 1, 16.5, 28), w: 10, l: 8 },
      asm("a1", 1, 7.5, 12),
      asm("a2", 1, 23, 16),
      spl(0, 16, 2),
      spl(0, 16, 7),
      mer(0, 23, 30),
      pole(0, 11, 15),
      pole(0, 21, 15),
      pole(1, 29.8, 16),
    ],
    b: [
      [0, [0, 2], [14, 2]],
      [0, [18, 2], [32, 2]],
      [0, [16, 4], [16, 5]],
      [0, [16, 9], [16, 10]],
      [0, [14, 7], [5.5, 7], [5.5, 10]],
      [0, [18, 7], [26, 7], [26, 10]],
      [0, [26, 20], [26, 27]],
      [1, [25, 28], [21.5, 28]],
      [1, [11.5, 28], [9.5, 28], [9.5, 20]],
      [1, [16, 20], [16, 4], [21, 4], [21, 8]],
      [1, [7.5, 4], [7.5, 1.2], [25, 1.2], [25, 8]],
      [0, [23, 26], [23, 28]],
      [0, [0, 30], [21, 30]],
      [0, [25, 30], [32, 30]],
    ],
    l: [
      [5.5, 21],
      [16, 21],
      [26, 28],
      [23, 25, 1, 0],
    ],
  },
  parts: asmRow(2),
  parts1: asmRow(1),
  oil: {
    name: "Refinery",
    lanes: { pipe: [1], out: 2 },
    deck: [24, 32],
    note: "Three refineries on one crude oil pipe. The residue goes out through a pipe at the back.",
    m: [
      ...[5.5, 16, 26.5].map((x, i) => ({ id: "r" + (i + 1), k: "r", d: 0, x, z: 13, w: 10, l: 22, h: 30 })),
      ...[3.5, 14, 24.5].map((x) => mer(1, x, 30)),
      pole(0, 5.5, 26.5),
      pole(0, 21, 26.5),
    ],
    b: [
      [0, [0, 1], [32, 1], "pipe"],
      [0, [0, 30], [32, 30], "pipe"],
      ...[7.5, 18, 28.5].map((x) => [0, [x, 24], [x, 30], "pipe"]),
      ...[7.5, 18, 28.5].map((x) => [0, [x, 1], [x, 2], "pipe"]),
      ...[3.5, 14, 24.5].map((x) => [1, [x, 26], [x, 28]]),
      [1, [0, 30], [1.5, 30]],
      [1, [5.5, 30], [12, 30]],
      [1, [16, 30], [22.5, 30]],
      [1, [26.5, 30], [32, 30]],
    ],
    l: [3.5, 14, 24.5].map((x) => [x, 25]),
  },
  mixed: {
    name: "Belt and Pipe Refinery",
    lanes: { belt: [3], pipe: [1], out: 2 },
    deck: [25, 32],
    note: "Two refineries lying sideways, for recipes that need a belt and a pipe. The pipes stay on the floor, and the belts come in above them, with a lift right on each machine.",
    m: [
      ...[9, 19].map((z, i) => ({ id: "r" + (i + 1), k: "r", d: 0, x: 17, z, w: 22, l: 10, h: 30 })),
      spl(2, 2, 2),
      spl(2, 2, 11),
      mer(1, 24, 30),
      mer(1, 29, 30),
      // Not in line with a pipe, which goes on to the next row between the poles.
      pole(0, 29.5, 4.6),
      pole(0, 4, 25),
    ],
    b: [
      [2, [4, 2], [32, 2]],
      [2, [2, 4], [2, 9]],
      [2, [2, 13], [2, 21], [4, 21]],
      [0, [0, 2], [32, 2], "pipe"],
      [0, [2, 2], [2, 17], [6, 17], "pipe"],
      [0, [2, 7], [6, 7], "pipe"],
      [1, [29, 12], [29, 28]],
      [2, [29, 22], [29, 25], [25, 25]],
      [1, [24, 26], [24, 28]],
      [0, [28, 7], [31, 7], [31, 30], "pipe"],
      [0, [28, 17], [31, 17], "pipe"],
      [0, [0, 30], [32, 30], "pipe"],
      [1, [0, 30], [22, 30]],
      [1, [26, 30], [27, 30]],
      [1, [31, 30], [32, 30]],
    ],
    l: [
      [5, 11, 2, 0],
      [5, 21, 2, 0],
      [29, 11],
      [29, 21, 0, 2],
      [24, 25, 2, 1],
    ],
  },
  maker: {
    name: "Manufacturer",
    deck: [24, 32],
    note: "One manufacturer turned sideways, so all four input lanes reach its front. Lanes 3 and 4 sit 5 m above lanes 1 and 2.",
    m: [{ id: "n1", k: "n", d: 0, x: 18, z: 14, w: 20, l: 18, h: 12 }, spl(0, 6, 2), spl(2, 2, 2), spl(0, 6, 30), spl(2, 2, 30), mer(1, 30, 30), pole(0, 30, 6), pole(0, 4, 25)],
    b: [
      [0, [0, 2], [4, 2]],
      [0, [8, 2], [32, 2]],
      [2, [4, 2], [32, 2]],
      [0, [6, 4], [6, 8], [8, 8]],
      [2, [2, 4], [2, 11]],
      [0, [3, 12], [8, 12]],
      [2, [2, 28], [2, 17]],
      [0, [3, 16], [8, 16]],
      [0, [6, 28], [6, 20], [8, 20]],
      [0, [8, 30], [32, 30]],
      [2, [4, 30], [32, 30]],
      [0, [0, 30], [4, 30]],
      [0, [28, 14], [30, 14], [30, 24]],
      [1, [30, 26], [30, 28]],
      [1, [0, 30], [28, 30]],
    ],
    l: [
      [2, 12, 2, 0],
      [2, 16, 2, 0],
      [30, 25],
    ],
  },
  blend: {
    name: "Blender",
    lanes: { belt: [3, 4], pipe: [1, 2], out: 7 },
    deck: [24, 32],
    note: "One blender. The pipes run along the floor, and the belts come in above them, with a lift right on the machine. One pipe rises 3 m, only to cross the pipe that goes out.",
    m: [{ id: "b1", k: "b", d: 0, x: 16, z: 14, w: 16, l: 18, h: 15 }, spl(2, 7, 2), spl(2, 2, 30), mer(1, 30, 30), pole(0, 30, 6), pole(0, 12, 28)],
    b: [
      [2, [0, 2], [5, 2]],
      [2, [9, 2], [32, 2]],
      [2, [7, 4], [7, 7]],
      [2, [4, 30], [32, 30]],
      [2, [2, 28], [2, 12], [6, 12]],
      [0, [0, 2], [32, 2], "pipe"],
      [0, [4, 2], [4, 16], [8, 16], "pipe"],
      [0, [0, 30], [32, 30], "pipe"],
      [7, [6, 30], [6, 24], "pipe"],
      [0, [6, 24], [6, 20], [8, 20], "pipe"],
      [2, [26, 16], [30, 16], [30, 23]],
      [1, [30, 25], [30, 28]],
      [1, [0, 30], [28, 30]],
      [0, [24, 20], [27, 20], [27, 26], "pipe"],
      [0, [0, 26], [32, 26], "pipe"],
    ],
    l: [
      [7, 8, 2, 0],
      [7, 12, 2, 0],
      [6, 30, 0, 7, "pipe"],
      [6, 24, 7, 0, "pipe"],
      [25, 16, 0, 2],
      [30, 24, 2, 1],
    ],
  },
  // The blueprint in the Upgrades chapter. It needs the 40 m Mk.2 designer.
  rotor2: {
    name: "Rotor Assembler",
    size: 40,
    lanes: { made: 2 },
    deck: [0, 40],
    note: "Three rod constructors below feed three screw constructors and an assembler above.",
    m: [
      con("c1", 0, 10, 15),
      con("c2", 0, 20, 15),
      con("c3", 0, 30, 15),
      con("u1", 1, 18, 21),
      con("u2", 1, 27, 21),
      con("u3", 1, 36, 21),
      asm("a1", 1, 6.5, 20),
      spl(0, 10, 2),
      spl(0, 20, 2),
      spl(0, 30, 2),
      mer(0, 20, 24),
      mer(0, 30, 24),
      spl(1, 36, 30),
      spl(1, 27, 30),
      spl(1, 18, 30),
      mer(1, 27, 6),
      mer(1, 18, 6),
      mer(0, 6.5, 38),
      pole(0, 15, 15),
      pole(0, 25, 15),
      pole(1, 22.5, 11),
      pole(1, 31.5, 11),
    ],
    b: [
      [0, [0, 2], [8, 2]],
      [0, [12, 2], [18, 2]],
      [0, [22, 2], [28, 2]],
      [0, [32, 2], [40, 2]],
      [0, [10, 4], [10, 10]],
      [0, [20, 4], [20, 10]],
      [0, [30, 4], [30, 10]],
      [0, [10, 20], [10, 24], [18, 24]],
      [0, [20, 20], [20, 22]],
      [0, [22, 24], [28, 24]],
      [0, [30, 20], [30, 22]],
      [0, [32, 24], [36, 24], [36, 34]],
      [1, [36, 34], [36, 32]],
      [1, [36, 28], [36, 26]],
      [1, [34, 30], [29, 30]],
      [1, [27, 28], [27, 26]],
      [1, [25, 30], [20, 30]],
      [1, [18, 28], [18, 26]],
      [1, [16, 30], [12.5, 30], [12.5, 9.5], [8.5, 9.5], [8.5, 12]],
      [1, [36, 16], [36, 6], [29, 6]],
      [1, [27, 16], [27, 8]],
      [1, [25, 6], [20, 6]],
      [1, [18, 16], [18, 8]],
      [1, [16, 6], [4.5, 6], [4.5, 12]],
      [1, [6.5, 28], [6.5, 34]],
      [0, [0, 38], [4.5, 38]],
      [0, [8.5, 38], [40, 38]],
    ],
    l: [
      [36, 35],
      [6.5, 35, 1, 0],
    ],
  },
};
// The sizes of a blueprint, from one machine to the full number. An item in ITEMS always has the full size.
const SIZES = { one: ["one1", "one2", "one3", "one"], parts: ["parts1", "parts"] },
  wide = (c) => BLUEPRINTS[c].w || BLUEPRINTS[c].size || 32,
  // From the front to the back. size is the side of the designer, and a compact layout does not fill it.
  deepOf = (c) => BLUEPRINTS[c].deep || BLUEPRINTS[c].size || 32;
// What each belt and lift carries, in the same order as b and l above. L1 to L4 are the input lanes and O is the output lane.
// 'in c1+c2' is what those machines take in. 'in a1 1' is only the second ingredient. 'out c1+c2' is what those machines make.
const CARRY = {
  // The compact layouts have it with their parts.
  ...Object.fromEntries(Object.entries(BLUEPRINTS).flatMap(([id, { carry }]) => (carry ? [[id, carry]] : []))),
  two: {
    b: ["L1", "L1", "L1", "L1", "L1", "in c1", "in c2", "in c3", "in c4", "out c1", "out c2", "out c3", "out c4", "out u1", "out u2", "out u1+u2", "O", "O"],
    l: ["in u1", "in u2", "out u1+u2"],
  },
  screw: {
    b: ["L1", "L1", "in c1+c2+c3", "in c2", "in c1", "in c3", "out c1", "out c2", "out c1+c2", "out c3", "in u1", "in u2", "out u1", "out u2", "out u1+u2", "out a1", "O", "O"],
    l: ["out c1+c2", "out c3", "out a1"],
  },
  frame: {
    b: ["L1", "L1", "in c1+c2+c3", "in c2", "in c1", "in c3", "out c3", "out c3", "out c4", "out c2", "out a1", "out a2", "O", "O"],
    l: ["out c1", "out c2", "out c3", "out a2"],
  },
  oil: { b: ["pipe", "pipe", "pipe", "pipe", "pipe", "pipe", "pipe", "pipe", "out r1", "out r2", "out r3", "O", "O", "O", "O"], l: ["out r1", "out r2", "out r3"] },
  mixed: {
    b: ["L3", "in r1+r2 0", "in r2 0", "pipe", "pipe", "pipe", "out r1", "out r2", "out r2", "pipe", "pipe", "pipe", "O", "O", "O"],
    l: ["in r1 0", "in r2 0", "out r1", "out r2", "out r2"],
  },
  maker: {
    b: ["L1", "L1", "L3", "in n1 0", "in n1 2", "in n1 2", "in n1 3", "in n1 3", "in n1 1", "L2", "L4", "L2", "out n1", "out n1", "O"],
    l: ["in n1 2", "in n1 3", "out n1"],
  },
  blend: {
    b: ["L3", "L3", "in b1 0", "L4", "in b1 1", "pipe", "pipe", "pipe", "pipe", "pipe", "out b1", "out b1", "O", "pipe", "pipe"],
    l: ["in b1 0", "in b1 1", "pipe", "pipe", "out b1", "out b1"],
  },
  rotor2: {
    b: [
      "L1",
      "L1",
      "L1",
      "L1",
      "in c1",
      "in c2",
      "in c3",
      "out c1",
      "out c2",
      "out c1+c2",
      "out c3",
      "out c1+c2+c3",
      "out c1+c2+c3",
      "in u3",
      "out c1+c2+c3",
      "in u2",
      "out c1+c2+c3",
      "in u1",
      "in a1 0",
      "out u3",
      "out u2",
      "out u2+u3",
      "out u1",
      "out u1+u2+u3",
      "out a1",
      "O",
      "O",
    ],
    l: ["out c1+c2+c3", "out a1"],
  },
};
function carried(spec, it, lanes) {
  if (/^(L\d|O)$/.test(spec)) return lanes[spec] || 0;
  const [way, slots, nth] = spec.split(" ");
  let t = 0;
  if (way === "pipe") return 0;
  for (const k of slots.split("+")) {
    const u = it.s[k];
    if (!u) continue;
    const [inp, max] = RC[u[0]],
      // nth counts only the inputs on belts, in the same order as the lanes.
      e = Object.entries(inp).filter(([item]) => !isFluid(item));
    if (way === "in") t += ((nth === undefined ? e.reduce((a, b) => a + b[1], 0) : e[+nth]?.[1] || 0) * u[1]) / max;
    else t += !isFluid(makes(u[0])) ? u[1] : it.by && !isFluid(it.by[0]) ? it.by[1] / Object.keys(it.s).length : 0;
  }
  return t;
}
// The belts and pipes above run through the whole blueprint. But a blueprint is saved without the parts that only go to the next copy in a row, because most rows have one copy, and then those parts lead nowhere.
// Thus an input stops at the last machine, and an output starts at the first one. This moves the other parts from b to j, and their flows from CARRY[...].b to CARRY[...].j. A design draws them where two copies touch.
// to is 1 if the part goes to the next copy, and -1 if it comes from the copy before.
for (const [id, c] of Object.entries(BLUEPRINTS)) {
  const K = CARRY[id],
    W = wide(id),
    Q = deepOf(id),
    ways = { belt: [1, 2, 3, 4], pipe: [1], out: 2, ...c.lanes },
    b = [],
    k = [],
    // A pipe that goes up has an end on both of its levels.
    rises = c.l.flatMap(([x, z, from, to, pipe]) => (pipe ? [from, to].map((d) => [d, [x, z], "pipe"]) : []));
  c.j = [];
  K.j = [];
  const join = (to, part, flow) => (c.j.push({ to, part }), K.j.push(flow));
  c.b.forEach((q, i) => {
    const pipe = q.at(-1) === "pipe",
      p = q.filter(Array.isArray),
      [d, flow] = [q[0], K.b[i]],
      [x0, z] = p[0],
      x1 = p.at(-1)[0];
    if (/^L/.test(flow) && x1 === W && x0 > 0) return join(1, q, flow);
    if (flow === "O" && x0 === 0) return join(-1, q, flow);
    if (pipe && x0 === 0 && x1 === W) {
      // The places where the pipe has a branch.
      const tees = [...c.b, ...rises].flatMap((o) => (o !== q && o.at(-1) === "pipe" && o[0] === d ? o.filter(Array.isArray).filter((e) => e[1] === z) : [])).map((e) => e[0]),
        n = z <= 2 ? 1 : z === Q - 2 ? 2 : 7,
        input = ways.pipe.includes(n),
        at = (input ? Math.max : Math.min)(...tees),
        ends = [
          [d, [0, z], [at, z], "pipe"],
          [d, [at, z], [W, z], "pipe"],
        ];
      b.push(ends[input ? 0 : 1]);
      k.push(flow);
      return join(input ? 1 : -1, ends[input ? 1 : 0], "L" + n);
    }
    b.push(q);
    k.push(flow);
  });
  c.b = b;
  K.b = k;
}

export { MACHINE, MW, HIGH, BLUEPRINTS, SIZES, wide, deepOf, CARRY, carried };
