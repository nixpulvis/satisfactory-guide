import { RC, makes } from "./2-recipes.js";

// Units are meters. x runs along the belts, z runs front to back.
// Level 0 is the lower deck (y=1). Level 1 is the upper deck (y=12). Level 2 is a belt level between them (y=6). Level 3 (y=3) is only for a pipe that goes over a different pipe. Level 4 (y=5) is only for the upper openings of a train platform.
// Fluids always go on the floor, because each meter up costs head lift. The openings of the machines are the real ones, from the public modding project.
// The name of a blueprint is the machine that makes the product. If there is more than one version, put a word before it.
// Machine kinds: e = smelter, f = foundry, c = constructor, a = assembler, n = manufacturer, r = refinery, b = blender, s = splitter, m = merger, p = power pole.
// A lift is [x, z] from level 0 to level 1, or [x, z, from, to]. A belt with 'pipe' as its last entry is a pipe.
const MW = { e: 4, f: 16, c: 4, a: 15, n: 55, r: 30, b: 75 },
  HIGH = [1, 12, 6, 3, 5, 18, 24];
const con = (id, d, x, z) => ({ id, k: "c", d, x, z, w: 8, l: 10, h: 8.5 });
const asm = (id, d, x, z) => ({ id, k: "a", d, x, z, w: 9, l: 16, h: 11 });
const spl = (d, x, z) => ({ k: "s", d, x, z, w: 4, l: 4, h: 2 }),
  mer = (d, x, z) => ({ k: "m", d, x, z, w: 4, l: 4, h: 2 }),
  pole = (d, x, z) => ({ k: "p", d, x, z, w: 1, l: 1, h: 7 });
const row4 = [4, 12, 20, 28];
const front4 = [[0, [0, 2], [2, 2]], [0, [6, 2], [10, 2]], [0, [14, 2], [18, 2]], [0, [22, 2], [26, 2]], [0, [30, 2], [32, 2]], ...row4.map((x) => [0, [x, 4], [x, 10]])];
// The Constructor and the Assembler come in sizes. n is the number of machines, and each machine has a strip of the same width.
// The product goes up in the last strip. Thus a smaller size is a larger one without its first strips, and the lanes stay at the same places.
const upto = (n, k, f) => Array.from({ length: n }, (_, i) => f(k * i, i)),
  all = (k, n) => "out " + upto(n, 1, (i) => k + (i + 1)).join("+");
