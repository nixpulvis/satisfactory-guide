import { inFoundations } from "./1-blueprints.js";
import { PAINTED, PLATFORM, STOPS, noodle, tiles } from "./7-hypertubes.js";
import { Belt } from "satisfactory-engine/factory";
import { pip } from "./8-power.js";
import { late } from "../late.js";

// Train blueprints. They use the same format as 7-hypertubes.js. x goes along the station and the track is in the middle of a foundation.
// A station and a platform are 16 m along the track and 34 m across it, thus they need five foundations across. The next foundation is the start of a bay.
// The openings of a platform are on one side, 16 m from the track and 3 m to each side of its center. The inputs and the outputs are 1 m and 5 m above the floor.
// These values come from the public modding project. The openings of an industrial storage container have the same heights.
// The two tracks of a double line are 8 m apart, on foundations next to each other. The box of a track is 6 m wide, thus 2 m stays free. Only a port has single tracks.
// The track pieces and the junctions are for the Mk.2 designer (40 m), because it unlocks at Tier 6, the same as trains.
// A turn from 0, 4. A quarter turn ends in the middle of a foundation when r is 20, 28 or 36.
const turn = (r, n = 16, to = 90) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = ((i / n) * to * Math.PI) / 180;
    return [r * Math.sin(t), 1, 4 + r - r * Math.cos(t)];
  });
// A track that moves h to the side over a length of L. It is two equal arcs.
const shift = (L, h, n = 10) => {
  const r = (L * L + h * h) / (4 * h),
    m = Math.asin(L / 2 / r),
    a = Array.from({ length: n + 1 }, (_, i) => {
      const t = (i / n) * m;
      return [r * Math.sin(t), 1, 4 + r - r * Math.cos(t)];
    });
  return [
    ...a,
    ...a
      .slice(0, -1)
      .reverse()
      .map(([x, y, z]) => [L - x, y, 8 + h - z]),
  ];
};
// The foundations below a list of tracks: each 8 m square that a track, 3 m to each side, goes over.
const bed = (...T) => {
  const S = new Set();
  T.forEach((p) =>
    p.slice(1).forEach((b, i) => {
      const a = p[i],
        L = Math.hypot(b[0] - a[0], b[2] - a[2]),
        u = (b[0] - a[0]) / L,
        v = (b[2] - a[2]) / L;
      for (let d = 0.05; d < L; d += 0.5) for (const w of [-3, 0, 3]) S.add([Math.floor((a[0] + u * d - v * w) / 8), Math.floor((a[2] + v * d + u * w) / 8)].join());
    }),
  );
  return [...S]
    .map((k) => k.split(",").map((q) => q * 8))
    .filter(([x, z]) => x >= 0 && z >= 0 && x < 40 && z < 40)
    .flatMap(([x, z]) => tiles(x, z, x + 8, z + 8, 1));
};
const floor = (...T) => bed(...T).length + " foundations of 1 m";
const named = (l, nm) => Object.assign(l, { nm });
// How each kind of part is reflected in a piece that is w wide. If a kind is not here, check.js gives an error.
const pointsOver = (l, w) => l.map(([x, y, z]) => [x, y, w - z]);
const REFLECT = {
  b: (w, x0, y0, z0, x1, y1, z1, m) => [x0, y0, w - z1, x1, y1, w - z0, m],
  rails: (w, p) => [pointsOver(p, w)],
  path: (w, p) => [pointsOver(p, w)],
  ride: (w, p, ...a) => [pointsOver(p, w), ...a],
  beam: (w, p, q, ...a) => [...pointsOver([p, q], w), ...a],
  belt: (w, d, p, v) => [d, p.map(([x, z]) => [x, w - z]), v],
  pipe: (w, d, p) => [d, p.map(([x, z]) => [x, w - z])],
  ring: (w, x, y, z, ...a) => [x, y, w - z, ...a],
  pole: (w, x, y, z, h) => [x, y, w - z, h],
  reg: (w, x, y, z, axis) => [x, y, w - z, axis],
  sign: (w, x, y, z, ...a) => [x, y, w - z, ...a],
  rail: (w, x0, z0, x1, z1, y) => [x0, w - z0, x1, w - z1, y],
  outlet: (w, x, y, z, ...a) => [x, y, w - z, ...a],
  joint: (w, [x, y, z], [a, b, c], ...more) => [[x, y, w - z], [a, b, -c], ...more],
  man: (w, x, y, z) => [x, y, w - z],
  elev: (w, x, y, z, ...a) => [x, y, w - z, ...a],
  estop: (w, x, y, z, turns, ...a) => [x, y, w - z, -turns, ...a],
  // A part from use must look the same when it is reflected.
  use: (w, k, x, y, z, turns = 0, ...a) => [k, x, y, w - z, -turns, ...a],
};
// A blueprint cannot be flipped in the game. This makes the left version of a piece.
const flip = (b) => {
  // A piece can make its left version itself.
  if (b.mirror) {
    const m = b.mirror();
    return { ...b, ...m, p: named(m.p, b.n + " Left") };
  }
  const w = +b.size.match(/\d+/g)[1],
    f = b.p.map(([t, ...a]) => [t, ...(REFLECT[t] ? REFLECT[t](w, ...a) : a)]);
  return {
    ...b,
    p: named(f, b.n + " Left"),
    l: b.l.map(([m, q, x, y, z]) => [m, q, x, y, w - z]),
    t: b.t.map(([m, x, y, z]) => [m, x, y, w - z]),
    ...(b.heights ? { heights: b.heights.map(([m, lo, hi, x, z, ...a]) => [m, lo, hi, x, w - z, ...a]) } : {}),
  };
};
// The roof that each bay has. The posts at the two sides are half posts, and two bays side by side make a full post.
const canopy = (t) => [
  ...[0, 15].flatMap((x) => [1, 17].map((z) => ["b", x, 1, z, x + 1, 14, z + 1, "slate"])),
  ...[1, 17].map((z) => ["b", 0, 13.5, z, 16, 14.5, z + 1, "or"]),
  ...[0, 15].map((x) => ["b", x, 13.5, 2, x + 1, 14.5, 17, "slate"]),
  ["b", 0, 14.5, 2, 16, 15, 18, "glass"],
  ["signz", 8, 17, 17.6, 8, 4, t],
];
const canopyH = [
  ["Posts", 0, 13, 15.5, 17.5],
  ["Roof beams", 12.5, 13.5, 8, 17.5, 13],
];
const bayFloor = (x) => [0, 8].flatMap((a) => tiles(a, 0, a + 8, 24, 1, a === x ? "path" : "conc"));
// The bays show the fastest belt. In the game you start with a slower one and upgrade it.
const TOP = Belt.speeds.at(-1),
  TOPT = `<span class="mk mk4">Mk.${Belt.speeds.length}</span> ${TOP.toLocaleString("en-US")}/min`;
// Each bay has its own belt or pipe, straight out of the back. Thus each car can have a different item, and each platform can have a full belt.
// OUT is the place of that belt or pipe along the bay. A belt leaves in the middle of a foundation, thus it is in line with a utility line and a rack. The container is 1 m to the side, because it is in line with the openings of the platform.
const OUT = { Load: 4, Unload: 12, Fluid: 8 };
const straightBelt = (d, x, a, b) => [
  "belt",
  d,
  [
    [x, a],
    [x, b],
  ],
  TOP,
];
const loadP = named(
  [
    ...bayFloor(8),
    ...canopy("LOAD"),
    [
      "belt",
      0,
      [
        [4, 24],
        [4, 21],
        [5, 18],
        [5, 15],
      ],
      TOP,
    ],
    ["cont", 5, 1, 9.5],
    straightBelt(0, 5, 4, -4),
    straightBelt(4, 5, 4, -4),
  ],
  "Load Bay",
);
const unloadP = named(
  [
    ...bayFloor(0),
    ...canopy("UNLOAD"),
    straightBelt(0, 11, -4, 4),
    straightBelt(4, 11, -4, 4),
    ["cont", 11, 1, 9.5],
    [
      "belt",
      0,
      [
        [11, 15],
        [11, 18],
        [12, 21],
        [12, 24],
      ],
      TOP,
    ],
  ],
  "Unload Bay",
);
// The pillar of the walkway in a port. The floor is 9 m up and 8 m wide.
const walkPil = (x, z) => [["b", x - 1, 0, z - 1, x + 1, 8, z + 1, "slate"], ...[1, -1].map((k) => ["beam", [x + k * 0.3, 4.3, z], [x + k * 3.4, 8.5, z], 0.8, "or"])];
const trk = (x0, x1, z) => [
  "rails",
  [
    [x0, 1, z],
    [x1, 1, z],
  ],
];
const EXTEND = "Add more cars at this end";
// The tracks of the pieces.
const T4 = [
    [0, 1, 4],
    [24, 1, 4],
  ],
  C20 = turn(20),
  C28 = turn(28),
  C36 = turn(36);
const mv = (l, x, z) => l.map((p) => [p[0] + x, 1, p[2] + z]),
  swap = (l) => l.map(([x, y, z]) => [z, y, x]).reverse(),
  ln = (...a) => a.map(([x, z]) => [x, 1, z]);
// Part of a circle. The angles are in degrees, from z to x.
const arc = (x, z, r, a, b, n = 16) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    return [x + r * Math.sin(t), 1, z + r * Math.cos(t)];
  });
// One quarter of the roundabout. The center of the ring is at 0, 0. The way in starts at 4, 40 and touches the ring at the angle RT. The way out is the same line, reflected.
const RR = 28,
  RI = 52 / 3,
  RT = Math.asin((4 + RI) / (RR + RI)),
  RA = (RT * 180) / Math.PI,
  WAYIN = arc(4 + RI, 40, RI, -90, RA - 180);
