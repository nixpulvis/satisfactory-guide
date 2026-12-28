import { TOP, TOPT } from "./9-trains.js";
import { noodle, tiles } from "./7-hypertubes.js";
import { GENERAL } from "./92-general.js";
import { pip } from "./8-power.js";

// The Skyways chapter: belts, pipes, a hypertube and a power line on Legs, for two places that are far apart. The pieces are a part of GENERAL, thus they use the same format. The design Far Mine is here too, because it uses the same functions, but it shows in the Mines chapter.
// A deck is one foundation wide and carries three belts or three pipes, 2 m apart (LANE). Three is the most that fits between the posts, and a line of a port has three cars.
// There are four types: Skyway (belts, with the hypertube and the power pole on top), Two (Two-Way Skyway, the same with the middle belt the other way), Belts (Belt Deck) and Pipes (Pipe Deck). In a Two-Way Skyway it is the middle belt, because then a turned piece fits too (one belt out and two back), and a corner to the left is the reflection of one to the right. Double is for the entry and the exit of a Skyway on top of a Belt Deck. They have the same shapes, but each one is a blueprint of its own.
// Decks stack DECKUP apart: the floor of the next deck is on the top beams, and half of the beam is in that floor. Four decks are one floor of 16 m. Decks also go side by side. The outer ones have no Legs.
// The top beams, the tube and the pole have the same height above the deck as on a Pylon. Thus a tube can go on to a Pylon or a Junction on a Leg.
// The belts go from edge to edge. The tube goes from support to support, at the most 4 m from the edges, and Auto Connect can close a gap of up to 16 m.
// SKY gives a piece as a list of parts: SKY(shape, type, number of belts). Its other values are for skyChain: from is the height of its start, exit is where the next piece starts (x, y, z, turn), and tube and pole are for the tube and the wires.
const LANE = [2, 4, 6],
  DECKUP = 4,
  TYPES = { Skyway: "Skyway", Two: "Two-Way Skyway", Belts: "Belt Deck", Pipes: "Pipe Deck" };
