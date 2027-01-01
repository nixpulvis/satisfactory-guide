import { TOP, TOPT, flip } from "./9-trains.js";
import { noodle, tiles } from "./7-hypertubes.js";
import { GENERAL } from "./92-general.js";
import { pip } from "./8-power.js";
import "./95-mines.js";

// The Utility Bridges chapter: belts, pipes, a hypertube and a power line on Legs, for two places that are far apart. The pieces are a part of GENERAL, thus they use the same format. The design Far Mine is here too, because it uses the same functions, but it shows in the Mines chapter.
// A deck is one foundation wide and carries three belts or three pipes, 2 m apart (LANE). Three is the most that fits between the posts, and a line of a port has three cars.
// Each piece can have 0 to 3 belts and 0 to 3 pipes, three in all, with or without the hypertube and its power pole, and each belt has a direction (the owner, 2026-12-28). The object for this is c: { belts, pipes, tube, back }. back has the numbers of the belts that run the other way, such as "2" or "13".
// The designs only need some of them, thus these have a short name: Full (Utility Bridge, belts with a tube), Two (the same with the second belt back), Belts (Belt Deck), Pipes (Pipe Deck) and Fluids (Utility Bridge, pipes with a tube).
// Decks stack DECKUP apart: the floor of the next deck is on the top beams, and half of the beam is in that floor. Four decks are one floor of 16 m. The Entry and the Exit of an upper deck are 8 m further out than those of the deck below, thus they are the normal pieces for any load (the owner, 2026-12-28): a short piece on the ground carries the lower deck out below them, and a short piece of the upper deck goes over the lower lifts. Decks also go side by side. The outer ones have no Legs.
// The top beams, the tube and the pole have the same height above the deck as on a Pylon. Thus a tube can go on to a Pylon or a Junction on a Leg.
// The belts go from edge to edge. The tube goes from support to support, at the most 4 m from the edges, and Auto Connect can close a gap of up to 16 m.
// The Entry and the Exit are frames around the lifts, and the lifts are by hand, because a lift in a blueprint has one height (the owner, 2026-12-28). The belts end at the top, and the posts can go into the ground. Thus they work at any height. c.high is how high the deck is above the ground, normally one Leg.
// The hand of BRIDGE has the parts that a person builds in the frame.
// BRIDGE gives a piece as a list of parts: BRIDGE(shape, type, number of belts or pipes, back), or BRIDGE(shape, c). Its other values are for bridgeChain: from is the height of its start, exit is where the next piece starts (x, y, z, turn), and tube and pole are for the tube and the wires.
const LANE = [2, 4, 6],
  DECKUP = 4,
  TYPES = { Full: "Utility Bridge", Two: "Two-Way Utility Bridge", Belts: "Belt Deck", Pipes: "Pipe Deck", Fluids: "Utility Bridge" };
// Belts and pipes have the same places (the owner, 2026-12-28): one is in the middle, two are at the sides, and three fill the deck. Thus a deck is the same from both sides, and a piece can be turned by half.
// On a deck with both, the belts have the first lanes and the pipes have the last ones.
// left is for a corner to the left, which is made as the reflection of one to the right: its lanes are in the reverse order, thus they are correct after the reflection.
const PLACES = [[], [4], [2, 6], LANE],
  lanesOf = ({ belts, pipes, left }) => {
    const side = (l) => (left ? l.map((z) => 8 - z) : l);
    return belts && pipes ? { belt: side(LANE.slice(0, belts)), pipe: side(LANE.slice(3 - pipes)) } : { belt: side(PLACES[belts]), pipe: side(PLACES[pipes]) };
  };
// The lanes of the belts and then of the pipes, for the designs.
const deckLanes = (belts, pipes) => Object.values(lanesOf({ belts, pipes })).flat();
// One side of the frame of an Entry or an Exit, below its deck, between two posts. The Belt Elevator has the same frame, thus it can go on below them.
const LEG = 16,
  CROSS = Math.hypot(6, LEG - 2),
  crossed = (z) => [
    ["b", 1, LEG - 1, z, 7, LEG, z + 1, "slate"],
    ["beam", [1, 0.6, z + 0.5], [7, LEG - 1.4, z + 0.5], 0.8, "or"],
    ["beam", [7, 0.6, z + 0.5], [1, LEG - 1.4, z + 0.5], 0.8, "or"],
    // The owner put these by hand where the angled beams meet the posts, and at the free end of the top beams (2026-12-29).
    ...[1, -1].flatMap((s) => {
      const way = [(s * 6) / CROSS, (LEG - 2) / CROSS, 0];
      return [
        ["joint", [4 - 3 * s, 0.6, z + 0.5], way, 1],
        ["joint", [4 + 2.9 * s, LEG - 1.62, z + 0.5], way, 1],
      ];
    }),
  ];