// The hypertube of a line. It is above the middle of the double track, TH above the track. An engine is 6 m high, thus it goes under the tube.
// One post with a hypertube support stands between the two tracks. The angle is the direction of the tube there, in degrees from x to z.
const TH = 9.3;
const post = (x, z, y = 1, deg = 0) => [
  ["b", x - 0.5, y, z - 0.5, x + 0.5, y + 8, z + 0.5, "slate"],
  ["use", [["ring", 0, 0, 0, "slate"]], x, y + TH, z, -deg / 90],
];
const tube = (p, y = 1) => ["path", p.map((q) => [q[0], y + TH, q[2]])];
// The tubes above a junction. The center is at 0, 0, and each way ends 16 m from it. A hypertube junction has three openings, 120 degrees apart and 2.5 m from its center.
const dirs = (...a) => a.map((d) => [Math.cos((d * Math.PI) / 180), 0, Math.sin((d * Math.PI) / 180)]);
const arm = (x, z, d, to, end) => ["path", noodle([x + 2.5 * d[0], 1 + TH, z + 2.5 * d[2]], d, [to[0], 1 + TH, to[1]], end, 0.35)];
const mast = (...e) => [
  ["b", -0.5, 1, -0.5, 0.5, 8, 0.5, "slate"],
  ["beam", ...e.map(([x, z]) => [x, 8, z]), 1, "or"],
];
// Four ways need two junctions, one behind the other on the diagonal. Each one turns its tubes only 15 degrees.
const HUB4 = [
  ...mast([-4, -4], [4, 4]),
  ...[0, 180].flatMap((t) => {
    const k = t ? 1 : -1,
      c = k * 5 * Math.SQRT1_2,
      D = dirs(45 + t, 165 + t, 285 + t);
    return [["split", c, 1 + TH, c, D], arm(c, c, D[1], [16 * k, 0], [k, 0, 0]), arm(c, c, D[2], [0, 16 * k], [0, 0, k]), ...post(15 * k, 0), ...post(0, 15 * k, 1, 90)];
  }),
  [
    "path",
    [
      [-1.77, 1 + TH, -1.77],
      [1.77, 1 + TH, 1.77],
    ],
  ],
];
// Three ways need one junction. Its third way goes to z = e.
const HUB3 = (e) => {
  const D = dirs(90, 210, 330);
  return [
    ...mast([0, -0.5], [0, 4]),
    ["split", 0, 1 + TH, 2, D],
    arm(0, 2, D[1], [-16, 0], [-1, 0, 0]),
    arm(0, 2, D[2], [16, 0], [1, 0, 0]),
    [
      "path",
      [
        [0, 1 + TH, 4.5],
        [0, 1 + TH, e],
      ],
    ],
    ...post(-15, 0),
    ...post(15, 0),
  ];
};
// The end of a line needs one junction. Its two other openings are the two ends of one loop, thus each way through the junction leads back to the line at z = 16.
// The supports on the loop are 12 m from its center at 0, -3.
const LOOP = [
  ["use", mast([0, -0.5], [0, 4]), 0, 0, 9],
  ["split", 0, 1 + TH, 11, dirs(90, 210, 330)],
  ...dirs(210, 330).map((d) => arm(0, 11, d, [12 * Math.sign(d[0]), -3], [0, 0, -1])),
  tube(arc(0, -3, 12, 270, 180)),
  tube(arc(0, -3, 12, 180, 90)),
  tube(ln([0, 13.5], [0, 16])),
  ...post(0, 15, 1, 90),
  ...post(-12, -3, 1, 90),
  ...post(12, -3, 1, 90),
  ...post(0, -15),
];
const QONE = [arc(0, 0, RR, 0, RA), arc(0, 0, RR, RA, 90), WAYIN];
const QUARTER = [arc(0, 0, RR, 0, RA), arc(0, 0, RR, RA, 90 - RA), arc(0, 0, RR, 90 - RA, 90), WAYIN, swap(WAYIN)];
// The tracks of a double line: straight, and moved h to the side over a length of L. The tracks are d from the line in the middle, thus they stay 8 m apart in the curves.
// The inner radius of the diagonal. With this value, a second piece at the far end is on the grid again.
const DI = 12 / (Math.SQRT2 - 1) - 4;
const D2 = (...X) => [4, 12].flatMap((z) => X.slice(1).map((x, i) => ln([X[i], z], [x, z])));
const sway = (L, h, c, D = [-4, 4]) =>
  D.map((d) => {
    const r = (L * L + h * h) / (4 * h),
      m = (Math.asin(L / 2 / r) * 180) / Math.PI;
    return [...arc(0, c + r, r - d, 180, 180 - m, 10), ...arc(L, c + h - r, r + d, -m, 0, 10).slice(1)];
  });
const pcs = (...T) => [...bed(...T), ...T.map((t) => ["rails", t])];
// The track that joins a double line. It is the track of Port Turnoff, reflected.
const FON = mv(C28, 0, 8)
  .map(([x, y, z]) => [40 - x, y, z])
  .reverse();
const DG = [arc(0, 4 + DI + 8, DI + 8, 180, 135), arc(0, 12 + DI, DI, 180, 135)];
// Raised track. The pillars are 112 m (14 foundations) apart, from center to center. A top is 16 m long, thus the gap is 96 m (12 foundations).
// One track or tube reaches 100 m. Thus this is the longest gap that one piece can cross, also on a slope.
// Slope Up starts level and ends with a slope of 1 to 8. Slope Down starts level and ends with the same slope downward. The track in the gap is straight.
// The level end of the track is always 11 m above the base of the top. Thus a step from a level end to a level end is 14 m.
const PITCH = 112,
  GAP = PITCH - 16,
  STEP = PITCH / 8;