const conRow = (n) => ({
  name: "Constructor x" + n,
  of: "Constructor",
  w: 8 * n,
  deck: [24, 32],
  note: n > 1 ? n + " constructors side by side. The splitters sit right on the ingot lane." : "One constructor on a strip 8 m wide.",
  m: [
    ...upto(n, 8, (x, i) => con("c" + (i + 1), 0, x + 4, 15)),
    ...upto(n, 8, (x) => spl(0, x + 4, 2)),
    ...upto(n, 8, (x) => mer(0, x + 4, 24)),
    mer(1, 8 * n - 4, 30),
    ...upto(Math.ceil(n / 2), 16, (x) => pole(0, 8 * n - 7.4 - x, 7)),
  ],
  b: [
    [0, [0, 2], [2, 2]],
    ...upto(n, 8, (x) => [0, [x + 6, 2], [x + 8 + (x + 8 < 8 * n ? 2 : 0), 2]]),
    ...upto(n, 8, (x) => [0, [x + 4, 4], [x + 4, 10]]),
    ...upto(n, 8, (x) => [0, [x + 4, 20], [x + 4, 22]]),
    ...upto(n - 1, 8, (x) => [0, [x + 6, 24], [x + 10, 24]]),
    [1, [0, 30], [8 * n - 6, 30]],
    [1, [8 * n - 2, 30], [8 * n, 30]],
  ],
  l: [[8 * n - 4, 27]],
});
const conCarry = (n) => ({
  b: [...upto(n + 1, 1, () => "L1"), ...upto(n, 1, (i) => "in c" + (i + 1)), ...upto(n, 1, (i) => "out c" + (i + 1)), ...upto(n - 1, 1, (i) => all("c", i + 1)), "O", "O"],
  l: [all("c", n)],
});
const asmRow = (n) => ({
  name: "Assembler x" + n,
  of: "Assembler",
  w: 16 * n,
  deck: [24, 32],
  note: (n > 1 ? "Two assemblers" : "One assembler") + " with a lane for each part. The upper deck is only one foundation deep, because an assembler is too tall to fit under it.",
  m: upto(n, 16, (x, i) => [asm("a" + (i + 1), 0, x + 7.5, 16), spl(0, x + 5.5, 2), spl(0, x + 13, 30), mer(1, x + 7.5, 30), pole(0, x + 1.5, 16)]).flat(),
  b: [
    [0, [0, 2], [3.5, 2]],
    ...upto(n, 16, (x) => [0, [x + 7.5, 2], [x + 16 + (x + 16 < 16 * n ? 3.5 : 0), 2]]),
    [0, [0, 30], [11, 30]],
    ...upto(n, 16, (x) => [0, [x + 15, 30], [x + 16 + (x + 16 < 16 * n ? 11 : 0), 30]]),
    [1, [0, 30], [5.5, 30]],
    ...upto(n, 16, (x) => [1, [x + 9.5, 30], [x + 16 + (x + 16 < 16 * n ? 5.5 : 0), 30]]),
    ...upto(n, 16, (x) => [
      [0, [x + 5.5, 4], [x + 5.5, 8]],
      [0, [x + 13, 28], [x + 13, 5], [x + 9.5, 5], [x + 9.5, 8]],
      [1, [x + 7.5, 26], [x + 7.5, 28]],
    ]).flat(),
  ],
  l: upto(n, 16, (x) => [x + 7.5, 25]),
});
const asmCarry = (n) => ({
  b: [...["L1", "L2", "O"].flatMap((k) => upto(n + 1, 1, () => k)), ...upto(n, 1, (i) => ["in a" + (i + 1) + " 0", "in a" + (i + 1) + " 1", "out a" + (i + 1)]).flat()],
  l: upto(n, 1, (i) => "out a" + (i + 1)),
});
// Fluids go in pipes. All other items go on belts.
const FLUID = new Set([
    "Crude Oil",
    "Heavy Oil Residue",
    "Water",
    "Fuel",
    "Residual Fuel",
    "Turbofuel",
    "Rocket Fuel",
    "Dissolved Silica",
    "Alumina Solution",
    "Sulfuric Acid",
    "Nitric Acid",
    "Nitrogen Gas",
  ]),
  isFluid = (n) => FLUID.has(n);
