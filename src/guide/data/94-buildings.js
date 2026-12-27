import { FLOOR } from "./91-storage.js";
import { ITEMS } from "./3-items.js";
import { blueprintName } from "./93-folders.js";
import { JOINT, joinCounts } from "./5-designs.js";
import { laneMap, lanesOf } from "./4-lanes.js";
import { GENERAL } from "./92-general.js";
import { PAINTED, tiles } from "./7-hypertubes.js";

// The pieces that go around a factory or a yard. This file is after 93-folders.js, because it uses the names of the factory blueprints. The pieces are a part of GENERAL, thus they use the same format.
// The pieces of a hall stand on a ring of foundations around the factory blueprints. In a wall, z = 0 is the outer side.
// A wall is one floor high: 15 m from the top of its foundation to the bottom of the next floor.
// Four sides of a rectangle, W by D, that starts at 0, 0. at() puts a piece n that is w wide at place s of a side, and the outer side is always away from the middle.
const around = (W, D, y) => ({
  front: (n, s) => ["use", n, s, y, -8],
  back: (n, s, w) => ["use", n, s + w, y, D + 8, 2],
  left: (n, s, w) => ["use", n, -8, y, s + w, 1],
  right: (n, s) => ["use", n, W + 8, y, s, 3],
  corners: (n) => [
    ["use", n, -8, y, -8],
    ["use", n, -8, y, D + 8, 1],
    ["use", n, W + 8, y, D + 8, 2],
    ["use", n, W + 8, y, -8, 3],
  ],
});
{
  const TOPW = FLOOR,
    byName = (id) => ITEMS.find((i) => i.id === id),
    SHOP = "From the AWESOME Shop";
  // The layers of a wall, from x0 to x1. The pillars and the beam are at the outer edge, and the wall is 1 m behind them.
  const layers = (x0, x1) => [
    ["b", x0, 1, 1, x1, 5, 1.5, "conc"],
    ["b", x0, 5, 1.15, x1, 13, 1.35, "glass"],
    ["b", x0, 8.8, 1, x1, 9.2, 1.5, "slate"],
    ["b", x0, 13, 1, x1, TOPW, 1.5, "slate"],
  ];
  const top = (x0, x1) => ["b", x0, TOPW - 0.5, 0.02, x1, TOPW + 0.5, 0.98, "or"],
    post = (x) => ["b", x, 1, 0, x + 1, TOPW, 1, "slate"];
  const steps = (a, b, s) => Array.from({ length: (b - a) / s }, (_, i) => a + i * s);
  // The hall. N is the number of blueprints in a row, R is the number of rows, and F is the number of floors of the walls.
  const hall = (N, R, F, roof) => {
    const W = 32 * N,
      D = 32 * R,
      ids = (F > 1 ? ["reinforced-plate", "rotor"] : ["iron-plate", "iron-rod"]).slice(0, R),
      name = (id) => blueprintName(byName(id)),
      roofs = ((W + 16) / 16) * ((D + 16) / 16),
      floors = steps(0, F, 1);
    return {
      n: "Factory Hall",
      ex: 1,
      open: 0,
      routes: 0,
      az: -0.75,
      el: 0.36,
      dist: 62 + 28 * N + 22 * R + 12 * F,
      cx: W / 2,
      cy: 9 * F,
      cz: D / 2,
      opts: [
        ["Row length", [1, 2, 3, 4], N, 1],
        ["Rows", [1, 2], R, 1],
        ["Floors", [1, 2], F, 1],
        ["Roof", ["On", "Off"], roof],
      ],
      make: (...q) => hall(...q),
      use:
        F > 1
          ? "The same hall with a second floor of walls, for blueprints that are taller than 15 m. The second floor has a gallery all the way around, so you can look down on the machines."
          : "Your factory rows with a building around them. The walls stand on their own ring of foundations, so nothing inside has to move.",
      uses: [
        ...ids.map((id) => [N, name(id)]),
        [F * (4 * N + 2 * R), "Factory Wall"],
        [F * 4 * R, "Factory Gate"],
        [F * 4, "Factory Corner"],
        [roofs, "Factory Roof", ...(roof === "On" ? [] : ["hidden now"])],
      ],
      hand: [
        [2 * R, "Conveyor belt, 8 m, through the gates"],
        ...[[joinCounts(ids.flatMap((id, r) => Array.from({ length: N }, (_, i) => [32 * i, 32 * r, id])))[1], JOINT]].filter(([n]) => n),
        ...(F > 1 ? [[(W + D) / 2 + 8 * R, "Modern Railing, along the inner edge of the gallery and across the upper gates"]] : []),
      ],
      facts: [
        ["Ground you need", `${W + 16} × ${D + 16} m`],
        ["Room inside", F > 1 ? "31 m high" : "15 m high"],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Stamp your rows first, and get them running.",
        "Put a Factory Corner at each corner of the block.",
        "Put a Factory Gate at both ends of each row, where the lanes come through. Each gate goes next to a corner, or next to the gate of the row beside it.",
        "Fill the rest with the Factory Wall.",
        ...(F > 1 ? ["Stamp the same ring again on top of the first one."] : []),
        "Cover it with the Factory Roof, with all the windows on the same side.",
      ],
      how: "Refineries, and blueprints with machines on the upper deck, need two floors. Everything else needs one. To make a row longer later, move one end of the hall.",
      p: [
        ...ids.flatMap((id, r) =>
          steps(0, N, 1).map((i) => {
            const it = byName(id),
              l = laneMap(lanesOf(it));
            // The items that go in for all the blueprints that follow, and the items that come out of all the blueprints before.
            return ["blueprint", it.id, 32 * i, 32 * r, { ...l, L1: l.L1 * (N - i), O: l.O * (i + 1) }, FLOOR * F];
          }),
        ),
        ...floors.flatMap((f) => {
          const y = FLOOR * f,
            q = around(W, D, y);
          return [
            ...q.corners("fcorner"),
            ...steps(0, W, 16).flatMap((s) => [q.front("fwall", s), q.back("fwall", s, 16)]),
            ...steps(0, R, 1).flatMap((r) => [
              ...[0, 24].flatMap((s) => [q.left("fgate", 32 * r + s, 8), q.right("fgate", 32 * r + s)]),
              q.left("fwall", 32 * r + 8, 16),
              q.right("fwall", 32 * r + 8),
            ]),
            ...(f
              ? [
                  ["rail", 0, -0.3, W, -0.3, y + 1],
                  ["rail", 0, D + 0.3, W, D + 0.3, y + 1],
                  ["rail", -0.3, 0, -0.3, D, y + 1],
                  ["rail", W + 0.3, 0, W + 0.3, D, y + 1],
                  ...steps(0, R, 1).flatMap((r) => [0, 24].flatMap((s) => [-7.4, W + 7.4].map((x) => ["rail", x, 32 * r + s + 1, x, 32 * r + s + 7, y + 1]))),
                ]
              : []),
          ];
        }),
        ...(roof === "On" ? steps(-8, W + 8, 16).flatMap((x) => steps(-8, D + 8, 16).map((z) => ["use", "froof", x, FLOOR * F, z])) : []),
        // By hand: the belts from the gates to the row.
        ...ids.flatMap((id, r) => {
          const l = laneMap(lanesOf(byName(id)));
          return [
            [0, -8, 2, l.L1],
            [1, W, 30, l.O],
          ].map(([d, x, z, v]) => [
            "belt",
            d,
            [
              [x, 32 * r + z],
              [x + 8, 32 * r + z],
            ],
            v * N,
          ]);
        }),
        ["man", 8, 1, -3.4],
      ],
      l: [],
      t: ids.flatMap((id, r) => {
        const it = byName(id);
        return [
          [`Lane 1: ${lanesOf(it)[0].item} In`, -7.5, 3, 32 * r + 2],
          [`Lane 6: ${it.n} Out`, W + 7.5, 14, 32 * r + 30],
        ];
      }),
    };
  };
  Object.assign(GENERAL, {
    fwall: {
      n: "Factory Wall",
      az: -2.45,
      el: 0.22,
      dist: 52,
      cx: 8,
      cy: 8,
      cz: 4,
      size: "16 × 8 × 16 m",
      use: "One bay of a factory building, with windows, and a path behind it along your machines.",
      facts: [
        ["Height", "One floor, 16 m"],
        [SHOP, "Windowed Walls and Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "The wall stands 1 m in from the edge, so the pillars and the beam stick out. Windows need silica, so use plain walls until you have quartz.",
      heights: [
        ["Concrete", 0, 4, 12, 1],
        ["Windows", 4, 12, 12, 1.2],
        ["Dark walls", 12, 15, 12, 1],
        ["Top beam", 14.5, 15.5, 4, 0, 15],
      ],
      parts: [
        `2 foundations of 1 m, ${PAINTED}`,
        "2 Concrete Walls, 4 m, at the bottom",
        "4 Frame Windows",
        "6 FICSIT Walls, 1 m, painted dark, above the windows",
        "Metal beams on the outside, one every 8 m",
        "Painted Beam in orange along the top",
      ],
      p: [...tiles(0, 0, 16, 8, 1, "path"), ...layers(0, 16), post(0), post(8), top(0, 16)],
      l: [],
      t: [
        ["Outside", 12, 1.6, 0],
        ["Your factory", 8, 1.4, 8],
      ],
    },
    fcorner: {
      n: "Factory Corner",
      az: -2.3,
      el: 0.24,
      dist: 46,
      cx: 4,
      cy: 8,
      cz: 4,
      size: "8 × 8 × 16 m",
      use: "The corner of a factory building, with a thick pillar where the two walls meet.",
      facts: [
        ["Height", "One floor, 16 m"],
        [SHOP, "Windowed Walls, Structural Beam Pack and Metal Pillar Set"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "One blueprint does all four corners, so turn it to fit.",
      heights: [
        ["Pillar", 0, 15, 1, 0],
        ["Top beams", 14.5, 15.5, 6, 0, 15],
      ],
      parts: [
        `1 foundation of 1 m, ${PAINTED}`,
        "2 Concrete Walls, 4 m",
        "4 Frame Windows",
        "6 FICSIT Walls, 1 m, painted dark",
        "4 Small Metal Pillars, one on top of the other",
        "2 Painted Beams in orange",
      ],
      p: [
        ...tiles(0, 0, 8, 8, 1, "path"),
        ...layers(2, 8),
        ["use", layers(0, 6), 0, 0, 8, 1],
        ["b", 0, 1, 0, 2, TOPW, 2, "slate"],
        ["b", 2, TOPW - 0.5, 0.02, 8, TOPW + 0.5, 0.98, "or"],
        ["b", 0.02, TOPW - 0.5, 2, 0.98, TOPW + 0.5, 8, "or"],
      ],
      l: [],
      t: [],
    },
    fgate: {
      n: "Factory Gate",
      az: -2.45,
      el: 0.22,
      dist: 46,
      cx: 4,
      cy: 8,
      cz: 4,
      size: "8 × 8 × 16 m",
      use: "The way through a wall, for you and the belts. Its sign says what the factory makes.",
      facts: [
        ["Lanes that fit", "All of them: 1, 3 and 5 on one side of a row, 2, 4 and 6 on the other"],
        [SHOP, "Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "The lanes are always over the first and the last foundation of a row, so a gate at each of those lets every lane through.",
      heights: [
        ["Posts", 0, 15, 0.5, 0],
        ["Beam across", 7.5, 8.5, 4, 0, 8],
        ["Top beam", 14.5, 15.5, 4, 0, 15],
      ],
      parts: [`1 foundation of 1 m, ${PAINTED}`, "2 metal beams, 15 m high", "1 metal beam across", "Painted Beam in orange along the top", "Sign, 4 m"],
      p: [
        ...tiles(0, 0, 8, 8, 1, "path"),
        ["b", 0, 1, 0, 1, TOPW, 1, "slate"],
        ["b", 7, 1, 0, 8, TOPW, 1, "slate"],
        ["b", 1, 8.5, 0, 7, 9.5, 1, "slate"],
        top(0, 8),
        ["use", [["signz", 0, 0, 0, 5, 1.5, "FACTORY"]], 4, 10.4, 0.2, 2],
      ],
      l: [],
      t: [
        ["Belts and people", 4, 2.4, 0],
        ["Lanes 5 and 6", 4, 13, 0],
      ],
    },
    froof: {
      n: "Factory Roof",
      az: -0.8,
      el: 0.38,
      dist: 46,
      cx: 8,
      cy: 2,
      cz: 8,
      size: "16 × 16 × 5 m",
      use: "A sawtooth roof with windows that let daylight in.",
      facts: [
        ["Covers", "Four foundations"],
        [SHOP, "FICSIT Roofs, Windowed Walls and Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "It goes on top of the walls and repeats in both directions. Keep all the windows on the same side. If the building is 8 m too short for the last piece, let it stick out over the gates.",
      base: 0,
      heights: [
        ["Windows", 0, 4, 15.5, 8],
        ["Orange beams", 3.5, 4.5, 15.5, 4, 4],
      ],
      parts: ["4 FICSIT Roofs, 4 m, in dark metal", "4 Frame Windows", "10 metal beams, for the frame", "2 Painted Beams in orange, above the windows"],
      p: [
        // The slope starts on the top of the wall beam. The windows are 4 m high, with a beam below and above them.
        ...[0, 8].flatMap((x) => [
          ["quad", [x, 0.5, 0], [x + 8, 4.5, 0], [x + 8, 4.5, 16], [x, 0.5, 16], "roof"],
          ["b", x + 7.04, -0.5, 0, x + 7.96, 0.5, 16, "slate"],
          ["b", x + 7.4, 0, 1, x + 7.6, 4, 15, "glass"],
          ["b", x + 7, 3.5, 0, x + 8, 4.5, 16, "or"],
          ...[0, 15].flatMap((z) => [
            ["b", x + 7, 0, z, x + 8, 4, z + 1, "slate"],
            ["beam", [x + 1, 0.44, z + 0.5], [x + 7, 3.44, z + 0.5], 1, "slate"],
          ]),
        ]),
      ],
      l: [],
      t: [],
    },
    yedge: {
      n: "Yard Edge",
      az: -2.4,
      el: 0.34,
      dist: 52,
      cx: 8,
      cy: 7,
      cz: 4,
      size: "16 × 8 × 15 m",
      use: "The edge of an open floor: a path, a low wall and a lamp. Its side goes 4 m down, to hide the ground under your foundations.",
      facts: [
        ["Covers a drop of", "Up to 4 m"],
        ["Power", "1 MW, for the lamp"],
        [SHOP, "Road Barrier, Street Light and Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: 'The top is level with your floor. For a deeper drop, see <a href="#foundations">Foundations</a>. For a way out, use a Walkway Crossing instead.',
      parts: [`2 foundations, 4 m high, ${PAINTED}`, "4 Road Barriers", "Painted Beam in orange, sunk into the outer edge", "Street lamp"],
      p: [
        ["b", 0, 0, 0, 8, 4, 8, "path"],
        ["b", 8, 0, 0, 16, 4, 8, "path"],
        ["b", 0, 3.1, 0, 16, 4.1, 1, "or"],
        ...[0, 4, 8, 12].map((x) => ["b", x + 0.1, 4, 0.25, x + 3.9, 5, 0.75, "path"]),
        ["lamp", 8, 4, 0.98, 1],
      ],
      l: [],
      t: [["Level with your floor", 8, 4.4, 8]],
    },
    ycorner: {
      n: "Yard Corner",
      az: -2.3,
      el: 0.38,
      dist: 28,
      cx: 4,
      cy: 2.5,
      cz: 4,
      size: "8 × 8 × 5 m",
      use: "The corner of a yard, with the low wall on two sides.",
      facts: [
        ["Covers a drop of", "Up to 4 m"],
        [SHOP, "Road Barrier and Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "It does all four corners, so turn it to fit.",
      parts: [`1 foundation, 4 m high, ${PAINTED}`, "4 Road Barriers", "2 Painted Beams in orange, sunk into the outer edges"],
      p: [
        ["b", 0, 0, 0, 8, 4, 8, "path"],
        ["b", 0, 3.1, 0, 8, 4.1, 1, "or"],
        ["b", 0, 3.1, 1, 1, 4.1, 8, "or"],
        ...[0.25, 4.1].map((x) => ["b", x, 4, 0.25, x + 3.8, 5, 0.75, "path"]),
        ...[0.8, 4.4].map((z) => ["b", 0.25, 4, z, 0.75, 5, z + 3.5, "path"]),
      ],
      l: [],
      t: [],
    },
    tower: {
      n: "Sign Tower",
      az: -0.6,
      el: 0.2,
      dist: 62,
      cx: 4,
      cy: 12,
      cz: 4,
      size: "8 × 10 × 24 m",
      use: "Names a site and lights it up, so you can find it from far away.",
      facts: [
        ["Power", "6 MW, for the flood light"],
        [SHOP, "Billboard Set, Flood Lights and Metal Pillar Set"],
        ["Unlocks at", "Tier 7, or earlier in the MAM"],
      ],
      how: "Put the name and the icon on the billboards, which glow without power. The flood light sticks out 5 m, so turn it toward the site. To light both sides, add a second one on the back.",
      heights: [
        ["Pillar", 0, 16, 5, 4],
        ["Lower beam", 15.5, 16.5, 7, 4, 16],
        ["Wall", 16, 22, 1, 4],
        ["Upper beam", 21.5, 22.5, 7, 4, 22],
      ],
      parts: [
        "1 foundation of 1 m",
        "Small Pillar Support",
        "4 Small Metal Pillars, one on top of the other",
        "2 Small Billboards, one on each side",
        "1 Concrete Wall, 4 m, between the billboards",
        "2 Concrete Walls, 1 m, above it",
        "1 Wall Mounted Flood Light, straight down",
        "2 Painted Beams in orange",
        "Power pole",
      ],
      p: [
        ...tiles(0, 0, 8, 8, 1),
        ["b", 2, 1, 2, 6, 2, 6, "conc"],
        ["b", 3, 1, 3, 5, 17, 5, "slate"],
        ["b", 0, 16.5, 3.5, 8, 17.5, 4.5, "or"],
        ["b", 0, 17, 3.75, 8, 23, 4.25, "conc"],
        ["b", 0, 22.5, 3.5, 8, 23.5, 4.5, "or"],
        ["signz", 4, 19, 4.45, 8, 4, "SITE NAME"],
        ["use", [["signz", 0, 0, 0, 8, 4, "SITE NAME"]], 4, 19, 3.55, 2],
        ["flood", 4, 22.2, 4.25],
        ["pole", 7, 1, 7, 7],
      ],
      l: [
        ["Flood light", "8 m wide", 4, 22.2, 8],
        ["Power pole", "", 7, 8, 7],
      ],
      t: [],
    },
    fhall: hall(2, 1, 1, "On"),
    pyard: (() => {
      const W = 72,
        D = 48,
        q = around(W, D, -3),
        g = around(W, D, 0),
        // The place on the longer sides that is left: 8 m, in the middle.
        long = [0, 16, 40, 56];
      return {
        n: "Power Yard",
        ex: 1,
        open: 0,
        routes: 0,
        az: -0.7,
        el: 0.42,
        dist: 166,
        cx: 36,
        cy: 6,
        cz: 24,
        use: 'The six generators of the <a href="#plants" data-go="plants fuelplant ">Fuel Plant</a>, with a finished edge around them. It works the same around any open floor: a mine, a sink, or the ground next to a station.',
        uses: [
          [6, "Fuel Generator"],
          [13, "Yard Edge"],
          [4, "Yard Corner"],
          [1, "Walkway Crossing"],
          [1, "Sign Tower"],
        ],
        hand: [[4, "Foundation, 4 m high: two where the pipe comes in, one under the crossing and one under the tower"]],
        facts: [
          ["Ground you need", "88 × 64 m"],
          ["Way in", "8 m wide, in the middle of a long side"],
        ],
        steps: [
          "Build the plant first, with its pipes.",
          "Put a Yard Corner at each corner, level with the floor.",
          "Fill the sides with the Yard Edge. Leave out one piece where the pipe comes in, and put two plain foundations there, 4 m high.",
          "A long side has 8 m left. Put a Walkway Crossing there as the way in, and the Sign Tower on the other side. Both are only 1 m thick, so put a 4 m foundation under each.",
        ],
        how: "If a side has 8 m left over, use it for the way in, for Stairs or for the tower.",
        p: [
          ...[0, 24, 48].flatMap((x) => [
            ["use", "gas", x + 24, 0, 24, 2],
            ["use", "gas", x, 0, 24],
          ]),
          ...q.corners("ycorner"),
          ...long.flatMap((s) => [q.front("yedge", s), q.back("yedge", s, 16)]),
          ...[0, 16, 32].map((s) => q.right("yedge", s)),
          ...[0, 32].map((s) => q.left("yedge", s, 16)),
          g.front("wcross", 32),
          g.back("tower", 32, 8),
          ...[16, 24].map((z) => ["b", -8, -3, z, 0, 1, z + 8, "conc"]),
          ...[-8, 48].map((z) => ["b", 32, -4, z, 40, 0, z + 8, "conc"]),
          ...[
            [
              [-14, 24],
              [-4, 24],
            ],
            [
              [-4, 22],
              [-4, 26],
            ],
            [
              [-4, 22],
              [0, 22],
            ],
            [
              [-4, 26],
              [0, 26],
            ],
          ].map((l) => ["pipe", 0, l]),
        ],
        l: [],
        t: [["Fuel In", -13, 3, 24]],
      };
    })(),
  });
}

export { around };
