// Hypertube blueprints. x goes from the tube side to the walking side, y is up, and z is across. All values are in meters.
// Each piece starts at 0, 0, 0 and uses 8 m foundations. The tube is always over the center of a foundation, 5.8 m above the bottom of a top piece.
// A junction is 5 m wide. Its three openings are 120 degrees apart, and each one is 2.5 m from the center.
const S6 = Math.sqrt(3) / 2;
// A smooth tube between two points. d0 and d1 are the directions of travel at the two ends.
const noodle = (a, d0, b, d1, k = 0.45) => {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * k,
    p = a.map((v, i) => v + d0[i] * L),
    q = b.map((v, i) => v - d1[i] * L);
  return Array.from({ length: 17 }, (_, n) => {
    const t = n / 16,
      u = 1 - t;
    return a.map((v, i) => u * u * u * v + 3 * u * u * t * p[i] + 3 * u * t * t * q[i] + t * t * t * b[i]);
  });
};
const tiles = (x0, z0, x1, z1, top, m = "conc") => {
  const o = [];
  for (let x = x0; x < x1; x += 8) for (let z = z0; z < z1; z += 8) o.push(["b", x, top - 1, z, x + 8, top, z + 8, m]);
  return o;
};
// In the game, a color is on a whole foundation, and a pattern is one for each foundation, in its middle. Thus a path is made of whole foundations in the light color, tiles(..., "path"), and never a strip.
const PAINTED = '<a href="#painting">painted light</a>';
// Every beam in the game is 1 m thick, and a small metal pillar is 2 x 2 x 4 m. The line of a beam goes through its middle and snaps to the end of a post, thus that line is at a whole meter. check.js looks at this.
// heights is the list of a card and of the Show heights button: [name, from, to, x, z, the middle of a beam]. The meters are from the top of the floor. base is the height of that floor in the model, and it is 1 if it is not there.
// The part that is the same on a pylon, a booster and a junction: two small pillars and a beam.
// They stand in a foundation of their own, because a Leg has none.
const headPil = [0, 6].map((z) => ["b", 3, 0, z, 5, 4, z + 2, "slate"]),
  head = [...headPil, ["b", 3.5, 3.5, 0, 4.5, 4.5, 8, "or"]],
  headH = [
    ["Pillars", 0, 4, 4, 7],
    ["Beam", 3.5, 4.5, 4, 4, 4],
  ];
// The power pole of the game is 7 m high. Its top is at the same height on each top piece.
const wire = (x, y, z) => [
  ["pole", x, y, z, 7],
  ["wire", [-8, 11.2, z], [x, 11.5, z]],
  ["wire", [x, 11.5, z], [16, 11.2, z]],
];
// The tubes of the main line on the two sides of a junction. The junction is turned so that its single opening points at the platform.
const JY = 21.8,
  mainOut = [1, -1].flatMap((w) => [
    [
      "path",
      [
        [4, JY, 4 + 12 * w],
        [4, JY, 4 + 20 * w],
      ],
    ],
  ]);
const rideTo = (q) =>
  [1, -1].map((w) => ["ride", [[4, JY, 4 + 20 * w], ...noodle([4, JY, 4 + 5.8 * w], [0, 0, -w], [4.75, JY, 4 + 2.165 * w], [0.5, 0, -S6 * w]), [6, JY, 4], [9.6, JY, 4], ...q]]);