const BLUEPRINTS = {
  smelt: {
    name: "Smelter",
    deck: [24, 32],
    note: "Four smelters side by side. It has the same layout as the Constructor x4.",
    m: [
      ...row4.map((x, i) => ({ id: "e" + (i + 1), k: "e", d: 0, x, z: 15, w: 5, l: 10, h: 8.5 })),
      ...row4.map((x) => spl(0, x, 2)),
      ...row4.map((x) => mer(0, x, 24)),
      mer(1, 28, 30),
      pole(0, 8, 7),
      pole(0, 24, 7),
    ],
    b: [
      ...front4,
      ...row4.map((x) => [0, [x, 20], [x, 22]]),
      [0, [6, 24], [10, 24]],
      [0, [14, 24], [18, 24]],
      [0, [22, 24], [26, 24]],
      [1, [0, 30], [26, 30]],
      [1, [30, 30], [32, 30]],
    ],
    l: [[28, 27]],
  },
  found: {
    name: "Foundry",
    deck: [0, 32],
    note: "Three foundries. The second input goes over the top of them on the upper deck and comes down at the front.",
    m: [
      ...[5, 15, 25].map((x, i) => ({ id: "f" + (i + 1), k: "f", d: 0, x, z: 19, w: 10, l: 10, h: 9 })),
      spl(0, 3, 2),
      spl(0, 13, 2),
      spl(0, 23, 2),
      spl(0, 17, 30),
      spl(1, 17, 8),
      mer(1, 3, 30),
      mer(1, 13, 30),
      mer(1, 23, 30),
      pole(0, 31, 12),
      pole(0, 31, 20),
    ],
    b: [
      [0, [0, 2], [1, 2]],
      [0, [5, 2], [11, 2]],
      [0, [15, 2], [21, 2]],
      [0, [25, 2], [32, 2]],
      [0, [3, 4], [3, 14]],
      [0, [13, 4], [13, 14]],
      [0, [23, 4], [23, 14]],
      [0, [0, 30], [15, 30]],
      [0, [19, 30], [32, 30]],
      [1, [17, 26], [17, 10]],
      [1, [15, 8], [7, 8], [7, 10]],
      [1, [19, 8], [27, 8], [27, 10]],
      [0, [7, 12], [7, 14]],
      [0, [27, 12], [27, 14]],
      [0, [17, 6], [17, 14]],
      [1, [3, 26], [3, 28]],
      [1, [13, 26], [13, 28]],
      [1, [23, 26], [23, 28]],
      [1, [0, 30], [1, 30]],
      [1, [5, 30], [11, 30]],
      [1, [15, 30], [21, 30]],
      [1, [25, 30], [32, 30]],
    ],
    l: [
      [17, 27],
      [7, 11, 1, 0],
      [27, 11, 1, 0],
      [17, 5, 1, 0],
      [3, 25],
      [13, 25],
      [23, 25],
    ],
  },
  one: conRow(4),
  one1: conRow(1),
  one2: conRow(2),
  one3: conRow(3),
  two: {
    name: "Screw and Cable Constructor",
    deck: [0, 32],
    note: "Each pair of lower machines feeds one machine above it.",
    m: [
      ...row4.map((x, i) => con("c" + (i + 1), 0, x, 15)),
      con("u1", 1, 8, 21),
      con("u2", 1, 24, 21),
      ...row4.map((x) => spl(0, x, 2)),
      mer(0, 8, 24),
      mer(0, 24, 24),
      mer(1, 16, 11),
      mer(1, 16, 30),
      pole(0, 8, 7),
      pole(0, 24, 7),
      pole(1, 13.4, 20),
    ],
    b: [
      ...front4,
      [0, [4, 20], [4, 24], [6, 24]],
      [0, [12, 20], [12, 24], [10, 24]],
      [0, [20, 20], [20, 24], [22, 24]],
      [0, [28, 20], [28, 24], [26, 24]],
      [1, [8, 16], [8, 11], [14, 11]],
      [1, [24, 16], [24, 11], [18, 11]],
      [1, [16, 13], [16, 28]],
      [1, [0, 30], [14, 30]],
      [1, [18, 30], [32, 30]],
    ],
    l: [
      [8, 27],
      [24, 27],
    ],
  },
  screw: {
    name: "Plate and Rotor Assembler",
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
      mer(1, 3, 30),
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
      [1, [8.5, 8], [8.5, 4.5], [3, 4.5], [3, 28]],
      [1, [0, 30], [1, 30]],
      [1, [5, 30], [32, 30]],
    ],
    l: [
      [6.5, 27],
      [23, 21],
    ],
  },
  frame: {
    name: "Modular Frame Assembler",
    deck: [0, 32],
    note: "The whole chain from ingots, on two decks. This is the only blueprint that makes just one thing.",
    m: [
      con("c1", 0, 6, 15),
      con("c2", 0, 16, 15),
      con("c3", 0, 26, 15),
      { ...con("c4", 0, 19, 27), w: 10, l: 8 },
      asm("a1", 1, 8, 12),
      asm("a2", 1, 23.5, 16),
      spl(0, 16, 2),
      spl(0, 16, 7),
      mer(1, 23.5, 30),
      pole(0, 11, 15),
      pole(0, 21, 15),
      pole(1, 29.8, 16),
    ],
    b: [
      [0, [0, 2], [14, 2]],
      [0, [18, 2], [32, 2]],
      [0, [16, 4], [16, 5]],
      [0, [16, 9], [16, 10]],
      [0, [14, 7], [6, 7], [6, 10]],
      [0, [18, 7], [26, 7], [26, 10]],
      [0, [26, 20], [26, 27], [24, 27]],
      [0, [14, 27], [13, 27]],
      [1, [12, 26], [12, 23], [10, 23], [10, 20]],
      [1, [16, 20], [16, 4], [21.5, 4], [21.5, 8]],
      [1, [8, 4], [8, 1.2], [25.5, 1.2], [25.5, 8]],
      [1, [23.5, 24], [23.5, 28]],
      [1, [0, 30], [21.5, 30]],
      [1, [25.5, 30], [32, 30]],
    ],
    l: [
      [6, 21],
      [16, 21],
      [12, 27],
    ],
  },
  parts: asmRow(2),
  parts1: asmRow(1),
  oil: {
    name: "Refinery",
    lanes: { pipe: [1], out: 2 },
    tees: [3.5, 14, 24.5],
    deck: [24, 32],
    note: "Three refineries on one crude oil pipe. The residue goes out through a pipe at the back.",
    m: [
      ...[5.5, 16, 26.5].map((x, i) => ({ id: "r" + (i + 1), k: "r", d: 0, x, z: 13, w: 10, l: 22, h: 30 })),
      ...[7.5, 18, 28.5].map((x) => mer(1, x, 30)),
      pole(0, 5.5, 26.5),
      pole(0, 21, 26.5),
    ],
    b: [
      [0, [0, 1], [32, 1], "pipe"],
      [0, [0, 30], [32, 30], "pipe"],
      ...[3.5, 14, 24.5].map((x) => [0, [x, 24], [x, 29], "pipe"]),
      ...[7.5, 18, 28.5].map((x) => [1, [x, 26], [x, 28]]),
      [1, [0, 30], [5.5, 30]],
      [1, [9.5, 30], [16, 30]],
      [1, [20, 30], [26.5, 30]],
      [1, [30.5, 30], [32, 30]],
    ],
    l: [7.5, 18, 28.5].map((x) => [x, 25]),
  },
  mixed: {
    name: "Belt and Pipe Refinery",
    lanes: { belt: [3], pipe: [1], out: 2 },
    deck: [25, 32],
    note: "Two refineries lying sideways, for recipes that need a belt and a pipe. The pipes stay on the floor, and the belts come in above them, with a lift right on each machine.",
    m: [
      ...[9, 19].map((z, i) => ({ id: "r" + (i + 1), k: "r", d: 0, x: 17, z, w: 22, l: 10, h: 30 })),
      spl(2, 2, 2),
      spl(2, 2, 7),
      mer(1, 24, 30),
      mer(1, 29, 30),
      pole(0, 31, 4.6),
      pole(0, 1, 24),
    ],
    b: [
      [2, [4, 2], [32, 2]],
      [2, [2, 4], [2, 5]],
      [2, [2, 9], [2, 17], [4, 17]],
      [0, [0, 2], [32, 2], "pipe"],
      [0, [2, 2], [2, 21], [6, 21], "pipe"],
      [0, [2, 11], [6, 11], "pipe"],
      [1, [29, 8], [29, 28]],
      [2, [29, 18], [29, 25], [25, 25]],
      [1, [24, 26], [24, 28]],
      [0, [28, 11], [31, 11], [31, 30], "pipe"],
      [0, [28, 21], [31, 21], "pipe"],
      [0, [0, 30], [32, 30], "pipe"],
      [1, [0, 30], [22, 30]],
      [1, [26, 30], [27, 30]],
      [1, [31, 30], [32, 30]],
    ],
    l: [
      [5, 7, 2, 0],
      [5, 17, 2, 0],
      [29, 7],
      [29, 17, 0, 2],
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
    note: "One blender. The pipes run along the floor, and the belts come in above them, with a lift right on the machine. One pipe rises 2 m, only to cross the pipe that goes out.",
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
      [0, [6, 30], [6, 29], "pipe"],
      [3, [6, 28], [6, 24], "pipe"],
      [0, [6, 23], [6, 20], [8, 20], "pipe"],
      [2, [26, 16], [30, 16], [30, 23]],
      [1, [30, 25], [30, 28]],
      [1, [0, 30], [28, 30]],
      [0, [24, 20], [27, 20], [27, 26], "pipe"],
      [0, [0, 26], [32, 26], "pipe"],
    ],
    l: [
      [7, 8, 2, 0],
      [7, 12, 2, 0],
      [6, 28, 0, 3, "pipe"],
      [6, 24, 3, 0, "pipe"],
      [25, 16, 0, 2],
      [30, 24, 2, 1],
    ],
  },
  // The blueprint in the Upgrades chapter. It needs the 40 m Mk.2 designer.
  rotor2: {
    name: "Rotor Assembler",
    size: 40,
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
      mer(1, 6.5, 38),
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
      [1, [6.5, 28], [6.5, 36]],
      [1, [0, 38], [4.5, 38]],
      [1, [8.5, 38], [40, 38]],
    ],
    l: [[36, 35]],
  },
};
// The sizes of a blueprint, from one machine to the full number. An item in ITEMS always has the full size.
const SIZES = { one: ["one1", "one2", "one3", "one"], parts: ["parts1", "parts"] },
  wide = (c) => BLUEPRINTS[c].w || BLUEPRINTS[c].size || 32;