// The lanes for n belts: the first ones, or the last ones if n is negative. A piece that is turned around needs the last ones. n can also be a list of lanes.
// EVEN has lanes that are the same from both sides: the middle one, the two outer ones, or all three.
const EVEN = { 1: [4], 2: [2, 6], 3: LANE };
const laneSet = (n) => (Array.isArray(n) ? n : n < 0 ? LANE.slice(n) : LANE.slice(0, n));
let SKY, skyChain, skyEnd;
{
  const SHOP = "From the AWESOME Shop",
    UP = 8,
    XS = [0, 10, 21, 31],
    TY = 5.8,
    LEG = 16,
    on = (y, ...l) => ["use", l, 0, y, 0],
    run = (type, p) => (type === "Pipes" ? ["pipe", 0, p] : ["belt", 0, p, TOP]),
    // The two beams across that hold up the tube, with their supports.
    holders = (type, xs, h = () => 0) =>
      type === "Skyway"
        ? xs.flatMap((x) => [
            ["b", x - 0.5, 3.5 + h(x), 1, x + 0.5, 4.5 + h(x), 7, "slate"],
            ["ring", x, TY + h(x), 4, "slate"],
          ])
        : [],
    pole = (type, x, y, z) => (type === "Skyway" ? [["pole", x, y, z, 7]] : []),
    straight = (type, n, L) => {
      const xs = L > 8 ? XS : [0, L - 1];
      return [
        ...tiles(0, 0, L, 8, 1),
        ...laneSet(n).map((z) =>
          run(type, [
            [0, z],
            [L, z],
          ]),
        ),
        ...[0, 7].flatMap((z) => [
          ["b", 0, 3.5, z, L, 4.5, z + 1, "or"],
          ...xs.map((x) => ["b", x, 1, z, x + 1, 4, z + 1, "slate"]),
          ...(L > 8
            ? [
                ["beam", [1, 1.4, z + 0.5], [10, 3.3, z + 0.5], 0.8, "slate"],
                ["beam", [31, 1.4, z + 0.5], [22, 3.3, z + 0.5], 0.8, "slate"],
              ]
            : []),
        ]),
        ...holders(type, L > 8 ? [4, 28] : [1, 7]),
        ...pole(type, L / 2, 4.5, 0.5),
      ];
    },
    slope = (type, n, d) => {
      // The height of the floor at x, without the 1 m of the foundation.
      const h = (x) => (d > 0 ? x / 4 : (32 - x) / 4);
      return [
        ...[0, 1, 2, 3].map((i) => ["ramp", 8 * i, 1 + (d > 0 ? 2 * i : 6 - 2 * i), 0, 8, 2, 8, d < 0]),
        ...laneSet(n).map((z) => {
          const ends = [
            [0, 1 + h(0), z],
            [32, 1 + h(32), z],
          ];
          return type === "Pipes" ? ["pipeup", ends] : ["beltup", ...ends, TOP];
        }),
        ...[0.5, 7.5].flatMap((z) => [
          ["beam", [0, 0.5 + h(0), z], [32, 0.5 + h(32), z], 1, "slate"],
          ["beam", [0, 4 + h(0), z], [32, 4 + h(32), z], 1, "or"],
          ...XS.map((x) => ["b", x, 1 + h(x + 0.5), z - 0.5, x + 1, 4 + h(x + 0.5), z + 0.5, "slate"]),
        ]),
        ...holders(type, [4, 28], h),
        ...pole(type, 16, 4.5 + h(16), 0.5),
      ];
    },
    // The bends of the belts are parts of circles around x = 4, z = 12. A pipe has an exact corner. With belts there is no post at the inner corner, because the inner belt goes over that place.
    arc = (r) => Array.from({ length: 13 }, (_, i) => [4 + r * Math.sin((i * Math.PI) / 24), 12 - r * Math.cos((i * Math.PI) / 24)]),
    corner = (type, n) => [
      ...tiles(0, 0, 16, 8, 1),
      ...tiles(8, 8, 16, 16, 1),
      ...laneSet(n).map((z) => run(type, [[0, z], ...(type === "Pipes" ? [[16 - z, z]] : arc(12 - z)), [16 - z, 16]])),
      ...[[0, 0], [15, 0], [0, 7], [15, 15], [8, 15], ...(type === "Pipes" ? [[8, 7]] : [])].map(([x, z]) => ["b", x, 1, z, x + 1, 4, z + 1, "slate"]),
      ["b", 0, 3.5, 0, 16, 4.5, 1, "or"],
      ["b", 15, 3.5, 1, 16, 4.5, 16, "or"],
      ["b", 0, 3.5, 7, 8, 4.5, 8, "or"],
      ["b", 8, 3.5, 8, 9, 4.5, 16, "or"],
      ...(type === "Skyway"
        ? [
            ["b", 3.5, 3.5, 1, 4.5, 4.5, 7, "slate"],
            ["b", 9, 3.5, 11.5, 15, 4.5, 12.5, "slate"],
            ["ring", 4, TY, 4, "slate"],
            ["ring", 12, TY, 12, "slate", 1],
          ]
        : []),
      ...pole(type, 15.5, 4.5, 0.5),
    ],
    // The end of a deck. The belts come in at the height of a deck on a Leg, go down lifts, and leave on the ground. d is -1 for the entry, where they go up.
    // Double has a second deck above the first one. Its lifts are behind the others, and its belts leave 5 m higher, at the height of the first Belt Rack.
    end = (type, n, d) => {
      const two = type === "Double",
        top = LEG + (two ? DECKUP : 0),
        // A belt between two places along x. The direction depends on d.
        b = (x0, x1, z) => ["belt", 0, (d > 0 ? [x0, x1] : [x1, x0]).map((x) => [x, z]), TOP],
        low = laneSet(two ? 3 : n),
        high = two ? LANE.slice(0, n - 3) : [];
      return [
        ...tiles(0, 0, 8, 8, 1),
        ...[0, 7].flatMap((x) => [0, 7].map((z) => ["b", x, 1, z, x + 1, top + 4, z + 1, "slate"])),
        ...[0, 7].flatMap((z) => [
          ["b", 0, top + 3.5, z, 8, top + 4.5, z + 1, "or"],
          ...(two ? [["b", 1, LEG + 3.5, z, 7, LEG + 4.5, z + 1, "slate"]] : []),
          ["b", 1, LEG - 0.5, z, 7, LEG + 0.5, z + 1, "slate"],
          ["beam", [1, 1.4, z + 0.5], [7, LEG - 0.8, z + 0.5], 0.8, "or"],
          ["beam", [7, 1.4, z + 0.5], [1, LEG - 0.8, z + 0.5], 0.8, "or"],
        ]),
        ...(type === "Belts" || type === "Pipes"
          ? []
          : [1, 7].flatMap((x) => [
              ["b", x - 0.5, top + 3.5, 1, x + 0.5, top + 4.5, 7, "slate"],
              ["ring", x, top + TY, 4, "slate"],
            ])),
        ...(type === "Pipes"
          ? low.map((z) => [
              "pipeup",
              [
                [0, LEG + 1, z],
                [4, LEG + 1, z],
                [4, 1, z],
                [8, 1, z],
              ],
            ])
          : two
            ? [
                ...low.flatMap((z) => [on(LEG, b(0, 1, z)), ["riser", 2, z, 1.6, LEG + 1.6], b(3, 8, z)]),
                ...high.flatMap((z) => [on(top, b(0, 5, z)), ["riser", 6, z, 6.6, top + 1.6], on(5, b(7, 8, z))]),
                ["b", 7, 5, 1, 8, 6, 7, "slate"],
              ]
            : low.flatMap((z) => [on(LEG, b(0, 3, z)), ["riser", 4, z, 1.6, LEG + 1.6], b(5, 8, z)])),
        ...pole(type === "Double" ? "Skyway" : type, 4, top + 4.5, 0.5),
      ];
    },
    line = (xs, h = () => 0) => xs.map((x) => [x, TY + h(x), 4]),
    high = (type) => LEG + (type === "Double" ? DECKUP : 0),
    SHAPES = {
      straight: { p: (t, n) => straight(t, n, 32), exit: [32, 0, 4, 0], len: 32, box: [32, 8], pole: [16, 11.5, 0.5], tube: line([4, 12, 20, 28]) },
      short: { p: (t, n) => straight(t, n, 8), exit: [8, 0, 4, 0], len: 8, box: [8, 8], pole: [4, 11.5, 0.5], tube: line([1, 3, 5, 7]) },
      up: { p: (t, n) => slope(t, n, 1), exit: [32, UP, 4, 0], len: 33, box: [32, 8], rise: UP, pole: [16, 15.5, 0.5], tube: line([4, 12, 20, 28], (x) => x / 4) },
      down: { p: (t, n) => slope(t, n, -1), from: UP, exit: [32, 0, 4, 0], len: 33, box: [32, 8], rise: UP, pole: [16, 15.5, 0.5], tube: line([4, 12, 20, 28], (x) => UP - x / 4) },
      corner: { p: corner, exit: [12, 0, 16, 3], len: 21, box: [16, 16], pole: [15.5, 11.5, 0.5], tube: arc(8).map(([x, z]) => [x, TY, z]) },
      entry: { len: 8, box: [8, 8], rise: LEG },
      exit: { p: (t, n) => end(t, n, 1), len: 8, box: [8, 8], rise: LEG },
    },
    // The name of a piece: the type, and then the shape. A Pipe Deck has no entry, because its exit is the same if you turn it by half.
    SHAPE = { straight: "", short: "", up: " Slope Up", down: " Slope Down", corner: " Corner", entry: " Entry", exit: " Exit" },
    named2 = (shape, type) =>
      (shape === "short" ? "Short " : type === "Double" ? "Double " : "") +
      (type === "Double" ? "Skyway" : TYPES[type]) +
      SHAPE[type === "Pipes" && shape === "entry" ? "exit" : shape];
  // The entry is the exit, reflected along x, because its belts come in on the ground side.
  const mirrorX = (p, w) =>
    p.map(([t, ...a]) =>
      t === "b"
        ? [t, w - a[3], a[1], a[2], w - a[0], a[4], a[5], a[6]]
        : t === "beam"
          ? [t, [w - a[0][0], a[0][1], a[0][2]], [w - a[1][0], a[1][1], a[1][2]], ...a.slice(2)]
          : t === "belt" || t === "pipe"
            ? [t, a[0], a[1].map(([x, z]) => [w - x, z]), ...a.slice(2)]
            : t === "pipeup"
              ? [t, a[0].map(([x, y, z]) => [w - x, y, z])]
              : t === "use"
                ? [t, mirrorX(a[0], w), ...a.slice(1)]
                : [t, w - a[0], ...a.slice(1)],
    );
  SHAPES.entry.p = (t, n) => mirrorX(end(t, n, -1), 8);
  // The belts of the middle lane, the other way.
  const middleBack = (p) =>
    p.map(([t, ...a]) =>
      t === "belt" && a[1][0][1] === LANE[1]
        ? [t, a[0], [...a[1]].reverse(), ...a.slice(2)]
        : t === "beltup" && a[0][2] === LANE[1]
          ? [t, a[1], a[0], ...a.slice(2)]
          : t === "use"
            ? [t, middleBack(a[0]), ...a.slice(1)]
            : [t, ...a],
    );
  SKY = (shape, type, n = type === "Double" ? 6 : 3) => {
    const S = SHAPES[shape],
      two = type === "Two",
      parts = S.p(two ? "Skyway" : type, n),
      top = high(type),
      tube = two || type === "Skyway" || type === "Double",
      ends = shape === "entry" || shape === "exit",
      nm = named2(shape, type);
    return {
      list: Object.assign(two ? middleBack(parts) : parts, {
        nm: nm + (shape === "corner" ? " Right" : ""),
        box: [S.box[0], (ends ? top : S.rise || 0) + (tube ? 11.5 : 4.5), S.box[1]],
      }),
      nm,
      len: S.len,
      from: shape === "exit" ? top : S.from || 0,
      exit: shape === "exit" ? [8, 0, 4, 0] : shape === "entry" ? [8, top, 4, 0] : S.exit,
      pole: !tube ? 0 : ends ? [4, top + 11.5, 0.5] : S.pole,
      tube: !tube ? 0 : ends ? [1, 3, 5, 7].map((x) => [x, top + TY, 4]) : S.tube,
    };
  };
  const spinner = (x, y, z, q) => {
    const c = [1, 0, -1, 0][q],
      s = [0, 1, 0, -1][q],
      x0 = x - 4 * s,
      z0 = z - 4 * c;
    return { x0, z0, to: ([a, b, e]) => [x0 + a * c + e * s, y + b, z0 + e * c - a * s] };
  };
  // Put pieces one after the other, from a point in the middle of the deck and a turn. A key is [shape, type, number of belts]. It gives the parts, the parts of the tube, the tops of the poles, and the place of each piece.
  skyChain = (keys, at, q0) => {
    let [x, y, z] = at,
      q = q0;
    const o = { p: [], tube: [], poles: [], at: [], len: 0, names: [] };
    for (const k of keys) {
      const L = SKY(...k),
        y0 = y - L.from,
        { x0, z0, to } = spinner(x, y0, z, q);
      o.p.push(["use", L.list, x0, y0, z0, q, 1]);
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
  // An End Stop for the tube of a skyway: 40 m straight on from the point P, on the ground. ring is the end of the tube.
  skyEnd = (P, q, ground, ring) => {
    const { to } = spinner(P[0], ground, P[2], q),
      d = to([1, 0, 0]).map((v, i) => v - to([0, 0, 0])[i]);
    return { p: [["use", "endstop", ...to([40, 0, -4]), q, 1]], tube: noodle(ring, d, to([40, 10.3, 4]), d, 0.4), pole: to([41.2, 16, 0.9]) };
  };
  const tubeWay = (l) => l.flatMap((t, i) => (i ? t.slice(1) : t)),
    wiresOf = (l) => l.slice(1).map((w, i) => ["wire", l[i], w]),
    count = (names) => Object.entries(names.reduce((o, n) => ({ ...o, [n]: (o[n] || 0) + 1 }), {})).map(([n, q]) => [q, n]),
    many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
  // A skyway from one place to another. n is the number of straight pieces: one before the slope, and the others on both sides of the corner. below and beside add a deck.
  // The deck beside it is on the outer side of the corner, thus it has a short piece before and after its corner.
  const longSky = (n, below, beside) => {
    // Three pieces at least before the corner, thus one Leg is in the valley.
    const a = Math.max(3, Math.ceil(n / 2)),
      two = below !== "Nothing",
      side = beside === "Pipe Deck" ? "Pipes" : "Belts",
      // The skyway is level. Its two ends are on ground at the height of G, and the ground between them is lower.
      G = 16,
      body = (type, out) => [
        ...Array(a).fill(["straight", type]),
        ...(out ? [["short", type]] : []),
        ["corner", type],
        ...(out ? [["short", type]] : []),
        ...Array(n - a).fill(["straight", type]),
      ],
      whole = (type, end, out) => skyChain([["entry", end], ...body(type, out), ["exit", end]], [-8, G, out ? -4 : 4], 0),
      C = whole("Skyway", two ? "Double" : "Skyway"),
      // The lower deck is between the two double ends.
      D = two ? [skyChain(body("Belts"), [0, G + LEG, 4], 0)] : [],
      E = beside !== "Nothing" ? [whole(side, side, 1)] : [],
      last = C.end,
      low = two ? D[0] : { at: C.at.slice(1, -1) },
      // A Leg goes below the corner, and below a joint that is 64 m from the last support. The entry and the exit hold up the two ends. A deck at the side has no Legs, because the owner does not want to spend time on them.
      legs = low.at.reduce(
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
      A = skyEnd([-8, G, 4], 2, G, C.tube[0][0]),
      B = skyEnd(last, C.q, last[1], C.tube.at(-1).at(-1)),
      tubes = [[...A.tube].reverse(), ...C.tube, B.tube],
      wires = wiresOf([A.pole, ...C.poles, B.pole]),
      belts = 3 + 3 * two + 3 * (beside === "Belt Deck"),
      far = last[0] + 16,
      deep = last[2] + 78,
      w = E.length ? -20 : -12;
    return {
      n: "Long Skyway",
      ex: 1,
      open: 0,
      routes: 0,
      az: 0.5,
      el: 0.5,
      dist: 230 + 26 * n,
      cx: (far - 72) / 2 + 10,
      cy: 20,
      cz: deep / 2 - 20,
      opts: [
        ["Length", [3, 4, 5, 6, 7, 8], n, 1],
        ["Below", ["Nothing", "Belt Deck"], below],
        ["Beside", ["Nothing", "Belt Deck", "Pipe Deck"], beside],
      ],
      make: (m, u, v) => longSky(+m, u, v),
      chains: [C, ...D, ...E],
      use: "Joins two places that are far apart. Start with one deck, and add another below it or beside it when you need more belts.",
      uses: [...count([C, ...D, ...E].flatMap((c) => c.names)), [legs.length + longer.length, "Leg"], [2, "End Stop"]],
      hand: [
        [2, "Hypertube, from an End Stop up to the skyway"],
        [wires.length, "Power line, from pole to pole"],
      ],
      facts: [
        ["This one is", `${C.len} m long`],
        ["Carries", [many(belts, "belt"), ...(beside === "Pipe Deck" ? ["3 pipes"] : []), "1 hypertube", "power"].join(", ")],
        ["Each belt", TOPT],
        ["A Leg every", "64 m, and at a corner"],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        `Start with a ${two ? "Double " : ""}Skyway Entry, and snap the first ${two ? "Belt Deck and the first Skyway" : "Skyway"} to its top.`,
        'Turn on <a href="#auto-connect">Auto Connect</a>, and snap each new piece to the end of the last one. The belts and the tube join by themselves.',
        "Keep it level, and put one Leg under every second joint as you go.",
        ...(two ? ["Lay the Belt Deck first, and put the Skyway on its top beams."] : []),
        ...(beside !== "Nothing" ? ["Snap the deck beside it to the side of the first one. It needs no Legs. Before and after a corner, the outer deck needs a short piece."] : []),
        "Pull a wire from pole to pole as you go, because Auto Connect doesn't join wires.",
        `Finish with a ${two ? "Double " : ""}Skyway Exit, and draw the tube down to an End Stop at each end.`,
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
        ["In", -8, G + 3, 4],
        ["Out", last[0], last[1] + 3, last[2]],
      ],
    };
  };
  // The same over a short gap: an entry, one or two decks and an exit, with n belts or pipes on each deck. Two decks are 64 m, thus no Leg is necessary.
  const crossing = (what, n, m) => {
    const types = { Belts: ["Belts"], Pipes: ["Pipes"], "Belts and pipes": ["Belts", "Pipes"] }[what],
      gap = 32 * m,
      chains = types.map((t, i) => skyChain([["entry", t, EVEN[n]], ...Array(m).fill(["straight", t, EVEN[n]]), ["exit", t, EVEN[n]]], [-8, 0, 4 + 8 * i], 0)),
      wide = 8 * types.length;
    return {
      n: "Gap Crossing",
      ex: 1,
      open: 0,
      routes: 0,
      az: 0.6,
      el: 0.3,
      dist: 85 + 30 * m,
      cx: gap / 2,
      cy: 4,
      cz: wide / 2,
      opts: [
        ["Carries", ["Belts", "Pipes", "Belts and pipes"], what],
        ["On each deck", [1, 2, 3], n, 1],
        ["Decks long", [1, 2], m, 1],
      ],
      make: (a, b, c) => crossing(a, +b, +c),
      use: "Takes belts and pipes over a road or a gap.",
      uses: count(chains.flatMap((c) => c.names)),
      facts: [
        ["Gap", `${gap} m`],
        ["Carries", types.map((t) => many(n, t === "Pipes" ? "pipe" : "belt")).join(", ")],
        ["Room underneath", "16 m"],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        ...(n < 3
          ? [
              `Leave out the ${types.length > 1 ? "belts and pipes" : what.toLowerCase()} you don't need before you save the blueprints, and keep the ${n > 1 ? "two outer ones" : "middle one"}.`,
            ]
          : []),
        `Put ${types.length > 1 ? "a Belt Deck Entry and a Pipe Deck Exit side by side" : types[0] === "Pipes" ? "a Pipe Deck Exit" : "a Belt Deck Entry"} on one side of the gap.`,
        `Snap ${m > 1 ? "two decks" : "a deck"} to the top${types.length > 1 ? " of each" : ""}, with <a href="#auto-connect">Auto Connect</a> on.`,
        `Finish with ${types.length > 1 ? "an Exit on each deck" : "an Exit"}.`,
        ...(types.includes("Pipes") ? ["Put a pump on each pipe where it goes up."] : []),
      ],
      how:
        "This is a short skyway, from the same blueprints, so you can make it longer later. For more belts or pipes, add a deck beside it. If you also want a hypertube and power, use the Skyway pieces." +
        (types.includes("Belts") ? " A belt from a rack comes down to the ground with a lift first." : ""),
      p: [
        ["b", -32, -2, -8, 0, 0, wide + 8, "soil"],
        ["b", 0, -10, -8, gap, -8, wide + 8, "soil"],
        ["b", gap, -2, -8, gap + 32, 0, wide + 8, "soil"],
        ...chains.flatMap((c) => c.p),
      ],
      l: [],
      t: types.flatMap((t, i) => [
        [t === "Pipes" ? "Pipes" : "Belts In", -8, 3, 4 + 8 * i],
        [t === "Pipes" ? "Pipes" : "Belts Out", gap + 8, 3, 4 + 8 * i],
      ]),
    };
  };
  // Up to three miners, each with its own belt, and the start of their skyway. The mines are in a row, 40 m apart. Their belts turn into an aisle in front of the gates: the one that is nearest to the skyway is the nearest to the gates, thus no belt crosses a different one.
  const farMine = (N) => {
    const M = GENERAL.mine.make(1, 0),
      X = 16,
      C = skyChain(
        [
          ["entry", "Skyway", N],
          ["straight", "Skyway", N],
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
      az: 0.5,
      el: 0.45,
      dist: 165 + 34 * (N - 1),
      cx: 12 - 16 * (N - 1),
      cy: 6,
      cz: 36,
      opts: [["Miners", [1, 2, 3], N, 1]],
      make: (n) => farMine(+n),
      use: 'The start of a <a href="#skyways" data-go="skyways longsky ">Long Skyway</a>. Every miner keeps a belt of its own, all the way to the factory or the train.',
      uses: [...M.uses.map(([q, n]) => [q * N, n]), [1, "Skyway Entry"], [1, "Skyway", "the first one"], [1, "End Stop"]],
      hand: [
        ...M.hand.map(([q, n]) => [q * N, n]),
        [N, "Conveyor belt, from a gate to the Skyway Entry"],
        [floor.length, "Foundation, 1 m, under the belts"],
        [1, "Hypertube, from the End Stop up to the skyway"],
        [wires.length, "Power line, to the miners and to the End Stop"],
      ],
      facts: [
        ["Belts", `${N}, one for each miner`],
        ["Each belt", TOPT],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Build the mines first, with their gates in one line.",
        "Put a Skyway Entry at the end of the aisle in front of the gates.",
        "Run each belt out of its gate and along the aisle. The mine nearest to the skyway takes the lane nearest to the gates, so nothing crosses.",
        "Draw the tube down to an End Stop, and connect the stop and the miners to the pole on the skyway.",
      ],
      how: "Nodes are never this tidy, so expect longer belts to the aisle. Bring the power along from your factory first, because the miners and the End Stop both need it. A lane without a miner can stay empty until you need it, or you leave its belts out.",
      p: [
        ...at.map((x) => ["use", M.p.filter((q) => q[0] !== "man"), x, 0, 0]),
        ...floor,
        ...at.map((x, i) => [
          "belt",
          0,
          [
            [x + 8, 40],
            [x + 8, 40 + LANE[i]],
            [X, 40 + LANE[i]],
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
      t: [["To the next Skyway", edge[0], edge[1] + 3, edge[2]]],
    };
  };
  // The blueprints. CARDS has the text of each shape, and KEYS says which types have that shape. Each one is a complete blueprint with a card of its own.
  const WHAT = {
      Skyway: "3 belts, a hypertube and a power pole",
      Two: "2 belts one way, 1 back, a hypertube and a power pole",
      Belts: "3 belts",
      Pipes: "3 pipes",
      Double: "6 belts, a hypertube and a power pole",
    },
    each = (type) => (type === "Pipes" ? ["Each pipe", pip] : ["Each belt", TOPT]),
    TOPS = [
      ["Posts", 0, 3, 15.5, 7.5],
      ["Top beams", 2.5, 3.5, 4, 7.5, 3],
    ],
    card = (shape, type) => {
      const L = SKY(shape, type),
        c = CARDS[shape](type),
        s = L.list.box;
      return {
        n: L.nm,
        az: -0.7,
        el: 0.32,
        dist: 66,
        cx: s[0] / 2,
        cy: s[1] / 2 - 1,
        cz: s[2] / 2,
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
        ...c,
        facts: [["Carries", WHAT[type]], each(type), ...c.facts, [SHOP, "Structural Beam Pack"], ["Unlocks at", "Tier 4"]],
        parts: [...c.parts, ...(L.tube ? ["Hypertube on 2 hypertube supports, with a metal beam across under each", "Power pole on one top beam"] : [])],
      };
    },
    goods = (type, how) => (type === "Pipes" ? `3 pipelines, ${how}` : `3 conveyor belts, ${how}`),
    few = "If you only need one or two, leave the others out before you save it.",
    where = {
      Skyway: "Goes on a Leg, or on top of a Belt Deck.",
      Two: "Turn it around for 1 belt out and 2 back.",
      Belts: "Goes under a Skyway, or snaps to the side of one.",
      Pipes: "Snaps to the side of a Skyway or a Belt Deck.",
    },
    stack = [["Next deck", "4 m higher, on the top beams"]];
  const CARDS = {
    straight: (t) => ({
      use: `${WHAT[t][0].toUpperCase()}${WHAT[t].slice(1)}, for 32 m. ${where[t]}`,
      heights: [
        ["Posts", 0, 3, 21.5, 7.5],
        ["Top beams", 2.5, 3.5, 16, 7.5, 3],
      ],
      facts: stack,
      how:
        `The three run 2 m apart, right up to both edges. ${few} ` +
        (t === "Two" ? "Build it like a Skyway, with the middle belt the other way. " : "") +
        (t === "Skyway" || t === "Two"
          ? "The tube stops at its supports, 4 m before the edges, and Auto Connect closes the 8 m in between."
          : t === "Belts"
            ? "Four of these are as high as one floor, so 12 belts still fit in the width of one foundation."
            : "Pipes lose pressure on the way up, so put pumps where the skyway climbs."),
      parts: ["4 foundations of 1 m", goods(t, "32 m each"), "8 metal beams, 3 m high, for the posts", "4 angled metal beams", "2 Painted Beams in orange, 32 m, along the top"],
    }),
    short: (t) => ({
      dist: 42,
      use: `A ${TYPES[t]} of only 8 m. It fills a gap, and it lets decks that run side by side turn a corner together.`,
      heights: TOPS,
      facts: stack,
      how: "The outer deck needs one of these before its corner and one after it. For a third deck, use two and two.",
      parts: ["1 foundation of 1 m", goods(t, "8 m each"), "4 metal beams, 3 m high, for the posts", "2 Painted Beams in orange, 8 m, along the top"],
    }),
    up: (t) => ({
      dist: 74,
      use: `Goes up 8 m. Up is the way the ${t === "Pipes" ? "fluid flows" : t === "Two" ? "two outer belts run" : "belts run"}.`,
      facts: [["Up", "8 m over 32 m"], ...stack],
      how:
        "Two in a row go up as far as one Leg, so the Legs after them stay whole. Decks on top of each other climb together." +
        (t === "Pipes" ? " To go down, turn it around." : ""),
      parts: ["4 ramps, 2 m high each", goods(t, "up the slope"), "8 metal beams for the posts, and 2 along the bottom", "2 Painted Beams in orange, along the top"],
    }),
    down: (t) => ({
      dist: 74,
      use: `Goes down 8 m. Down is the way the ${t === "Two" ? "two outer belts" : "belts"} run.`,
      facts: [["Down", "8 m over 32 m"], ...stack],
      how: "Build it like the one that goes up, with the belts the other way. That's why you need both.",
      parts: ["The same parts as the one that goes up"],
    }),
    corner: (t) => ({
      flip: 1,
      az: -0.5,
      el: 0.5,
      dist: 54,
      use: `Turns a ${TYPES[t]} by 90°.`,
      heights: [
        ["Posts", 0, 3, 15.5, 15.5],
        ["Top beams", 2.5, 3.5, 8, 0.5, 3],
      ],
      facts: [t === "Pipes" ? ["Bends", "90°, with junctions"] : ["Bends", "6, 8 and 10 m in radius"], ...stack],
      how: `Right and Left are the way it turns if you walk along with the ${t === "Two" ? "two outer belts" : t === "Pipes" ? "pipes" : "belts"}.${t === "Pipes" ? "" : " There's no post at the inner corner, because the inner belt runs over that spot."}`,
      parts: [
        "3 foundations of 1 m",
        ...(t === "Pipes" ? ["3 pipelines, with 3 pipeline junctions for the turn"] : [goods(t, "with a turn")]),
        `${t === "Pipes" ? 6 : 5} metal beams, 3 m high, for the posts`,
        "4 Painted Beams in orange, along the top",
      ],
    }),
    entry: (t) => ({
      az: 0.75,
      el: 0.2,
      dist: 62,
      use: `The start of a ${t === "Double" ? "Skyway on top of a Belt Deck" : TYPES[t]}. ${t === "Two" ? "The two outer belts go up, and the middle one comes down." : "The belts come in on the ground, and the lifts take them up."}`,
      facts: [["Up", t === "Double" ? "16 m to the lower deck, 20 m to the upper one" : "16 m, the height of a Leg"]],
      how:
        "It stands on its own, so it takes the place of the first Leg. " +
        (t === "Double" ? "The belts for the upper deck come in 5 m up, level with the first Belt Rack." : "The three belts are 2 m apart."),
      parts: [
        "1 foundation of 1 m",
        t === "Double" ? "3 conveyor lifts of 16 m, and 3 of 15 m behind them" : "3 conveyor lifts, 16 m, side by side",
        "A short belt at each end of a lift",
        `4 metal beams, ${t === "Double" ? 23 : 19} m high, at the corners`,
        "4 angled Painted Beams, crossed",
        "2 Painted Beams in orange, along the top",
      ],
      t: [
        [t === "Two" ? "2 In, 1 Out" : "In", 0.3, 3, 4],
        [t === "Two" ? "2 Out, 1 In" : "Out", 7.7, 19, 4],
      ],
    }),
    exit: (t) => ({
      az: -0.75,
      el: 0.2,
      dist: 62,
      use: `The end of a ${t === "Double" ? "Skyway on top of a Belt Deck" : TYPES[t]}. ${t === "Two" ? "The two outer belts come down, and the middle one goes up." : "It takes everything down to the ground, ready for an aisle."}`,
      facts: [["Down", t === "Double" ? "16 m from the lower deck, 15 m from the upper one" : "16 m, the height of a Leg"]],
      how:
        "It stands on its own, so it takes the place of the last Leg. " +
        (t === "Double"
          ? "The belts of the upper deck come out 5 m up, level with the first Belt Rack, so the two groups never touch."
          : t === "Pipes"
            ? "Fluids flow both ways, so it's the entry too."
            : "The three belts are 2 m apart, so they all fit in an aisle of 8 m."),
      parts: [
        "1 foundation of 1 m",
        ...(t === "Pipes"
          ? ["3 pipelines, straight down, with 6 pipeline junctions"]
          : [t === "Double" ? "3 conveyor lifts of 16 m, and 3 of 15 m behind them" : "3 conveyor lifts, 16 m, side by side", "A short belt at each end of a lift"]),
        `4 metal beams, ${t === "Double" ? 23 : 19} m high, at the corners`,
        "4 angled Painted Beams, crossed",
        "2 Painted Beams in orange, along the top",
      ],
      t: [
        [t === "Two" ? "2 In, 1 Out" : "In", 0.3, 19, 4],
        [t === "Two" ? "2 Out, 1 In" : "Out", 7.7, 3, 4],
      ],
    }),
  };
  // The key of each piece. A Pipe Deck needs no slope down and no entry, because fluids go both ways.
  const KEYS = {
    Skyway: { straight: "skyway", short: "skyshort", up: "skyup", down: "skydown", corner: "skycorner", entry: "skyentry", exit: "skyexit" },
    Two: { straight: "twsky", short: "twshort", up: "twup", down: "twdown", corner: "twcorner", entry: "twentry", exit: "twexit" },
    Double: { entry: "skyentry2", exit: "skyexit2" },
    Belts: { straight: "bdeck", short: "bdshort", up: "bdup", down: "bddown", corner: "bdcorner", entry: "bdentry", exit: "bdexit" },
    Pipes: { straight: "pdeck", short: "pdshort", up: "pdup", corner: "pdcorner", exit: "pdexit" },
  };
  for (const type in KEYS) for (const shape in KEYS[type]) GENERAL[KEYS[type][shape]] = card(shape, type);
  GENERAL.skygap = crossing("Belts and pipes", 3, 1);
  GENERAL.longsky = longSky(4, "Belt Deck", "Nothing");
  GENERAL.farmine = farMine(3);
}

export { EVEN, LANE, TYPES, SKY, skyChain };
