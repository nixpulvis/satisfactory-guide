import { deepOf } from "./1-blueprints.js";
import { FLOOR } from "./91-storage.js";
import { ITEMS } from "./3-items.js";
import { itemOf } from "./35-alternates.js";
import { blueprintName } from "./93-folders.js";
import { floorUnder } from "./5-designs.js";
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
  // The pieces of a yard. Each one is there with and without a lamp. A lamp stands behind the low wall, and its arm goes in over the path: straight at an edge, and
  // at 45 degrees in a corner. Thus each piece is the same when it is reflected, and no left or right version is necessary.
  const LIT = { facts: [["Power", "1 MW, for the lamp"]], shop: "Road Barrier, Street Light and Structural Beam Pack", parts: ["Street lamp"] },
    DARK = { facts: [], shop: "Road Barrier and Structural Beam Pack", parts: [] };
  const yardEdge = (lit) => {
    const more = lit ? LIT : DARK;
    return {
      n: lit ? "Yard Edge Light" : "Yard Edge",
      az: -2.4,
      el: 0.34,
      dist: lit ? 52 : 40,
      cx: 8,
      cy: lit ? 7 : 3,
      cz: 4,
      size: `16 × 8 × ${lit ? 15 : 5} m`,
      use: `The edge of an open floor: a path and a low wall${lit ? ", with a lamp over the path" : ""}. Its side goes 4 m down, to hide the ground under your foundations.`,
      facts: [["Covers a drop of", "Up to 4 m"], ...more.facts, [SHOP, more.shop], ["Unlocks at", "Tier 4"]],
      how: `The top is level with your floor. For a deeper drop, see <a href="#foundations">Foundations</a>. ${
        lit
          ? "The arm of the lamp is 10 m up and ends right at your floor. If something tall stands there, use a plain Yard Edge."
          : "Use it where something tall stands right at the path, or where you want fewer lamps. Everywhere else, take the Yard Edge Light."
      }`,
      parts: [`2 foundations, 4 m high, ${PAINTED}`, "4 Road Barriers", "Painted Beam in orange, sunk into the outer edge", ...more.parts],
      p: [
        ["b", 0, 0, 0, 8, 4, 8, "path"],
        ["b", 8, 0, 0, 16, 4, 8, "path"],
        ["b", 0, 3.1, 0, 16, 4.1, 1, "or"],
        ...[0, 4, 8, 12].map((x) => ["b", x + 0.1, 4, 0.25, x + 3.9, 5, 0.75, "path"]),
        ...(lit ? [["lamp", 8, 4, 0.98, 1]] : []),
      ],
      l: [],
      t: [["Level with your floor", 8, 4.4, 8]],
    };
  };
  const yardCorner = (lit) => {
    const more = lit ? LIT : DARK;
    return {
      n: lit ? "Yard Corner Light" : "Yard Corner",
      az: -2.3,
      el: 0.38,
      dist: lit ? 46 : 28,
      cx: 4,
      cy: lit ? 7 : 2.5,
      cz: 4,
      size: `8 × 8 × ${lit ? 15 : 5} m`,
      use: `The corner of a yard, with the low wall on two sides${lit ? " and a lamp" : ""}.`,
      facts: [["Covers a drop of", "Up to 4 m"], ...more.facts, [SHOP, more.shop], ["Unlocks at", "Tier 4"]],
      how: `It does all four corners, so turn it to fit.${lit ? " The arm of the lamp goes in at 45° and stays over the corner, so it fits next to anything." : ""}`,
      parts: [`1 foundation, 4 m high, ${PAINTED}`, "4 Road Barriers", "2 Painted Beams in orange, sunk into the outer edges", ...more.parts],
      p: [
        ["b", 0, 0, 0, 8, 4, 8, "path"],
        ["b", 0, 3.1, 0, 8, 4.1, 1, "or"],
        ["b", 0, 3.1, 1, 1, 4.1, 8, "or"],
        ...[0.25, 4.1].map((x) => ["b", x, 4, 0.25, x + 3.8, 5, 0.75, "path"]),
        ...[0.8, 4.4].map((z) => ["b", 0.25, 4, z, 0.75, 5, z + 3.5, "path"]),
        ...(lit ? [["lamp", 1.6, 4, 1.6, 0.5]] : []),
      ],
      l: [],
      t: [],
    };
  };
  // Where the edge of a yard turns outward, such as where two yards become one. The two walls end at the corner of this piece, and one barrier across it closes the gap.
  const yardInner = (lit) => {
    const more = lit ? LIT : DARK;
    return {
      n: lit ? "Yard Inner Corner Light" : "Yard Inner Corner",
      az: -2.3,
      el: 0.5,
      dist: lit ? 46 : 28,
      cx: 4,
      cy: lit ? 7 : 2.5,
      cz: 4,
      size: `8 × 8 × ${lit ? 15 : 5} m`,
      use: `The corner where the edge of a yard turns outward${lit ? ", with a lamp" : ""}. You need it to make one yard out of two, or a yard in the shape of an L.`,
      facts: [["Covers a drop of", "Up to 4 m"], ...more.facts, [SHOP, lit ? "Road Barrier and Street Light" : "Road Barrier"], ["Unlocks at", "Tier 4"]],
      how: "A yard edge or an opening ends at each side of the barrier. The barrier closes the gap between their two walls.",
      parts: [`1 foundation, 4 m high, ${PAINTED}`, "Road Barrier, at 45° over the corner", ...more.parts],
      p: [["b", 0, 0, 0, 8, 4, 8, "path"], ["beam", [-1.35, 4.5, 1.35], [1.35, 4.5, -1.35], 0.5, "path"], ...(lit ? [["lamp", 1.2, 4, 1.2, 0.5]] : [])],
      l: [],
      t: [],
    };
  };
  // A yard around a floor of W by D pieces of 16 m, with a way in at the front.
  const yard = (W, D, lights) => {
    const [w, d] = [16 * W, 16 * D],
      q = around(w, d, -3),
      [edge, corner] = lights === "On" ? ["yedgelit", "ycornerlit"] : ["yedge", "ycorner"],
      way = 16 * Math.floor((W - 1) / 2),
      edges = [
        ...steps(0, w, 16).flatMap((s) => [q.front(edge, s), ...(s === way ? [] : [q.back(edge, s, 16)])]),
        ...steps(0, d, 16).flatMap((s) => [q.left(edge, s, 16), q.right(edge, s)]),
      ],
      name = (k) => ({ yedgelit: "Yard Edge Light", ycornerlit: "Yard Corner Light", yedge: "Yard Edge", ycorner: "Yard Corner" })[k];
    return {
      n: "Yard",
      ex: 1,
      open: 0,
      routes: 0,
      az: 0.6,
      el: 0.5,
      dist: 62 + 26 * Math.max(W, D),
      cx: w / 2,
      cy: 2,
      cz: d / 2,
      opts: [
        ["Wide", [1, 2, 3, 4], W, 1],
        ["Deep", [1, 2, 3, 4], D, 1],
        ["Lights", ["On", "Off"], lights],
      ],
      make: (a, b, c) => yard(+a, +b, c),
      use: "A path with a low wall around any open floor, such as a power plant, a mine or a parking lot.",
      uses: [
        [edges.length, name(edge)],
        [4, name(corner)],
        [2, "Yard Opening"],
      ],
      hand: [[(w * d) / 64, "Foundation, 1 m, for your floor"], ...(lights === "On" ? [[edges.length + 3, "Power line, from lamp to lamp"]] : [])],
      facts: [["Your floor", `${w} × ${d} m`], ["Ground you need", `${w + 16} × ${d + 16} m`], ...(lights === "On" ? [["Power", `${edges.length + 4} MW, for the lamps`]] : [])],
      steps: [
        "Build your floor first, with each side a multiple of 8 m.",
        "Put a corner at each corner of it.",
        "Fill the sides with edges, and leave out 8 or 16 m for each way in.",
        "Put a Yard Opening in each gap.",
        ...(lights === "On" ? ["Connect the lamps in a ring, and leave one gap in it for the line from your grid. A lamp takes two power lines."] : []),
      ],
      how: "Lamps are at most 16 m apart, so the whole path is lit. The plain pieces fit in the same places. Take those where something tall stands right at the path.",
      p: [...tiles(0, 0, w, d, 1), ...q.corners(corner), ...edges, ...[0, 8].map((s) => q.back("yopen", way + s, 8)), ["man", way + 8, 1, d + 4]],
      l: [],
      t: [["Way in", way + 8, 1.4, d + 8]],
    };
  };
  // The hall. N is the number of blueprints in a row, R is the number of rows, and F is the number of floors of the walls.
  const hall = (N, R, F, roof) => {
    const W = 32 * N,
      ids = (F > 1 ? ["reinforced-plate", "rotor"] : ["iron-plate", "iron-rod", "copper-sheet", "wire"]).slice(0, R),
      // How deep each row is. A row has a gate at its front and one at its back, and between them is a wall if there is room for it.
      Q = deepOf(ids.map((id) => itemOf(id).c)[0]),
      D = Q * R,
      gates = [0, Q - 8],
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
      dist: 62 + 28 * N + 0.7 * D + 12 * F,
      cx: W / 2,
      cy: 9 * F,
      cz: D / 2,
      opts: [
        ["Row length", [1, 2, 3, 4], N, 1],
        ["Rows", F > 1 ? [1, 2] : [1, 2, 3, 4], R, 1],
        ["Floors", [1, 2], F, 1],
        ["Roof", ["On", "Off"], roof],
      ],
      make: (n, r, f, ...q) => hall(n, Math.min(r, f > 1 ? 2 : 4), f, ...q),
      use:
        F > 1
          ? "The same hall with a second floor of walls, for blueprints that are taller than 15 m. The second floor has a gallery all the way around, so you can look down on the machines."
          : "Your factory rows with a building around them. The walls stand on their own ring of foundations, so nothing inside has to move.",
      uses: [
        ...ids.map((id) => [N, name(id)]),
        [F * (4 * N + (Q > 16 ? 2 * R : 0)), "Factory Wall"],
        [F * 4 * R, "Factory Gate"],
        [F * 4, "Factory Corner"],
        [roofs, "Factory Roof", ...(roof === "On" ? [] : ["hidden now"])],
      ],
      hand: [
        [2 * R, "Conveyor belt, 8 m, through the gates"],
        floorUnder(ids.flatMap((id) => Array(N).fill([0, 0, id]))),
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
        "Put a Factory Gate at both ends of each row, where the lanes come through. Each gate goes next to a corner, or next to another gate.",
        "Fill the rest with the Factory Wall. A row of 16 m has only gates at its ends.",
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
            return ["blueprint", it.id, 32 * i, Q * r, { ...l, L1: l.L1 * (N - i), O: l.O * (i + 1) }, FLOOR * F];
          }),
        ),
        ...floors.flatMap((f) => {
          const y = FLOOR * f,
            q = around(W, D, y);
          return [
            ...q.corners("fcorner"),
            ...steps(0, W, 16).flatMap((s) => [q.front("fwall", s), q.back("fwall", s, 16)]),
            ...steps(0, R, 1).flatMap((r) => [
              ...gates.flatMap((s) => [q.left("fgate", Q * r + s, 8), q.right("fgate", Q * r + s)]),
              ...(Q > 16 ? [q.left("fwall", Q * r + 8, 16), q.right("fwall", Q * r + 8)] : []),
            ]),
            ...(f
              ? [
                  ["rail", 0, -0.3, W, -0.3, y + 1],
                  ["rail", 0, D + 0.3, W, D + 0.3, y + 1],
                  ["rail", -0.3, 0, -0.3, D, y + 1],
                  ["rail", W + 0.3, 0, W + 0.3, D, y + 1],
                  ...steps(0, R, 1).flatMap((r) => gates.flatMap((s) => [-7.4, W + 7.4].map((x) => ["rail", x, Q * r + s + 1, x, Q * r + s + 7, y + 1]))),
                ]
              : []),
          ];
        }),
        ...(roof === "On" ? steps(-8, W + 8, 16).flatMap((x) => steps(-8, D + 8, 16).map((z) => ["use", "froof", x, FLOOR * F, z])) : []),
        // By hand: the belts from the gates to the row.
        ...ids.flatMap((id, r) => {
          const l = laneMap(lanesOf(byName(id)));
          return [
            [-8, 2, l.L1],
            [W, Q - 2, l.O],
          ].map(([x, z, v]) => ["belt", 0, [x, x + 8].map((u) => [u, Q * r + z]), v * N]);
        }),
        ["man", 8, 1, -3.4],
      ],
      l: [],
      t: ids.flatMap((id, r) => {
        const it = byName(id);
        return [
          [`Lane 1: ${lanesOf(it)[0].item} In`, -7.5, 3, Q * r + 2],
          [`Lane 3: ${it.n} Out`, W + 7.5, 3, Q * r + Q - 2],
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
      how: "The wall stands 1 m in from the edge, so the pillars and the beam stick out. The pillars line up with the ones of a Floor Base below. Windows need silica, so use plain walls until you have quartz.",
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
        ["Lanes that fit", "All of them: 1 and 4 on one side of a row, 2, 3, 5 and 6 on the other"],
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
        ["use", [["signz", 0, 0, 0, 4, 0.5, "FACTORY"]], 4, 9, -0.13, 2],
      ],
      l: [],
      t: [
        ["Belts and people", 4, 2.4, 0],
        ["Lane 6", 4, 13, 0],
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
    yedge: yardEdge(false),
    yedgelit: yardEdge(true),
    ycorner: yardCorner(false),
    ycornerlit: yardCorner(true),
    yinner: yardInner(false),
    yinnerlit: yardInner(true),
    yopen: {
      n: "Yard Opening",
      az: -2.4,
      el: 0.38,
      dist: 28,
      cx: 4,
      cy: 2.5,
      cz: 4,
      size: "8 × 8 × 4 m",
      use: "A way in or out of a yard, 8 m wide, for you, a belt, a pipe or a vehicle. It has the same edge, without the wall.",
      facts: [
        ["Covers a drop of", "Up to 4 m"],
        [SHOP, "Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "Put two next to each other for 16 m. It also fills the last 8 m of a side.",
      parts: [`1 foundation, 4 m high, ${PAINTED}`, "Painted Beam in orange, sunk into the outer edge"],
      p: [
        ["b", 0, 0, 0, 8, 4, 8, "path"],
        ["b", 0, 3.1, 0, 8, 4.1, 1, "or"],
      ],
      l: [],
      t: [["Level with your floor", 4, 4.4, 8]],
    },
    yard: yard(2, 2, "On"),
    fhall: hall(2, 1, 1, "On"),
  });
}

export { around };
