import { inFoundations } from "./1-blueprints.js";
import { PAINTED, tiles } from "./7-hypertubes.js";
import { FLOOR, hub } from "./91-storage.js";
import { late } from "../late.js";

// The blueprints that go anywhere, and the set for the HUB. They use the same format as 7-hypertubes.js. This file is after 91-storage.js, because the Hub Home shows a storage hub.
// All floors are 1 m above the bottom of a piece, the same as on a hypertube stop. Thus the pieces join each other on the ground and on a leg.
// A beam of the game from a to b, along one axis. The line goes through the middle of the beam.
const bar = (a, b, m = "iron") => {
    const lo = a.map((v, i) => Math.min(v, b[i]) - (v === b[i] ? 0.5 : 0)),
      hi = a.map((v, i) => Math.max(v, b[i]) + (v === b[i] ? 0.5 : 0));
    return ["b", ...lo, ...hi, m];
  },
  // A Beam Connector: the joint where beams meet. It is 1.1 m wide.
  knot = (x, y, z) => ["b", x - 0.55, y - 0.55, z - 0.55, x + 0.55, y + 0.55, z + 0.55, "or"];
const GENERAL = {
  walk: {
    n: "Walkway",
    azimuth: 0.8,
    elevation: 0.42,
    distance: 46,
    target: [8, 5, 4],
    size: "16 × 8 × 12 m",
    use: "A straight piece with railings and a lamp. Use it on the ground, on legs, or between two buildings.",
    facts: [
      ["Reaches", "16 m each"],
      ["Power", "Only the lamp"],
    ],
    how: "In the air, put a Leg under each joint. The game doesn't need it, but it looks right.",
    parts: ["2 glass frame foundations of 1 m", "Modern railings", "Street lamp"],
    p: [["b", 0, 0, 0, 8, 1, 8, "glassf"], ["b", 8, 0, 0, 16, 1, 8, "glassf"], ...[0.3, 7.7].map((z) => ["rail", 0, z, 16, z, 1]), ["lamp", 8, 1, 0.9, 1]],
    l: [["Street lamp", "", 8, 11.6, 7.3]],
    t: [],
  },
  wturn: {
    n: "Walkway Corner",
    azimuth: 0.8,
    elevation: 0.48,
    distance: 42,
    target: [4, 5, 4],
    size: "8 × 8 × 12 m",
    use: "Turns a walkway to the left or the right. Rotate it to fit.",
    facts: [["Power", "Only the lamp"]],
    how: "The two sides without a railing are the ways through.",
    parts: ["1 glass frame foundation of 1 m", "Modern railings", "Street lamp"],
    p: [
      ["b", 0, 0, 0, 8, 1, 8, "glassf"],
      ["rail", 0, 0.3, 7.7, 0.3, 1],
      ["rail", 7.7, 0.3, 7.7, 8, 1],
      ["lamp", 7, 1, 1, 2],
    ],
    l: [],
    t: [],
  },
  wcross: {
    n: "Walkway Crossing",
    azimuth: 0.8,
    elevation: 0.48,
    distance: 42,
    target: [4, 5, 4],
    size: "8 × 8 × 12 m",
    use: "Joins up to four walkways, with a lamp and a sign so you know where each one goes.",
    facts: [["Power", "Only the lamp"]],
    how: "For three ways, put a railing across the side you don't use. It's also the way out of a floor with a Yard around it.",
    parts: ["1 glass frame foundation of 1 m", "3 Painted Beams in orange, 1 m high, at the corners", "Street lamp", "Sign"],
    p: [
      ["b", 0, 0, 0, 8, 1, 8, "glassf"],
      ...[
        [0, 0],
        [7, 7],
        [0, 7],
      ].map(([x, z]) => ["b", x, 1, z, x + 1, 2, z + 1, "or"]),
      ["lamp", 7.3, 1, 0.7, 1],
      ["signz", 6.4, 4.2, 0.7, 1.6, 1.1, "WAY OUT"],
    ],
    l: [["Lamp and sign", "", 7.3, 5, 0.7]],
    t: [],
  },
  wramp: {
    n: "Walkway Ramp",
    azimuth: 0.8,
    elevation: 0.36,
    distance: 40,
    target: [8, 2.5, 4],
    size: "16 × 8 × 7 m",
    use: "Follows the ground where it isn't flat. Between floors, use the Stairs.",
    facts: [
      ["Up", "4 m over 16 m"],
      ["To go up one floor", "4 in a row"],
      ["Power", "None"],
    ],
    how: "For a slope, a rock, or two sites that aren't level.",
    parts: [`2 ramps, 2 m high each, ${PAINTED}`, "1 foundation, 2 m high, under the upper ramp", "2 foundations, 1 m high", "Modern railings"],
    p: [
      ["b", 0, 0, 0, 8, 1, 8, "conc"],
      ["b", 8, 0, 0, 16, 3, 8, "conc"],
      ["ramp", 0, 1, 0, 8, 2, 8, 0, "path"],
      ["ramp", 8, 3, 0, 8, 2, 8, 0, "path"],
      ...[0.3, 7.7].flatMap((z) => [
        ["beam", [0, 2.1, z], [16, 6.1, z], 0.16, "or"],
        ...[0.2, 5.4, 10.6, 15.8].map((x) => ["b", x - 0.08, 1 + x / 4, z - 0.08, x + 0.08, 2.1 + x / 4, z + 0.08, "slate"]),
      ]),
    ],
    l: [],
    t: [
      ["Low end", 0.4, 1.4, 4],
      ["High end", 15.6, 5.4, 4],
    ],
  },
  stairs: {
    n: "Stairs",
    azimuth: -0.9,
    elevation: 0.25,
    distance: 58,
    target: [4, 9, 8],
    size: "8 × 16 × 18 m",
    use: "Takes you up one floor. Stack them for more floors.",
    facts: [
      ["Up", "16 m, one floor"],
      ["Catwalks", "Modern Catwalks, AWESOME Shop"],
    ],
    how: "It goes back and forth, 4 m at a time, so the next Stairs start right where these end. At the very top, add two Straight Catwalks as a landing. To get up to a Raised Floor, sink the Stairs into the ground until they end level with it.",
    parts: ["8 Catwalk Ramps, 2 m up each", "6 Catwalk Corners and 2 Catwalk T-Crossings, for the landings", "4 metal beams, 16 m high"],
    p: [
      ...[0, 7].flatMap((x) => [0, 15].map((z) => ["b", x, 0, z, x + 1, FLOOR, z + 1, "slate"])),
      // The landings: at the way in 0 and 8 m up, and at the other end 4 and 12 m up.
      ...[
        [1, 0],
        [5, 12],
        [9, 0],
        [13, 12],
      ].flatMap(([y, z]) => [
        ["b", 0, y - 0.2, z, 8, y, z + 4, "path"],
        ...[0.1, 7.9].map((x) => ["beam", [x, y + 1, z], [x, y + 1, z + 4], 0.16, "or"]),
        ...(z ? [["beam", [0.1, y + 1, 15.9], [7.9, y + 1, 15.9], 0.16, "or"]] : []),
      ]),
      // The ramps, from the first to the fourth.
      ...[0, 1, 2, 3].flatMap((i) => {
        const x = i % 2 ? 4 : 0,
          [z0, z1] = i % 2 ? [12, 4] : [4, 12],
          y = 1 + 4 * i;
        return [
          ["quad", [x, y, z0], [x + 4, y, z0], [x + 4, y + 4, z1], [x, y + 4, z1], "path"],
          ...[x + 0.1, x + 3.9].map((k) => ["beam", [k, y + 1, z0], [k, y + 5, z1], 0.16, "or"]),
        ];
      }),
    ],
    l: [],
    t: [
      ["Way in", 2, 1.4, 0.4],
      ["To the next floor", 6, 17, 4],
    ],
  },
  raised: {
    n: "Raised Walkway",
    ex: 1,
    open: 0,
    routes: 0,
    azimuth: 0.62,
    elevation: 0.32,
    distance: 128,
    target: [12, 15, -8],
    use: "Joins two buildings on two floors, with Stairs that stop at each one.",
    uses: [
      [2, "Stairs"],
      [4, "Walkway"],
      [2, "Walkway Crossing"],
      [2, "Walkway Corner"],
      [2, "Leg"],
    ],
    hand: [
      [2, "Straight Catwalk, for the landing at the top"],
      [4, "Modern Railing, two across the open side of each crossing"],
    ],
    facts: [
      ["Floor to floor", FLOOR + " m"],
      ["First floor", "17 m up, level with a floor on Legs"],
    ],
    how: "Stamp the same pieces again above the first floor. For another floor, add one more Stairs. On uneven ground, sink the legs and the stairs so the floors stay level.",
    p: [
      ["use", "leg", 0, 0, -8],
      ["use", "leg", 24, 0, -8],
      ...[1, 2].flatMap((f) => {
        const y = FLOOR * f;
        return [
          ["use", "stairs", 0, y - FLOOR, 0],
          ["use", "wcross", 0, y, -8],
          ["use", "walk", 0, y, -8, 1],
          ["use", "walk", 8, y, -8],
          ["use", "wturn", 24, y, -8],
          ["rail", 0.3, -7.7, 0.3, -0.3, y + 1],
          // The two buildings: a floor, and a pillar under each corner.
          ...[
            [-8, -40, 16, -24],
            [24, 0, 40, 16],
          ].flatMap(([x0, z0, x1, z1]) => [
            ...tiles(x0, z0, x1, z1, y + 1, "roof"),
            ...[x0 + 0.5, x1 - 1.5].flatMap((x) => [z0 + 0.5, z1 - 1.5].map((z) => ["b", x, y - FLOOR + (f > 1 ? 1 : 0), z, x + 1, y, z + 1, "slate"])),
          ]),
        ];
      }),
      ["b", 0, 2 * FLOOR + 0.8, 0, 8, 2 * FLOOR + 1, 4, "path"],
      ["man", 4, FLOOR + 1, -14],
      ["man", 16, 2 * FLOOR + 1, -4],
    ],
    l: [
      ["Your building", "", 4, 33, -34],
      ["Another building", "", 34, 33, 10],
    ],
    t: [
      ["First floor", 40, 17, 8],
      ["Second floor", 40, 33, 4],
    ],
  },
  // The four blueprints below are the same as the ones that the owner built in the game (from the .sbp files of December 26, 2026).
  // In the game, the line of a beam goes through its middle, and it snaps to the end of a post. Thus a beam is half a meter above and below that line, and a bench is half sunk.
  court: {
    n: "Hub Floor",
    azimuth: 0.8,
    elevation: 0.5,
    distance: 62,
    target: [16, 3, 16],
    size: "32 × 32 × 12 m",
    use: "The floor for the HUB, which you build by hand on the dark part in the middle.",
    facts: [
      ["Room for the HUB", "16 × 32 m"],
      ["Power", "4 MW, for the lamps"],
      ["Unlocks at", "Tier 4"],
    ],
    how: "The other pieces snap onto any edge. A cable joins the two lamps on each side, so each side needs one more cable from your grid.",
    parts: [
      `16 foundations of 1 m, the 8 at the two sides ${PAINTED}`,
      "4 street lamps",
      "2 power lines, 24 m each, between the lamps",
      "4 Painted Beams, 4 m long, for the benches",
    ],
    p: [
      ...tiles(8, 0, 24, 32, 1),
      ...[0, 24].flatMap((x) => tiles(x, 0, x + 8, 32, 1, "path")),
      ...[
        [6.5, 4, 2],
        [6.5, 28, 2],
        [25, 4, 0],
        [25.5, 28, 0],
      ].map(([x, z, d]) => ["lamp", x, 1, z, d]),
      ["wire", [8.23, 11.49, 4], [8.23, 11.49, 28]],
      ["wire", [23.27, 11.49, 4], [23.77, 11.49, 28]],
      ...[1, 31].flatMap((x) => [2, 26].map((z) => bar([x, 1, z], [x, 1, z + 4]))),
    ],
    l: [
      ["The HUB goes here", "14 × 26 m", 14, 1.2, 9],
      ["Street lamp", "one of four", 32, 11.4, 28],
      ["Power line", "one on each side", 8.23, 10.5, 16],
      ["The shuttle stands here", "", 17, 1.2, 24],
    ],
    t: [],
  },
  shop: {
    n: "Hub Workshop",
    ver: 0,
    azimuth: -2.35,
    elevation: 0.5,
    distance: 58,
    target: [16, 2, 8],
    size: "32 × 16 × 7 m",
    use: "The Equipment Workshop, the MAM and the AWESOME Shop in one place.",
    facts: [
      ["Same length as", "The Hub Floor"],
      ["Power", "None"],
      ["Unlocks at", "Tier 4"],
    ],
    how: "The whole front is free to walk on. The Equipment Workshop and the MAM look at the HUB, and the AWESOME Shop faces along the row.",
    parts: ["Equipment Workshop", "MAM", "AWESOME Shop", `8 foundations of 1 m, the 4 at the front ${PAINTED}`, "Painted Beam, 6 m long, for the bench, also painted light"],
    todo: ["Roof on posts, with a beam along the front and the back", "Glass walls at the back and the two ends", "3 signs"],
    p: [
      ...tiles(0, 0, 32, 8, 1, "path"),
      ...tiles(0, 8, 32, 16, 1),
      // The three machines are simple blocks with their real sizes. The light side of each one is the front.
      ["b", 0.4, 1, 9.6, 10.4, 1.8, 15.6, "dark"],
      ["b", 0.7, 1.8, 12.6, 10.1, 6.5, 15.4, "slate"],
      ["b", 0.7, 1.8, 10, 10.1, 2.3, 12.6, "or"],
      ["b", 11.5, 1, 10.1, 20.5, 1.8, 16, "dark"],
      ["b", 11.8, 1.8, 12.5, 20.2, 6, 15.8, "steel"],
      ["b", 13.7, 2.6, 12.4, 18.3, 5, 12.5, "light"],
      ["b", 27.8, 1, 9, 31.8, 1.6, 15, "dark"],
      ["b", 28.8, 1.6, 9.2, 31.6, 6, 14.8, "or"],
      ["b", 28.7, 2.6, 10.2, 28.8, 5, 13.8, "light"],
      bar([24, 1, 9], [24, 1, 15], "path"),
      ["man", 20, 1, 5],
    ],
    l: [
      ["Equipment Workshop", "10 × 6 m", 5.4, 6.6, 14],
      ["MAM", "9 × 6 m", 16, 6.2, 14],
      ["AWESOME Shop", "6 × 4 m", 30, 6.2, 12],
      ["Bench", "", 24, 1.5, 10],
    ],
    t: [["Open to the HUB", 16, 1.6, 0.3]],
  },
  deckup: {
    n: "Hub Deck",
    azimuth: 0.8,
    elevation: 0.42,
    distance: 76,
    target: [16, 8, 16],
    size: "32 × 32 × 27 m",
    use: "A second floor around the HUB, open above the shuttle.",
    facts: [
      ["Up", "16 m, one floor"],
      ["Opening", "16 m wide, and 24 m at the shuttle"],
      ["Room under it", "14.5 m, below the beams"],
      ["Power", "2 MW, for the lamps"],
      ["Unlocks at", "Tier 4"],
    ],
    how: "Put the wide end of the opening above the shuttle, and don't close it, because the arms are almost 16 m high. The gap in the railing is for the second floor of the Storage Hub. If your storage is on the other side, move the four railings across.",
    parts: [
      `8 foundations of 1 m, ${PAINTED}`,
      `2 half foundations of 1 m, 8 × 4 m, ${PAINTED}`,
      "14 Painted Beams, 15 m long, for the posts",
      "7 Painted Beams in orange, half sunk into the floor",
      "9 Beam Connectors, where the beams meet",
      "40 Modern Railings",
      "2 street lamps",
      "6 wall outlets and 7 power lines",
    ],
    base: 0,
    heights: [
      ["Posts", 0, 15, 31, 1],
      ["Beams", 14.5, 15.5, 25, 18, 15],
      ["Floor", 15, 16, 32, 10],
      ["Wall outlets", 9.6, 10.4, 25, 0.5, 10],
    ],
    p: [
      ...tiles(0, 0, 8, 24, FLOOR, "path"),
      ...tiles(24, 0, 32, 24, FLOOR, "path"),
      ...tiles(8, 0, 24, 8, FLOOR, "path"),
      ...[0, 28].map((x) => ["b", x, FLOOR - 1, 24, x + 4, FLOOR, 32, "path"]),
      ...[...[1, 7, 25, 31].map((x) => [x, 1]), ...[1, 7, 25, 31].map((x) => [x, 7]), ...[1, 7, 25, 31].map((x) => [x, 23]), [2, 31], [30, 31]].map(([x, z]) =>
        bar([x, 0, z], [x, FLOOR - 1, z]),
      ),
      // The orange beams below the edge of the opening.
      ...[
        [7, 7, 25, 7],
        [7, 7, 7, 23],
        [25, 7, 25, 23],
        [1, 23, 7, 23],
        [25, 23, 31, 23],
        [2, 23, 2, 31],
        [30, 23, 30, 31],
      ].map(([a, b, c, d]) => bar([a, FLOOR - 1, b], [c, FLOOR - 1, d], "or")),
      ...[
        [1, 23],
        [2, 31],
        [7, 7],
        [7, 23],
        [25, 7],
        [25, 9],
        [25, 23],
        [30, 31],
        [31, 23],
      ].map(([x, z]) => knot(x, FLOOR - 1, z)),
      // The railings, with a gap for the storage.
      ...[
        [32, 0, 32, 32],
        [0, 0, 32, 0],
        [0, 0, 0, 8],
        [0, 24, 0, 32],
        [28, 32, 32, 32],
        [0, 32, 4, 32],
        [28, 24, 28, 32],
        [4, 24, 4, 32],
        [24, 24, 28, 24],
        [4, 24, 8, 24],
        [24, 8, 24, 24],
        [8, 8, 8, 24],
        [8, 8, 24, 8],
      ].map((q) => ["rail", ...q, FLOOR]),
      // The power: an outlet on both sides of the two posts at the end, one in the edge of the floor below each lamp, and a line between the two posts.
      ...[7, 25].flatMap((x) => {
        const s = x < 9 ? -1 : 1,
          L = x < 9 ? 4 : 28;
        return [
          ["outlet", x - 0.5, 10, 1, "x"],
          ["outlet", x + 0.5, 10, 1, "x"],
          ["outlet", L, FLOOR - 0.5, 0, "z"],
          ["wire", [x - 0.8, 10, 1], [x + 0.8, 10, 1]],
          ["wire", [x + 0.8 * s, 10, 1], [L, FLOOR - 0.5, 0.3]],
          ["wire", [L, FLOOR - 0.5, 0.3], [L, FLOOR + 9.49, 0.27]],
        ];
      }),
      ["wire", [7.8, 10, 1], [24.2, 10, 1]],
      ...[4, 28].map((x) => ["lamp", x, FLOOR, 2, 1]),
      ["man", 29, FLOOR, 20],
    ],
    l: [
      ["Open above the shuttle", "", 16, FLOOR, 26],
      ["Wall outlets", "on both sides of the post", 25.6, 10.2, 1],
    ],
    t: [["To the storage", 0.4, FLOOR + 0.4, 16]],
  },
  gate: {
    n: "Hub Entrance",
    ver: 0,
    azimuth: 0.75,
    elevation: 0.3,
    distance: 62,
    target: [4, 5, 16],
    size: "8 × 32 × 12 m",
    use: "The front of your home, with a window and a bench on each side of the way in.",
    facts: [
      ["The way in is", "15 m wide"],
      ["Power", "None"],
      ["Unlocks at", "Tier 4"],
    ],
    how: 'It covers one whole side of the Hub Floor. A <a href="#hypertubes" data-go="hypertubes platform ">Hypertube Stop</a> goes in front, in the middle, and you can still walk in on both sides of it.',
    parts: [
      `4 foundations of 1 m, the 2 in the middle ${PAINTED}, with a Quarter Factory Zone on each`,
      "4 Painted Beams, 10 m long, for the posts",
      "2 Painted Beams, 16 m long, and 2 of 7 m, for the frame on top",
      "4 Painted Beams, 8 m long, below and above the windows",
      "6 Beam Connectors, where the beams meet",
      "2 Full Frame Windows, 8 × 4 m",
      "2 Painted Beams, 4 m long, for the benches",
    ],
    todo: ["Roof: 2 flat FICSIT Roofs in glass, on top of the frame", "HOME sign over the way in"],
    heights: [
      ["Posts", 0, 10, 7.6, 24],
      ["Roof beams", 9.5, 10.5, 7.6, 19, 10],
      ["Windows", 0, 4, 7.6, 28],
      ["Window beams", 3.5, 4.5, 7.6, 4, 4],
    ],
    p: [
      ...[0, 24].flatMap((z) => tiles(0, z, 8, z + 8, 1)),
      ...tiles(0, 8, 8, 24, 1, "path"),
      ...[8, 24].flatMap((z) => [0.6, 7.6].map((x) => bar([x, 1, z], [x, 11, z]))),
      ...[0.6, 7.6].map((x) => bar([x, 11, 8], [x, 11, 24])),
      ...[8, 24].map((z) => bar([0.6, 11, z], [7.6, 11, z])),
      ...[0.6, 7.6].flatMap((x) => [8, 24].map((z) => knot(x, 11, z))),
      ...[8, 24].map((z) => knot(7.6, 5, z)),
      ...[0, 24].flatMap((z) => [["b", 7.5, 1, z, 7.7, 5, z + 8, "glass"], ...[1, 5].map((y) => bar([7.6, y, z], [7.6, y, z + 8]))]),
      ...[1, 31].map((z) => bar([2, 1, z], [6, 1, z])),
      ["man", 4, 1, 13],
    ],
    l: [["Bench", "one on each side", 4, 1.6, 31]],
    t: [["Way in", 7.6, 2, 16]],
  },
};
late.GENERAL = GENERAL;
// The home: the entrance, the HUB on its floor with a deck around it, the workshop at one side, and the storage hub at the back.
// The owner put the gap of the deck on the side that is to the right of the shuttle end. The storage is there, thus the door of the HUB looks at the storage, and the shuttle is at the end away from the workshop.
// The middle of the storage hall is the middle of the home. Both have two floors, and the second floors join.
// The way up is the Stairs of the storage hub. The owner does not want other stairs next to the HUB.
{
  const items = 16,
    s = hub(items, 2),
    long = s.facts
      .find((q) => q[0] === "Ground you need")[1]
      .match(/\d+/g)
      .map(Number);
  GENERAL.home = {
    n: "Hub Home",
    ex: 1,
    open: 0,
    routes: 0,
    azimuth: -2.35,
    elevation: 0.44,
    distance: 150,
    target: [-14, 9, 0],
    use: "The HUB on two floors, with storage behind it and open sky above the shuttle.",
    uses: [[1, "Hub Floor"], [1, "Hub Deck"], [1, "Hub Entrance"], [1, "Hub Workshop"], ...s.uses.filter(([, n]) => n !== "Hypertube Stop"), [1, "Hypertube Stop"]],
    hand: [[1, "The HUB"], ...s.hand.filter(([, n]) => !/Railing/.test(n))],
    facts: [
      ["Ground you need", inFoundations(8 * long[0] + 40, 8 * long[1])],
      ["Second floor", "16 m up, on both sides"],
      ["Storage shown", `${items} items on 2 floors`],
      ["Unlocks at", "Tier 4"],
    ],
    steps: [
      "Stamp the Hub Floor, and leave room behind it for storage.",
      "Build the HUB on the dark part in the middle, with the door toward the storage. If you already have one, dismantle it first.",
      "Stamp the Hub Deck on the floor, with the wide end of its opening above the shuttle. The gap in the railing is then on the storage side.",
      "Put the Hub Entrance in front, and a Hypertube Stop in front of that, in the middle.",
      "Put the Hub Workshop at the other end, away from the shuttle, with its open front toward the HUB.",
      'Snap a Storage Entrance onto the middle of the back, and build the <a href="#storage" data-go="storage store ">Storage Hub</a> from there.',
    ],
    how: "For one floor, leave out the deck and the Stairs. You can add them later without moving anything. Bring your items in at the back, on the side away from the workshop.",
    p: [
      ["use", "court", -40, 0, -16],
      ["use", "deckup", -8, 1, 16, 2],
      ["use", [["hq", 0, 0, 0]], -25, 1, 0.2, 2],
      ["use", "gate", -40, 0, 16, 2],
      ["use", "shop", -40, 0, 16],
      ["use", "platform", -64, 0, -4],
      [
        "path",
        [
          [-64, 2.3, 0],
          [-74, 2.3, 0],
        ],
      ],
      // The storage hub without its stop and without the railing of its second floor.
      ...s.p.filter((q) => q[0] !== "path" && q[0] !== "rail" && q[1] !== "platform"),
    ],
    l: [
      ["The HUB", "built by hand", -25, 10, 6],
      ["Shuttle", "", -25, 29, -8],
      ["Storage Hub", "grows this way", 20, 33, 0],
    ],
    t: [["All items In", 0.5, 2.5, -28]],
  };
}

export { GENERAL };
