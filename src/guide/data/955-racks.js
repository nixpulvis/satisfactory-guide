import { tiles } from "./7-hypertubes.js";
import { TOP, TOPT } from "./9-trains.js";
import { blueprintName } from "./93-folders.js";
import { itemOf } from "./35-alternates.js";
import { flow, isFront, isRaised, laneMap, lanesOf } from "./4-lanes.js";
import { HIGH, deepOf, wide } from "./1-blueprints.js";
import { GENERAL } from "./92-general.js";

// The Logistics chapter: the belt racks and the Belt Bridges. A rack carries one belt, and racks stack. The pieces are a part of GENERAL, thus they use the same format.
// A rack is 6 m higher than the one below it, because the lanes of a factory blueprint have the same steps: lanes 4 and 5 are at the height of the first rack, and lane 6, which only the largest blueprints have, is at the height of the second one.
// The belt and the splitters are 4 m wide, in the middle (x = 2 to 6). There is a free strip of 2 m on both sides, and a lift fits in it. The posts are in the middle of each foundation (z = 4), thus the places in front of the lanes (z = 2 and z = 6) are always free.
// All pieces but the corner are the same if you turn them by half. Thus one blueprint is enough for a belt in either direction.
// rack() makes the parts of one piece of the first rack with the real flow. d is the direction of the belt: 1 is toward +z, and -1 is toward -z. For the corner, 1 is Right and -1 is Left. A flow of 0 has no belt.
const RACKN = { rack: "Belt Rack", short: "Short Belt Rack", split: "Rack Splitter", merge: "Rack Merger", turn: "Rack Corner" },
  RACKUP = 6;
