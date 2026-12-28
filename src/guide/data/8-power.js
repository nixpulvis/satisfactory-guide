import { MW } from "./1-blueprints.js";
import { RC } from "./2-recipes.js";
import { floorUnder } from "./5-designs.js";
import { tiles } from "./7-hypertubes.js";

// Power blueprints and designs. They use the same format as 7-hypertubes.js, but x goes along the belts and z goes from front to back, as in the blueprints.
// The sizes and the ports of the generators come from the clearance data of the game, in the public modding project.
// One generator, for each minute.
const GEN = { coal: { mw: 75, burn: 15, water: 45 }, fuel: { mw: 250, burn: 20 }, turbo: { mw: 250, burn: 7.5 } },
  EXT = { water: { out: 120, mw: 20 }, oil: { mw: 40 }, miner: { mw: 15 } };
// The power that each plant uses to run itself, in MW: [what uses it, how much]. A machine that runs part of the time counts for that part.
// The oil extractors are two on normal nodes. One on a pure node is also enough, and then the plant uses 40 MW less.
const OWN = {
  coalplant: [
    ["3 water extractors use", 3 * EXT.water.mw],
    ["The miner uses", EXT.miner.mw],
  ],
  fuelplant: [
    ["3 refineries use", 3 * MW.r],
    ["2 oil extractors use", 2 * EXT.oil.mw],
  ],
  // 12 generators burn 240 m³ of fuel. Three blenders share that, at 80%.
  dilutedplant: [
    ["3 refineries use", 3 * MW.r],
    ["3 blenders use", ((12 * GEN.fuel.burn) / RC["Diluted Fuel"][1]) * MW.b],
    ["2 water extractors use", 2 * EXT.water.mw],
    ["1 oil extractor uses", EXT.oil.mw],
  ],
  turboplant: [
    [
      "Refineries and assemblers use",
      3 * MW.r +
        ((13 * GEN.turbo.burn) / RC.Turbofuel[1]) * MW.r +
        ((((13 * GEN.turbo.burn) / RC.Turbofuel[1]) * RC.Turbofuel[0]["Compacted Coal"]) / RC["Compacted Coal"][1]) * MW.a,
    ],
    ["2 oil extractors use", 2 * EXT.oil.mw],
    ["2 miners use", 2 * EXT.miner.mw],
  ],
};
const mwText = (v) => (v % 5 ? "about " : "") + (Math.round(v / 5) * 5).toLocaleString("en-US") + " MW";
// What a plant makes, what it uses, and what is left for the factory.
const net = (k) => {
  const [g, n] = POWER[k].gens,
    made = n * GEN[g].mw,
    used = OWN[k].reduce((a, q) => a + q[1], 0);
  return { made, used, left: made - used };
};
const mkb = (n) => `<span class="mk mk${n}">Mk.${n}</span>`,
  pip = '<span class="mk mkp">Pipe</span>';
// Two coal generators. v is the coal that comes in on lane 1. The top is 32 m above the floor, thus this blueprint has no foundations.
const coalP = (v) =>
  Object.assign(
    [
      [
        "belt",
        2,
        [
          [0, 2],
          [3, 2],
        ],
        v,
      ],
      [
        "belt",
        2,
        [
          [7, 2],
          [13, 2],
        ],
        v - 15,
      ],
      [
        "belt",
        2,
        [
          [17, 2],
          [24, 2],
        ],
        v - 30,
      ],
      [
        "pipe",
        0,
        [
          [0, 2],
          [24, 2],
        ],
      ],
      ...[7, 17].flatMap((x) => [
        ["coal", x, 1, 18.5, 2],
        ["split4", x - 2, 6, 2],
        ["lift", x - 2, 5, 2, 0, 15],
        [
          "pipe",
          0,
          [
            [x + 2, 2],
            [x + 2, 7],
          ],
        ],
      ]),
      ["pole", 1, 1, 24, 7],
      ["wire", [1, 8, 24], [7, 6, 25]],
      ["wire", [1, 8, 24], [17, 6, 25]],
    ],
    { nm: "Coal Generator", box: [24, 32, 32] },
  );
