import { inFoundations } from "./1-blueprints.js";
import { GENERAL } from "./92-general.js";
import { tiles } from "./7-hypertubes.js";
import { around } from "./94-buildings.js";

// The Foundations chapter: supports for a floor above uneven ground. This file is after 94-buildings.js, because the Raised Hall shows a Factory Hall. The pieces are a part of GENERAL.
// All pieces are 9 m high: 8 m, and foundations of 1 m that touch the floor above. Below a Floor Pillar go the Pillar Middle and the Pillar Bottom of the raised track, which are 8 m each.
// If each side of a building is a multiple of 32 m, and 16 m for the ring, then pillars of 16 m with gaps of 16 m fit it, with a pillar at each corner.
const UNDER = 9;
{
  const SHOP = "From the AWESOME Shop",
    top = (y) => ["Top beams", y - 0.5, y + 0.5, 8, 0.5, y];
  Object.assign(GENERAL, {
    fpillar: {
      n: "Floor Pillar",
      az: 0.7,
      el: 0.05,
      dist: 46,
      cx: 8,
      cy: 4.5,
      cz: 8,
      size: "16 × 16 × 9 m",
      use: "Holds up four foundations of your floor on one thick pillar.",
      facts: [
        ["Under it", "Pillar Middles, then a Pillar Bottom"],
        [SHOP, "Metal Pillar Set and Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: 'Its four foundations go right under your floor. If the ground is less than 8 m below, this piece is enough, and it sinks in. If it\'s lower, add <a href="#foundations" data-go="foundations middle ">Pillar Middles</a> and a <a href="#foundations" data-go="foundations bottom ">Pillar Bottom</a>.',
      base: 0,
      heights: [["Pillar", 0, 4, 8, 8], top(8)],
      parts: ["4 foundations of 1 m", "1 Big Pillar Support, wide side up", "1 Big Metal Pillar", "4 angled metal beams", "4 Painted Beams in orange, around the top"],
      p: [
        ...tiles(0, 0, 16, 16, 9),
        ["b", 6, 0, 6, 10, 4, 10, "slate"],
        ["frus", 8, 4, 8, 4, 4, 8, "slate"],
        ...[1, -1].flatMap((i) => [1, -1].map((k) => ["beam", [8 + i * 2, 0.9, 8 + k * 2], [8 + i * 7, 7.6, 8 + k * 7], 1, "slate"])),
        ...[0, 15].flatMap((q) => [
          ["b", 0.02, 7.5, q + 0.02, 15.98, 8.5, q + 0.98, "or"],
          ["b", q + 0.02, 7.5, 1, q + 0.98, 8.5, 15, "or"],
        ]),
      ],
      l: [],
      t: [],
    },
    ftruss: {
      n: "Floor Truss",
      az: -2.5,
      el: 0.05,
      dist: 42,
      cx: 8,
      cy: 5.5,
      cz: 4,
      size: "16 × 8 × 6 m",
      use: "Fills the gap between two Floor Pillars along the edge of a floor.",
      facts: [
        ["Reaches", "16 m"],
        [SHOP, "Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "It's 5 m deep under your floor, so the ground has to be lower than that. Both sides look the same. Leave it out on the inside, where nobody sees it.",
      base: 0,
      heights: [["Posts", 4, 8, 0.5, 0.5], ["Lower beams", 3.5, 4.5, 8, 0.5, 4], top(8)],
      parts: [
        "2 foundations of 1 m",
        "2 Painted Beams in orange, 16 m, at the top",
        "2 metal beams, 16 m, at the bottom",
        "4 metal beams, 4 m, for the posts",
        "4 angled metal beams",
        "2 metal beams across",
      ],
      p: [
        ...tiles(0, 0, 16, 8, 9),
        ...[0, 7].flatMap((z) => [
          ["b", 0.03, 7.5, z + 0.02, 15.97, 8.5, z + 0.98, "or"],
          ["b", 0, 3.5, z, 16, 4.5, z + 1, "slate"],
          ...[0, 15].map((x) => ["b", x, 4, z + 0.01, x + 1, 8, z + 0.99, "slate"]),
          ["beam", [1, 4.4, z + 0.5], [8, 7.6, z + 0.5], 0.8, "slate"],
          ["beam", [15, 4.4, z + 0.5], [8, 7.6, z + 0.5], 0.8, "slate"],
        ]),
        ...[0, 15].map((x) => ["b", x + 0.01, 3.52, 1, x + 0.99, 4.48, 7, "slate"]),
      ],
      l: [],
      t: [],
    },
    fbase: {
      n: "Floor Base",
      az: -2.45,
      el: 0.14,
      dist: 42,
      cx: 8,
      cy: 4.5,
      cz: 4,
      size: "16 × 8 × 9 m",
      use: "Closes the edge of a floor down to the ground, where the ground is less than 8 m below.",
      facts: [
        [SHOP, "Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "The wall sinks into the ground as far as it has to.",
      base: 0,
      heights: [["Pillars and wall", 0, 8, 8.5, 0.5], top(8)],
      parts: ["2 foundations of 1 m", "4 Concrete Walls, 4 m", "2 metal beams, 8 m, for the pillars", "Painted Beam in orange along the top"],
      p: [...tiles(0, 0, 16, 8, 9), ["b", 0, 0, 1, 16, 8, 1.5, "path"], ...[0, 8].map((x) => ["b", x, 0, 0, x + 1, 8, 1, "slate"]), ["b", 0.03, 7.5, 0.02, 15.97, 8.5, 0.98, "or"]],
      l: [],
      t: [["Outside", 12, 1, 0]],
    },
  });
  // The Raised Floor, or with hall the Raised Hall of the Buildings chapter. They are two designs, because the Foundations chapter comes before the walls.
  // A block of the hall has two rows of 16 m.
  // A floor of N blocks by R blocks of 32 m, with the ring, on ground that slopes down along x. At its start, the ground is 3.2 m below the bottom of the floor. With this slope, a part of each foot shows.
  const START = 3.2,
    SLOPE = 0.35,
    raised = (N, R, walls) => {
      const W = 32 * N,
        D = 32 * R,
        q = around(W, D, -UNDER),
        steps = (n) => Array.from({ length: n }, (_, i) => i),
        ground = (x) => START + SLOPE * (x + 8),
        end = ground(W + 16),
        hall = walls && GENERAL.fhall.make(N, 2 * R, 1, "On"),
        // The number of pieces of 8 m below each pillar of a column. The last one is the bottom, which sinks into the ground.
        below = (i) => Math.max(0, Math.ceil((ground(32 * i + 8) - UNDER) / 8)),
        cols = steps(N + 1),
        rows = steps(R + 1),
        middles = cols.reduce((a, i) => a + Math.max(0, below(i) - 1), 0) * (R + 1),
        bottoms = cols.filter((i) => below(i)).length * (R + 1),
        floor = tiles(-8, -8, W + 8, D + 8, 1);
      return {
        n: hall ? "Raised Hall" : "Raised Floor",
        ex: 1,
        open: 0,
        routes: 0,
        az: 1.0,
        el: 0.1,
        dist: 70 + 26 * N + 18 * R,
        cx: W / 2 + 6,
        cy: hall ? -3 : -9,
        cz: D / 2,
        opts: [["Length", [1, 2, 3], N, 1], walls ? ["Rows", [2, 4], 2 * R, 1] : ["Width", [1, 2], R, 1]],
        make: (n, r) => raised(n, walls ? r / 2 : r, walls),
        use: hall ? "A Factory Hall on a slope. The supports are the ones of the Raised Floor." : "A level floor on a slope.",
        uses: [
          [cols.length * rows.length, "Floor Pillar"],
          ...(middles ? [[middles, "Pillar Middle"]] : []),
          ...(bottoms ? [[bottoms, "Pillar Bottom"]] : []),
          [2 * N + R, "Floor Truss"],
          [R, "Floor Base"],
          ...(hall ? hall.uses : []),
        ],
        hand: hall ? hall.hand : [[floor.length, "Foundation, 1 m, for your floor"]],
        facts: [
          ["Floor", inFoundations(W + 16, D + 16)],
          ["Drop here", `${Math.round(ground(-8))} to ${Math.round(ground(W + 8))} m`],
          ["Between pillars", "2 foundations, or 4 from middle to middle"],
          ["Unlocks at", "Tier 4"],
        ],
        steps: [
          "Start your floor at the highest point of the ground, just above it, and build it level from there.",
          "Put a Floor Pillar under each corner, and one every 32 m between them.",
          "Under each one, add Pillar Middles until you almost reach the ground, and then a Pillar Bottom.",
          "Close the gaps along the edge: a Floor Base where the ground is near, and a Floor Truss everywhere else.",
          ...(hall ? ["Stamp your rows on the floor, and put the walls and the roof around them."] : []),
        ],
        how: "If a cliff, a road or a belt is in the way, leave that pillar out. The floor stays up without it.",
        p: [
          ["b", -24, -end - 2, -20, -8, -START, D + 20, "soil"],
          ["ramp", -8, -end, -20, W + 24, end - START, D + 40, true, "soil"],
          ["b", -8, -end - 2, -20, W + 16, -end, D + 20, "soil"],
          ...cols.flatMap((i) =>
            rows.flatMap((k) => {
              const [x, z] = [32 * i - 8, 32 * k - 8],
                n = below(i);
              return [["use", "fpillar", x, -UNDER, z], ...steps(n).map((j) => ["use", j < n - 1 ? "middle" : "bottom", x, -UNDER - 8 * (j + 1), z])];
            }),
          ),
          ...steps(N).flatMap((i) => [q.front("ftruss", 32 * i + 8), q.back("ftruss", 32 * i + 8, 16)]),
          ...steps(R).flatMap((k) => [q.left("fbase", 32 * k + 8, 16), q.right("ftruss", 32 * k + 8)]),
          ...(hall ? hall.p : [...floor, ["man", 4, 1, -5]]),
        ],
        l: hall ? [] : [["Your floor", "", W / 2, 1, D / 2]],
        t: hall ? hall.t : [],
      };
    };
  GENERAL.rfloor = raised(2, 1, false);
  GENERAL.rhall = raised(2, 1, true);
}