// The heights of the belts on the racks 1 to 4, as levels of HIGH.
const RACKY = [2, 1, 5, 6];
const rack = (kind, d = 1, v = 0) => {
  const L = kind === "rack" ? 16 : 8,
    turn = kind === "turn",
    // A frame around the belt: two posts of 4 m and 2 m, and a beam across at the joint. The next rack stands on the top of the posts.
    frame = (z) => [...[0, 7].map((x) => ["b", x, 1, z - 0.5, x + 1, 7, z + 0.5, "slate"]), ["b", 0.98, 4.5, z - 0.48, 7.02, 5.5, z + 0.48, "or"]],
    line = turn
      ? [
          [4, 0],
          [4, 4],
          [d > 0 ? 0 : 8, 4],
        ]
      : (d > 0 ? [0, L] : [L, 0]).map((z) => [4, z]);
  return Object.assign(
    [
      ...(turn
        ? [
            ["b", 0, 5, 0, 8, 6, 8, "conc"],
            ...[0, 7].flatMap((x) => [0, 7].map((z) => ["b", x, 1, z, x + 1, 7, z + 1, "slate"])),
            ...[0, 7].map((z) => ["b", 0.98, 4.5, z + 0.02, 7.02, 5.5, z + 0.98, "or"]),
          ]
        : [["b", 2, 5, 0, 6, 6, L, "conc"], ...(L > 8 ? [4, 12] : [4]).flatMap(frame)]),
      ...(/split|merge/.test(kind) ? [2, 6].map((z) => [kind === "split" ? "split4" : "merge4", 4, 6, z]) : v ? [["belt", 2, line, v]] : []),
    ],
    { nm: RACKN[kind] + (turn ? (d > 0 ? " Right" : " Left") : ""), box: [8, 8, L] },
  );
};
// A piece at x and z on rack k. The first rack is 1.
const onRack = (k, x, z, ...q) => ["use", rack(...q), x, RACKUP * (k - 1), z];
// The Belt Bridge, 32 m along x, for one, two or three belts next to each other. A belt is 2 m wide, and three is the most that fits between the posts, as on a skyway.
// The places are the same from both sides. Thus a turned bridge fits too, and one blueprint is enough for each direction.
const BRIDGED = { 1: [4], 2: [2, 6], 3: [2, 4, 6] };
const bridge = (n) =>
  Object.assign(
    [
      ...tiles(0, 0, 32, 8, 1),
      ...BRIDGED[n].map((z) => [
        "belt",
        0,
        [
          [0, z],
          [32, z],
        ],
        TOP,
      ]),
      ...[0, 7].flatMap((z) => [
        ["b", 0, 4.5, z, 32, 5.5, z + 1, "or"],
        ...[0, 10, 21, 31].map((x) => ["b", x, 1, z, x + 1, 5, z + 1, "slate"]),
        ["beam", [1, 1.5, z + 0.5], [10, 4.2, z + 0.5], 0.8, "slate"],
        ["beam", [31, 1.5, z + 0.5], [22, 4.2, z + 0.5], 0.8, "slate"],
      ]),
      ...[0, 31].map((x) => ["b", x, 4.5, 1, x + 1, 5.5, 7, "or"]),
    ],
    { nm: "Belt Bridge x" + n, box: [32, 5.5, 8] },
  );
{
  const SHOP = "From the AWESOME Shop",
    heights = [
      ["Posts", 0, 6, 0.5, 4],
      ["Beam across", 3.5, 4.5, 4, 4, 4],
      ["Floor under the belt", 4, 5, 4, 1],
    ],
    piece = (kind, o) => ({
      n: RACKN[kind],
      az: 0.75,
      el: 0.32,
      dist: 34,
      cx: 4,
      cy: 4.5,
      cz: 4,
      size: "8 × 8 × 7 m",
      heights,
      p: rack(kind, 1, TOP),
      l: [],
      t: [],
      ...o,
      facts: [...(o.facts || []), ["Next rack", "6 m higher"], [SHOP, "Structural Beam Pack"], ["Unlocks at", "Tier 4"]],
      parts: [...o.parts, "4 metal beams for the posts, 4 m and 2 m on each side", "1 Painted Beam in orange across, where the two meet"],
    }),
    count = (list, by = {}) => {
      for (const [t, ...a] of list)
        if (t === "blueprint" || (t === "use" && a[0].nm)) {
          const n = t === "use" ? a[0].nm : blueprintName(itemOf(a[0]));
          by[n] = (by[n] || 0) + 1;
        }
      return Object.entries(by).map(([n, q]) => [q, n]);
    },
    lift = (x, z, a, b, v) => ["lift", x, z, a, b, v],
    straight = (d, v, ...p) => ["belt", d, p, v];
  // One row with all its lanes. The items for lanes 1 and 4 are on the lower racks, because those lanes are at the far end. The other racks stop at the near end, thus nothing leads nowhere.
  // Lanes 4 and 5 get a lift on the side of the row. If one of them is above lane 1 or 3, the lift for that lane goes on the other side, and its belt goes below the racks.
  const ROWOF = { 1: "iron-rod", 2: "versatile-framework", 3: "computer", 4: "heavy-modular-frame" },
    fullRow = (N) => {
      const it = itemOf(ROWOF[N]),
        [W, Q] = [wide(it.c), deepOf(it.c)],
        lanes = lanesOf(it).filter((q) => q.way === "In"),
        // The product leaves on the floor, or on the upper deck from the largest blueprints.
        made = lanesOf(it).find((q) => q.way === "Out").n,
        back = Q - 2,
        ground = [...tiles(-8, 0, 0, Q, 1), ...tiles(W, 0, W + 8, Q, 1)],
        // Belt Racks from z to the end of the row. A short one goes at the end if a whole one does not fit.
        racks = (k, x, z, v) => Array.from({ length: Math.ceil((Q - z) / 16) }, (_, i) => z + 16 * i).map((a) => onRack(k, x, a, Q - a < 16 ? "short" : "rack", -1, v)),
        far = (n) => lanes.some((q) => isRaised(q.n) && !isRaised(n) && isFront(q.n) === isFront(n)),
        // The rack that has the item for lane n.
        on = (n) => [4, 1, 3, 5].filter((q) => lanes.some((l) => l.n === q)).indexOf(n) + 1,
        // Rack 1 is at the height of lane 4, thus Auto Connect can join the two with a belt.
        level = (n) => isRaised(n) && on(n) === 1,
        p = [
          ["blueprint", it.id, 0, 0, laneMap(lanesOf(it)), 14],
          ...ground,
          ...lanes.flatMap(({ n, v }) => {
            const first = isFront(n),
              z = first ? 2 : back,
              k = on(n),
              y = RACKY[k - 1],
              to = isRaised(n) ? 2 : 0;
            return [
              ...(first ? [...racks(k, -8, 8, v), onRack(k, -8, 0, "split", -1)] : [onRack(k, -8, Q - 8, "split", -1)]),
              ...(level(n) ? [straight(to, v, [-2, z], [0, z])] : far(n) ? [lift(-7, z, y, to, v), straight(to, v, [-6, z], [0, z])] : [lift(-1, z, y, to, v)]),
            ];
          }),
          onRack(1, W, Q - 8, "merge", -1),
          ...(Q === 16 ? ["short"] : Q === 24 ? ["rack"] : ["short", "rack"]).map((kind, i) => onRack(1, W, 8 * i, kind, -1, it.o)),
          lift(W + 1, back, made === 6 ? 1 : 0, 2, it.o),
        ];
      return {
        n: "Full Row",
        ex: 1,
        open: 0,
        routes: 0,
        az: -2.2,
        el: 0.3,
        dist: 60 + Q + 9 * N,
        cx: W / 2 - 4,
        cy: 5 + 2 * N,
        cz: Q / 2,
        opts: [["Lanes in", [1, 2, 3, 4], N, 1]],
        make: (n) => fullRow(+n),
        use: "Every lane of a row, connected. Each item has a rack, and the racks are stacked, so four belts take no more ground than one.",
        uses: count(p),
        hand: [
          ...lanes.filter(({ n }) => !level(n)).map(({ n }) => [1, `Conveyor lift, ${HIGH[RACKY[on(n) - 1]] - (isRaised(n) ? 6 : 1)} m, from rack ${on(n)} to lane ${n}`]),
          ...(lanes.some(({ n }) => far(n)) ? [[lanes.filter(({ n }) => far(n)).length, "Conveyor belt, 6 m, under the racks"]] : []),
          [1, made === 6 ? "Conveyor lift, 6 m, from lane 6 down to a rack" : "Conveyor lift, 5 m, from lane 3 up to a rack"],
          [ground.length, "Foundation, 1 m, under the racks"],
        ],
        facts: [...[...lanes].sort((a, b) => on(a.n) - on(b.n)).map(({ n, item }) => [`Rack ${on(n)}`, `Lane ${n}: ${item}`]), ["Unlocks at", N > 2 ? it.u : "Tier 4"]],
        steps: [
          "Stack one rack for each item along the start of the row." +
            (N > 2 ? " Put the items for lanes 1 and 4 at the bottom, because those lanes are at the far end. The other racks can stop at the near end." : ""),
          "Where a lane begins, use a Rack Splitter on the rack with its item. Lanes 1 and 4 are at the first foundation of the row, and lanes 3 and 5 are at the last one.",
          "Pull a lift from the splitter to the lane, on the side of the row." +
            (N > 1 ? " If lane 4 or 5 is in the way, use the other side, and run a belt back under the racks." : ""),
          `At the end of the row, take the product ${made === 6 ? "down" : "up"} to a rack with a lift, into a Rack Merger.`,
        ],
        how: "Any rack can feed any lane, so the order is up to you. Rack 1 is level with lanes 4 and 5, so give it one of those and Auto Connect does the job of the lift. To feed more rows, run the racks on past this one.",
        p,
        l: [],
        t: [
          ...lanes.map(({ n, item }) => [`${item} In`, -4, HIGH[RACKY[on(n) - 1]] + 1, Q]),
          ...lanes.map(({ n }) => [`Lane ${n}`, 0, isRaised(n) ? 7.6 : 2.6, isFront(n) ? 2 : back]),
          [`${it.n} Out`, W + 4, 7, 0],
        ],
      };
    },
    // Racks on both sides of a gap, with one bridge on each level. N is the number of belts on a level, and M is the number of levels.
    // One rack is in line with a Belt Bridge x1. For more belts, the racks are side by side, one for each belt, and a floor of 8 m on both sides of the bridge has the bends to its lanes.
    bridgeLine = (N, M) => {
      const PAD = N > 1 ? 8 : 0,
        GO = 16 + PAD,
        BACK = GO + 32 + PAD,
        // The middle of each rack. With two belts, the place between the racks is free.
        X = { 1: [4], 2: [-4, 12], 3: [-4, 4, 12] }[N],
        levels = Array.from({ length: M }, (_, i) => i + 1),
        // From a rack to its lane on the bridge. z is the start of the floor.
        join = (x, to, z, d) => {
          const line =
            x === to
              ? [
                  [x, z],
                  [x, z + 8],
                ]
              : [
                  [x, z],
                  [x, z + 4],
                  [to, z + 4],
                  [to, z + 8],
                ];
          return straight(0, TOP, ...(d > 0 ? line : line.reverse()));
        },
        p = levels.flatMap((k) => {
          const d = k % 2 ? 1 : -1,
            y = RACKUP * k - 1,
            pads = PAD ? [16, BACK - 8].flatMap((z) => tiles(-8, z, 16, z + 8, 1)).map(([t, x0, y0, z0, x1, y1, z1, m]) => [t, x0, y0 + y, z0, x1, y1 + y, z1, m]) : [];
          return [
            ...X.flatMap((x) => [onRack(k, x - 4, 0, "rack", d, TOP), onRack(k, x - 4, BACK, "rack", d, TOP)]),
            // A turn of 1 takes the start of the bridge to the far side, and a turn of 3 to the near side.
            d > 0 ? ["use", bridge(N), 8, y, GO, 3] : ["use", bridge(N), 0, y, GO + 32, 1],
            ...pads,
            ...(PAD ? [["use", [...X.flatMap((x, i) => [join(x, BRIDGED[N][i], 16, d), join(BRIDGED[N][i], x, BACK - 8, d)])], 0, y, 0]] : []),
          ];
        });
      return {
        n: "Bridge Line",
        ex: 1,
        open: 0,
        routes: 0,
        az: 0.8,
        el: N > 1 ? 0.42 : 0.3,
        dist: 100 + 8 * M,
        cx: 4,
        cy: 2 + 3 * M,
        cz: (BACK + 16) / 2,
        opts: [
          ["Belts on a level", [1, 2, 3], N, 1],
          ["Levels", [1, 2, 3], M, 1],
        ],
        make: (n, m) => bridgeLine(+n, +m),
        use: "Takes racks across a road or a gap, with up to three belts side by side on each bridge.",
        uses: count(p),
        ...(PAD && {
          hand: [
            [6 * M, "Foundation, 1 m, between the racks and the bridges"],
            [4 * M, "Conveyor belt with two turns, from an outer rack to its lane on the bridge"],
            ...(N > 2 ? [[2 * M, "Conveyor belt, 8 m, for the middle lane"]] : []),
          ],
        }),
        facts: [
          ["Gap", "32 m, or more with another bridge"],
          ["Room underneath", "4 m, and 6 m more for each rack you start higher"],
          ["Unlocks at", "Tier 4"],
        ],
        steps: PAD
          ? [
              `End ${N} racks side by side, 8 m before the gap${N === 2 ? ", with one foundation free between them" : ""}.`,
              "Add a row of foundations in front of them, level with the floor under the belts.",
              `Snap a Belt Bridge x${N} to the middle foundation.`,
              `Run each belt to its lane on the bridge.${N > 2 ? " The middle one goes straight on." : ""}`,
              "Do the same at the other end.",
            ]
          : ["End the rack at the gap, and snap a Belt Bridge x1 to it, with its floor level with the floor under the belt.", "Start the next rack at the other end."],
        how: 'For more levels, stack racks and bridges, 6 m apart. All belts on a bridge run the same way, but each level can go its own way. A truck fits under the second level. For more room, put the bridge on <a href="#foundations" data-go="foundations leg ">Legs</a>.',
        p,
        l: [],
        t: levels.map((k) => [`Level ${k}`, 4, 6 * k + 1, 0]),
      };
    };
  // Three rows on one belt. The smelters are far enough back that the belt only has to run one way.
  const rackLine = () => {
    const iron = (id) => flow(itemOf(id)).i["Iron Ingot"],
      ROWS = ["iron-plate", "iron-rod", "screws"],
      IN = ROWS.map(iron),
      OUT = ROWS.map((id) => itemOf(id).o),
      all = IN.reduce((a, b) => a + b, 0),
      // The first smelter runs at full speed, and the second one makes the rest.
      SM = [120, all - 120],
      deep = (id) => deepOf(itemOf(id).c),
      // The place of each row, and of its product.
      Z = ROWS.map((_, i) => ROWS.slice(0, i).reduce((a, id) => a + deep(id), 0)),
      END = Z.at(-1) + deep(ROWS.at(-1)),
      outOf = (i) => Z[i] + deep(ROWS[i]) - 2,
      // The smelters are behind the first two rows, thus all their ingots are on the belt before the first splitter.
      SZ = [32, 48],
      sw = wide(itemOf("iron-ingot").c),
      smelt = (z, v) => ["blueprint", "iron-ingot", -sw, z, Object.fromEntries(Object.entries(laneMap(lanesOf(itemOf("iron-ingot")))).map(([k, q]) => [k, (q * v) / 120])), 14],
      X = 40,
      at = (x, z, kind, v) => onRack(1, x, z, kind, -1, v),
      ground = [...tiles(0, 0, 8, END, 1), ...tiles(X, -8, X + 8, END, 1)],
      sum = (k) => OUT.slice(k).reduce((a, b) => a + b, 0),
      p = [
        ...SM.map((v, i) => smelt(SZ[i], v)),
        ...ROWS.map((id, i) => ["blueprint", id, 8, Z[i], laneMap(lanesOf(itemOf(id))), 14]),
        ...ground,
        ...SM.map((v, i) => straight(0, v, [-sw - 8, SZ[i] + 2], [-sw, SZ[i] + 2])),
        // The ingots.
        ...SM.map((v, i) => lift(1, SZ[i] + 14, 0, 2, v)),
        at(0, 56, "merge"),
        at(0, 48, "short", SM[1]),
        at(0, 40, "merge"),
        at(0, 32, "split"),
        at(0, 24, "short", IN[0] + IN[1]),
        at(0, 16, "split"),
        at(0, 8, "short", IN[0]),
        at(0, 0, "split"),
        ...IN.map((v, i) => lift(7, Z[i] + 2, 2, 0, v)),
        // The products.
        ...OUT.map((v, i) => lift(X + 1, outOf(i), 0, 2, v)),
        at(X, 56, "merge"),
        at(X, 40, "rack", sum(2)),
        at(X, 32, "short", sum(2)),
        at(X, 24, "merge"),
        at(X, 16, "short", sum(1)),
        at(X, 8, "merge"),
        at(X, 0, "short", sum(0)),
        ["use", rack("turn", 1, sum(0)), X + 8, 0, 0, 2],
        ["man", 4, 1, 26],
      ];
    return {
      n: "Rack Line",
      ex: 1,
      open: 0,
      routes: 0,
      az: -0.62,
      el: 0.55,
      dist: 140,
      cx: 12,
      cy: 4,
      cz: 30,
      use: "Three rows with a rack at each end. One brings iron ingots to every row, and the other collects what they make.",
      uses: count(p),
      hand: [
        [5, "Conveyor lift, 5 m, from lane 3 up to a rack"],
        [3, "Conveyor lift, 5 m, from a rack to lane 1"],
        [ground.length, "Foundation, 1 m, under the racks"],
      ],
      facts: [
        ["Iron Ore In", `${SM[0]} and ${SM[1]}/min`],
        ...ROWS.map((id, i) => [itemOf(id).n, `${OUT[i]}/min`]),
        ["Fastest belt you need", "Mk.3, where everything meets"],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Stamp the rows so that they start in one line and end in one line.",
        "Put a Rack Splitter in front of each row, and a Rack Merger behind each smelter.",
        "Fill the gaps with Belt Racks, and with a short one where a row neither starts nor ends.",
        "On the other side, put a Rack Merger at the end of each row, and turn the belt at the corner.",
      ],
      how: "To add a row, make both racks longer by the depth of its blueprint. If the rows need a second item, stack another rack on the first one.",
      p,
      l: [],
      t: [...SM.map((_, i) => ["Iron Ore In", -sw - 8, 3, SZ[i] + 2]), ["To your storage, or to the next rows", X + 8, 7, -4]],
    };
  };
  const bridgePiece = (n, { use, how, man }) => ({
    n: "Belt Bridge x" + n,
    az: -0.7,
    el: 0.3,
    dist: 62,
    cx: 16,
    cy: 2.5,
    cz: 4,
    size: "32 × 8 × 6 m",
    use,
    facts: [
      [n > 1 ? "The belts" : "The belt", TOPT],
      [SHOP, "Structural Beam Pack"],
      ["Unlocks at", "Tier 4"],
    ],
    how: `${how} Bridges stack 6 m apart, like racks. On <a href="#foundations" data-go="foundations leg ">Legs</a>, it's level with a second floor. You can swap ${n > 1 ? "a" : "the"} belt for a pipe.`,
    heights: [
      ["Posts", 0, 4, 21.5, 7.5],
      ["Top beams", 3.5, 4.5, 16, 7.5, 4],
    ],
    parts: [
      "4 foundations of 1 m",
      n > 1 ? `${n} conveyor belts, 32 m` : "Conveyor belt, 32 m",
      "8 metal beams, 4 m high, for the posts",
      "4 angled metal beams",
      "4 Painted Beams in orange, around the top",
    ],
    p: [...bridge(n), ...(man ? [["man", 20, 1, man]] : [])],
    l: [],
    t: [],
  });
  Object.assign(GENERAL, {
    brack: piece("rack", {
      dist: 44,
      cz: 8,
      size: "8 × 16 × 7 m",
      use: "Carries one belt, 5 m above the floor. Stack more on top for more belts.",
      facts: [["The belt", TOPT]],
      how: "Turn the piece around to send the belt the other way. Each rack in a stack can go its own way and carry anything: ingots, parts, or what's going to storage. If you need a rack only to hold up the next one, leave its belt out.",
      parts: ["Conveyor belt, 16 m", "4 half foundations of 1 m"],
    }),
    bshort: piece("short", {
      use: "Half a Belt Rack, for the places where a row starts or ends and this belt just goes past.",
      facts: [["The belt", TOPT]],
      how: "To send a belt both ways, leave out the belt here and put a splitter in its place, turned sideways. Where two belts meet head-on, do the same with a merger.",
      parts: ["Conveyor belt, 8 m", "2 half foundations of 1 m"],
    }),
    bsplit: piece("split", {
      use: "Lets you take items off a belt, on either side, for any lane.",
      facts: [["Goes in front of", "The start of a row"]],
      how: "It has two splitters, so one is always in front of the lane, whichever way the belt runs. Pull a lift from the side of that one to the lane. The other one just passes everything on. When the row is full, its lift backs up and the rest goes past, so you never have to balance anything.",
      parts: ["2 splitters, one behind the other", "2 half foundations of 1 m"],
    }),
    bmerge: piece("merge", {
      use: "Lets you put items onto a belt, on either side.",
      facts: [["Goes in front of", "The end of a row"]],
      how: "Bring the product in from the side with a lift. If it leaves on lane 6, it can also go straight onto rack 2. Different rows mix their items on the belt. That's fine on the way to storage, but a belt that feeds machines should only carry one item.",
      parts: ["2 mergers, one behind the other", "2 half foundations of 1 m"],
    }),
    bturn: piece("turn", {
      flip: 1,
      mirror: () => ({
        p: rack("turn", -1, TOP),
        t: [
          ["In", 4, 7.4, 0.3],
          ["Out", 7.8, 7.4, 4],
        ],
      }),
      use: "Takes the belt around the corner of a building.",
      facts: [["The belt", TOPT]],
      how: "Right and Left are the way it turns if you walk along with the belt.",
      heights: [
        ["Posts", 0, 6, 0.5, 0.5],
        ["Beams across", 3.5, 4.5, 4, 0.5, 4],
        ["Floor under the belt", 4, 5, 4, 4],
      ],
      t: [
        ["In", 4, 7.4, 0.3],
        ["Out", 0.3, 7.4, 4],
      ],
      parts: ["Conveyor belt with a turn", "1 foundation of 1 m", "4 more metal beams for the posts at the other end, and 1 more across"],
    }),
    bridge: bridgePiece(1, {
      use: "Takes one belt over a gap of 32 m, with room to walk next to it.",
      how: "Its belt is in line with a rack.",
      man: 6.2,
    }),
    bridge2: bridgePiece(2, {
      use: "Takes two belts over a gap of 32 m, with room to walk between them.",
      how: "Its belts are at 2 and 6 m, 4 m apart.",
      man: 4,
    }),
    bridge3: bridgePiece(3, {
      use: "Takes three belts over a gap of 32 m.",
      how: "Its belts are at 2, 4 and 6 m. They fill the floor, so there's no room to walk next to them.",
    }),
    fullrow: fullRow(2),
    rackline: rackLine(),
    bridgeline: bridgeLine(3, 2),
  });
}

export { rack, onRack };