let BRIDGE, bridgeChain, bridgeEnd, bridgeHand;
{
  const SHOP = "From the AWESOME Shop",
    UP = 8,
    XS = [0, 10, 21, 31],
    TY = 5.8,
    on = (y, ...l) => ["use", l, 0, y, 0],
    // All lines of a piece. belt and pipe make the parts of one lane.
    lines = (c, belt, pipe) => {
      const l = lanesOf(c);
      return [...l.belt.flatMap(belt), ...l.pipe.flatMap(pipe)];
    },
    flat = (path) => [(z) => [["belt", 0, path(z), TOP]], (z) => [["pipe", 0, path(z)]]],
    // The two beams across that hold up the tube, with their supports.
    holders = (c, xs, h = () => 0) =>
      c.tube
        ? xs.flatMap((x) => [
            ["b", x - 0.5, 3.5 + h(x), 1, x + 0.5, 4.5 + h(x), 7, "slate"],
            ["ring", x, TY + h(x), 4, "slate"],
          ])
        : [],
    pole = (c, x, y, z) => (c.tube ? [["pole", x, y, z, 7]] : []),
    straight = (c, L) => {
      const xs = L > 8 ? XS : [0, L - 1];
      return [
        ...tiles(0, 0, L, 8, 1),
        ...lines(
          c,
          ...flat((z) => [
            [0, z],
            [L, z],
          ]),
        ),
        ...[0, 7].flatMap((z) => [
          ["b", 0, 3.5, z, L, 4.5, z + 1, "or"],
          ...xs.map((x) => ["b", x, 1, z, x + 1, 4, z + 1, "slate"]),
          ...(L > 8
            ? [
                ["beam", [0.5, 1.3, z + 0.5], [10, 3.3, z + 0.5], 0.8, "slate"],
                ["beam", [31.5, 1.3, z + 0.5], [22, 3.3, z + 0.5], 0.8, "slate"],
              ]
            : []),
        ]),
        ...holders(c, L > 8 ? [4, 28] : [1, 7]),
        ...pole(c, L / 2, 4.5, 0.5),
      ];
    },
    slope = (c, d) => {
      // The height of the floor at x, without the 1 m of the foundation.
      const h = (x) => (d > 0 ? x / 4 : (32 - x) / 4);
      const ends = (z) => [
        [0, 1 + h(0), z],
        [32, 1 + h(32), z],
      ];
      return [
        ...[0, 1, 2, 3].map((i) => ["ramp", 8 * i, 1 + (d > 0 ? 2 * i : 6 - 2 * i), 0, 8, 2, 8, d < 0]),
        ...lines(
          c,
          (z) => [["beltup", ...ends(z), TOP]],
          (z) => [["pipeup", ends(z)]],
        ),
        ...[0.5, 7.5].flatMap((z) => [
          ["beam", [0, 0.5 + h(0), z], [32, 0.5 + h(32), z], 1, "slate"],
          ["beam", [0, 4 + h(0), z], [32, 4 + h(32), z], 1, "or"],
          ...XS.map((x) => ["b", x, 1 + h(x + 0.5), z - 0.5, x + 1, 4 + h(x + 0.5), z + 0.5, "slate"]),
        ]),
        ...holders(c, [4, 28], h),
        ...pole(c, 16, 4.5 + h(16), 0.5),
      ];
    },
    // The bends of the belts are parts of circles around x = 16 - m, z = m. Normally m is 12. A pipe has an exact corner, and if there is one on the inner side of the belts, the middle is on that corner. Thus the belts stay 2 m from it, which is also the smallest radius of a belt (wiki).
    // With belts there is no post at the inner corner, because the inner belt goes over that place. The bends around a pipe leave it free.
    arc = (r, m = 12) => Array.from({ length: 13 }, (_, i) => [16 - m + r * Math.sin((i * Math.PI) / 24), m - r * Math.cos((i * Math.PI) / 24)]),
    middleOf = (c) => {
      const { belt, pipe } = lanesOf(c);
      return belt.length && pipe.length && pipe[0] > belt[0] ? Math.min(...pipe) : 12;
    },
    corner = (c) => [
      ...tiles(0, 0, 16, 8, 1),
      ...tiles(8, 8, 16, 16, 1),
      ...lines(
        c,
        (z) => [["belt", 0, [[0, z], ...arc(middleOf(c) - z, middleOf(c)), [16 - z, 16]], TOP]],
        (z) => [
          [
            "pipe",
            0,
            [
              [0, z],
              [16 - z, z],
              [16 - z, 16],
            ],
          ],
        ],
      ),
      ...[[0, 0], [15, 0], [0, 7], [15, 15], [8, 15], ...(c.belts && middleOf(c) === 12 ? [] : [[8, 7]])].map(([x, z]) => ["b", x, 1, z, x + 1, 4, z + 1, "slate"]),
      ["b", 0, 3.5, 0, 16, 4.5, 1, "or"],
      ["b", 15, 3.5, 1, 16, 4.5, 16, "or"],
      ["b", 0, 3.5, 7, 8, 4.5, 8, "or"],
      ["b", 8, 3.5, 8, 9, 4.5, 16, "or"],
      ...(c.tube
        ? [
            ["b", 3.5, 3.5, 1, 4.5, 4.5, 7, "slate"],
            ["b", 9, 3.5, 11.5, 15, 4.5, 12.5, "slate"],
            ["ring", 4, TY, 4, "slate"],
            ["ring", 12, TY, 12, "slate", 1],
          ]
        : []),
      ...pole(c, 15.5, 4.5, 0.5),
    ],
    // The end of a deck: a frame of one Leg that is open in the middle and has no floor on the ground, so that it can go into the ground. The belts end at the top, on a half foundation. d is -1 for the entry, where they start there.
    end = (c, d) => {
      const { belt, pipe } = lanesOf(c);
      return [
        ["b", 0, LEG, 0, 4, LEG + 1, 8, "conc"],
        ...[0, 7].flatMap((x) => [0, 7].map((z) => ["b", x, 0, z, x + 1, LEG + 4, z + 1, "slate"])),
        ["b", 3, LEG - 1, 1, 4, LEG, 7, "slate"],
        ...[0, 7].flatMap((z) => [["b", 0, LEG + 3.5, z, 8, LEG + 4.5, z + 1, "or"], ...crossed(z), ["joint", [7.5, LEG + 4, z + 0.5], [0, 1, 0]]]),
        ...holders(c, [1, 7], () => LEG),
        ...pipe.map((z) => [
          "pipeup",
          [
            [0, LEG + 1, z],
            [4, LEG + 1, z],
          ],
        ]),
        ...belt.map((z) => on(LEG, ["belt", 0, (d > 0 ? [0, 4] : [4, 0]).map((x) => [x, z]), TOP])),
        ...pole(c, 4, LEG + 4.5, 0.5),
      ];
    },
    // What a person builds in the frame: a lift on each belt, a pipe straight down on each pipe, and the lines on the ground. 0 is the ground.
    shaft = (c, d) => {
      const H = c.high ?? LEG,
        { belt, pipe } = lanesOf(c);
      return [
        ...tiles(0, 0, 8, 8, 1),
        ...pipe.map((z) => [
          "pipeup",
          [
            [4, H + 1, z],
            [5, H + 1, z],
            [5, 1, z],
            [8, 1, z],
          ],
        ]),
        ...belt.flatMap((z) => [
          ["riser", 5, z, ...(d > 0 ? [H + 2.6, 1.6] : [1.6, H + 2.6])],
          ["belt", 0, (d > 0 ? [6, 8] : [8, 6]).map((x) => [x, z]), TOP],
        ]),
        // Above one Leg, the posts go on below the frame.
        ...(H > LEG ? [0, 7].flatMap((x) => [0, 7].map((z) => ["b", x, 0, z, x + 1, H - LEG, z + 1, "slate"])) : []),
      ];
    },
    line = (xs, h = () => 0) => xs.map((x) => [x, TY + h(x), 4]),
    SHAPES = {
      straight: { p: (c) => straight(c, 32), exit: [32, 0, 4, 0], len: 32, box: [32, 8], pole: [16, 11.5, 0.5], tube: line([4, 12, 20, 28]) },
      short: { p: (c) => straight(c, 8), exit: [8, 0, 4, 0], len: 8, box: [8, 8], pole: [4, 11.5, 0.5], tube: line([1, 3, 5, 7]) },
      up: { p: (c) => slope(c, 1), exit: [32, UP, 4, 0], len: 33, box: [32, 8], rise: UP, pole: [16, 15.5, 0.5], tube: line([4, 12, 20, 28], (x) => x / 4) },
      down: { p: (c) => slope(c, -1), from: UP, exit: [32, 0, 4, 0], len: 33, box: [32, 8], rise: UP, pole: [16, 15.5, 0.5], tube: line([4, 12, 20, 28], (x) => UP - x / 4) },
      corner: { p: corner, exit: [12, 0, 16, 3], len: 21, box: [16, 16], pole: [15.5, 11.5, 0.5], tube: arc(8).map(([x, z]) => [x, TY, z]) },
      entry: { len: 8, box: [8, 8], rise: LEG },
      exit: { p: (c) => end(c, 1), hand: (c) => shaft(c, 1), len: 8, box: [8, 8], rise: LEG },
    },
    SHAPE = { straight: "", short: "", up: " Slope Up", down: " Slope Down", corner: " Corner", entry: " Entry", exit: " Exit" },
    many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`,
    // How many belts run each way.
    ways = ({ belts, back }) => [belts - back.length, back.length],
    // What a piece is without its shape: the hypertube makes it a Utility Bridge.
    kind = (c) => (ways(c).every(Boolean) ? "Two-Way " : "") + (c.tube ? "Utility Bridge" : c.belts && c.pipes ? "Mixed Deck" : c.pipes ? "Pipe Deck" : "Belt Deck"),
    // The name of a piece: what it is, its shape, and what it carries. Without belts there is no slope down and no entry, because fluids and people go both ways: they are the slope up and the exit, turned by half.
    // A Two-Way piece has its second belt back. For all others with a belt that runs back, the name says which one.
    nameOf = (shape, c) => {
      const s = c.belts ? shape : { down: "up", entry: "exit" }[shape] || shape,
        load =
          !c.belts && !c.pipes
            ? " Hypertube Only"
            : !c.pipes || (!c.belts && !c.tube)
              ? ` x${c.belts + c.pipes}`
              : [c.belts && many(c.belts, "Belt"), c.pipes && many(c.pipes, "Pipe")]
                  .filter(Boolean)
                  .map((w) => " " + w)
                  .join(""),
        [on, back] = ways(c),
        turned =
          !back || (on && c.back === "2")
            ? ""
            : on
              ? ` Belt${back > 1 ? "s" : ""} ${[...c.back].join(" and ")} Back`
              : c.pipes
                ? c.belts > 1
                  ? " Belts Back"
                  : " Belt Back"
                : " Back";
      return (s === "short" ? "Short " : "") + kind(c) + SHAPE[s] + load + turned;
    },
    // What a type of the designs carries.
    specOf = (type, n = 3, back = type === "Two" ? "2" : "") => ({
      belts: type === "Pipes" || type === "Fluids" ? 0 : n,
      pipes: type === "Pipes" || type === "Fluids" ? n : 0,
      tube: type !== "Belts" && type !== "Pipes",
      back,
    });
  // The entry is the exit, reflected along x, because its belts come from the ground side.
  const mirrorX = (p, w) =>
    p.map(([t, ...a]) =>
      t === "b"
        ? [t, w - a[3], a[1], a[2], w - a[0], a[4], a[5], a[6]]
        : t === "beam"
          ? [t, [w - a[0][0], a[0][1], a[0][2]], [w - a[1][0], a[1][1], a[1][2]], ...a.slice(2)]
          : t === "joint"
            ? [t, [w - a[0][0], a[0][1], a[0][2]], [-a[1][0], a[1][1], a[1][2]], ...a.slice(2)]
            : t === "belt" || t === "pipe"
              ? [t, a[0], a[1].map(([x, z]) => [w - x, z]), ...a.slice(2)]
              : t === "pipeup"
                ? [t, a[0].map(([x, y, z]) => [w - x, y, z])]
                : t === "use"
                  ? [t, mirrorX(a[0], w), ...a.slice(1)]
                  : [t, w - a[0], ...a.slice(1)],
    );
  SHAPES.entry.p = (c) => mirrorX(end(c, -1), 8);
  SHAPES.entry.hand = (c) => mirrorX(shaft(c, -1), 8);
  // The belts of these lanes, the other way.
  const turnBelts = (p, lanes) =>
    p.map(([t, ...a]) =>
      t === "belt" && lanes.includes(a[1][0][1])
        ? [t, a[0], [...a[1]].reverse(), ...a.slice(2)]
        : t === "beltup" && lanes.includes(a[0][2])
          ? [t, a[1], a[0], ...a.slice(2)]
          : t === "riser" && lanes.includes(a[1])
            ? [t, a[0], a[1], a[3], a[2]]
            : t === "use"
              ? [t, turnBelts(a[0], lanes), ...a.slice(1)]
              : [t, ...a],
    );
  BRIDGE = (shape, type, ...rest) => {
    const S = SHAPES[shape],
      c = typeof type === "string" ? specOf(type, ...rest) : type,
      { belt } = lanesOf(c),
      { tube } = c,
      ends = shape === "entry" || shape === "exit",
      turned = [...c.back].map((i) => belt[i - 1]),
      high = c.high ?? LEG,
      nm = nameOf(shape, c);
    return {
      list: Object.assign(turnBelts(S.p(c), turned), {
        nm: nm + (shape === "corner" ? " Right" : ""),
        box: [S.box[0], (ends ? LEG : S.rise || 0) + (tube ? 11.5 : 4.5), S.box[1]],
      }),
      nm,
      len: S.len,
      // The frame goes into the ground if the deck is lower than one Leg.
      ...(ends && { hand: turnBelts(S.hand(c), turned), frame: high - LEG }),
      from: shape === "exit" ? high : S.from || 0,
      exit: shape === "exit" ? [8, 0, 4, 0] : shape === "entry" ? [8, high, 4, 0] : S.exit,
      pole: !tube ? 0 : ends ? [4, high + 11.5, 0.5] : S.pole,
      tube: !tube ? 0 : ends ? [1, 3, 5, 7].map((x) => [x, high + TY, 4]) : S.tube,
    };
  };
  const spinner = (x, y, z, q) => {
    const c = [1, 0, -1, 0][q],
      s = [0, 1, 0, -1][q],
      x0 = x - 4 * s,
      z0 = z - 4 * c;
    return { x0, z0, to: ([a, b, e]) => [x0 + a * c + e * s, y + b, z0 + e * c - a * s] };
  };
  // Put pieces one after the other, from a point in the middle of the deck and a turn. A key is what BRIDGE gets. It gives the parts, the parts of the tube, the tops of the poles, and the place of each piece.
  bridgeChain = (keys, at, q0) => {
    let [x, y, z] = at,
      q = q0;
    const o = { p: [], tube: [], poles: [], at: [], len: 0, names: [] };
    for (const k of keys) {
      const L = BRIDGE(...k),
        y0 = y - L.from,
        { x0, z0, to } = spinner(x, y0, z, q);
      o.p.push(["use", L.list, x0, y0 + (L.frame ?? 0), z0, q, 1]);
      if (L.hand) o.p.push(["use", L.hand, x0, y0, z0, q, 1]);
      o.names.push(L.list.nm);
      o.at.push({ k, L, y: y0, to });
      if (L.tube) {
        // The tube of this piece, and the part of the tube in front of it, which joins the last piece.
        const t = L.tube.map(to),
          b = o.tube.at(-1),
          dir = (u, v) => {
            const d = v.map((e, i) => e - u[i]),
              m = Math.hypot(...d);
            return d.map((e) => e / m);
          };
        if (b) o.tube.push(noodle(b.at(-1), dir(b.at(-2), b.at(-1)), t[0], dir(t[0], t[1]), 0.35));
        o.tube.push(t);
        o.poles.push(to(L.pole));
      }
      o.len += L.len;
      [x, y, z] = to(L.exit);
      q = (q + L.exit[3]) % 4;
    }
    return { ...o, end: [x, y, z], q };
  };
  // An End Stop for the tube of a utility line: 40 m straight on from the point P, on the ground. ring is the end of the tube.
  bridgeEnd = (P, q, ground, ring) => {
    const { to } = spinner(P[0], ground, P[2], q),
      d = to([1, 0, 0]).map((v, i) => v - to([0, 0, 0])[i]);
    return { p: [["use", "endstop", ...to([40, 0, -4]), q, 1]], tube: noodle(ring, d, to([40, 10.3, 4]), d, 0.4), pole: to([41.2, 16, 0.9]) };
  };
  const tubeWay = (l) => l.flatMap((t, i) => (i ? t.slice(1) : t)),
    wiresOf = (l) => l.slice(1).map((w, i) => ["wire", l[i], w]),
    count = (names) => Object.entries(names.reduce((o, n) => ({ ...o, [n]: (o[n] || 0) + 1 }), {})).map(([n, q]) => [q, n]);
  // What a person builds in the Entry or the Exit of these decks. n is how many ends each one has.
  bridgeHand = (decks, n, high = LEG) => {
    const sum = (k) => n * decks.reduce((s, d) => s + d[k], 0);
    return [
      ...(sum("belts") ? [[sum("belts"), `Conveyor lift, ${high} m, one for each belt`]] : []),
      ...(sum("pipes") ? [[sum("pipes"), "Pipeline, straight down, with a pipeline junction at each end"]] : []),
      [n * decks.length, "Foundation, 1 m, under the lifts"],
    ];
  };
  // A utility line from one place to another. n is the number of straight pieces: one before the slope, and the others on both sides of the corner. below and beside add a deck.
  // The deck beside it is on the outer side of the corner, thus it has a short piece before and after its corner.
  const longBridge = (n, below, beside) => {
    // Three pieces at least before the corner, thus one Leg is in the valley.
    const a = Math.max(3, Math.ceil(n / 2)),
      two = below !== "Nothing",
      // What a deck without a tube carries here.
      loads = { "Belt Deck": specOf("Belts"), "Pipe Deck": specOf("Pipes"), "Mixed Deck": { belts: 2, pipes: 1, tube: false, back: "" } },
      load = loads[below],
      side = loads[beside],
      // The utility line is level. Its two ends are on ground at the height of G, and the ground between them is lower.
      G = 16,
      body = (type, out) => [
        ...Array(a).fill(["straight", type]),
        ...(out ? [["short", type]] : []),
        ["corner", type],
        ...(out ? [["short", type]] : []),
        ...Array(n - a).fill(["straight", type]),
      ],
      whole = (type, out) => [["entry", type], ...body(type, out), ["exit", type]],
      short = (type) => ["short", type],
      // The lower deck has a short piece on the ground at both ends. The entry and the exit of the upper deck stand on them, and the upper deck goes over the lifts of the lower one with short pieces.
      C = two
        ? bridgeChain([["entry", "Full"], short("Full"), ...body("Full"), short("Full"), ["exit", "Full"]], [-16, G + DECKUP, 4], 0)
        : bridgeChain(whole("Full"), [-8, G, 4], 0),
      D = two ? [bridgeChain([short(load), ...whole(load), short(load)], [-16, G, 4], 0)] : [],
      E = beside !== "Nothing" ? [bridgeChain(whole(side, 1), [-8, G, -4], 0)] : [],
      last = C.end,
      low = two ? D[0].at.slice(2, -2) : C.at.slice(1, -1),
      // A Leg goes below the corner, and below a joint that is 64 m from the last support. The entry and the exit hold up the two ends. A deck at the side has no Legs, because the owner does not want to spend time on them.
      legs = low.reduce(
        ([l, m], { to, k, y, L }) => {
          const turn = k[0] === "corner",
            c = turn ? to([12, 0, 4]) : m >= 64 && to([4, 0, 4]);
          return [c ? [...l, [c[0] - 4, y - LEG, c[2] - 4]] : l, turn ? 0 : (c ? 0 : m) + L.len];
        },
        [[], 0],
      )[0],
      // The valley is between these two places. A Leg there gets a second one below it.
      valley = [40, 32 * a - 8],
      longer = legs.filter(([x]) => x > valley[0] && x < valley[1]).map(([x, y, z]) => [x, y - LEG, z]),
      A = bridgeEnd([two ? -16 : -8, G, 4], 2, G, C.tube[0][0]),
      B = bridgeEnd(last, C.q, G, C.tube.at(-1).at(-1)),
      tubes = [[...A.tube].reverse(), ...C.tube, B.tube],
      wires = wiresOf([A.pole, ...C.poles, B.pole]),
      decks = [specOf("Full"), load, side].filter(Boolean),
      sum = (k) => decks.reduce((n, d) => n + d[k], 0),
      far = last[0] + 16,
      deep = last[2] + 78,
      w = E.length ? -20 : -12;
    return {
      n: "Utility Line",
      ex: 1,
      open: 0,
      routes: 0,
      azimuth: 0.5,
      elevation: 0.5,
      distance: 230 + 26 * n,
      target: [(far - 72) / 2 + 10, 20, deep / 2 - 20],
      opts: [
        ["Length", [3, 4, 5, 6, 7, 8], n, 1],
        ["Below", ["Nothing", "Belt Deck", "Pipe Deck", "Mixed Deck"], below],
        ["Beside", ["Nothing", "Belt Deck", "Pipe Deck", "Mixed Deck"], beside],
      ],
      make: (m, u, v) => longBridge(+m, u, v),
      chains: [C, ...D, ...E],
      use: "Joins two places that are far apart. Start with one deck, and add another below it or beside it when you need more belts or pipes.",
      uses: [...count([C, ...D, ...E].flatMap((c) => c.names)), [legs.length + longer.length, "Leg"], [2, "End Stop"]],
      hand: [[2, "Hypertube, from an End Stop up to the utility line"], [wires.length, "Power line, from pole to pole"], ...bridgeHand(decks, 2)],
      facts: [
        ["This one is", `${C.len} m long`],
        ["Carries", [many(sum("belts"), "belt"), ...(sum("pipes") ? [many(sum("pipes"), "pipe")] : []), "1 hypertube", "power"].join(", ")],
        ["Each belt", TOPT],
        ["A Leg every", "8 foundations, and at a corner"],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        `Start with a ${two ? below : "Utility Bridge"} Entry, and snap the first ${two ? below : "Utility Bridge"} to its top.`,
        'Turn on <a href="#auto-connect">Auto Connect</a>, and snap each new piece to the end of the last one. The belts and the tube join by themselves.',
        "Keep it level, and put one Leg under every second joint as you go.",
        ...(two
          ? [
              `Lay the ${below} first, and put the Utility Bridge on its top beams.`,
              `At each end, put a Short ${below} on the ground in front of the lifts, and a Short Utility Bridge on top of the lifts. The Utility Bridge Entry or Exit then stands on the one on the ground.`,
            ]
          : []),
        ...(beside !== "Nothing" ? ["Snap the deck beside it to the side of the first one. It needs no Legs. Before and after a corner, the outer deck needs a short piece."] : []),
        "Pull a wire from pole to pole as you go, because Auto Connect doesn't join wires.",
        `Finish with ${two ? "the two Exits" : "a Utility Bridge Exit"}, and draw the tube down to an End Stop at each end.`,
        'At both ends, <a href="#bridges" data-go="bridges ubend ">pull a lift down</a> from each belt.',
        "At the end, snap more Legs under the ones that don't reach the ground.",
      ],
      how: 'With one deck on a Leg, the tube is as high as on a <a href="#hypertubes" data-go="hypertubes pylon ">Pylon</a>, so it can run on over Pylons, or into a Junction of your main hypertube.',
      p: [
        ["b", -64, -2, w, valley[0], G, 20, "soil"],
        ["b", valley[0], -2, w, valley[1], 0, 20, "soil"],
        ["ramp", valley[0], 0, w, 16, G, 20 - w, 1, "soil"],
        ["ramp", valley[1] - 16, 0, w, 16, G, 20 - w, 0, "soil"],
        ["b", valley[1], -2, w, far, G, 20, "soil"],
        ["b", last[0] - 20, -2, 20, far, G, deep, "soil"],
        ...[...legs, ...longer].map((q) => ["use", "leg", ...q]),
        ...[C, ...D, ...E].flatMap((c) => c.p),
        ...A.p,
        ...B.p,
        ...tubes.map((t) => ["path", t]),
        ["ride", tubeWay(tubes)],
        ...wires,
      ],
      l: [],
      t: [
        ["In", two ? -16 : -8, G + 3, 4],
        ["Out", last[0], G + 3, last[2]],
      ],
    };
  };
  // The end of a utility line, on a floor that is any distance below it. way is Down if the belts come in, and Up if they start here.
  const lineEnd = (way, high, c) => {
    const down = way === "Down",
      load = { ...c, high },
      keys = [["straight", load]],
      C = down ? bridgeChain([...keys, ["exit", load]], [-32, high, 4], 0) : bridgeChain([["entry", load], ...keys], [-8, 0, 4], 0),
      // The end of the deck, and the direction from the deck to the open side: 1 is +x.
      [edge, d] = down ? [0, 1] : [0, -1],
      ring = down ? C.tube.at(-1).at(-1) : C.tube[0][0],
      S = bridgeEnd([edge + 8 * d, 0, 4], down ? 0 : 2, 0, ring),
      tubes = down ? [...C.tube, S.tube] : [[...S.tube].reverse(), ...C.tube],
      wires = wiresOf([...C.poles, S.pole]),
      x = (a, b) => (down ? [a, b] : [-b, -a]),
      [x0, x1] = x(-36, 60);
    return {
      n: "Utility Line End",
      ex: 1,
      open: 0,
      routes: 0,
      azimuth: down ? 0.5 : -0.5,
      elevation: 0.3,
      distance: 125 + high,
      target: [down ? 16 : -16, high / 2 + 1, 4],
      opts: [
        ["Belts go", ["Down", "Up"], way],
        ["Height", [4, 7, 10, 13, 16, 22, 30, 41], high, 1],
        ["Belts", [0, 1, 2, 3], c.belts, 1],
        ["Pipes", [0, 1, 2, 3], c.pipes, 1],
      ],
      make: (w, h, belts, pipes) => lineEnd(w, +h, step(c, +belts, +pipes, true, "")),
      use: "A utility line can come in at any height. The belts end at the top of the Entry or the Exit, and you pull the lifts down to wherever the floor is.",
      uses: [...count(C.names), [1, "End Stop"]],
      hand: [
        ...bridgeHand([c], 1, high),
        ...(high > LEG ? [[4, `Metal beam, ${high - LEG} m, below the posts`]] : []),
        [1, "Hypertube, down to the End Stop"],
        [wires.length, "Power line, down to the End Stop"],
      ],
      facts: [
        ["The deck is", `${high} m above the floor`],
        ["Lifts reach", "4 m to 48 m"],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        `Snap the ${down ? "Exit" : "Entry"} to the ${down ? "end" : "start"} of the utility line, at the height of the deck. ${high < LEG ? "Its posts go into the ground." : high > LEG ? "Make its posts longer with metal beams." : "Here it's just as high as a Leg."}`,
        ...(c.belts
          ? [
              `Snap a lift to the end of each belt at the top, and pull it down to the floor. ${down ? "The items go down" : "It carries the items up"}, whichever end you start from.`,
            ]
          : []),
        ...(c.pipes ? ["Put a pipeline junction on the end of each pipe, and run a pipe straight down to a second one."] : []),
        "Draw the tube down to an End Stop, and pull a wire to it.",
        ...(high >= LEG + 4 && !c.pipes
          ? [
              '<a href="#logistics" data-go="logistics elevator ">Belt Elevators</a> can go below the frame instead of longer posts, as in the <a href="#bridges" data-go="bridges ubhigh ">High Utility Line End</a>.',
            ]
          : []),
      ],
      how: "Less than 4 m to go? Then leave out the Exit and the lifts, and slope the belts down.",
      p: [["b", x0, Math.min(-2, high - LEG - 1), -12, x1, 0, 20, "soil"], ...C.p, ...S.p, ...tubes.map((t) => ["path", t]), ["ride", tubeWay(tubes)], ...wires],
      l: [],
      t: [],
    };
  };
  // Up to three miners, each with its own belt, and the start of their utility line. The mines are in a row, 40 m apart. Their belts turn into an aisle in front of the mines: the one that is nearest to the utility line is the nearest to the mines, thus no belt crosses a different one.
  const farMine = (N) => {
    const M = GENERAL.mine.make(1, 0),
      X = 16,
      C = bridgeChain(
        [
          ["entry", "Full", N],
          ["straight", "Full", N],
        ],
        [X, 0, 44],
        0,
      ),
      edge = [C.end[0], C.end[1] + TY, C.end[2]],
      // The End Stop is in front of the aisle, and the tube turns toward it.
      S = [-4, 76],
      tubes = [noodle([S[0], 10.3, S[1]], [0, 0, -1], C.tube[0][0], [1, 0, 0], 0.5), ...C.tube, [C.tube.at(-1).at(-1), edge]],
      at = Array.from({ length: N }, (_, i) => -40 * i),
      plugs = at.map((x) => [x + 0.6, 8, 23.5]),
      wires = [...wiresOf([[S[0] + 3.1, 16, S[1] + 1.2], ...C.poles]), ...wiresOf([C.poles[0], ...plugs])],
      floor = tiles(8 - 40 * (N - 1) - 8, 40, X, 48, 1);
    return {
      n: "Far Mine",
      ex: 1,
      open: 0,
      routes: 0,
      azimuth: 0.5,
      elevation: 0.45,
      distance: 165 + 34 * (N - 1),
      target: [12 - 16 * (N - 1), 6, 36],
      opts: [["Miners", [1, 2, 3], N, 1]],
      make: (n) => farMine(+n),
      use: 'The start of a <a href="#bridges" data-go="bridges longbridge ">Utility Line</a>. Every miner keeps a belt of its own, all the way to the factory or the train.',
      uses: [...M.uses.map(([q, n]) => [q * N, n]), [1, `Utility Bridge Entry x${N}`], [1, `Utility Bridge x${N}`, "the first one"], [1, "End Stop"]],
      hand: [
        ...M.hand.map(([q, n]) => [q * N, n]),
        [N, "Conveyor belt, from a mine to its lift"],
        ...bridgeHand([specOf("Full", N)], 1),
        [floor.length, "Foundation, 1 m, under the belts"],
        [1, "Hypertube, from the End Stop up to the utility line"],
        [wires.length, "Power line, to the miners and to the End Stop"],
      ],
      facts: [
        ["Belts", `${N}, one for each miner`],
        ["Each belt", TOPT],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Build the mines first, with their fronts in one line.",
        `Put a Utility Bridge Entry at the end of the aisle in front of the mines, and <a href="#bridges" data-go="bridges ubend Up,16,${N},0">pull a lift up</a> to each belt at its top.`,
        "Run each belt out of its yard and along the aisle. The mine nearest to the utility line takes the lane nearest to the mines, so nothing crosses.",
        "Draw the tube down to an End Stop, and connect the stop and the miners to the pole on the utility line.",
      ],
      how: "Nodes are never this tidy, so expect longer belts to the aisle. Bring the power along from your factory first, because the miners and the End Stop both need it.",
      p: [
        ...at.map((x) => ["use", M.p.filter((q) => q[0] !== "man"), x, 0, 0]),
        ...floor,
        ...at.map((x, i) => [
          "belt",
          0,
          [
            [x + 8, 40],
            [x + 8, 40 + deckLanes(N, 0)[i]],
            [X, 40 + deckLanes(N, 0)[i]],
          ],
          TOP,
        ]),
        ...C.p,
        ["use", "endstop", S[0] + 8, 0, S[1], 3, 1],
        ...tubes.map((t) => ["path", t]),
        ["ride", tubeWay(tubes)],
        ...wires,
      ],
      l: [],
      t: [["To the next Utility Bridge", edge[0], edge[1] + 3, edge[2]]],
    };
  };
  // The blueprints. Each shape has one card, and the choices on it give each piece of that shape. CARDS has the text of a shape.
  const and = (l) => (l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0]),
    beltsOf = (c) => {
      const [on, back] = ways(c);
      return on && back ? (c.belts === 2 ? "1 belt each way" : `${many(on, "belt")} one way, ${back} back`) : many(c.belts, "belt");
    },
    // What a piece carries, as words.
    loadOf = (c) => [...(c.belts ? [beltsOf(c)] : []), ...(c.pipes ? [many(c.pipes, "pipe")] : [])],
    WHAT = (c) => and([...loadOf(c), ...(c.tube ? ["a hypertube", "a power pole"] : [])]),
    upper = (t) => t[0].toUpperCase() + t.slice(1),
    TOPS = [
      ["Posts", 0, 3, 15.5, 7.5],
      ["Top beams", 2.5, 3.5, 4, 7.5, 3],
    ],
    // All the ways to choose which of n belts run back.
    backs = (n) => ["", "1", "2", "3", "12", "13", "23", "123"].filter((b) => !b || +b.at(-1) <= n),
    // One step from the piece c to the one with these choices. If there is no room for one more, it takes the place of the other kind. A piece always carries something.
    step = (c, belts, pipes, tube, back) => {
      if (belts + pipes > 3) pipes === c.pipes ? (pipes = 3 - belts) : (belts = 3 - pipes);
      if (!belts && !pipes && !tube) c.tube && !c.belts && !c.pipes ? (belts = 1) : (tube = true);
      return { belts, pipes, tube, back: [...back].filter((i) => i <= belts).join("") };
    },
    // The pieces that have a name of their own on the card of this shape.
    all = [0, 1, 2, 3].flatMap((belts) =>
      [0, 1, 2, 3]
        .filter((pipes) => belts + pipes <= 3)
        .flatMap((pipes) => [true, false].filter((tube) => belts || pipes || tube).flatMap((tube) => backs(belts).map((back) => ({ belts, pipes, tube, back })))),
    ),
    args = ({ belts, pipes, tube, back }) => [belts, pipes, tube ? "On" : "Off", back],
    card = (shape, c) => {
      const L = BRIDGE(shape, c),
        text = CARDS[shape](c),
        s = L.list.box,
        lift = /entry|exit/.test(shape),
        { belt, pipe } = lanesOf(c),
        // Without the same lanes from both sides, a corner to the left is not the exact reflection of this one.
        lopsided =
          shape === "corner" &&
          (() => {
            const at = Object.fromEntries([...belt.map((z, k) => [z, c.back.includes(k + 1) ? "back" : "on"]), ...pipe.map((z) => [z, "pipe"])]);
            return at[2] !== at[6];
          })();
      return {
        n: L.nm,
        carries: WHAT(c),
        // Without a tube, the icon in the game shows what the piece carries.
        ...(!c.tube && (c.pipes ? { icon: "Pipeline" } : !lift && { icon: "Conveyor Belt" })),
        of: nameOf(shape, { belts: 1, pipes: 1, tube: true, back: "" }).replace(/ 1 Belt.*/, ""),
        label: shape === "short" ? "Short" : SHAPE[shape].trim() || "Straight",
        opts: [
          ["Belts", [0, 1, 2, 3], c.belts, 1],
          ["Pipes", [0, 1, 2, 3], c.pipes, 1],
          ["Hypertube", ["Off", "On"], c.tube ? "On" : "Off"],
          ...(c.belts ? [["Belts that run back", backs(c.belts), c.back, "each"]] : []),
        ],
        // The name of each piece of this card, with what to give to make() for it.
        versions: all.filter((v) => v.belts || !/entry|down/.test(shape)).map((v) => [nameOf(shape, v), args(v)]),
        version: args(c),
        make: (belts, pipes = 0, tube = "On", back = "") => card(shape, step(c, +belts, +pipes, tube === "On", back)),
        ...(lopsided && !c.left && { mirror: () => flip(card(shape, { ...c, left: true })) }),
        azimuth: -0.7,
        elevation: 0.32,
        distance: 66,
        target: [s[0] / 2, s[1] / 2 - 1, s[2] / 2],
        size: `${s[0]} × ${s[2]} × ${Math.ceil(s[1])} m`,
        p: [
          ...L.list,
          ...(L.tube
            ? [
                ["path", L.tube],
                ["ride", L.tube],
              ]
            : []),
        ],
        l: [],
        t: [],
        ...text,
        facts: [
          ["Carries", WHAT(c)],
          ...(c.belts ? [["Each belt", TOPT]] : []),
          ...(c.pipes ? [["Each pipe", pip]] : []),
          ...text.facts,
          [SHOP, "Structural Beam Pack"],
          ["Unlocks at", "Tier 4"],
        ],
        parts: [...text.parts, ...(L.tube ? ["Hypertube on 2 hypertube supports, with a metal beam across under each", "Power pole on one top beam"] : [])],
      };
    },
    // The belts and the pipes in the list of parts. how is for each of them.
    goods = (c, how) => [...(c.belts ? [`${many(c.belts, "conveyor belt")}, ${how}`] : []), ...(c.pipes ? [`${many(c.pipes, "pipeline")}, ${how}`] : [])],
    // Where the belts and the pipes are on the deck.
    places = ({ belts, pipes }) =>
      belts + pipes > 2
        ? `The three run 2 m apart, right up to both edges.${belts && pipes ? " The belts are on one side, and the pipes on the other." : ""}`
        : belts && pipes
          ? "The belt runs on one side of the deck, and the pipe on the other."
          : belts + pipes > 1
            ? "The two run at the sides, 4 m apart."
            : belts + pipes
              ? `The ${belts ? "belt" : "pipe"} runs down the middle.`
              : "The deck is free, so you can walk on it.",
    where = (c) =>
      c.tube
        ? "Goes on a Leg, or on top of a Belt Deck."
        : c.pipes
          ? "Snaps to the side of a Utility Bridge or a Belt Deck."
          : "Goes under a Utility Bridge, or snaps to the side of one.",
    // Which belts go the way that the name of a piece says.
    along = (c) => {
      const [on, back] = ways(c);
      return !on ? "" : `the ${on > 1 ? "belts" : "belt"} ${back ? `that ${on > 1 ? "don't" : "doesn't"} run back ` : ""}${on > 1 ? "go" : "goes"}`;
    },
    slopeWay = (c, up) => (along(c) ? ` ${up} is the way ${along(c)}.` : ""),
    tower = (c, up) =>
      c.belts || c.pipes
        ? `${and([...(c.belts ? [c.belts > 1 ? "belts" : "belt"] : []), ...(c.pipes ? [c.pipes > 1 ? "pipes" : "pipe"] : [])]).replace(/^/, "The ")} ${up ? "start" : c.belts + c.pipes > 1 ? "end" : "ends"} at the top, inside the frame. You build the way ${up ? "up" : "down"} by hand, so it works at any height.`
        : "It holds up the end of the hypertube.",
    towerParts = (c) => [
      "1 half foundation of 1 m, at the top",
      ...goods(c, "4 m"),
      "4 metal beams, 20 m high, at the corners",
      "3 metal beams below the foundation",
      "4 angled Painted Beams, crossed, with a Double Beam Connector at each end",
      "2 Painted Beams in orange, along the top, with a Beam Connector at the free end",
    ],
    sunk = (c) => [
      `Sink it into the ground until its top is level with the deck. Higher than 16 m, ${c.pipes || !c.belts ? "make its posts longer with metal beams" : '<a href="#bridges" data-go="bridges ubhigh ">put Belt Elevators below it</a>'}.`,
      ...(c.belts || c.pipes ? [`Then <a href="#bridges" data-go="bridges ubend ">bring each line down</a>.`] : []),
    ],
    stack = [["Next deck", "4 m higher, on the top beams"]];
  const CARDS = {
    straight: (c) => ({
      use: `${upper(WHAT(c))}, for 32 m. ${where(c)}`,
      heights: [
        ["Posts", 0, 3, 21.5, 7.5],
        ["Top beams", 2.5, 3.5, 16, 7.5, 3],
      ],
      facts: stack,
      how: [
        places(c),
        ...(c.tube ? ["The tube stops at its supports, 4 m before the edges, and Auto Connect closes the 8 m in between."] : []),
        ...(!c.tube && !c.pipes ? [`Four of these are as high as one floor, so ${4 * c.belts} belts still fit in the width of one foundation.`] : []),
        ...(c.pipes ? ["Pipes lose pressure on the way up, so put pumps where the utility line climbs."] : []),
      ].join(" "),
      parts: ["4 foundations of 1 m", ...goods(c, "32 m"), "8 metal beams, 3 m high, for the posts", "4 angled metal beams", "2 Painted Beams in orange, 32 m, along the top"],
    }),
    short: (c) => ({
      distance: 42,
      use: `A ${kind(c)} of only 8 m. It fills a gap, and it lets decks that run side by side turn a corner together.`,
      heights: TOPS,
      facts: stack,
      how: "The outer deck needs one of these before its corner and one after it. For a third deck, use two and two.",
      parts: ["1 foundation of 1 m", ...goods(c, "8 m"), "4 metal beams, 3 m high, for the posts", "2 Painted Beams in orange, 8 m, along the top"],
    }),
    up: (c) => ({
      distance: 74,
      use: `Goes up 8 m.${slopeWay(c, "Up")}`,
      facts: [["Up", "8 m over 32 m"], ...stack],
      how:
        "Two in a row go up as far as one Leg, so the Legs after them stay whole. Decks on top of each other climb together." +
        (c.belts ? "" : " To go down, turn it around.") +
        (c.pipes ? " Put pumps where the pipes climb." : ""),
      parts: ["4 ramps, 2 m high each", ...goods(c, "along the slope"), "8 metal beams for the posts, and 2 along the bottom", "2 Painted Beams in orange, along the top"],
    }),
    down: (c) => ({
      distance: 74,
      use: `Goes down 8 m.${slopeWay(c, "Down")}`,
      facts: [["Down", "8 m over 32 m"], ...stack],
      how: c.belts
        ? "Build it like the one that goes up, with the belts the other way. That's why you need both."
        : "Without belts, this is the piece that goes up, turned around.",
      parts: ["The same parts as the one that goes up"],
    }),
    corner: (c) => {
      const { belt, pipe } = lanesOf(c),
        m = middleOf(c),
        radius = and(belt.map((z) => m - z));
      return {
        flip: 1,
        azimuth: -0.5,
        elevation: 0.5,
        distance: 54,
        use: `Turns a ${kind(c)} by 90°.`,
        heights: [
          ["Posts", 0, 3, 15.5, 15.5],
          ["Top beams", 2.5, 3.5, 8, 0.5, 3],
        ],
        facts: [...(c.belts ? [["Belts bend", `${radius} m in radius`]] : []), ...(c.pipes ? [["Pipes bend", "90°, with junctions"]] : []), ...stack],
        how: [
          along(c) ? `Right and Left are the way ${along(c)}.` : "Without belts, Right and Left are the same piece, turned around.",
          ...(belt.length && pipe.length && m < 12 ? ["The belts bend tightly around the pipe, so they never touch it."] : []),
          ...(m === 12 && belt.includes(6) ? ["There's no post at the inner corner, because the inner belt runs over that spot."] : []),
        ].join(" "),
        parts: [
          "3 foundations of 1 m",
          ...(c.belts ? [`${many(c.belts, "conveyor belt")}, with a turn`] : []),
          ...(c.pipes ? [`${many(c.pipes, "pipeline")}, with a pipeline junction for each turn`] : []),
          `${c.belts && m === 12 ? 5 : 6} metal beams, 3 m high, for the posts`,
          "4 Painted Beams in orange, along the top",
        ],
      };
    },
    entry: (c) => ({
      azimuth: 0.75,
      elevation: 0.2,
      distance: 62,
      use: `The start of a ${kind(c)}. ${tower(c, true)}`,
      facts: [["Works", "At any height"]],
      how: sunk(c).join(" ") + (c.belts ? "" : " Without belts, this is the piece for the other end, turned around."),
      parts: towerParts(c),
    }),
    exit: (c) => ({
      azimuth: -0.75,
      elevation: 0.2,
      distance: 62,
      use: `The end of a ${kind(c)}. ${tower(c, false)}`,
      facts: [["Works", "At any height"]],
      how: sunk(c).join(" ") + (c.belts ? "" : " Without belts, it's for the other end too."),
      parts: towerParts(c),
    }),
  };
  const KEYS = { straight: "ubridge", short: "ubshort", up: "ubup", down: "ubdown", corner: "ubcorner", entry: "ubentry", exit: "ubexit" };
  for (const shape in KEYS) GENERAL[KEYS[shape]] = card(shape, specOf("Full"));
  GENERAL.longbridge = longBridge(4, "Belt Deck", "Nothing");
  GENERAL.ubend = lineEnd("Down", 13, { belts: 2, pipes: 1, tube: true, back: "" });
  GENERAL.farmine = farMine(3);
}

export { LANE, TYPES, BRIDGE, crossed, bridgeChain, bridgeHand, deckLanes };