const stopBase = [
  ["use", "leg", 0, 0, 0],
  ["use", "junction", 8, 16, 8, 2],
  ...mainOut,
  [
    "ride",
    [
      [4, JY, -16],
      ...noodle([4, JY, -1.8], [0, 0, 1], [4.75, JY, 1.835], [0.5, 0, S6]),
      [6, JY, 4],
      ...noodle([4.75, JY, 6.165], [-0.5, 0, S6], [4, JY, 9.8], [0, 0, 1]),
      [4, JY, 24],
    ],
  ],
];
// Each entry has a camera (azimuth, elevation, distance, target), the text for the card, the parts (p), the white plates (l) and the orange plates (t).
// A part ['use', name, x, y, z, turns] puts a different piece at that place. A turn is 90 degrees. A 1 after the turns leaves out its tubes and wires.
// The parts of the Hypertube Stop that stand on its floor. The End Stop uses them too.
const PLATFORM = [],
  STOPH = (x, z) => [
    ["Posts", 0, 7, x + 15.5, z + 7.5],
    ["Door beam", 3.5, 4.5, x + 5.5, z + 4, 4],
    ["Roof beams", 6.5, 7.5, x + 10, z + 7.5, 7],
    ["Front beam", 6.5, 7.5, x + 15.5, z + 3, 7],
  ];
