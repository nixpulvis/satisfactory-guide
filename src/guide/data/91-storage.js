import { PAINTED, tiles } from "./7-hypertubes.js";
import { TOP, TOPT, named, straightBelt } from "./9-trains.js";
import { BELTS } from "satisfactory-blueprint-viewer/plan";
import { HIGH } from "./1-blueprints.js";
import { spillAt } from "./5-designs.js";

// Storage blueprints. They use the same format as 7-hypertubes.js. This file is after 9-trains.js, because it uses parts from that file.
// An industrial storage container is 5 m wide, 11 m long and 8 m high. Its openings are 1 m and 5 m above its floor. A Dimensional Depot Uploader is 5 m wide, 9 m long and 4.5 m high.
// These values come from the files of the public modding project. The height of the opening of the Uploader is not known. The models use 1 m, the same as on a container.
const DECK = 10;
// The bay. The shared belt goes along its back, and dir is the direction: 1 has the bay on the right of the belt, and -1 has it on the left.
const bayP = (dir) => [
  ...tiles(0, 0, 8, 24, 1),
  ...tiles(0, 24, 8, 32, 1, "path"),
  ...tiles(0, 8, 8, 24, DECK),
  ...[0, 7].flatMap((x) => [
    ...[8, 23].flatMap((z) => [
      ["b", x, 1, z, x + 1, 9, z + 1, "slate"],
      ["b", x, DECK, z, x + 1, 16, z + 1, "slate"],
    ]),
    ["b", x + 0.02, 15.5, 24, x + 0.98, 16.5, 31, "slate"],
  ]),
  ["b", 0.02, 15.5, 8, 7.98, 16.5, 9, "slate"],
  ...[23, 31].map((z) => ["b", 0.02, 15.5, z, 7.98, 16.5, z + 1, "or"]),
  ...[
    [0, 2],
    [6, 8],
  ].map((q) => {
    const [a, b] = dir > 0 ? q : [...q].reverse();
    return [
      "belt",
      0,
      [
        [a, 4],
        [b, 4],
      ],
      TOP,
    ];
  }),
  ["split4", 4, 1, 4, 1],
  ["b", 3, 3, 3, 5, 3.4, 5, "dark"],
  straightBelt(0, 4, 6, 13),
  ["cont", 4, 1, 18.5],
  ["signz", 4, 4, 24.1, 4.4, 1.3, "ITEM NAME"],
  // The Uploader on the deck, and the lift from the upper opening of the container.
  ["depot", 4, DECK, 19],
  ["riser", 4, 25, 6, 12],
];
const bayT = (dir) => [
  ["All items In", dir > 0 ? 0.5 : 7.5, 2.5, 4],
  ["The rest, to the next bay", dir > 0 ? 7.5 : 0.5, 2.5, 4],
];
const STORE = {
  bay: {
    n: "Storage Bay",
    flip: 1,
    // This piece cannot be reflected, because the text on the sign and the ends of the container stay. Only the shared belt goes the other way.
    mirror: () => ({ p: bayP(-1), t: bayT(-1) }),
    az: 0.95,
    el: 0.34,
    dist: 58,
    cx: 4,
    cy: 7,
    cz: 15,
    size: "8 × 32 × 16 m",
    use: "One container for one item, with its own Dimensional Depot Uploader.",
    facts: [
      ["The shared belt", TOPT],
      ["Holds", "48 stacks"],
      ["To the depot", "15/min, up to 240/min"],
      ["Floor to floor", "16 m"],
      ["Unlocks at", "Tier 4, and two kinds of research in the MAM"],
    ],
    how: "Set the Smart Splitter: the item toward the container, and Overflow straight on. Overflow takes every other item, and this one too when the container is full, so the belt never stops here. Right means that the bay is on the right of the belt. The lower opening in front is free if you want a belt out.",
    heights: [
      ["Lower posts", 0, 8, 7.5, 23.5],
      ["Deck", 8, 9, 8, 14],
      ["Upper posts", 9, 15, 7.5, 23.5],
      ["Beams", 14.5, 15.5, 4, 31.5, 15],
    ],
    parts: [
      "Industrial storage container",
      "Smart Splitter",
      "Dimensional Depot Uploader",
      "Conveyor lift",
      `3 conveyor belts, Mk.${BELTS.length} in the end`,
      `4 foundations of 1 m for the floor, the one at the hall ${PAINTED}`,
      "2 foundations of 1 m for the deck",
      "7 metal beams, for the posts and under the next floor",
      "2 Painted Beams in orange, at the hall",
      "Sign",
    ],
    p: bayP(1),
    l: [
      ["Smart Splitter", "set to the item", 4, 3.4, 4],
      ["Industrial storage container", "", 4, 8.6, 22],
      ["Dimensional Depot Uploader", "", 4, DECK + 4.5, 17],
    ],
    t: bayT(1),
  },
  door: {
    n: "Storage Entrance",
    az: 0.95,
    el: 0.28,
    dist: 38,
    cx: 4,
    cy: 5,
    cz: 8,
    size: "8 × 16 × 13 m",
    use: "The front of the hall, with one side open for the stairs.",
    facts: [
      ["Power", "None"],
      ["Unlocks at", "Tier 4"],
    ],
    how: 'A <a href="#hypertubes" data-go="hypertubes platform ">Hypertube Stop</a> goes in front, in the middle, and you can still walk in on both sides of it. On an upper floor, close the front with a railing, or give that floor its own stop.',
    heights: [
      ["Posts", 0, 8, 7.5, 0.5],
      ["Roof beams", 7.5, 8.5, 7.5, 5, 8],
    ],
    parts: [
      `2 foundations of 1 m, ${PAINTED}, with a Straight Arrow on each`,
      "4 metal beams, 8 m high, for the posts",
      "2 Painted Beams in orange",
      "Glass wall",
      "2 flat FICSIT Roofs in glass",
      "Bench made from a small wall or beam",
      "Sign",
    ],
    p: [
      ...tiles(0, 0, 8, 16, 1, "path"),
      ...[4, 12].map((z) => ["arrow", 4, 1, z, 2]),
      ...[0, 15].flatMap((z) => [0, 7].map((x) => ["b", x, 1, z, x + 1, 9, z + 1, "slate"])),
      ...[0, 7].map((x) => ["b", x, 8.5, 0, x + 1, 9.5, 16, "or"]),
      ["b", 0, 9.5, 0, 8, 10, 16, "glass"],
      ["sign", 7.9, 11.2, 8, 10, 2, "STORAGE"],
      ["b", 1, 1, 15.4, 7, 9, 15.6, "glass"],
      ["b", 2, 1, 13.6, 6, 1.6, 14.6, "slate"],
    ],
    l: [["Bench", "", 5, 1.6, 14]],
    t: [
      ["Into the hall", 0.5, 2.5, 8],
      ["To the stairs", 4, 2.5, 0.4],
    ],
  },
  // The sink is 16 m wide and 14 m deep. Its input is on one side, 1 m up and 6 m from a corner. These values come from the game files. The height is from the wiki.
  sink: {
    n: "Sink",
    az: -2.4,
    el: 0.36,
    dist: 66,
    cx: 8,
    cy: 9,
    cz: 11,
    size: "16 × 24 × 25 m",
    use: "An AWESOME Sink in the middle of a belt. Your items carry on, and the sink takes what backs up.",
    facts: [
      ["The belt", TOPT],
      ["Power", "30 MW, only while it works"],
      ["Unlocks at", "Tier 4, and caterium research in the MAM"],
    ],
    how: "Set the Smart Splitter: Any straight on, and Overflow toward the sink. The belt then never stops, so the machines before it keep running. To sink everything, set that side to Any. The sink is always on the right of the belt. It can't take fluids, and a few things jam it, such as power slugs and uranium waste.",
    parts: ["AWESOME Sink", "Smart Splitter", `3 conveyor belts, Mk.${BELTS.length} in the end`, "6 foundations of 1 m", "Power pole", "Sign on two metal beams, 5 m high"],
    p: [
      ...tiles(0, 0, 16, 24, 1),
      ["sink", 10, 1, 15],
      [
        "belt",
        0,
        [
          [0, 4],
          [8, 4],
        ],
        TOP,
      ],
      [
        "belt",
        0,
        [
          [12, 4],
          [16, 4],
        ],
        TOP,
      ],
      ["split4", 10, 1, 4, 1],
      ["b", 9, 3, 3, 11, 3.4, 5, "dark"],
      straightBelt(0, 10, 6, 10),
      ...[1, 6].map((x) => ["b", x, 1, 7, x + 1, 6, 8, "slate"]),
      ["use", [["signz", 0, 0, 0, 5, 1.4, "SINK"]], 4, 4.8, 6.9, 2],
      ["pole", 14.8, 1, 7, 7],
    ],
    l: [
      ["AWESOME Sink", "", 8, 11, 15],
      ["Smart Splitter", "overflow to the sink", 10, 3.4, 4],
      ["Power pole", "", 14.8, 8, 7],
    ],
    t: [
      ["Items In", 0.5, 2.5, 4],
      ["Items Out", 15.5, 2.5, 4],
    ],
  },
  // It goes on the foundation at the end of a row, where lane 6 comes out. Its middle is 6 m from its front, the same as lane 6 on that foundation.
  spill: {
    n: "Overflow Splitter",
    az: -2.4,
    el: 0.3,
    dist: 34,
    cx: 4,
    cy: 6.5,
    cz: 4,
    size: "8 × 8 × 14 m",
    use: "Goes at the end of a row. The next row is fed first, and the rest goes to storage.",
    facts: [
      ["The belts", TOPT],
      ["Room under the storage belt", "5 m"],
      ["Power", "None"],
      ["Unlocks at", "Tier 4, and caterium research in the MAM"],
    ],
    how: "Stamp it where lane 6 comes out. Set the Smart Splitter: Any straight on, and Overflow to the side. The overflow drops to the storage belt, which runs along the aisle. You add two things by hand: the lift down to the next row, through a Conveyor Lift Floor Hole, and the storage belt from one Overflow Splitter to the next.",
    parts: [
      "Smart Splitter",
      "Merger",
      "Conveyor lift, 6 m",
      `3 conveyor belts, Mk.${BELTS.length} in the end`,
      "1 foundation of 1 m",
      "Half foundation of 1 m, level with the upper deck of the row",
    ],
    p: [
      ...tiles(0, 0, 8, 8, 1),
      ["b", 0, 11, 4, 8, 12, 8, "conc"],
      ...(({ b, s, l }) => [
        ...b.map(([d, ...q]) => ["belt", d, q.slice(0, -1), q.at(-1)]),
        ...s.map(([d, x, z, kind]) => (kind === "smart" ? ["split4", x, HIGH[d], z, 1] : ["merge4", x, HIGH[d], z])),
        ["b", 2, 14, 5, 4, 14.4, 7, "dark"],
        ...l.map(([x, z, a, b, v]) => ["lift", x, z, a, b, v]),
      ])(spillAt(0, 6, TOP, TOP)),
      [
        "belt",
        2,
        [
          [3, 8],
          [3, 4],
        ],
        TOP,
      ],
    ],
    l: [
      ["Smart Splitter", "Any straight on, Overflow to the side", 3, 14.4, 6],
      ["Merger", "onto the storage belt", 3, 8, 2],
    ],
    t: [
      ["Lane 6 In", 0.3, 13.4, 6],
      ["To the next row", 5, 13, 6.5],
      ["Storage belt In", 3, 7, 7.8],
      ["Storage belt Out", 3, 7, 0.2],
    ],
  },
  roof: {
    n: "Storage Roof",
    az: 0.7,
    el: 0.35,
    dist: 34,
    cx: 4,
    cy: 2,
    cz: 8,
    size: "8 × 16 × 5 m",
    use: "Covers the hall above the top floor. One goes over each pair of bays.",
    facts: [["Unlocks at", "Tier 4"]],
    how: "It sits on the two orange beams of the bays. When you add a floor, delete the roof and put it back on top.",
    base: 0,
    heights: [["Top beam", 3.5, 4.5, 4, 8, 4]],
    parts: ["2 sloped FICSIT Roofs in glass, 4 m rise", "1 Painted Beam in orange, along the top", "4 angled metal beams"],
    p: [
      ["quad", [0, 0.5, 0], [8, 0.5, 0], [8, 4.5, 8], [0, 4.5, 8], "glass"],
      ["quad", [0, 0.5, 16], [8, 0.5, 16], [8, 4.5, 8], [0, 4.5, 8], "glass"],
      ...[0.5, 7.5].flatMap((x) => [1, -1].map((s) => ["beam", [x, 0.44, 8 - 7 * s], [x, 3.69, 8 - 0.5 * s], 1, "slate"])),
      ["b", 0, 3.5, 7.5, 8, 4.5, 8.5, "or"],
    ],
    l: [],
    t: [],
  },
};
// The hub. N is the number of items, and F is the number of floors.
// The hall is along x, and its middle is at z = 0. All floors have the same length, and the last one can be shorter. The bays of a floor are in pairs.
// The shared belt goes along the back of one side, around the far end and back along the other side. Then a lift takes it straight up, and it goes around the next floor in the other direction.
// Thus the bays are on its right on floors 1 and 3, and on its left on floors 2 and 4.
const HUBMAX = 48,
  FLOORS = 4,
  FLOOR = 16;