// What each belt and lift carries, in the same order as b and l above. L1 to L4 are the input lanes and O is the output lane.
// 'in c1+c2' is what those machines take in. 'in a1 1' is only the second ingredient. 'out c1+c2' is what those machines make.
const CARRY = {
  one: conCarry(4),
  one1: conCarry(1),
  one2: conCarry(2),
  one3: conCarry(3),
  two: {
    b: ["L1", "L1", "L1", "L1", "L1", "in c1", "in c2", "in c3", "in c4", "out c1", "out c2", "out c3", "out c4", "out u1", "out u2", "out u1+u2", "O", "O"],
    l: ["in u1", "in u2"],
  },
  screw: {
    b: ["L1", "L1", "in c1+c2+c3", "in c2", "in c1", "in c3", "out c1", "out c2", "out c1+c2", "out c3", "in u1", "in u2", "out u1", "out u2", "out u1+u2", "out a1", "O", "O"],
    l: ["out c1+c2", "out c3"],
  },
  frame: { b: ["L1", "L1", "in c1+c2+c3", "in c2", "in c1", "in c3", "out c3", "out c4", "out c4", "out c2", "out a1", "out a2", "O", "O"], l: ["out c1", "out c2", "out c4"] },
  parts: asmCarry(2),
  parts1: asmCarry(1),
  oil: { b: ["pipe", "pipe", "pipe", "pipe", "pipe", "out r1", "out r2", "out r3", "O", "O", "O", "O"], l: ["out r1", "out r2", "out r3"] },
  smelt: {
    b: ["L1", "L1", "L1", "L1", "L1", "in e1", "in e2", "in e3", "in e4", "out e1", "out e2", "out e3", "out e4", "out e1", "out e1+e2", "out e1+e2+e3", "O", "O"],
    l: ["out e1+e2+e3+e4"],
  },
  found: {
    b: [
      "L1",
      "L1",
      "L1",
      "L1",
      "in f1 0",
      "in f2 0",
      "in f3 0",
      "L2",
      "L2",
      "in f1+f2+f3 1",
      "in f1 1",
      "in f3 1",
      "in f1 1",
      "in f3 1",
      "in f2 1",
      "out f1",
      "out f2",
      "out f3",
      "O",
      "O",
      "O",
      "O",
    ],
    l: ["in f1+f2+f3 1", "in f1 1", "in f3 1", "in f2 1", "out f1", "out f2", "out f3"],
  },
  mixed: {
    b: ["L3", "in r1+r2 0", "in r2 0", "pipe", "pipe", "pipe", "out r1", "out r2", "out r2", "pipe", "pipe", "pipe", "O", "O", "O"],
    l: ["in r1 0", "in r2 0", "out r1", "out r2", "out r2"],
  },
  maker: {
    b: ["L1", "L1", "L3", "in n1 0", "in n1 2", "in n1 2", "in n1 3", "in n1 3", "in n1 1", "L2", "L4", "L2", "out n1", "out n1", "O"],
    l: ["in n1 2", "in n1 3", "out n1"],
  },
  blend: {
    b: ["L3", "L3", "in b1 0", "L4", "in b1 1", "pipe", "pipe", "pipe", "pipe", "pipe", "pipe", "out b1", "out b1", "O", "pipe", "pipe"],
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
    l: ["out c1+c2+c3"],
  },
};
// Belt marks: items per minute for Mk.1 to Mk.6. mark() gives the lowest one that is fast enough.
const BELT = [60, 120, 270, 480, 780, 1200],
  mark = (v) => BELT.findIndex((c) => c >= v - 1e-6) + 1;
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
    Q = c.size || 32,
    ways = { belt: [1, 2, 3, 4], pipe: [1], out: 2, ...c.lanes },
    b = [],
    k = [];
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
      // The places where the pipe has a branch. The refineries of the first lane touch the pipe itself, thus c.tees has those places.
      const tees = c.b.flatMap((o) => (o !== q && o.at(-1) === "pipe" && o[0] === d ? o.filter(Array.isArray).filter((e) => e[1] === z) : [])).map((e) => e[0]),
        n = z <= 2 ? 1 : z === Q - 2 ? 2 : 7,
        input = ways.pipe.includes(n),
        at = (input ? Math.max : Math.min)(...(tees.length ? tees : c.tees)),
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

export { MW, HIGH, isFluid, BLUEPRINTS, SIZES, wide, CARRY, BELT, mark, carried };