const STOPS = {
  leg: {
    n: "Leg",
    azimuth: 0.75,
    elevation: 0.24,
    distance: 40,
    target: [4, 7.5, 4],
    size: "8 × 8 × 16 m",
    use: "Holds up anything that's one foundation wide. Stack them for more height, or sink one into the ground.",
    facts: [
      ["Top is at", "16 m"],
      ["Power", "None"],
    ],
    how: "Build the deck first, then snap the Leg under the middle of a foundation. The ladders are the Factory Ladder from the AWESOME Shop.",
    parts: ["8 Small Metal Pillars, in two stacks", "3 Painted Beams in orange, two crossed and one along the top", "2 Ladders of 16 m, up to the floor of the deck"],
    base: 0,
    heights: [
      ["Pillars", 0, 16, 4, 7],
      ["Top beam", 14.5, 15.5, 4, 4, 15],
      ["Ladders", 1, 17, 4, 8.1],
    ],
    p: [
      ...[0, 6].map((z) => ["b", 3, 0, z, 5, 16, z + 2, "slate"]),
      ["beam", [4, 0.8, 1.2], [4, 15.2, 6.8], 0.8, "or"],
      ["beam", [4, 0.8, 6.8], [4, 15.2, 1.2], 0.8, "or"],
      ["b", 3.5, 14.5, 2, 4.5, 15.5, 6, "or"],
      ["ladder", 4, 1, -0.1, 16, 1],
      ["ladder", 4, 1, 8.1, 16, 3],
    ],
    l: [["Snap the next piece here", "", 4, 16, 4]],
    t: [],
  },
  pylon: {
    n: "Pylon",
    azimuth: 0.75,
    elevation: 0.24,
    distance: 40,
    target: [4, 6, 4],
    size: "8 × 8 × 12 m",
    use: "Goes on a leg, and carries the tube and your power line.",
    facts: [
      ["On one leg, the tube is", "22 m up"],
      ["Spacing", "Up to 96 m"],
      ["Power", "None"],
    ],
    how: "At a bend, turn it halfway into the corner and the tube curves through it.",
    parts: ["1 foundation of 1 m", "Hypertube support", "2 Small Metal Pillars", "Painted Beam in orange", "Power pole"],
    base: 0,
    heights: headH,
    p: [
      ...tiles(0, 0, 8, 8, 1),
      ...head,
      ...wire(4, 4.5, 1),
      ["ring", 4, 5.8, 4, "slate"],
      [
        "path",
        [
          [-8, 5.8, 4],
          [16, 5.8, 4],
        ],
      ],
      [
        "ride",
        [
          [-8, 5.8, 4],
          [16, 5.8, 4],
        ],
      ],
    ],
    l: [["Power line", "up to 100 m", 4, 11.7, 1]],
    t: [["Tube", 13, 5.8, 4]],
  },
  junction: {
    n: "Junction",
    azimuth: 0.95,
    elevation: 0.5,
    distance: 42,
    target: [4, 5.5, 4],
    size: "9 × 14 × 12 m",
    use: "Goes on a leg, where a line splits or a stop joins.",
    facts: [
      ["On one leg, the tubes are", "22 m up"],
      ["Openings", "3, at 120°"],
      ["Tubes leave", "Straight, on the grid"],
      ["Power", "None"],
    ],
    how: "For a stop, turn it so the single opening faces the stop. The bends and their supports are inside the blueprint.",
    parts: [
      "1 foundation of 1 m",
      "Hypertube junction",
      "3 hypertube supports",
      "2 Small Metal Pillars",
      "3 Painted Beams in orange",
      "Metal beam for the side",
      "Power pole on a metal beam, 4.5 m high",
    ],
    base: 0,
    heights: headH,
    p: [
      ...tiles(0, 0, 8, 8, 1),
      ...headPil,
      ["b", 7, 0, 0, 8, 4.5, 1, "slate"],
      ...wire(7.5, 4.5, 0.5),
      ["b", 3.5, 3.5, -3, 4.5, 4.5, 11, "or"],
      ["beam", [4, 0.4, 0.9], [4, 4, -2.5], 0.8, "or"],
      ["beam", [4, 0.4, 7.1], [4, 4, 10.5], 0.8, "or"],
      ["b", 0, 3.5, 3.5, 3.5, 4.5, 4.5, "slate"],
      [
        "split",
        2,
        5.8,
        4,
        [
          [-1, 0, 0],
          [0.5, 0, S6],
          [0.5, 0, -S6],
        ],
      ],
      ["ring", -1, 5.8, 4, "slate"],
      [
        "path",
        [
          [-1.6, 5.8, 4],
          [-0.5, 5.8, 4],
        ],
      ],
      ...[1, -1].flatMap((w) => {
        const q = [...noodle([3.25, 5.8, 4 + 2.165 * w], [0.5, 0, S6 * w], [4, 5.8, 4 + 5.8 * w], [0, 0, w]), [4, 5.8, 4 + 12 * w]];
        return [
          ["path", q],
          ["ring", 4, 5.8, 4 + 6 * w, "slate", 1],
        ];
      }),
    ],
    l: [
      ["Junction", "three ways, 120° apart", 2, 7.4, 4],
      ["Support", "turns the tube straight", 4, 7.6, 10],
      ["Support", "turns the tube straight", 4, 7.6, -2],
    ],
    t: [
      ["Main line", 4, 5.8, 14.5],
      ["To the stop", -1.2, 5.8, 4],
    ],
  },
  booster: {
    n: "Booster",
    azimuth: 0.75,
    elevation: 0.24,
    distance: 40,
    target: [4, 6, 4],
    size: "8 × 8 × 12 m",
    use: "A pylon with a Hypertube Regulator, to speed you up along a line.",
    facts: [
      ["On one leg, the tube is", "22 m up"],
      ["Setting", "At least 150 km/h"],
      ["Works", "In both directions"],
      ["Power", "20 MW"],
    ],
    how: "If you're already going faster, it leaves you alone. It has no gap, so Hypertube Stations still finds its way through.",
    parts: ["1 foundation of 1 m", "Hypertube Regulator (mod)", "2 hypertube supports", "2 Small Metal Pillars", "Painted Beam in orange", "Power pole"],
    base: 0,
    heights: headH,
    p: [
      ...tiles(0, 0, 8, 8, 1),
      ...head,
      ...wire(4, 4.5, 1),
      [
        "path",
        [
          [-8, 5.8, 4],
          [16, 5.8, 4],
        ],
      ],
      ["reg", 4, 5.8, 4, "x"],
      ["ring", 1.6, 5.8, 4, "slate"],
      ["ring", 6.4, 5.8, 4, "slate"],
      [
        "ride",
        [
          [-8, 5.8, 4],
          [16, 5.8, 4],
        ],
      ],
    ],
    l: [["Hypertube Regulator", "set to boost", 4, 7.7, 4]],
    t: [["Tube", 13, 5.8, 4]],
  },
  platform: {
    n: "Hypertube Stop",
    azimuth: 1.05,
    elevation: 0.32,
    distance: 40,
    target: [8, 4, 4],
    size: "16 × 8 × 10 m",
    use: "A stop along a line, on a factory floor or on legs. Where a line ends, use the End Stop.",
    facts: [
      ["Tube comes in", "2.3 m up, at the back"],
      ["Door", "1, for every direction"],
      ["Coming in", `At most 60 km/h`],
      ["Going out", `At least 150 km/h`],
      ["Power", "30 MW"],
    ],
    how: "The tube comes in at the back, and you land on the marked strip. The other three sides are open. In front of an entrance that's two foundations wide, put the stop in the middle: snap it to one side, press H to lock it, and move it 4 m with the arrow keys.",
    parts: [
      "1 hypertube entrance",
      "Hypertube Regulator (mod)",
      "2 hypertube supports, one under the entrance",
      `2 foundations of 1 m, one of them ${PAINTED} with a Straight Arrow`,
      "9 metal beams, for the posts, the roof and above the door",
      "4 Painted Beams in orange, for the door and the front",
      "Flat FICSIT Roof in glass",
      "Power pole",
      "Sign",
    ],
    heights: STOPH(0, 0),
    p: [
      ...tiles(0, 0, 8, 8, 1),
      ...tiles(8, 0, 16, 8, 1, "path"),
      ["arrow", 12, 1, 4, 0],
      ["ring", 0.4, 2.3, 4, "slate"],
      [
        "path",
        [
          [0, 2.3, 4],
          [5, 2.3, 4],
        ],
      ],
      ["reg", 2.7, 2.3, 4, "x"],
      ["ring", 5, 2.3, 4, "or"],
      // The frame of the door, with an opening of 4 x 4 m.
      ...[1, 6].map((z) => ["b", 5, 1, z, 6, 5, z + 1, "or"]),
      ["b", 5, 4.5, 1, 6, 5.5, 7, "or"],
      ["b", 5, 5.5, 1, 6, 7.5, 7, "slate"],
      ["sign", 6.15, 6.5, 4, 4, 0.5, "STOP NAME"],
      // Four posts, and the beams of the roof on top.
      ...[5, 15].flatMap((x) => [0, 7].map((z) => ["b", x, 1, z, x + 1, 8, z + 1, "slate"])),
      ...[0, 7].map((z) => ["b", 5, 7.5, z, 16, 8.5, z + 1, "slate"]),
      ["b", 5, 7.5, 1, 6, 8.5, 7, "slate"],
      ["b", 15, 7.5, 1, 16, 8.5, 7, "or"],
      ["b", 8, 8.5, 0, 16, 9, 8, "glass"],
      ["pole", 1.2, 1, 0.9, 7],
      ["man", 12.5, 1, 5],
    ],
    l: [
      ["Regulator", "brakes in, boosts out", 2.7, 3.8, 4],
      ["Power pole", "", 1.2, 8, 0.9],
    ],
    t: [
      ["Tube comes in", 0.2, 2.3, 4],
      ["Door", 6, 3.4, 4],
    ],
  },
  endstop: {
    n: "End Stop",
    azimuth: 0.8,
    elevation: 0.3,
    distance: 80,
    target: [15, 11, 8],
    size: "32 × 16 × 20 m",
    use: "The end of a line. You land on a covered deck and walk down the stairs.",
    facts: [
      ["Tube comes in", "10.3 m up"],
      ["Door", "1, for both directions"],
      ["Coming in", "At most 60 km/h"],
      ["Going out", "At least 150 km/h"],
      ["Power", "30 MW, plus lights"],
    ],
    how: "The deck has the same pillar as the raised track, so a Pillar Middle and a Pillar Bottom fit under it. The stairs face the way you arrive. If the line goes on one day, replace this with a junction.",
    parts: [
      "1 hypertube entrance",
      "Hypertube Regulator (mod)",
      "2 hypertube supports, one under the entrance",
      `4 foundations of 1 m, two of them ${PAINTED}`,
      "2 stairs, 4 m high each",
      "1 Big Pillar Support, wide side up, and 1 Big Metal Pillar",
      "4 angled Painted Beams, and 2 under the edges",
      "The door frame and the roof of a Hypertube Stop",
      "Modern railings",
      "2 benches and 2 street lamps",
      "Power pole",
      "Sign",
    ],
    base: 9,
    heights: STOPH(0, 4),
    p: [
      ...[1, -1].flatMap((i) => [1, -1].map((k) => ["beam", [8 + i, 0.9, 8 + k], [8 + i * 7, 8.5, 8 + k * 7], 1, "or"])),
      ["b", 6, 0, 6, 10, 4, 10, "slate"],
      ["frus", 8, 4, 8, 4, 4, 8, "slate"],
      ...[0.5, 14.5].map((z) => ["b", 0.5, 7.5, z, 15.5, 8.5, z + 1, "or"]),
      ...tiles(0, 0, 8, 16, 9),
      ...tiles(8, 0, 16, 16, 9, "path"),
      ["use", PLATFORM, 0, 8, 4],
      ...Array.from({ length: 16 }, (_, i) => ["b", 16 + i, Math.max(0, 7 - i * 0.5), 4, 17 + i, 8.5 - i * 0.5, 12, "conc"]),
      ...[4.2, 11.8].map((z) => ["beam", [16, 9.9, z], [32, 1.9, z], 0.25, "or"]),
      ...[
        [0.3, 15.7],
        [15.7, 0.3],
      ].map(([a]) => ["rail", 0.3, a, 15.7, a, 9]),
      ["rail", 15.7, 0.3, 15.7, 4, 9],
      ["rail", 15.7, 12, 15.7, 15.7, 9],
      ["rail", 0.3, 0.3, 0.3, 4, 9],
      ["rail", 0.3, 12, 0.3, 15.7, 9],
      ...[1.5, 13.8].map((z) => ["b", 7, 9, z, 12, 9.5, z + 0.7, "slate"]),
      ...[1.4, 14.6].map((z) => ["lamp", 14.4, 9, z, 2]),
    ],
    l: [
      ["Regulator", "brakes in, boosts out", 2.7, 11.8, 8],
      ["Street lamp", "one on each side", 8, 19.6, 14.6],
      ["Bench", "one on each side", 9.5, 9.5, 14.1],
    ],
    t: [
      ["Tube comes in", 0.2, 10.3, 8],
      ["Door", 6, 11.4, 8],
      ["Stairs down", 30, 2.2, 12],
    ],
  },
  deck: {
    n: "Side Deck",
    azimuth: 0.8,
    elevation: 0.42,
    distance: 46,
    target: [8, 5, 4],
    size: "16 × 8 × 12 m",
    use: "Makes a stop wider, with a path, a bench and railings. It snaps onto the left or the right side.",
    facts: [
      ["Same length as", "The Hypertube Stop"],
      ["Power", "Only the lamp"],
    ],
    how: "Turn it around for the other side, so the railings face out. Leave it off when the stop sits on a factory floor.",
    parts: [`2 foundations of 1 m, ${PAINTED}`, "Modern railings", "Street lamp", "A bench made from a small wall or beam"],
    p: [
      ...tiles(0, 0, 16, 8, 1, "path"),
      ["b", 5, 1, 6.4, 11, 1.5, 7.1, "slate"],
      ["rail", 0.3, 7.7, 15.7, 7.7, 1],
      ["rail", 0.3, 0.3, 0.3, 7.7, 1],
      ["rail", 15.7, 0.3, 15.7, 7.7, 1],
      ["lamp", 13.6, 1, 6.7, 3],
      ["man", 4, 1, 4.6],
    ],
    l: [
      ["This side snaps", "to the stop", 8, 1, 0.2],
      ["Bench", "", 8, 1.5, 6.8],
      ["Street lamp", "", 13.6, 11.6, 0.3],
    ],
    t: [],
  },
  ground: {
    n: "Ground Floor",
    ex: 1,
    azimuth: 1.02,
    elevation: 0.27,
    distance: 98,
    target: [23, 10, 4],
    use: "A stop on the floor of a factory, or at its front door.",
    uses: [
      [1, "Leg"],
      [1, "Junction"],
      [1, "Hypertube Stop"],
    ],
    how: "Draw the tube from the junction down to the back of the stop. Leave at least 2 foundations between them, so the tube isn't too steep.",
    p: [
      ...stopBase,
      ...tiles(24, -8, 56, 16, 0),
      ...((q) => [["path", q], ...rideTo(q)])([...noodle([9.4, JY, 4], [1, 0, 0], [32, 2.3, 4], [1, 0, 0], 0.5)]),
      [
        "ride",
        [
          [32, 2.3, 4],
          [38, 2.3, 4],
        ],
      ],
      ["use", "platform", 32, 0, 0],
      ["man", 52, 0, 10],
    ],
    l: [["Drawn by hand", "any height you need", 20.5, 12.3, 4]],
    t: [["Main line", 4, JY, 22]],
  },
  upper: {
    n: "Upper Floor",
    ex: 1,
    azimuth: 1.02,
    elevation: 0.3,
    distance: 100,
    target: [25, 13, 4],
    use: "A stop on a higher level, on two legs, with a walkway into the building.",
    uses: [
      [3, "Leg"],
      [1, "Junction"],
      [1, "Hypertube Stop"],
      [2, "Side Deck"],
      [1, "Walkway"],
    ],
    how: "Set the legs so the walkway meets the floor you want. Sink them to go lower, or stack more to go higher.",
    p: [
      ...stopBase,
      ["use", "leg", 16, 0, 0],
      ["use", "leg", 24, 0, 0],
      ...((q) => [["path", q], ...rideTo(q)])([...noodle([9.4, JY, 4], [1, 0, 0], [16, 18.3, 4], [1, 0, 0], 0.45), [21, 18.3, 4]]),
      ["use", "platform", 16, 16, 0],
      ["use", "deck", 16, 16, 8],
      ["use", "deck", 32, 16, 0, 2],
      ["use", "walk", 32, 16, 0],
      ...tiles(48, -8, 64, 16, 17),
      ["b", 48, 17, -0.8, 48.8, 23, 0, "slate"],
      ["b", 48, 17, 8, 48.8, 23, 8.8, "slate"],
      ["b", 48, 22.5, -0.8, 48.8, 23.5, 8.8, "or"],
      ["b", 62, 0, -7, 63.5, 16, -5.5, "slate"],
      ["b", 62, 0, 13.5, 63.5, 16, 15, "slate"],
      ["man", 55, 17, 5],
    ],
    l: [["Your building", "", 57, 17, 4]],
    t: [["Main line", 4, JY, 22]],
  },
  outpost: {
    n: "Outpost",
    ex: 1,
    azimuth: 0.8,
    elevation: 0.22,
    distance: 118,
    target: [36, 11, 4],
    use: "The end of a line at a far site, without a junction.",
    uses: [
      ["1 or more", "Leg"],
      [1, "Pylon"],
      [1, "End Stop"],
    ],
    how: "Set the End Stop on the ground, at least 3 foundations from the last pylon, and drag the tube across in one piece. On rough ground, sink its pillar and the end of the stairs until they fit.",
    p: [
      ["use", "leg", 0, 0, 0],
      ["use", "pylon", 0, 16, 0, 0, 1],
      ["wire", [-8, 27.4, 1], [4, 27.7, 1]],
      ["wire", [4, 27.7, 1], [33.2, 16, 4.9 - 4]],
      ["use", "endstop", 32, 0, -4],
      ...((q) => [
        ["path", [[-12, JY, 4], ...q]],
        ["ride", [[-12, JY, 4], ...q, [38, 10.3, 4]]],
      ])(noodle([4, JY, 4], [1, 0, 0], [32, 10.3, 4], [1, 0, 0], 0.45)),
    ],
    l: [["Drawn by hand", "one piece", 18, 16.6, 4]],
    t: [["Line in", -9, JY, 4]],
  },
};
PLATFORM.push(...STOPS.platform.p.filter((q) => q[0] !== "arrow" && !(q[0] === "b" && q[2] === 0)));

export { noodle, tiles, PAINTED, PLATFORM, STOPS };