// The number of items on each floor.
const floorsOf = (N, F) => {
  const full = 2 * Math.ceil(N / (2 * F));
  return Array.from({ length: F }, (_, f) => Math.min(full, N - full * f));
};
const hub = (N, F) => {
  const L = floorsOf(N, F).map((n) => 4 * n),
    A = L[0],
    ok = (n, f) => floorsOf(n, f).every((k) => k > 0),
    // Floors 1 and 3 have the right version, and floors 2 and 4 have the left one.
    bays = ["Right", "Left"].map((q, i) => named(bayP(i ? -1 : 1), `Storage Bay ${q}`)),
    // Each bay: its floor, its side and its place.
    each = (f) => L.flatMap((l, k) => [0, 1].flatMap((s) => Array.from({ length: l / 8 }, (_, i) => f(k, s, i)))),
    put = (k, f, s, i) => ["use", k, s ? 8 * i + 8 : 8 * i, FLOOR * f, s ? 32 : -32, s ? 2 : 0],
    // The side where a floor starts: -1 or 1.
    side = (f) => (f % 2 ? 1 : -1),
    on = (f, list) => ["use", list, 0, FLOOR * f, 0, 0],
    count = (q) => each((f) => (f % 2 === q ? 1 : 0)).reduce((a, b) => a + b, 0);
  return {
    n: "Storage Hub",
    ex: 1,
    // From the side of the entrance.
    az: -0.72,
    el: 0.36,
    dist: 78 + 2.2 * A + 14 * (F - 1),
    cx: A / 2 - 8,
    cy: 6 + 8 * (F - 1),
    cz: 0,
    open: 0,
    routes: 0,
    opts: [
      ["Items", Array.from({ length: HUBMAX / 2 }, (_, i) => 2 * i + 2).filter((n) => ok(n, F)), N, "+"],
      ["Floors", Array.from({ length: FLOORS }, (_, i) => i + 1).filter((f) => ok(N, f)), F, "+"],
    ],
    make: hub,
    use: "Two rows of containers with a hall between them, on as many floors as you want.",
    uses: [
      [count(0), "Storage Bay Right"],
      [count(1), "Storage Bay Left"],
      [F, "Storage Entrance"],
      [F - 1, "Stairs"],
      [A / 8, "Storage Roof"],
      [1, "Hypertube Stop"],
      [1, "Sink", "at the end of the belt, not in the model"],
    ].filter(([n]) => n > 0),
    hand: [
      [F, "Conveyor belt, around the far end of a floor"],
      [F - 1, "Conveyor lift, up to the next floor"],
      ...(F > 1
        ? [
            [2, "Straight Catwalk, for the landing at the top"],
            [F - 1, "Railing, across the front of an upper floor"],
          ]
        : []),
    ].filter(([n]) => n > 0),
    facts: [
      ["Items", `${N} of ${HUBMAX}`],
      ["Holds", "48 stacks of each"],
      ["Ground you need", `${A + 24} × 64 m`],
      ["Height", `${FLOOR * F + 5} m`],
      ["The shared belt", TOPT],
      ["To the depot", "Each item, 15/min, up to 240/min"],
    ],
    steps: [
      "Stamp the Storage Bays side by side, in two rows that face each other. Put the Storage Entrance at one end of the hall, and a Hypertube Stop in front of it, in the middle.",
      ...(F > 1
        ? [
            "Stamp the next floor right on top, and join the entrances with one Stairs for each floor up. Use the right bays on floors 1 and 3, and the left ones on floors 2 and 4.",
          ]
        : []),
      "Finish the hall with a Storage Roof over each pair of bays on top.",
      "Set the Smart Splitter in each bay: the item toward the container, and Overflow straight on.",
      "Join the backs of the two rows with a belt around the far end." +
        (F > 1 ? " Back at the entrance, a lift takes it up, and it goes around the next floor in the other direction." : ""),
      "Bring your items in at the start of the first row, and finish the belt in a Sink.",
    ],
    how: "The hub grows up, or at the end away from the entrance, so leave that side free.",
    p: [
      ...each((f, s, i) => put(bays[f % 2], f, s, i)),
      ...L.map((_, f) => ["use", "door", 0, FLOOR * f, 8, 2]),
      ...L.slice(1).map((_, f) => ["use", "stairs", -8, FLOOR * f, 8]),
      // The landing at the top of the last stairs, and the railings of the upper floors.
      ...(F > 1 ? [["b", -8, FLOOR * (F - 1) + 0.8, 8, 0, FLOOR * (F - 1) + 1, 12, "path"]] : []),
      ...L.slice(1).map((_, f) => ["rail", -7.7, -7.4, -7.7, 7.4, FLOOR * (f + 1) + 1]),
      // Each pair on the ground has one roof, on the highest floor above it.
      ...Array.from({ length: A / 8 }, (_, i) => ["use", "roof", 8 * i, FLOOR * L.filter((l) => l > 8 * i).length, -8]),
      ["use", "platform", -24, 0, -4],
      [
        "path",
        [
          [-24, 2.3, 0],
          [-34, 2.3, 0],
        ],
      ],
      // The shared belt: around the far end of each floor, and up to the next one. The lift is beside the entrance.
      ...L.map((l, f) => {
        const z = 28 * side(f),
          run = (...p) => ["belt", 0, p, TOP];
        return on(f, [
          run([l, z], [l + 5, z], [l + 5, -z], [l, -z]),
          ...(f < F - 1 ? [run([0, -z], [-2, -z]), ["riser", -3, -z, 1.6, FLOOR + 2.6]] : []),
          ...(f ? [run([-2, z], [0, z])] : []),
        ]);
      }),
    ],
    l: [["Uploaders", "one for each item", 4, FLOOR * (F - 1) + DECK + 4.5, 13]],
    t: [["All items In", 0.5, 2.5, -28], ["Overflow Out", 0.5, FLOOR * (F - 1) + 2.5, -28 * side(F - 1)], ...(N < HUBMAX ? [["Add more items at this end", A, 2, 2]] : [])],
  };
};
STORE.store = hub(16, 2);

export { STORE, FLOOR, hub };