const fuelP = [
  ...tiles(0, 0, 24, 24, 1),
  ["fuel", 12, 1, 14],
  [
    "pipe",
    0,
    [
      [0, 2],
      [24, 2],
    ],
  ],
  [
    "pipe",
    0,
    [
      [12, 2],
      [12, 6],
    ],
  ],
  ["pole", 2.7, 1, 4.8, 7],
  ["wire", [2.7, 8, 4.8], [12, 12, 14]],
];
const pcam = (dist, cx, cy, cz, az = -2.45, el = 0.5) => ({ az, el, dist, cx, cy, cz });
const POWER = {
  coal: {
    n: "Coal Generator",
    ...pcam(96, 12, 14, 16),
    size: "24 × 32 × 32 m",
    gens: ["coal", 2],
    use: "Two generators side by side, with the water pipe on the floor in front and the coal belt above it. Four of these run on three water extractors.",
    facts: [
      ["Makes", "150 MW"],
      ["Lane 1: Water In", "90 m³/min " + pip],
      ["Lane 4: Coal In", "30/min " + mkb(1)],
      ["Blueprints per belt", "2 on " + mkb(1) + ", 4 on " + mkb(2)],
      ["Unlocks at", "Tier 3"],
    ],
    how: "By the game's own numbers, a generator is exactly as tall as the designer. That's why the blueprint has no floor. Stamp it onto foundations you've already placed. If it doesn't work, make a blueprint of just the belt, splitters, lifts and pipe, and place the generators by hand.",
    yourFloor: true,
    parts: ["2 coal-powered generators", "2 splitters", "2 conveyor lifts", "2 pipeline junctions", "1 power pole"],
    p: [...tiles(0, 0, 24, 32, 1), ...coalP(30)],
    l: [
      ["Coal Generator", "75 MW", 7, 10, 12],
      ["Coal Generator", "75 MW", 17, 10, 12],
      ["Your floor", "not in the blueprint", 23.5, 1, 4.5],
    ],
    t: [
      ["Lane 1: Water In", 1, 3, 2],
      ["Lane 4: Coal In", 1, 8.5, 2],
    ],
  },
  gas: {
    n: "Fuel Generator",
    ...pcam(84, 12, 11, 12),
    size: "24 × 24 × 28 m",
    gens: ["fuel", 1],
    use: "One generator with a fuel pipe past its front. Stamp as many as you need in a row, on foundations you've already placed.",
    facts: [
      ["Makes", "250 MW"],
      ["Lane 1: Fuel In", "20 m³/min " + pip],
      ["Blueprints per pipe", "15"],
      ["Unlocks at", "Tier 5"],
    ],
    how: "Turn a second row around so the two pipes run next to each other. The same blueprint burns turbofuel, at 7.5 m³/min.",
    yourFloor: true,
    parts: ["1 fuel-powered generator", "1 pipeline junction", "1 power pole"],
    p: fuelP,
    l: [
      ["Fuel Generator", "250 MW", 12, 17, 14],
      ["Your floor", "not in the blueprint", 23.5, 1, 23],
      ["Power pole", "", 2.7, 8, 4.8],
    ],
    t: [["Lane 1: Fuel In", 1, 3, 2]],
  },
  coalplant: {
    n: "Coal Plant",
    ex: 1,
    ...pcam(215, 46, 10, 4, -2.62, 0.62),
    gens: ["coal", 8],
    use: "Eight generators on three water extractors, with no coal or water left over.",
    uses: [[4, "Coal Generator"]],
    hand: [
      [3, "Water extractor"],
      [1, "Mk.2 miner on a normal node"],
    ],
    facts: [
      ["Coal", "120/min " + mkb(2)],
      ["Water", "360 m³/min " + pip],
    ],
    how: "Feed the water pipe from both ends: two extractors at one end and one at the other. All three together are too much for one basic pipe. An extractor only pushes water 10 m up, so a plant on higher ground needs a pump.",
    p: [
      ...tiles(0, 0, 96, 32, 1),
      ...[0, 1, 2, 3].map((k) => ["use", coalP(120 - 30 * k), 24 * k, 0, 0]),
      [
        "belt",
        0,
        [
          [-22, 2],
          [-14, 2],
        ],
        120,
      ],
      ["lift", -13, 2, 0, 2, 120],
      [
        "belt",
        2,
        [
          [-12, 2],
          [0, 2],
        ],
        120,
      ],
      ["b", -22, 0, -0.5, -11, 1, 4.5, "conc"],
      ...[0, 24, 48].map((x) => ["wire", [x + 1, 8, 24], [x + 25, 8, 24]]),
      ["b", -8, -0.6, -42, 108, -0.2, -12, "water"],
      ...[10, 62, 86].flatMap((x) => [
        ["ext", x, 0, -18, 2],
        [
          "pipe",
          0,
          [
            [x, -14],
            [x, -7],
          ],
        ],
      ]),
      [
        "pipe",
        0,
        [
          [10, -7],
          [-4, -7],
          [-4, 2],
          [0, 2],
        ],
      ],
      [
        "pipe",
        0,
        [
          [62, -7],
          [100, -7],
          [100, 2],
          [96, 2],
        ],
      ],
    ],
    l: [
      ["Water extractor", "120 m³", 10, 12, -19],
      ["Water extractors", "240 m³", 74, 12, -19],
    ],
    t: [
      ["Lane 4: Coal In", -20, 3, 2],
      ["Lane 1: Water In", -4, 3, -5],
      ["Lane 1: Water In", 100, 3, -5],
    ],
  },
  fuelplant: {
    n: "Fuel Plant",
    ex: 1,
    ...pcam(190, 12, 14, 22, -2.5, 0.6),
    gens: ["fuel", 6],
    use: "One Fuel blueprint makes exactly enough for six generators. The two rows face each other, with both pipes down the middle.",
    uses: [
      [1, "Fuel Refinery"],
      [6, "Fuel Generator"],
    ],
    hand: [["1 or 2", "Oil extractor"], floorUnder([[0, 0, "fuel"]])],
    facts: [
      ["Crude Oil", "180 m³/min " + pip],
      ["Fuel", "120 m³/min " + pip],
      ["Polymer resin left over", "90/min " + mkb(2)],
    ],
    how: "Get rid of the polymer resin, or the refineries stop and the power goes with them. One Residual Plastic Refinery takes up to 120/min, and a sink works too.",
    p: [
      ["blueprint", "fuel", -40, -6],
      ...[0, 24, 48].flatMap((x) => [
        ["use", "gas", x + 24, 0, 24, 2],
        ["use", "gas", x, 0, 24],
      ]),
      ["b", -8, 0, 18, 0, 1, 30, "conc"],
      [
        "pipe",
        0,
        [
          [-8, 24],
          [-4, 24],
        ],
      ],
      [
        "pipe",
        0,
        [
          [-4, 22],
          [-4, 26],
        ],
      ],
      [
        "pipe",
        0,
        [
          [-4, 22],
          [0, 22],
        ],
      ],
      [
        "pipe",
        0,
        [
          [-4, 26],
          [0, 26],
        ],
      ],
      [
        "pipe",
        0,
        [
          [-54, -5],
          [-40, -5],
        ],
      ],
      [
        "belt",
        1,
        [
          [-8, 24],
          [-5, 24],
          [-5, 44],
        ],
        90,
      ],
      ...[0, 24].flatMap((x) => [
        ["wire", [x + 2.7, 8, 28.8], [x + 26.7, 8, 28.8]],
        ["wire", [x + 21.3, 8, 19.2], [x + 45.3, 8, 19.2]],
      ]),
    ],
    l: [],
    t: [
      ["Crude oil In", -52, 3, -5],
      ["Polymer resin Out", -5, 13.5, 42],
    ],
  },
  // The fuel plant at the same place, with one pipe moved. The new parts are in front of it and to the right of it.
  turboplant: {
    n: "Turbofuel Plant",
    ex: 1,
    ...pcam(390, 34, 4, -24, -2.5, 0.7),
    gens: ["turbo", 13],
    use: "The Fuel Plant with a second step added. It runs 13 generators on the same crude oil that ran six.",
    uses: [
      [1, "Fuel Refinery"],
      [2, "Compacted Coal Assembler x2"],
      [3, "Turbofuel Refinery"],
      [13, "Fuel Generator"],
    ],
    hand: [
      ["1 or 2", "Oil extractor"],
      [2, "Mk.2 miner, on a coal and a sulfur node"],
      floorUnder(["fuel", "compacted-coal", "compacted-coal", "turbofuel", "turbofuel", "turbofuel"].map((id) => [0, 0, id])),
    ],
    facts: [
      ["Crude Oil", "180 m³/min " + pip],
      ["Coal", "78/min " + mkb(2)],
      ["Sulfur", "78/min " + mkb(2)],
      ["Turbofuel", "97.5 m³/min " + pip],
      ["Polymer resin left over", "90/min " + mkb(2)],
    ],
    how: "Keep the whole Fuel Plant. Move the pipe from its Fuel blueprint to the turbofuel blueprints, bring the turbofuel back to the same generators, and add seven more. The turbofuel blueprints can run at 87%.",
    p: [
      ["blueprint", "fuel", -40, -6],
      ...[0, 24, 48, 72, 96, 120, 144].flatMap((x, i) => [["use", "gas", x, 0, 24], ...(i < 6 ? [["use", "gas", x + 24, 0, 24, 2]] : [])]),
      // Their product leaves in line with lane 4 of the turbofuel blueprints.
      ["blueprint", "compacted-coal", -64, -76, { L1: 78, L4: 78, O: 78 }],
      ["blueprint", "compacted-coal", -40, -76, { L1: 78, L4: 78, O: 78 }],
      ...[16, 48, 80].map((x) => ["blueprint", "turbofuel", x, -56, { L4: 78 }]),
      ["b", -16, 0, -60, 16, 1, -48, "conc"],
      ["belt", 0, [[-80, -74], [-64, -74]], 78], // prettier-ignore
      ["belt", 2, [[-80, -74], [-64, -74]], 78], // prettier-ignore
      ["belt", 0, [[-16, -54], [-13, -54]], 78], // prettier-ignore
      ["lift", -12, -54, 0, 2, 78],
      [
        "belt",
        2,
        [
          [-11, -54],
          [16, -54],
        ],
        78,
      ],
      [
        "pipe",
        0,
        [
          [-54, -5],
          [-40, -5],
        ],
      ],
      [
        "pipe",
        0,
        [
          [-8, 24],
          [-4, 24],
          [-4, -54],
          [16, -54],
        ],
      ],
      [
        "belt",
        1,
        [
          [-8, 24],
          [-5, 24],
          [-5, 44],
        ],
        90,
      ],
      [
        "pipe",
        0,
        [
          [112, -26],
          [174, -26],
          [174, 26],
          [168, 26],
        ],
      ],
      [
        "pipe",
        0,
        [
          [174, 22],
          [144, 22],
        ],
      ],
      ...[0, 24, 48, 72, 96, 120].map((x) => ["wire", [x + 2.7, 8, 28.8], [x + 26.7, 8, 28.8]]),
      ...[0, 24, 48, 72, 96].map((x) => ["wire", [x + 21.3, 8, 19.2], [x + 45.3, 8, 19.2]]),
    ],
    l: [],
    t: [
      ["Lane 1: Coal In", -78, 3, -74],
      ["Lane 4: Sulfur In", -78, 8, -74],
      ["Crude oil In", -52, 3, -5],
      ["Polymer resin Out", -5, 13.5, 42],
    ],
  },
  // The fuel plant at the same place, with one pipe moved, as in the turbofuel plant. The blenders are in front of it.
  dilutedplant: {
    n: "Diluted Fuel Plant",
    ex: 1,
    ...pcam(330, 40, 4, -10, -2.5, 0.7),
    gens: ["fuel", 12],
    use: "The Fuel Plant with two alternate recipes. It runs 12 generators on half the crude oil that ran six.",
    uses: [
      [1, "Heavy Oil Residue Refinery"],
      [3, "Diluted Fuel Blender"],
      [12, "Fuel Generator"],
    ],
    hand: [[1, "Oil extractor"], [2, "Water extractor"], floorUnder(["heavy-oil-residue", "diluted-fuel", "diluted-fuel", "diluted-fuel"].map((id) => [0, 0, id]))],
    facts: [
      ["Crude Oil", "90 m³/min " + pip],
      ["Heavy Oil Residue", "120 m³/min " + pip],
      ["Water", "240 m³/min " + pip],
      ["Fuel", "240 m³/min " + pip],
      ["Polymer resin left over", "60/min " + mkb(1)],
      ["Unlocks at", "Tier 7, and 2 hard drives"],
    ],
    how: "Keep the whole Fuel Plant. Set its three refineries to Heavy Oil Residue, move the pipe to the blenders, bring the fuel back to the same generators, and add six more. Run the blenders at 80%. Get rid of the polymer resin, or everything stops.",
    p: [
      ["blueprint", "heavy-oil-residue", -40, -6],
      ...[0, 24, 48, 72, 96, 120].flatMap((x) => [
        ["use", "gas", x, 0, 24],
        ["use", "gas", x + 24, 0, 24, 2],
      ]),
      ...[16, 48, 80].map((x) => ["blueprint", "diluted-fuel", x, -56]),
      [
        "pipe",
        0,
        [
          [-54, -5],
          [-40, -5],
        ],
      ],
      [
        "pipe",
        0,
        [
          [-8, 24],
          [-4, 24],
          [-4, -54],
          [16, -54],
        ],
      ],
      [
        "pipe",
        0,
        [
          [4, -26],
          [16, -26],
        ],
      ],
      [
        "pipe",
        0,
        [
          [112, -30],
          [150, -30],
          [150, 26],
          [144, 26],
        ],
      ],
      [
        "pipe",
        0,
        [
          [150, 22],
          [144, 22],
        ],
      ],
      [
        "belt",
        1,
        [
          [-8, 24],
          [-5, 24],
          [-5, 44],
        ],
        60,
      ],
      ...[0, 24, 48, 72, 96].flatMap((x) => [
        ["wire", [x + 2.7, 8, 28.8], [x + 26.7, 8, 28.8]],
        ["wire", [x + 21.3, 8, 19.2], [x + 45.3, 8, 19.2]],
      ]),
    ],
    l: [],
    t: [
      ["Water In", 5, 3, -26],
      ["Crude oil In", -52, 3, -5],
      ["Polymer resin Out", -5, 13.5, 42],
    ],
  },
};
for (const k in OWN) {
  const w = net(k);
  POWER[k].facts.unshift(["Net power", `<b>${mwText(w.left)}</b>`], ["Generators make", mwText(w.made)], ...OWN[k].map(([n, v]) => [n, mwText(v)]));
}

export { GEN, EXT, mwText, net, pip, POWER };