const topP = (e) => [
  ...[1, -1].flatMap((i) => [1, -1].map((k) => ["beam", [8 + i, 0.9, 8 + k], [8 + i * 7, 8.5, 8 + k * 7], 1, "or"])),
  ["b", 6, 0, 6, 10, 4, 10, "slate"],
  ["frus", 8, 4, 8, 4, 4, 8, "slate"],
  ...[0.5, 14.5].map((z) => ["b", 0.5, 7.5, z, 15.5, 8.5, z + 1, "or"]),
  ...[0, 8].flatMap((z) => [
    ["b", 0, 8, z, 8, 11, z + 8, "conc"],
    ["b", 8, 8, z, 16, 11 + Math.min(e, 0), z + 8, "conc"],
    ...(e ? [["ramp", 8, 11 + Math.min(e, 0), z, 8, 1, 8, e < 0]] : []),
  ]),
  ["path", noodle([0, 11 + TH, 8], [1, 0, 0], [16, 11 + TH + e, 8], [1, 0, 0], 0.4)],
  ...post(0.5, 8, 11),
  ...post(15.5, 8, 11 + e),
  ...[4, 12].map((z) => [
    "rails",
    e
      ? Array.from({ length: 9 }, (_, n) => [2 * n, 11 + (e * n * n) / 64, z])
      : [
          [0, 11, z],
          [16, 11, z],
        ],
  ]),
];
const MID = [
  ["b", 6, 0, 6, 10, 4, 10, "slate"],
  ["b", 6, 4, 6, 10, 8, 10, "slate"],
  ...[5, 10].flatMap((k) => [
    ["b", 5, 6.5, k, 11, 7.5, k + 1, "or"],
    ["b", k, 6.5, 6, k + 1, 7.5, 10, "or"],
  ]),
  ...[1, -1].map((i) => ["beam", [8 + i * 1.3, 0.6, 6.8], [8 + i * 2.4, 7, 9.4], 0.8, "or"]),
];
const BOT = [
  ...[1, -1].flatMap((i) => [1, -1].map((k) => ["beam", [8 + i * 7.3, 0.3, 8 + k * 7.3], [8 + i, 7.4, 8 + k], 1, "or"])),
  ["b", 6, 4, 6, 10, 8, 10, "slate"],
  ["frus", 8, 0, 8, 4, 8, 4, "slate"],
];
// One square of a spacer: four foundations of 2 m. Squares of 4 m cannot give a step of 14 m with only foundations of 4 m between them.
const pad = (x, z, y, m = "path") => [0, 8].flatMap((i) => [0, 8].map((k) => ["b", x + i, y, z + k, x + i + 8, y + 2, z + k + 8, m]));
// A raised curve is one track of 90 degrees between two tops. The middle of the double line has this radius. It goes 64 m in each direction.
const CR = 56;
// A blueprint on the ground.
const at = (k, x, z, q = 0) => [["use", k, x, 0, z, q]];
// The train station and the platform next to it. The belt side is at the back.
const startP = (k) => [...tiles(0, 0, 32, 40, 1), ["plat", 8, 1, 20, 0, k], ["plat", 24, 1, 20, 0, "station"]];
const extraP = (k) => [...tiles(0, 0, 16, 40, 1), ["plat", 8, 1, 20, 0, k]];
// A station piece for items and the same piece for fluid share one button. The card has a choice between them.
const itemOrFluid = (k, f) => ({ opts: [["For", ["Items", "Fluid"], f ? "Fluid" : "Items"]], make: (v) => RAILS[v === "Fluid" ? k + "f" : k] });
const RAILS = {
  start: {
    ...itemOrFluid("start", 0),
    n: "Station and First Platform",
    azimuth: -0.7,
    elevation: 0.42,
    distance: 88,
    target: [15, 7, 22],
    size: "32 × 40 × 21 m",
    use: "The train station and its first freight platform. Every station begins with this one.",
    facts: [
      ["Cars", "1, and more if you add platforms"],
      ["Power", "50 MW, and 50 more while a train loads"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Turn the belt side toward the bays. For more cars, stamp a Freight Platform against the open end for each one.",
    parts: ["Train station", "Freight Platform, clicked onto its back end", "20 foundations of 1 m"],
    p: startP("item"),
    l: [
      ["Freight Platform", "one car", 8, 11, 34],
      ["Train station", "the engine stops here", 24, 20, 20],
    ],
    t: [
      ["Add platforms here", 0.4, 2.5, 20],
      ["Belt side", 8, 6.5, 37.2],
    ],
  },
  startf: {
    g: -1,
    ...itemOrFluid("start", 1),
    n: "Station and First Platform, Fluid",
    azimuth: -0.7,
    elevation: 0.42,
    distance: 88,
    target: [15, 7, 22],
    size: "32 × 40 × 21 m",
    use: "The same, with a fluid freight platform next to the train station.",
    facts: [
      ["Cars", "1, and more if you add platforms"],
      ["Power", "50 MW, and 50 more while a train loads"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Turn the pipe side toward the Fluid Bay. For more cars, stamp a Freight Platform against the open end for each one.",
    parts: ["Train station", "Fluid freight platform, clicked onto its back end", "20 foundations of 1 m"],
    p: startP("fluid"),
    l: [
      ["Fluid freight platform", "one car", 8, 12, 34],
      ["Train station", "the engine stops here", 24, 20, 20],
    ],
    t: [
      ["Add platforms here", 0.4, 2.5, 20],
      ["Pipe side", 8, 6.5, 37.2],
    ],
  },
  extra: {
    ...itemOrFluid("extra", 0),
    n: "Freight Platform",
    azimuth: -0.7,
    elevation: 0.42,
    distance: 76,
    target: [7, 6, 22],
    size: "16 × 40 × 21 m",
    use: "One more car for a station, as long as one bay.",
    facts: [
      ["Cars", "1"],
      ["Power", "50 MW while a train loads"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Stamp it against the open end, with both belt sides facing the same way. To make it, build a train station in the designer, click the platform onto it, and delete the station. If a train skips the platforms you added, the blueprints didn't join. Delete those platforms and click new ones on by hand.",
    parts: ["Freight Platform", "10 foundations of 1 m"],
    p: extraP("item"),
    l: [["Freight Platform", "one car", 8, 11, 34]],
    t: [
      ["Next one goes here", 0.4, 2.5, 20],
      ["Belt side", 8, 6.5, 37.2],
    ],
  },
  extraf: {
    g: -1,
    ...itemOrFluid("extra", 1),
    n: "Freight Platform, Fluid",
    azimuth: -0.7,
    elevation: 0.42,
    distance: 76,
    target: [7, 6, 22],
    size: "16 × 40 × 21 m",
    use: "One more car for a station, as long as one bay.",
    facts: [
      ["Cars", "1"],
      ["Power", "50 MW while a train loads"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Stamp it against the open end, with both pipe sides facing the same way. To make it, build a train station in the designer, click the platform onto it, and delete the station. If a train skips the platforms you added, the blueprints didn't join. Delete those platforms and click new ones on by hand.",
    parts: ["Fluid freight platform", "10 foundations of 1 m"],
    p: extraP("fluid"),
    l: [["Fluid freight platform", "one car", 8, 12, 34]],
    t: [
      ["Next one goes here", 0.4, 2.5, 20],
      ["Pipe side", 8, 6.5, 37.2],
    ],
  },
  hall: {
    n: "Station Entrance",
    azimuth: 0.75,
    elevation: 0.36,
    distance: 50,
    target: [8, 6, 12],
    size: "16 × 24 × 17 m",
    use: "The way in to a station, with the power for all of it.",
    facts: [
      ["Lines up with", "Every bay"],
      ["Power pole for", "The station and its platforms"],
      ["Unlocks at", "Tier 6"],
    ],
    how: 'Run one wire from the pole to the train station, which also powers the platforms. A <a href="#hypertubes" data-go="hypertubes platform ">Hypertube Stop</a> goes at the back, in the middle.',
    heights: canopyH,
    parts: [
      `6 foundations of 1 m, ${PAINTED}`,
      "6 metal beams, for the posts and the sides",
      "2 Painted Beams in orange",
      "Flat FICSIT Roofs in glass",
      "Power pole",
      "Sign",
      "Benches made from small walls or beams",
    ],
    p: [
      ...tiles(0, 0, 16, 24, 1, "path"),
      ...canopy("STATION NAME"),
      ["b", 1.4, 1, 5, 2.4, 1.6, 14, "slate"],
      ["b", 13.6, 1, 5, 14.6, 1.6, 14, "slate"],
      ["pole", 14, 1, 21, 7],
      ["man", 8, 1, 17],
    ],
    l: [
      ["Power pole", "one wire to the station", 14, 8, 21],
      ["Bench", "", 2, 1.6, 9],
    ],
    t: [],
  },
  load: {
    n: "Load Bay",
    azimuth: 0.75,
    elevation: 0.36,
    distance: 50,
    target: [8, 6, 11],
    size: "16 × 24 × 17 m",
    use: "Feeds one freight platform. The container keeps your belt moving while the platform is busy with a train.",
    facts: [
      ["Item In", TOPT],
      ["Holds", "48 stacks"],
      ["Power", "None"],
      ["Unlocks at", "Tier 6"],
    ],
    how: 'Two straight belts join the container to the platform. Your own belt goes in at the back, in the middle of a foundation, so a <a href="#bridges">utility line</a> or a rack lines up with it. There\'s a second opening above it if you ever want two belts for one car.',
    heights: canopyH,
    parts: [
      "Industrial storage container",
      `Conveyor belts, all Mk.${Belt.speeds.length} in the end`,
      `6 foundations of 1 m, 3 of them ${PAINTED}`,
      "6 metal beams, for the posts and the sides",
      "2 Painted Beams in orange",
      "Flat FICSIT Roofs in glass",
      "Sign",
    ],
    p: loadP,
    l: [
      ["Industrial storage container", "", 5, 4.6, 14.8],
      ["To the platform", "two belts", 5, 6, -2],
    ],
    t: [["Item In", 4, 2.5, 23.4]],
  },
  unload: {
    n: "Unload Bay",
    azimuth: 0.75,
    elevation: 0.36,
    distance: 50,
    target: [8, 6, 11],
    size: "16 × 24 × 17 m",
    use: "Empties one freight platform into a container, and sends the items on in a steady flow.",
    facts: [
      ["Item Out", TOPT],
      ["Holds", "48 stacks"],
      ["Power", "None"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "It's a Load Bay the other way around. Your belt leaves at the back, with a second opening above it.",
    heights: canopyH,
    parts: [
      "Industrial storage container",
      `Conveyor belts, all Mk.${Belt.speeds.length} in the end`,
      `6 foundations of 1 m, 3 of them ${PAINTED}`,
      "6 metal beams, for the posts and the sides",
      "2 Painted Beams in orange",
      "Flat FICSIT Roofs in glass",
      "Sign",
    ],
    p: unloadP,
    l: [
      ["Industrial storage container", "", 11, 3.2, 14.8],
      ["From the platform", "two belts", 11, 6, -2],
    ],
    t: [["Item Out", 12, 2.5, 23.4]],
  },
  fluid: {
    n: "Fluid Bay",
    azimuth: 0.75,
    elevation: 0.36,
    distance: 50,
    target: [8, 6, 11],
    size: "16 × 24 × 17 m",
    use: "Loads or unloads one fluid freight platform, because a fluid buffer works in both directions.",
    facts: [
      ["Fluid In or Out", pip],
      ["Pipes", "All on the floor"],
      ["Power", "None"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Facing the train from the bay, the pipe on the left fills the platform and the one on the right empties it. Remove the one you don't need. Your own pipe goes out at the back.",
    heights: canopyH,
    parts: [
      "Industrial fluid buffer",
      "3 pipeline junctions",
      "6 foundations of 1 m",
      "6 metal beams, for the posts and the sides",
      "2 Painted Beams in orange",
      "Flat FICSIT Roofs in glass",
      "Sign",
    ],
    p: [
      ...tiles(0, 0, 16, 24, 1),
      ...canopy("FLUID"),
      [
        "pipe",
        0,
        [
          [5, -4],
          [5, 4],
          [8, 4],
        ],
      ],
      [
        "pipe",
        0,
        [
          [11, -4],
          [11, 4],
          [8, 4],
        ],
      ],
      [
        "pipe",
        0,
        [
          [8, 4],
          [8, 7],
        ],
      ],
      ["tank", 8, 1, 14],
      [
        "pipe",
        0,
        [
          [8, 21],
          [8, 24],
        ],
      ],
    ],
    l: [
      ["Industrial fluid buffer", "", 8, 6, 20.7],
      ["Fills the platform", "", 5, 2.5, -2],
      ["Empties it", "", 11, 2.5, -2],
    ],
    t: [["Fluid In or Out", 8, 2.5, 23.4]],
  },
  portstop: {
    n: "Port Hypertube Stop",
    azimuth: -0.6,
    elevation: 0.36,
    distance: 92,
    target: [20, 8, 17],
    size: "40 × 32 × 20 m",
    use: "The one hypertube stop of a port. You land on a raised deck, and the walkway takes you to every line.",
    facts: [
      ["Tube comes in", "10.3 m up, level with a tube above a track"],
      ["Door", "1, for both directions"],
      ["Coming in", "At most 60 km/h"],
      ["Going out", "At least 150 km/h"],
      ["Power", "30 MW, plus lights"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "The floor is as high as an End Stop, so the tube from the main line runs level and straight. The walkway snaps onto the gap in the railing.",
    base: 9,
    heights: [
      ["Posts", 0, 7, 7.5, 15.5],
      ["Door beam", 3.5, 4.5, 4, 5.5, 4],
      ["Roof beams", 6.5, 7.5, 7.5, 10, 7],
      ["Front beam", 6.5, 7.5, 3, 15.5, 7],
    ],
    parts: [
      "1 hypertube entrance",
      "Hypertube Regulator (mod)",
      "2 hypertube supports, one under the entrance",
      `12 foundations of 1 m, 6 of them ${PAINTED}, and one Straight Arrow`,
      "2 Big Pillar Supports, wide side up, and 2 Big Metal Pillars",
      "9 angled Painted Beams",
      "4 Small Metal Pillars, in two stacks",
      "The door frame and the roof of a Hypertube Stop",
      "Modern railings",
      "3 benches and 3 street lamps",
      "Power pole",
      "Sign",
    ],
    p: [
      ...tiles(0, 16, 40, 24, 9),
      ...tiles(0, 24, 40, 32, 9, "path"),
      ["use", PLATFORM, 8, 8, 0, 3],
      ...tiles(0, 0, 8, 8, 9),
      ...tiles(0, 8, 8, 16, 9, "path"),
      ["arrow", 4, 9, 12, 1],
      ...[8, 32].flatMap((x) => [
        ...[1, -1].flatMap((i) => [1, -1].map((k) => ["beam", [x + i, 0.9, 24 + k], [x + i * 7, 8.5, 24 + k * 7], 1, "or"])),
        ["b", x - 2, 0, 22, x + 2, 4, 26, "slate"],
        ["frus", x, 4, 24, 4, 4, 8, "slate"],
      ]),
      ...[1, 5].map((x) => ["b", x, 0, 3, x + 2, 8, 5, "slate"]),
      ["beam", [2, 0.6, 4], [6, 7.6, 4], 0.8, "or"],
      ["rail", 0.3, 16, 0.3, 31.7, 9],
      ["rail", 0.3, 31.7, 39.7, 31.7, 9],
      ["rail", 39.7, 16.3, 39.7, 24, 9],
      ["rail", 8, 16.3, 39.7, 16.3, 9],
      ...[14, 22, 30].flatMap((x) => [
        ["b", x, 9, 17.4, x + 5, 9.5, 18.1, "slate"],
        ["lamp", x + 6.4, 9, 17.6, 1],
      ]),
    ],
    l: [
      ["Regulator", "brakes in, boosts out", 4, 11.8, 2.7],
      ["Bench and street lamp", "3 of each", 24.5, 9.5, 17.7],
    ],
    t: [
      ["Tube comes in", 4, 10.3, 0.2],
      ["Door", 4, 11.4, 6],
      ["To the walkway", 39.8, 9.4, 28],
    ],
  },
  walkway: {
    n: "Port Walkway",
    azimuth: -0.7,
    elevation: 0.36,
    distance: 66,
    target: [4, 4, 20],
    size: "8 × 40 × 11 m",
    use: "Carries you over the track of one line. Trains pass underneath.",
    facts: [
      ["Floor", "9 m up, level with the Port Hypertube Stop"],
      ["Room below", "Over 6 m, enough for an engine"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "The two pillars are 32 m apart, so the track goes between them.",
    parts: [`5 foundations of 1 m, ${PAINTED}`, "4 Small Metal Pillars, in two stacks", "4 angled Painted Beams in orange", "Modern railings"],
    p: [...tiles(0, 0, 8, 40, 9, "path"), ...[4, 36].flatMap((z) => walkPil(4, z)), ...[0.3, 7.7].map((x) => ["rail", x, 0, x, 40, 9])],
    l: [["Track goes under here", "between the pillars", 0.2, 7.8, 28]],
    t: [],
  },
  walkstairs: {
    n: "Port Stairs",
    azimuth: -0.85,
    elevation: 0.4,
    distance: 64,
    target: [8, 4, 17],
    size: "16 × 32 × 11 m",
    use: "From the walkway down to the Station Entrance of one line. The walkway carries on next to it.",
    facts: [
      ["Floor", "9 m up, level with the Port Hypertube Stop"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "The next Port Walkway snaps onto the end. After the last line, put a railing there.",
    parts: [`6 foundations of 1 m, ${PAINTED}`, "2 stairs, 4 m high each", "2 Small Metal Pillars, one on top of the other", "2 angled Painted Beams in orange", "Modern railings"],
    p: [
      ...tiles(8, 0, 16, 32, 9, "path"),
      ...tiles(0, 0, 8, 8, 9, "path"),
      ...tiles(0, 24, 8, 32, 1, "path"),
      ...walkPil(12, 16),
      ...Array.from({ length: 16 }, (_, i) => ["b", 0, Math.max(0, 7 - i * 0.5), 8 + i, 8, 8.5 - i * 0.5, 9 + i, "conc"]),
      ...[0.2, 7.8].map((x) => ["beam", [x, 9.9, 8], [x, 1.9, 24], 0.25, "or"]),
      ["rail", 15.7, 0, 15.7, 32, 9],
      ["rail", 8.3, 8, 8.3, 32, 9],
      ["rail", 0.3, 0.3, 7.7, 0.3, 9],
      ["rail", 0.3, 0.3, 0.3, 8, 9],
    ],
    l: [],
    t: [
      ["To the Station Entrance", 0.4, 1.4, 28],
      ["Next line", 12, 9.4, 31.6],
    ],
  },
  straight: {
    n: "Straight Track",
    azimuth: 0.75,
    elevation: 0.4,
    distance: 30,
    target: [8, 1.5, 4],
    size: "16 × 8 × 2 m",
    use: "The standard gap between two pieces: 16 m. A switch can't touch a platform, so one of these always goes in between.",
    facts: [
      ["Track", "16 m"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "For the long run between places, draw the track by hand. One piece of track reaches 100 m.",
    parts: ["Railway", "2 foundations of 1 m", "2 Painted Beams in orange, sunk into the sides"],
    p: [...tiles(0, 0, 16, 8, 1), trk(0, 16, 4), ["b", 0, 0.1, 0, 16, 1.1, 1, "or"], ["b", 0, 0.1, 7, 16, 1.1, 8, "or"]],
    l: [],
    t: [],
  },
  curve: {
    n: "Curve",
    azimuth: 0.75,
    elevation: 0.5,
    distance: 44,
    target: [12, 0, 13],
    size: "24 × 24 × 2 m",
    use: "Turns the track 90°, and ends straight in the middle of a foundation.",
    facts: [
      ["Radius", "20 m, and the game allows 17"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "It works for a turn in either direction, so you only have to rotate it. For a double line, use the Double Curve.",
    parts: ["Railway", floor(C20)],
    p: pcs(C20),
    l: [],
    t: [],
  },
  switch: {
    flip: 1,
    n: "Switch",
    azimuth: 0.75,
    elevation: 0.5,
    distance: 44,
    target: [12, 0, 13],
    size: "24 × 24 × 2 m",
    use: "Splits one track in two at 90°, or joins two into one if you turn it around.",
    facts: [
      ["Straight on", "24 m"],
      ["Turn", "20 m radius"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Both tracks start at the same point. The game adds a Railroad Switch Control there by itself, for when you drive by hand. If it doesn't show up, the switch won't work, so draw the track again.",
    parts: ["2 railways", floor(T4, C20)],
    p: [...pcs(T4, C20)],
    l: [],
    t: [],
  },
  double: {
    n: "Double Track",
    azimuth: 0.75,
    elevation: 0.45,
    distance: 60,
    target: [20, 0, 9],
    size: "40 × 16 × 11 m",
    use: "Two tracks side by side, one for each direction. This is your main line, with the hypertube above it.",
    facts: [
      ["Between the tracks", "8 m, center to center"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Trains keep right. Draw the tube by hand from post to post. It reaches 100 m, so on a straight line you can skip a post.",
    parts: ["2 railways of 40 m", "10 foundations of 1 m", "Hypertube support on a metal beam of 8 m"],
    p: [...pcs(...D2(0, 40)), tube(ln([0, 8], [40, 8])), ...post(20, 8)],
    l: [],
    t: [],
  },
  dcurve: {
    n: "Double Curve",
    azimuth: 0.75,
    elevation: 0.5,
    distance: 58,
    target: [16, 0, 17],
    size: "32 × 32 × 11 m",
    use: "Turns both tracks 90°.",
    facts: [
      ["Radius", "20 m inside, 28 m outside"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Both tracks turn around the same corner, so they stay 8 m apart. It works for a turn in either direction.",
    parts: ["2 railways", floor(C28, mv(C20, 0, 8)), "Hypertube support on a metal beam of 8 m"],
    p: [...pcs(C28, mv(C20, 0, 8)), tube(arc(0, 32, 24, 180, 90)), ...post(24 * Math.SQRT1_2, 32 - 24 * Math.SQRT1_2, 1, 45)],
    l: [],
    t: [],
  },
  dwide: {
    n: "Wide Double Curve",
    azimuth: 0.75,
    elevation: 0.5,
    distance: 68,
    target: [20, 0, 21],
    size: "40 × 40 × 11 m",
    use: "The same turn with more room. It's the biggest one that fits a Mk.2.",
    facts: [
      ["Radius", "28 m inside, 36 m outside"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Use it on main lines where the smaller curve looks too tight.",
    parts: ["2 railways", floor(C36, mv(C28, 0, 8)), "Hypertube support on a metal beam of 8 m"],
    p: [...pcs(C36, mv(C28, 0, 8)), tube(arc(0, 40, 32, 180, 90)), ...post(32 * Math.SQRT1_2, 40 - 32 * Math.SQRT1_2, 1, 45)],
    l: [],
    t: [],
  },
  dstep: {
    flip: 1,
    n: "Double Side Step",
    azimuth: 0.75,
    elevation: 0.5,
    distance: 62,
    target: [20, 0, 13],
    size: "40 × 24 × 11 m",
    use: "Moves both tracks over by one foundation without changing their direction.",
    facts: [
      ["Moves over", "8 m"],
      ["Radius", "48 m or more"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Use it to line up with a junction, or to go around something in the way. Two in a row move the line 16 m.",
    parts: ["2 railways", floor(...sway(40, 8, 8)), "Hypertube support on a metal beam of 8 m"],
    p: [...pcs(...sway(40, 8, 8)), tube(sway(40, 8, 8, [0])[0]), ...post(20, 12, 1, (Math.asin(20 / 52) * 180) / Math.PI)],
    l: [],
    t: [],
  },
  ddiag: {
    flip: 1,
    off: 1,
    n: "Double Diagonal",
    azimuth: 0.75,
    elevation: 0.5,
    distance: 54,
    target: [14, 0, 13],
    size: "32 × 24 × 11 m",
    use: "Turns both tracks 45°, for a long line that runs at an angle.",
    facts: [
      ["Radius", "25 m inside, 33 m outside"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Draw the track after it by hand. At the far end, turn the same piece around to get back onto the grid.",
    parts: ["2 railways", floor(...DG), "Hypertube support on a metal beam of 8 m"],
    p: [...pcs(...DG), tube(arc(0, 12 + DI, DI + 4, 180, 135)), ...post((DI + 4) * Math.sin(Math.PI / 8), 12 + DI - (DI + 4) * Math.cos(Math.PI / 8), 1, 22.5)],
    l: [],
    t: [],
  },
  tubeexit: {
    n: "Tube Exit",
    azimuth: 0.75,
    elevation: 0.4,
    distance: 62,
    target: [20, 4, 9],
    size: "40 × 16 × 11 m",
    use: "Double Track with a way out of the tube, for a stop next to the line.",
    facts: [
      ["Hypertube", "2 ways along the track, 1 to the side"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Draw a tube from the side opening down to a Hypertube Stop. Leave at least 2 foundations between them, so it isn't too steep. Turn the piece around for a stop on the other side.",
    parts: ["2 railways of 40 m", "1 hypertube junction", "3 hypertube supports on metal beams of 8 m", "1 Painted Beam in the middle, with a bar on top", "10 foundations of 1 m"],
    p: [...pcs(...D2(0, 40)), ["use", [...HUB3(8), ...post(0, 7.5, 1, 90), tube(ln([-20, 0], [-16, 0])), tube(ln([16, 0], [20, 0]))], 20, 0, 8]],
    l: [["Hypertube junction", "", 20, 12, 10]],
    t: [["To the stop", 20, 10.2, 15.6]],
  },
  lsignals: {
    n: "Line Signals",
    azimuth: 0.75,
    elevation: 0.45,
    distance: 60,
    target: [20, 0, 9],
    size: "40 × 16 × 11 m",
    use: "Splits a long line into blocks, so several trains can follow each other.",
    facts: [
      ["Signals", "2 Block Signals, one for each direction"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Use one about every 1.5 train lengths, and one after each junction that has no signals on its way out.",
    parts: ["4 railways of 20 m", "2 Block Signals", "10 foundations of 1 m", "Hypertube support on a metal beam of 8 m"],
    p: [...pcs(...D2(0, 20, 40)), ["sig", 20, 1, 12, 0, 0], ["sig", 20, 1, 4, 0, 2], tube(ln([0, 8], [40, 8])), ...post(20, 8)],
    l: [
      ["Block Signal", "", 20, 8, 15.4],
      ["Block Signal", "", 20, 8, 0.6],
    ],
    t: [],
  },
  jsignals: {
    n: "Junction Signals",
    azimuth: 0.75,
    elevation: 0.45,
    distance: 54,
    target: [16, 0, 9],
    size: "32 × 16 × 11 m",
    use: "Goes on every side of a junction. It holds the signals for the way in and the way out.",
    facts: [
      ["Signals", "1 Path Signal and 1 Block Signal"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "The Path Signal is on the track into the junction, and the Block Signal is on the track out of it. Turn the marked end toward the junction.",
    parts: ["4 railways of 16 m", "Path Signal", "Block Signal", "8 foundations of 1 m", "Hypertube support on a metal beam of 8 m"],
    p: [...pcs(...D2(0, 16, 32)), ["sig", 16, 1, 12, 1, 0], ["sig", 16, 1, 4, 0, 2], tube(ln([0, 8], [32, 8])), ...post(16, 8)],
    l: [
      ["Path Signal", "way in", 16, 8, 15.4],
      ["Block Signal", "way out", 16, 8, 0.6],
    ],
    t: [["Junction this way", 31.4, 2, 8]],
  },
  quarter: {
    n: "Roundabout Quarter",
    azimuth: 0.75,
    elevation: 0.6,
    distance: 70,
    target: [20, 0, 21],
    size: "40 × 40 × 2 m",
    use: "A quarter of the ring, with one way in and one way out. Four of them make a circle.",
    facts: [
      ["Ring", "28 m radius"],
      ["Ways in and out", "17 m radius, the tightest the game allows"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Draw the ring first, from the middle of the fourth foundation on one side to the middle of the fourth on the other. It needs two joints, 13 m and 25 m from the two inner edges. Then draw the way in and the way out from the first foundation to those joints. The joints don't have to be exact, because all four quarters are the same blueprint.",
    parts: ["3 railways for the ring", "2 railways for the way in and the way out", floor(...QUARTER)],
    p: pcs(...QUARTER),
    l: [
      ["Trains join here", "", 28 * Math.sin(RT), 1.4, 28 * Math.cos(RT)],
      ["Trains leave here", "", 28 * Math.cos(RT), 1.4, 28 * Math.sin(RT)],
    ],
    t: [
      ["Way in", 4, 2, 39.4],
      ["Way out", 39.4, 2, 4],
    ],
  },
  qone: {
    flip: 1,
    n: "One-Way Quarter",
    azimuth: 0.75,
    elevation: 0.6,
    distance: 66,
    target: [16, 0, 21],
    size: "32 × 40 × 2 m",
    use: "A quarter of the ring with only one connection. It goes next to a side that has no line.",
    facts: [
      ["Ring", "28 m radius"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "The right version only has the way in, and the left version only has the way out. Make them from the full quarter: remove the track you don't need and save it again under a new name.",
    parts: ["2 railways for the ring", "1 railway for the way in or the way out", floor(...QONE)],
    p: pcs(...QONE),
    l: [],
    t: [],
  },
  qring: {
    n: "Closed Quarter",
    azimuth: 0.75,
    elevation: 0.6,
    distance: 58,
    target: [16, 0, 17],
    size: "32 × 32 × 2 m",
    use: "A quarter of the ring with no way in or out.",
    facts: [
      ["Ring", "28 m radius"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Use it where two sides next to each other have no line. To connect one later, replace it with a one-way or a full quarter.",
    parts: ["Railway of 44 m", floor(arc(0, 0, RR, 0, 90))],
    p: pcs(arc(0, 0, RR, 0, 90)),
    l: [],
    t: [],
  },
  crossing: {
    n: "Crossing",
    azimuth: 0.75,
    elevation: 0.5,
    distance: 66,
    target: [16, 3, 17],
    size: "32 × 32 × 11 m",
    use: "Two double lines that cross at the same height. Trains only go straight across, but in the tube you can turn.",
    facts: [
      ["Tracks", "2 each way"],
      ["Hypertube", "4 ways"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "The tracks only pass over each other, so there are no switches. Power doesn't jump from one line to the other, so each needs its own. The posts stand between the tracks.",
    parts: ["4 railways of 32 m", "2 hypertube junctions", "4 hypertube supports on metal beams", "1 Painted Beam in the middle, with a bar on top", "12 foundations of 1 m"],
    p: [...pcs(...D2(0, 32).map((t) => mv(t, 0, 8)), ...D2(0, 32).map((t) => swap(mv(t, 0, 8)))), ["use", HUB4, 16, 0, 16]],
    l: [["2 hypertube junctions", "", 16, 12, 16]],
    t: [],
  },
  hub4: {
    n: "Tube Hub",
    azimuth: 0.75,
    elevation: 0.4,
    distance: 64,
    target: [16, 4, 17],
    size: "32 × 32 × 11 m",
    use: "Goes inside the ring of a roundabout. The tubes of all four lines meet here.",
    facts: [
      ["Hypertube", "4 ways"],
      ["Height", "The same as above the track"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "It fills the hole in the ring, so snap it in after the four quarters. A hypertube junction only has three openings, so there are two of them.",
    parts: ["2 hypertube junctions", "4 hypertube supports on metal beams", "1 Painted Beam in the middle, with a bar on top", "12 foundations of 1 m"],
    p: [...tiles(0, 8, 32, 24, 1), ...tiles(8, 0, 24, 8, 1), ...tiles(8, 24, 24, 32, 1), ["use", HUB4, 16, 0, 16]],
    l: [
      ["Hypertube junction", "", 19.5, 12, 19.5],
      ["Hypertube junction", "", 12.5, 12, 12.5],
    ],
    t: [],
  },
  hub3: {
    n: "Tube Hub, 3 Ways",
    azimuth: 0.75,
    elevation: 0.4,
    distance: 62,
    target: [16, 4, 19],
    size: "32 × 24 × 11 m",
    use: "The same for a ring with three lines.",
    facts: [
      ["Hypertube", "3 ways"],
      ["Height", "The same as above the track"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Turn it so the two ways in a row match the two lines across from each other.",
    parts: ["1 hypertube junction", "3 hypertube supports on metal beams", "1 Painted Beam in the middle, with a bar on top", "10 foundations of 1 m"],
    p: [...tiles(0, 0, 32, 16, 1), ...tiles(8, 16, 24, 24, 1), ["use", [...HUB3(16), ...post(0, 15, 1, 90)], 16, 0, 8]],
    l: [["Hypertube junction", "", 16, 12, 10]],
    t: [],
  },
  tubeloop: {
    n: "Tube Loop",
    azimuth: 0.75,
    elevation: 0.5,
    distance: 64,
    target: [16, 4, 17],
    size: "32 × 32 × 11 m",
    use: "Turns the tube around at the end of a line, so you ride back the way you came.",
    facts: [
      ["Hypertube", "1 way, with a loop"],
      ["Height", "The same as above the track"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Turn it so the single opening faces the line. Draw the loop in four pieces, from one opening of the junction over the three supports to the other. You can go around it either way.",
    parts: ["1 hypertube junction", "4 hypertube supports on metal beams", "1 Painted Beam below the junction, with a bar on top", "12 foundations of 1 m"],
    p: [...tiles(0, 8, 32, 24, 1), ...tiles(8, 0, 24, 8, 1), ...tiles(8, 24, 24, 32, 1), ["use", LOOP, 16, 0, 16]],
    l: [["Hypertube junction", "", 16, 12, 27]],
    t: [["To the line", 16, 10.3, 32]],
  },
  branchoff: {
    n: "Port Turnoff",
    azimuth: 0.75,
    elevation: 0.5,
    distance: 74,
    target: [20, 3, 21],
    size: "40 × 40 × 11 m",
    use: "Trains leave a double line here for the single track of a port.",
    facts: [
      ["Radius", "28 m"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "Only the near track is connected, so trains never cross the other direction.",
    parts: ["3 railways", floor(...D2(0, 40), mv(C28, 0, 8)), "Hypertube support on a metal beam of 8 m"],
    p: [...pcs(...D2(0, 40), mv(C28, 0, 8)), tube(ln([0, 8], [40, 8])), ...post(20, 8)],
    l: [],
    t: [["To the port", 28, 2, 39.4]],
  },
  branchon: {
    n: "Port Merge",
    azimuth: 0.75,
    elevation: 0.45,
    distance: 74,
    target: [20, 3, 21],
    size: "40 × 40 × 11 m",
    use: "Trains from the single track of a port join the double line again here.",
    facts: [
      ["Radius", "28 m"],
      ["Unlocks at", "Tier 6"],
    ],
    how: "It's Port Turnoff the other way around. Only the near track is connected here too.",
    parts: ["3 railways", floor(...D2(0, 40), FON), "Hypertube support on a metal beam of 8 m"],
    p: [...pcs(...D2(0, 40), FON), tube(ln([0, 8], [40, 8])), ...post(20, 8)],
    l: [],
    t: [["From the port", 12, 2, 39.4]],
  },
  flat: {
    n: "Flat Top",
    azimuth: 0.75,
    elevation: 0.3,
    distance: 60,
    target: [8, 10, 8],
    size: "16 × 16 × 21 m",
    use: "The top of a pillar, with both tracks on it. This one is for level track.",
    facts: [
      ["Slope", "None"],
      ["Track height", "11 m above its base"],
      ["Pillars", "Metal Pillar Set, AWESOME Shop"],
    ],
    how: "On low ground, this is the whole pillar. Let the base sink into the ground until the height is right.",
    parts: [
      "4 foundations of 1 m, and 4 of 2 m on top",
      "1 Big Pillar Support, wide side up",
      "1 Big Metal Pillar",
      "4 angled Painted Beams",
      "2 Painted Beams under the edges",
      "2 railways of 16 m",
      "2 hypertube supports on metal beams of 8 m, one at each end",
    ],
    p: topP(0),
    l: [],
    t: [],
  },
  slopeup: {
    n: "Slope Up",
    azimuth: 0.45,
    elevation: 0.24,
    distance: 60,
    target: [8, 10, 8],
    size: "16 × 16 × 22 m",
    use: "Starts level and ends going up. It goes at the bottom of a climb.",
    facts: [
      ["Slope at the end", "1 m up for every 8 m"],
      ["Track height", "11 m above its base, at the level end"],
      ["Pillars", "Metal Pillar Set, AWESOME Shop"],
    ],
    how: "Draw each track in one piece, from the level edge to the top of the ramp. The game bends it to match both ends. The same part works at the bottom of a way down, turned around.",
    parts: [
      "Foundations, 3 m thick",
      "2 ramps of 1 m, going up",
      "1 Big Pillar Support, wide side up",
      "1 Big Metal Pillar",
      "4 angled Painted Beams",
      "2 Painted Beams under the edges",
      "2 railways of 16 m",
      "2 hypertube supports on metal beams of 8 m, one at each end",
    ],
    p: topP(1),
    l: [["1 m ramps", "", 12, 11.6, 0]],
    t: [
      ["Level", 0.4, 11.4, 8],
      ["Going up", 15.6, 12.4, 8],
    ],
  },
  slopedown: {
    n: "Slope Down",
    azimuth: 0.45,
    elevation: 0.24,
    distance: 60,
    target: [8, 10, 8],
    size: "16 × 16 × 21 m",
    use: "Starts level and ends going down. Turned around, it goes at the top of a climb.",
    facts: [
      ["Slope at the end", "1 m down for every 8 m"],
      ["Track height", "11 m above its base, at the level end"],
      ["Pillars", "Metal Pillar Set, AWESOME Shop"],
    ],
    how: "Build it like the Slope Up, but with the ramps going down. Both slopes are the same, so the track between them is straight.",
    parts: [
      "Foundations, 3 m thick at the level end and 2 m at the other",
      "2 ramps of 1 m, going down",
      "1 Big Pillar Support, wide side up",
      "1 Big Metal Pillar",
      "4 angled Painted Beams",
      "2 Painted Beams under the edges",
      "2 railways of 16 m",
      "2 hypertube supports on metal beams of 8 m, one at each end",
    ],
    p: topP(-1),
    l: [["1 m ramps", "", 12, 10.8, 0]],
    t: [
      ["Level", 0.4, 11.4, 8],
      ["Going down", 15.6, 10.4, 8],
    ],
  },
  middle: {
    n: "Pillar Middle",
    azimuth: 0.75,
    elevation: 0.3,
    distance: 30,
    target: [8, 4, 8],
    size: "6 × 6 × 8 m",
    use: "Makes a pillar 8 m taller. Stack as many as you need.",
    facts: [
      ["Height", "8 m"],
      ["Pillars", "Metal Pillar Set, AWESOME Shop"],
    ],
    how: "Snap it under a top, or under another middle. For a deep valley, save four of them stacked up as one more blueprint.",
    parts: ["2 Big Metal Pillars", "4 Painted Beams around the top", "2 angled Painted Beams"],
    p: MID,
    l: [],
    t: [],
  },
  bottom: {
    n: "Pillar Bottom",
    azimuth: 0.75,
    elevation: 0.3,
    distance: 36,
    target: [8, 4, 8],
    size: "16 × 16 × 8 m",
    use: "The foot of a pillar, with four angled legs.",
    facts: [
      ["Height", "8 m"],
      ["Pillars", "Metal Pillar Set, AWESOME Shop"],
    ],
    how: "It always goes last, and it can sink into the ground. That's how the pillars fit any height, even though the pieces come in steps of 8 m.",
    parts: ["1 Big Metal Pillar", "1 Big Pillar Support, wide side down", "4 angled Painted Beams"],
    p: BOT,
    l: [],
    t: [],
  },
};
// The order of the cars at a station, from the end where the trains come in. Each group of three has a deck. The Utility Bridge has the first three cars with items, the Belt Deck beside it has the other two, and the fluids come last. They can share a deck with belts.
// Only the Utility Bridge can have belts in the two directions. The odd one is in the middle, because it is the middle belt of a Two-Way Utility Bridge.
const carOrder = (L, U, F) => {
  const n = Math.max(0, L + U - 3),
    rest = U >= n ? "Unload" : "Load",
    a = L - (rest === "Load" ? n : 0),
    b = U - (rest === "Unload" ? n : 0),
    first = a && b ? (a >= b ? ["Load", "Unload", "Load"] : ["Unload", "Load", "Unload"]).slice(0, a + b) : [...Array(a).fill("Load"), ...Array(b).fill("Unload")];
  return [...first, ...Array(n).fill(rest), ...Array(F).fill("Fluid")];
};
// The station. L, U and F are the numbers of cars to load, to unload and for fluid, 5 cars together at most.
// Car 1 is next to the engine. carOrder gives the order, from the other end. The owner can use any order if there is no utility line, because each bay has its own belt.
const CARS = 5;
const BAY = { Load: ["load", loadP, "Item In"], Unload: ["unload", unloadP, "Item Out"], Fluid: ["fluid", "fluid", "Fluid In or Out"] };
// way says what is behind the bays: belts, a utility line, or smelters on the way from a utility line. even is On if a Balancer goes in between. SUPPLY makes the parts for it (957-supply.js).
// The smelters and the balancer are only for a station where all cars load. The smelters have room for three belts, and a balancer for four.
const station = (L, U, F, way = "Belts", even = "Off") => {
  const order = carOrder(L, U, F),
    kinds = [...order].reverse(),
    n = kinds.length,
    // The place of car i (0 is car 1), and of the train station.
    S = 16 + 16 * n,
    x = (i) => S - 16 * (i + 1),
    // The numbers that one kind can have, with the other two as they are.
    can = (other) => Array.from({ length: CARS + 1 }, (_, i) => i).filter((i) => i + other >= 1 && i + other <= CARS),
    first = kinds[0] === "Fluid" ? "startf" : "start",
    items = L + U - (first === "start" ? 1 : 0),
    // With only fluids, there are pipes behind the bays.
    plain = L + U ? "Belts" : "Pipes",
    fluids = F - (first === "startf" ? 1 : 0),
    loads = !U && !F,
    from = way === "Smelters" && !(loads && L < 4) ? "Utility Line" : way === "Pipes" ? "Belts" : way,
    evens = loads && from === "Utility Line" && L > 1 && L < 5,
    sup = from !== "Belts" ? late.SUPPLY.station(S, order, from, evens ? even : "Off") : { p: [], uses: [], hand: [], facts: [], t: [] };
  return {
    n: "Station",
    ex: 1,
    azimuth: 0.72,
    elevation: 0.42,
    distance: 99 + 13 * n,
    target: [24 + 8 * n, 8, 26],
    open: 2,
    routes: 1,
    opts: [
      ["Load", can(U + F), L, "+"],
      ["Unload", can(L + F), U, "+"],
      ["Fluid", can(L + U), F, "+"],
      ["Connected by", loads && L < 4 ? [plain, "Utility Line", "Smelters"] : [plain, "Utility Line"], from === "Belts" ? plain : from],
      ...(evens ? [["Balancer", ["Off", "On"], even]] : []),
    ],
    ...(sup.tubes ? { tubes: sup.tubes, distance: 205 + 14 * n + sup.wide, target: [S / 2 - 12 - sup.wide / 3, 4, 34 + sup.wide / 4], azimuth: -0.45, elevation: 0.6 } : {}),
    make: station,
    use: "One stop on a line. Every car has its own belt or pipe, so each one can carry something different.",
    uses: [
      [1, RAILS[first].n],
      [items, "Freight Platform"],
      [fluids, "Freight Platform, Fluid"],
      [1, "Station Entrance"],
      [L, "Load Bay"],
      [U, "Unload Bay"],
      [F, "Fluid Bay"],
      [1, "Hypertube Stop"],
      [2, "Straight Track"],
      ...sup.uses,
    ].filter(([k]) => k > 0),
    hand: [[2, "Block Signal"], ...sup.hand],
    facts: [
      ["Cars", `${n} of ${CARS}`],
      ["Length", inFoundations(48 + 16 * n)],
      ["Power", `50 MW, and ${50 * n} more while a train loads`],
      ["Hypertube Stop", sup.tubes ? "Across the aisle from the entrance" : "In the middle of the entrance"],
      ...(L + U ? [["Each belt", TOPT]] : []),
      ...(F ? [["Each pipe", pip]] : []),
      ...sup.facts,
    ],
    ...(sup.steps ? { steps: sup.steps } : {}),
    how:
      "Stamp the Station and First Platform" +
      (n > 1 ? ", then a Freight Platform against its open end for each other car" : "") +
      ". Then stamp the Station Entrance beside the train station and " +
      (n > 1 ? `a bay beside each platform. ${sup.tubes ? "" : "The cars can be in any order. "}` : "the bay beside the platform. ") +
      `A <a href="#hypertubes" data-go="hypertubes platform ">Hypertube Stop</a> goes ${sup.tubes ? "across the aisle from the entrance, turned so that its tube comes from the utility line" : "in front of the entrance, in the middle"}. ` +
      `The station grows at the end where the train comes in, so leave room there, and leave room behind the bays for the ${plain.toLowerCase()}.`,
    p: [
      ["use", first, x(0), 0, -16],
      ...kinds.slice(1).map((k, i) => ["use", k === "Fluid" ? "extraf" : "extra", x(i + 1), 0, -16]),
      ["use", "straight", 0, 0, 0],
      ["use", "straight", S + 16, 0, 0],
      ...kinds.map((k, i) => ["use", BAY[k][1], x(i), 0, 24]),
      ["use", "hall", S, 0, 24],
      // The stop is 8 m wide and the entrance is 16 m wide. Thus the stop is half a foundation to the side, in the middle of the entrance.
      sup.tubes ? ["use", "platform", S, 0, sup.stop, 0, 1] : ["use", "platform", S + 4, 0, 64, 1],
      ...(sup.tubes
        ? []
        : [
            [
              "path",
              [
                [S + 8, 2.3, 64],
                [S + 8, 2.3, 74],
              ],
            ],
          ]),
      ...sup.p,
      ...kinds.map((_, i) => ["car", x(i) + 8, 1, 4]),
      ["car", S + 8, 1, 4, 1],
      ["sig", 16, 1, 4, 0, 0],
      ["sig", S + 16, 1, 4, 0, 0],
      ["wire", [S + 14, 8, 45], [S + 8, 19, 20]],
    ],
    l: [["Train station", "the engine stops here", S + 8, 20, 4]],
    t: [...sup.t, ...kinds.map((k, i) => [`Car ${i + 1}: ${BAY[k][2]}`, x(i) + OUT[k], 2.5, 47.4]), [n < CARS ? EXTEND : "Train in", 2, 2.5, 4]],
  };
};
const RAIL = {
  ...RAILS,
  station: station(1, 0, 0),
};
// The center of the ring is at 0, 0. Trains drive on the right, thus they go around to the left. ring gives a ring with a double line on some of its four sides.
// Quarter q has the way in from side q+3 and the way out to side q. If a side has no line, the quarter does not have that track.
const ring = (...Q) => [
  ...(Q.length > 3 ? at("hub4", -16, -16) : Q.length > 2 ? at("hub3", -16, -8) : at("tubeloop", -16, -16)),
  ...Q.map((q) => ["use", [tube(ln([16, 0], [40, 0]))], 0, 0, 0, q]),
  ...[0, 1, 2, 3].map((q) => [
    "use",
    Q.includes((q + 3) % 4) ? at(Q.includes(q) ? "quarter" : "qone", 0, 0) : Q.includes(q) ? [["use", flip(RAILS.qone).p, 40, 0, 0, 3]] : at("qring", 0, 0),
    0,
    0,
    0,
    q,
  ]),
  ...Q.map((q) => ["use", at("jsignals", 72, 8, 2), 0, 0, 0, q]),
];
// The port. L is the number of lines, 1 to 4. K is the cargo. The next line is 72 m further, which is one switch (24 m) and three straight tracks (16 m).
// The port has one hypertube stop, the Port Hypertube Stop, in the middle of the side where trains and the tube come in. A walkway 9 m up goes from there over the track of each line, with stairs down to each Station Entrance.
const CARGO = ["Both", "Load", "Unload", "Fluid", "Mixed"];
const portWalk = (L) => [
  [
    "path",
    [
      [76, 1 + TH, -64],
      [76, 1 + TH, -48],
    ],
  ],
  ["use", "portstop", 72, 0, -48],
  ...Array.from({ length: L }, (_, i) => [
    ["use", "walkway", 112, 0, 72 * i - 24],
    ["use", "walkstairs", 104, 0, 72 * i + 16],
  ]).flat(),
  ["rail", 112.3, 72 * L - 24.3, 119.7, 72 * L - 24.3, 9],
];
// The three bays of a line, from the end where the train comes in, for each cargo.
const TRIO = {
  Both: ["Load", "Unload", "Load"],
  Load: ["Load", "Load", "Load"],
  Unload: ["Unload", "Unload", "Unload"],
  Fluid: ["Fluid", "Fluid", "Fluid"],
  Mixed: ["Load", "Unload", "Fluid"],
};
// Behind the bays there is an aisle of 8 m for the belts or pipes, one for each car. They are 2 m apart, the same as at a Utility Bridge Exit. The belt of the bay that is nearest to the end is the nearest to the bays. Thus no belt crosses a different one.
// With a utility line, the Hypertube Stop of the line starts in the middle of the entrance, and it ends at the foot of the Port Stairs.
const portLine = (z, K, stop) => [
  // The first car of TRIO is the last one of the train.
  ...TRIO[K].map((k, i) => ["use", (i > 1 ? "start" : "extra") + (k === "Fluid" ? "f" : ""), 40 + 16 * i, 0, z - 20]),
  ...tiles(40, z + 44, stop ? 96 : 104, z + 52, 1),
  ["use", "straight", 24, 0, z - 4],
  ["use", "straight", 104, 0, z - 4],
  ...TRIO[K].flatMap((k, i) => {
    const x = 40 + 16 * i,
      way = [
        [40, z + 46 + 2 * i],
        [x + OUT[k], z + 46 + 2 * i],
        [x + OUT[k], z + 44],
      ];
    return [["use", BAY[k][1], x, 0, z + 20], k === "Fluid" ? ["pipe", 0, way] : ["belt", 0, k === "Load" ? way : [...way].reverse(), TOP]];
  }),
  ["use", "hall", 88, 0, z + 20],
  ["wire", [102, 8, z + 41], [96, 19, z + 16]],
];
const portP = (L, K, sky) => [
  ...[-32, -16].map((z) => ["use", "straight", 0, 0, z, 1]),
  ...[-32, -48].map((z) => ["use", "straight", 144, 0, z, 3]),
  ...Array.from({ length: L }, (_, i) => {
    const z = 4 + 72 * i,
      last = i === L - 1;
    return [
      ...portLine(z, K, sky),
      ["sig", 40, 1, z, 0, 0],
      ["sig", 104, 1, z, L > 1, 0],
      ...(last
        ? [
            ["use", "curve", 24, 0, z + 4, 2],
            ["use", "curve", 144, 0, z - 20, 3],
          ]
        : [
            ["use", flip(RAILS.switch).p, 24, 0, z - 20, 3],
            ["use", "switch", 144, 0, z - 20, 3],
            ...[20, 36, 52].map((d) => ["use", "straight", 0, 0, z + d, 1]),
            ...[4, 20, 36].map((d) => ["use", "straight", 144, 0, z + d, 3]),
          ]),
    ];
  }).flat(),
  ...(L > 1
    ? [
        ["sig", 4, 1, -32, 1, 1],
        ["sig", 140, 1, -32, 0, 3],
      ]
    : []),
  ...portWalk(L),
  ...[48, 64, 80].map((x) => ["car", x, 1, 72 * L - 68]),
  ["car", 96, 1, 72 * L - 68, 1],
];
// Count the blueprints and the parts to build by hand in a list.
const stock = (p) => {
  const N = {},
    H = {},
    add = (o, k, n = 1) => (o[k] = (o[k] || 0) + n);
  p.forEach(([t, ...a]) => {
    if (t === "use") {
      const b = Array.isArray(a[0]) ? a[0] : RAILS[a[0]] || STOPS[a[0]] || late.GENERAL[a[0]],
        n = Array.isArray(a[0]) ? a[0].nm : b.n + (b.flip ? " Right" : "");
      if (n) add(N, n);
    } else if (t === "plat")
      add(H, { station: "Train station", item: "Freight Platform, clicked onto the first one", fluid: "Fluid freight platform, clicked onto the first one" }[a[4]]);
    else if (t === "sig") add(H, a[3] ? "Path Signal" : "Block Signal");
    else if (t === "b" && a[6] === "conc") add(H, "Foundation, in the aisles");
  });
  return [N, H].map((o) => Object.entries(o).map(([k, n]) => [n, k]));
};
// If sky is On, each line has a utility line of its own. For fluids, it has pipes.
const port = (L = 2, K = "Both", sky = "Off") => {
  const on = sky === "On",
    sup = on ? late.SUPPLY.port(L, TRIO[K]) : { p: [], hand: [], facts: [], t: [], tubes: 0 },
    // What runs along the aisle: belts, pipes or both.
    [belts, pipes] = [K !== "Fluid", TRIO[K].includes("Fluid")],
    line = belts && pipes ? "belt or pipe" : pipes ? "pipe" : "belt",
    p = [...portP(L, K, on), ...sup.p],
    [uses, hand] = stock(p),
    T = 72 * L;
  return {
    n: "Port",
    ex: 1,
    azimuth: 5.2,
    elevation: 0.62,
    distance: (on ? 245 : 235) + 52 * L,
    target: [on ? 40 : 76, 4, 36 * L - 24],
    open: 2,
    routes: 1,
    tubes: 2 + sup.tubes,
    opts: [
      ["Lines", [1, 2, 3, 4], L, "+"],
      ["Cargo", CARGO, K],
      ["Utility Lines", ["Off", "On"], sky],
    ],
    make: port,
    p,
    use: "Several stations side by side. Each line takes an engine and 3 cars.",
    uses,
    hand: [
      ...hand,
      ...(belts ? [[(pipes ? 2 : 3) * L, `Conveyor belt, one for each car${pipes ? " with items" : ""}`]] : []),
      ...(pipes ? [[(belts ? 1 : 3) * L, `Pipeline, one for each car${belts ? " with fluid" : ""}`]] : []),
      ...sup.hand,
      [1, "Hypertube, from the Port Entrance"],
      [1, "Railing, at the end of the walkway"],
    ],
    facts: [
      ["Flat ground you need", inFoundations(152, T + 32)],
      ...(belts ? [["Each belt", TOPT]] : []),
      ...(pipes ? [["Each pipe", pip]] : []),
      ["Trains at once", L === 1 ? "1" : `${L}, one on each line`],
      ["Hypertube Stops", sup.tubes ? `${1 + L}, one for the port and one for each utility line` : L === 1 ? "1" : "1, with a walkway to every line"],
      ["Power", `${50 * L} MW, ${sup.tubes ? `${30 * (1 + L)} for the stops` : "30 for the stop"}, and up to ${150 * L} more for trains`],
      ...sup.facts,
    ],
    steps: [
      "Stamp the Port Entrance first. The open ends of the port line up with it.",
      "For the first line, stamp the Station and First Platform, and two Freight Platforms against its open end.",
      `Stamp the Station Entrance and the bays in a row along the belt side, and run a ${line} along the aisle behind them for each car.`,
      "Do the same for every other line, 72 m further each time.",
      "Join the lines with a switch on each side, and a curve at the last one.",
      "Put the Port Hypertube Stop between the two tracks, on the side where trains come in.",
      "For each line, add a Port Walkway over the track and Port Stairs down to the Station Entrance.",
      "Drag one straight tube from the Tube Exit on the main line to the Port Hypertube Stop.",
      ...(sup.steps || []),
    ],
    how: `${on ? "" : `Where the ${belts && pipes ? "belts and pipes" : `${line}s`} meet the single track, take them over it${belts ? ` with ${pipes ? "" : "conveyor "}lifts${pipes ? " and pipeline junctions" : ""}` : ""}, at least 8 m up. `}To add a line later, swap the two curves for switches and carry the walkway on from its end. Lines with different cargo fit together.`,
    l: [...(L > 1 ? [["Path Signal", "before the first switch", 0.6, 8, -32]] : [])],
    t: [["Trains in", 4, 2.5, -46], ["Trains out", 140, 2.5, -46], [`One ${line} for each car`, 41, 2.5, 52], ...sup.t, ["Tube in", 76, 1 + TH, -63]],
  };
};
RAIL.port = port();
const RL = [
    ["Path Signal", "way in", 7.4, 8, 56],
    ["Block Signal", "way out", -7.4, 8, 56],
  ],
  RO = [
    ["Way in", 4, 2, 71],
    ["Way out", -4, 2, 71],
  ];
Object.assign(RAIL, {
  roundabout: {
    n: "Roundabout",
    ex: 1,
    azimuth: 0.72,
    elevation: 0.8,
    distance: 215,
    target: [0, 0, 4],
    open: 8,
    routes: 16,
    use: "Joins four double lines. No tracks cross, so it's the easiest big junction to get right.",
    uses: [
      [4, "Roundabout Quarter"],
      [4, "Junction Signals"],
      [1, "Tube Hub"],
    ],
    facts: [
      ["Size", inFoundations(144, 144)],
      ["Ring", "56 m across"],
      ["Path Signals", "4, one on each way in"],
      ["Block Signals", "4, one on each way out"],
    ],
    how: "Stamp the four quarters, each turned 90° from the last. Then put Junction Signals on each side and the Tube Hub in the middle. After each way out, leave enough track for your longest train before the next signal, or its tail blocks the ring.",
    p: ring(0, 1, 2, 3),
    l: RL,
    t: RO,
  },
  round3: {
    n: "3-Way Roundabout",
    ex: 1,
    azimuth: 0.72,
    elevation: 0.8,
    distance: 200,
    target: [0, 0, 12],
    open: 6,
    routes: 9,
    use: "Joins three double lines. It's the T junction of a double track network.",
    uses: [
      [2, "Roundabout Quarter"],
      [1, "One-Way Quarter Right"],
      [1, "One-Way Quarter Left"],
      [3, "Junction Signals"],
      [1, "Tube Hub, 3 Ways"],
    ],
    facts: [
      ["Size", inFoundations(144, 103)],
      ["Path Signals", "3, one on each way in"],
      ["Block Signals", "3, one on each way out"],
    ],
    how: "It's the same ring with nothing on the fourth side. To add a line there later, replace the two one-way quarters with full ones, change the hub, and add Junction Signals.",
    p: ring(0, 2, 3),
    l: RL,
    t: RO,
  },
  turnaround: {
    n: "Turnaround",
    ex: 1,
    azimuth: 0.72,
    elevation: 0.75,
    distance: 215,
    target: [0, 0, 2],
    open: 2,
    routes: 1,
    use: "The end of a double line. Trains go around the ring and leave on the other track, and the tube turns around in the middle.",
    uses: [
      [1, "One-Way Quarter Right"],
      [1, "One-Way Quarter Left"],
      [2, "Closed Quarter"],
      [1, "Junction Signals"],
      [1, "Tube Loop"],
    ],
    facts: [
      ["Size", inFoundations(62, 103)],
      ["Path Signals", "1, on the way in"],
      ["Block Signals", "1, on the way out"],
    ],
    how: "Put the Tube Loop in the middle, with its opening toward the line, and drag the tube over the ring to the Junction Signals. To get out near the end of the line, use a Tube Exit before the turnaround. When your network grows, replace the quarters on the side you need, and the Tube Loop with a Tube Hub.",
    p: ring(3),
    l: [...RL.slice(0, 2)],
    t: RO,
  },
  crossroads: {
    n: "Crossroads",
    ex: 1,
    azimuth: 0.72,
    elevation: 0.75,
    distance: 150,
    target: [0, 0, 4],
    open: 8,
    routes: 4,
    use: "Two double lines that cross. It's small, but trains can't turn here. In the tube, you can.",
    uses: [
      [1, "Crossing"],
      [4, "Junction Signals"],
    ],
    facts: [
      ["Size", inFoundations(96, 96)],
      ["Path Signals", "4, one on each way in"],
      ["Block Signals", "4, one on each way out"],
    ],
    how: "Path Signals let two trains cross at the same time if they're on the same line, and hold back a train on the other one. If trains need to turn too, use the roundabout.",
    p: [...at("crossing", -16, -16), ...[0, 1, 2, 3].map((q) => ["use", at("jsignals", -48, -8), 0, 0, 0, q])],
    l: [
      ["Path Signal", "way in", 7.4, 8, 32],
      ["Block Signal", "way out", -7.4, 8, 32],
      ["Hypertube junctions", "", 0, 12, 0],
    ],
    t: [
      ["Way in", 4, 2, 47],
      ["Way out", -4, 2, 47],
    ],
  },
  entrance: {
    n: "Port Entrance",
    ex: 1,
    azimuth: 0.72,
    elevation: 0.7,
    distance: 355,
    target: [112, 0, 44],
    open: 6,
    routes: 4,
    use: "Connects a port to a double line, for trains and for the hypertube.",
    uses: [
      [1, "Port Turnoff"],
      [1, "Port Merge"],
      [2, "Junction Signals"],
      [2, "Line Signals"],
      [1, "Tube Exit"],
      [8, "Straight Track"],
    ],
    hand: [
      [1, "Path Signal"],
      [1, "Block Signal"],
      [1, "Tube, to the Port Hypertube Stop"],
    ],
    facts: [
      ["Size", inFoundations(264, 104)],
      ["Path Signals", "2, already in the blueprints"],
      ["Block Signals", "6, already in the blueprints"],
      ["Waiting room", "An engine and 3 cars, on the way in and on the way out"],
    ],
    how: "Stamp this first, because the port lines up with it. Both single tracks have room for a train to wait, so a full port doesn't block the main line. One straight tube of 88 m reaches from the Tube Exit to the Port Hypertube Stop. Trains on the far track have to turn around first, at the next roundabout or turnaround.",
    p: [
      ...at("jsignals", -32, 0),
      ...at("branchoff", 0, 0),
      ...at("lsignals", 40, 0),
      ...at("tubeexit", 80, 0),
      ...at("jsignals", 120, 0),
      ...at("branchon", 152, 0),
      ...at("lsignals", 192, 0),
      ...[24, 160].flatMap((x) => [56, 72, 88, 104].map((z) => ["use", "straight", x, 0, z, 1])),
      ["sig", 28, 1, 40, 0, 1],
      ["sig", 164, 1, 40, 1, 3],
      [
        "path",
        [
          [100, 1 + TH, 16],
          [100, 1 + TH, 104],
        ],
      ],
    ],
    l: [
      ["Block Signal", "by hand", 24.6, 8, 40],
      ["Path Signal", "by hand", 167.4 - 6.8, 8, 40],
    ],
    t: [
      ["To the port", 28, 2, 103],
      ["Tube to the port", 100, 1 + TH, 103],
      ["From the port", 164, 2, 103],
      ["Double line", -31, 2, 8],
      ["Double line", 231, 2, 8],
    ],
  },
});
// The spacer is a design, because it only works at the end of a row of 12 foundations, between two tops. It has no entry of its own under Blueprints.
// own has the parts of the spacer blueprint alone, and the card says how to build it (parts). p has all that the model shows. step is where the next top goes: 14 m higher, level, or 14 m lower.
const SPACER = [0, 14].flatMap((y) => pad(0, 0, y, "or"));
const spacer = (step) => {
  const h = { Higher: 14, Level: 0, Lower: -14 }[step],
    // On level track and on the way down, one of the two squares is deleted. The model shows only the square that stays.
    [first, next, squares, name] = {
      Higher: ["slopeup", "slopedown", [0, 14], "Slope Down"],
      Level: ["flat", "flat", [0], "Flat Top"],
      Lower: ["slopedown", "slopeup", [-14], "Slope Up"],
    }[step],
    last = { slopeup: "Slope Up", slopedown: "Slope Down", flat: "Flat Top" }[first];
  return {
    n: "Spacer",
    ex: 1,
    azimuth: 0.1,
    elevation: 0.2,
    distance: 220,
    target: [56, 11 + h / 4, 0],
    open: 8,
    routes: 8,
    tubes: 4,
    // The size of the spacer blueprint alone.
    size: "16 × 16 × 16 m",
    opts: [["Next top", ["Higher", "Level", "Lower"], step]],
    make: spacer,
    use: "A row of 12 foundations with a spacer at the end holds the next top in the right place. You delete the row and the spacer afterwards.",
    facts: [
      ["Row", "12 foundations"],
      ["From top to top", "14 foundations"],
      ["Next top", h ? `14 m ${h > 0 ? "higher" : "lower"}` : "At the same height"],
    ],
    uses: Object.entries({ [last]: 1, Spacer: 1, [name]: last === name ? 2 : 1 }).map(([n, q]) => [q, n]),
    hand: [[12, "2 m foundation, in a row, as thick as the spacer"]],
    steps: [
      "Make a row of exactly 12 foundations from under the last top. That's a zoop of 10 and 2 more, or one drag with the Infinite Zoop mod.",
      {
        Higher: "Snap the low square of the spacer to the end of the row.",
        Level: "Snap the low square of the spacer to the end of the row, and delete the high one.",
        Lower: "Snap the high square of the spacer to the end of the row, and delete that square.",
      }[step],
      `Put a ${name}${h ? ", turned around," : ""} on the ${h > 0 ? "high" : "low"} square.`,
      "Drag each track and the tube straight across, from one top to the next. Each one is a single piece.",
      "Delete the row and the spacer.",
    ],
    how: "With any other distance, the tracks and the tube don't reach, or the slopes don't meet in a straight line. Start the next row from the front of the foundations under the new top.",
    parts: [
      "2 squares of 4 foundations, 2 m thick, with the high one 14 m above the low one",
      "3 foundations of 4 m to get that height: stack them on the low square, put the high square on top, then delete them",
    ],
    own: SPACER,
    p: [
      ...pad(-8, -8, -2),
      ["use", first, -8, 0, -8],
      ...Array.from({ length: 12 }, (_, i) => ["b", 8 + 8 * i, -2, 0, 16 + 8 * i, 0, 8, "path"]),
      [
        "use",
        named(
          squares.flatMap((y) => pad(0, 0, y, "or")),
          "Spacer",
        ),
        104,
        -2,
        -8,
      ],
      ["use", next, 120, h, 8, 2],
      ...(h ? [["dim", 101, -7, [Math.min(0, h), Math.max(0, h)]]] : []),
    ],
    l: [
      ["Last top", "", 0, 11, 8],
      ["Row", "exactly 12 foundations", 56, 0, 4],
      ["Next top", h ? "turned around" : "", 112, 21 + h, 0],
    ],
    t: h ? [["14 m", 101, h / 2, -7]] : [],
  };
};
RAIL.spacer = spacer("Higher");
// Raised lines. up gives a row of tops with the slopes in the list e, the track across the gaps, and the pillars down to the ground at a height of 0.
const pil = (h, x = 0, z = 0, g = 0) => {
  const n = Math.max(0, Math.ceil(h / 8) - 1);
  return h > 0 ? [...Array.from({ length: n }, (_, i) => ["use", "middle", x - 8, g + h - 8 * (i + 1), z - 8]), ["use", "bottom", x - 8, g + h - 8 * (n + 1), z - 8]] : [];
};
// A raised line. Each entry is a top, with its turn (1 = turned around) and the height of the ground there. h is the height of the first base. The slope and the height at the two ends of a top come from ENDS.
const ENDS = { flat: [0, 0], slopeup: [0, 1], slopedown: [0, -1] };
const up = (L, h = 0) =>
  L.flatMap(([k, q = 0, g = 0], i) => {
    const e = ENDS[k],
      x = PITCH * i,
      o = [["use", [["use", k, -8, 0, -8]], x, h, 0, 2 * q], ...pil(h - g, x, 0, g)];
    if (L[i + 1]) {
      const [k2, q2] = L[i + 1],
        E = ENDS[k2],
        a = q ? -e[0] : e[1],
        y = h + 11 + (q ? e[0] : e[1]),
        Y = y + (a * GAP) / 8,
        X = x + 8;
      o.push(
        ...[-4, 4].map((z) => [
          "rails",
          [
            [X, y, z],
            [X + GAP, Y, z],
          ],
        ]),
        ["path", noodle([X, y + TH, 0], [1, 0, 0], [X + GAP, Y + TH, 0], [1, 0, 0], 0.4)],
      );
      h = Y - 11 - (q2 ? E[1] : E[0]);
    }
    return o;
  });
const bend = (h) => [
  ["use", "flat", -8, h, -8],
  ...pil(h),
  ["use", [["use", "flat", -8, 0, -8]], CR + 8, h, CR + 8, -1],
  ...pil(h, CR + 8, CR + 8),
  ...[-4, 4].map((d) => ["rails", arc(8, CR, CR - d, 180, 90, 24).map((p) => [p[0], h + 11, p[2]])]),
  tube(arc(8, CR, CR, 180, 90, 24), h + 11),
];
const count = (p, k) => p.reduce((n, a) => (a[0] !== "use" ? n : n + (a[1] === k ? 1 : Array.isArray(a[1]) ? count(a[1], k) : 0)), 0),
  legs = (p) =>
    [
      ["middle", "Pillar Middle"],
      ["bottom", "Pillar Bottom"],
    ]
      .map(([k, n]) => [count(p, k), n])
      .filter((q) => q[0]);
const soil = (x0, z0, x1, z1, y = 0) => ["b", x0, -8.4, z0, x1, y, z1, "soil"];
// The heights of the ground in the valley, one for each pillar.
const VG = [32, 8, 0, 30],
  CL = up([["slopeup"], ["slopedown", 1], ["flat"]]),
  VA = up(
    VG.map((g) => ["flat", 0, g]),
    32,
  ),
  RB = bend(24);
Object.assign(RAIL, {
  climb: {
    n: "Climb",
    ex: 1,
    azimuth: 0.04,
    elevation: 0.13,
    distance: 360,
    target: [112, 13, 0],
    open: 4,
    routes: 4,
    use: "The way up needs only two parts: a Slope Up at the bottom and a Slope Down, turned around, at the top.",
    uses: [[1, "Slope Up"], [1, "Slope Down"], [1, "Flat Top"], ...legs(CL)],
    hand: [
      [4, "Railway, one piece for each track"],
      [2, "Hypertube, one piece for each gap"],
    ],
    facts: [
      ["Up", "14 m"],
      ["Distance", "14 foundations, the same as on level track"],
    ],
    how: "The track between the two slopes is one straight piece. For the way down, build the same thing in the other direction. Both ends are level, so anything can follow: flat tops, a curve or the next climb.",
    p: [soil(-14, -14, 238, 14), ...CL],
    l: [],
    t: [],
  },
  valley: {
    n: "Across a Valley",
    ex: 1,
    azimuth: 0.04,
    elevation: 0.13,
    distance: 445,
    target: [168, 20, 0],
    open: 4,
    routes: 4,
    use: "Level track over uneven ground. The pillars stay the same distance apart, and only their height changes.",
    uses: [[4, "Flat Top"], ...legs(VA)],
    hand: [
      [6, "Railway, one piece for each track"],
      [3, "Hypertube, one piece for each gap"],
    ],
    facts: [
      ["Distance", "14 foundations between pillars"],
      ["Tallest pillar here", "32 m, plus the top"],
    ],
    how: "Place all the tops first, then fill in below each one: nothing where the ground is high, a bottom where it's a little lower, and middles with a bottom where it's deep.",
    p: [...VG.map((g, i) => soil(i ? 112 * i - 56 : -14, -14, i < 3 ? 112 * i + 56 : 350, 14, g)), ...VA],
    l: [],
    t: [],
  },
  rcurve: {
    n: "Raised Curve",
    ex: 1,
    azimuth: -0.5,
    elevation: 0.45,
    distance: 192,
    target: [34, 17, 31],
    open: 4,
    routes: 4,
    use: "A 90° turn with only two pillars.",
    uses: [[2, "Flat Top"], ...legs(RB)],
    hand: [[2, "Railway, one for each track"]],
    facts: [
      ["Size", "8 foundations to the front and 8 to the side"],
      ["Radius", "52 m inside, 60 m outside"],
      ["Longest track piece", "94 m"],
    ],
    how: "Make the row 7 foundations forward and 6 to the side. Snap on the spacer, turned 90°, delete its high square, and put a Flat Top on the low one. Then drag each track and the tube across in one piece. Keep curves level: turning and climbing at the same time bends the track.",
    p: [soil(-14, -14, 78, 78), ...RB],
    l: [],
    t: [],
  },
});

export { named, REFLECT, flip, TOP, TOPT, OUT, straightBelt, carOrder, station, RAIL, TRIO, port };
