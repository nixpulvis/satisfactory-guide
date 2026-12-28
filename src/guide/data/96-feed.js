import { JOINT, joinCounts, rowsOf, stamped, stepsOf } from "./5-designs.js";
import { FLOOR, STORE, hub } from "./91-storage.js";
import { HIGH, SIZES, wide } from "./1-blueprints.js";
import { tiles } from "./7-hypertubes.js";
import { blueprintName } from "./93-folders.js";
import { itemOf } from "./35-alternates.js";
import { TOP } from "./9-trains.js";

// This file is after 93-folders.js, because it uses the names of the factory blueprints.
// A factory that sends its extra parts to the storage: a small design from 5-designs.js, a bridge, and a storage hub with one floor.
// The start of the storage hub is at x = BX, and its shared belt starts in line with the storage belt of the factory.
{
  const s = stepsOf("smart-plating", 1)[0],
    h = hub(8, 1),
    lanes = rowsOf("smart-plating", s),
    end = s.stamps.at(-1),
    ex = end[0] + wide(stamped(end).c),
    [tx, tz] = s.trunk.at,
    made = s.rate,
    BR = 104,
    BX = BR + 40,
    // The foundations in the aisle that are not in an Overflow Splitter.
    aisle = s.floor.flatMap(([x, a, b]) => tiles(x, a, x + 8, b, 1)).filter((q) => !s.spills.some(([x, z]) => q[1] === x && q[3] === z)),
    count = {};
  for (const u of s.stamps) {
    const n = blueprintName(stamped(u));
    count[n] = (count[n] || 0) + 1;
  }
  STORE.feed = {
    n: "Factory to Storage",
    ex: 1,
    open: 0,
    routes: 0,
    az: -0.5,
    el: 0.46,
    dist: 225,
    cx: 88,
    cy: 6,
    cz: 24,
    use: "A factory that keeps your storage full by itself.",
    facts: [
      ["The factory makes", `${made} smart plating/min`],
      ...s.store.map(([n, w]) => [`Extra ${n.toLowerCase()}`, `${+w.toFixed(1)}/min`]),
      ["Unlocks at", "Tier 4, and caterium research in the MAM"],
    ],
    uses: [
      ...Object.entries(count).map(([n, q]) => [q, n]),
      [s.spills.length, "Overflow Splitter"],
      [1, "Belt Bridge"],
      [2, "Leg"],
      ...h.uses.map(([n, name]) => [n, name, ...(name === "Sink" ? ["at the end of the belt, not in the model"] : [])]),
    ],
    hand: [
      ...[[joinCounts(s.stamps)[1], JOINT]].filter(([n]) => n),
      [aisle.length, "Foundation, 1 m, for the rest of the aisle"],
      [s.spills.length, "Conveyor lift, from an Overflow Splitter to the next row"],
      [s.spills.length, "Conveyor Lift Floor Hole, for that lift"],
      [2, "Conveyor lift, up to the bridge and down from it"],
      [1, "Merger, where the smart plating joins the storage belt"],
    ],
    steps: [
      'Pick a <a href="#designs">factory design</a> and set Extra for storage, so its rows make more than the next row takes.',
      "Stamp an Overflow Splitter at the end of every row, and join them with one belt along the aisle. That's the storage belt.",
      "Run the storage belt along the front of the factory. Each aisle joins it with a merger. The end product goes on it too, unless you need it somewhere else.",
      "Take it up with a lift, over your paths on a Belt Bridge, and down again at the start of the Storage Hub.",
      "Give every item its own Storage Bay, and finish the belt in a Sink.",
    ],
    how: "For another factory, join its storage belt with a merger. This belt carries the extra from every row, so upgrade it first. The Sink keeps the rows running once storage is full, so they always need their full input.",
    p: [
      ...s.stamps.map((u) => {
        const t = stamped(u),
          r = lanes.find((q) => q.z === u[1] && q.t.id === u[2]);
        return ["blueprint", u[2], u[0], u[1], r.lanes, 0, SIZES[itemOf(u[2]).c] ? u[3] : undefined];
      }),
      // The Overflow Splitters with their floors, and the rest of the floor in the aisle.
      ...s.spills.map(([x, z]) => ["use", Object.assign([...tiles(0, 0, 8, 8, 1), ["b", 0, 11, 4, 8, 12, 8, "conc"]], { nm: "Overflow Splitter", box: [8, 14, 8] }), x, 0, z]),
      ...aisle,
      // The storage belt of the design, but its trunk goes on to the merger of the end product.
      ...s.more.b.map(([d, ...q]) => ["belt", d, q.slice(0, -1), q.at(-1)]),
      ...s.more.s.map(([d, x, z, kind]) => (kind === "smart" ? ["split4", x, HIGH[d], z, 1] : ["merge4", x, HIGH[d], z])),
      ...s.more.l.map(([x, z, a, b, v]) => ["lift", x, z, a, b, v]),
      [
        "belt",
        2,
        [
          [tx, tz],
          [ex + 1, tz],
        ],
        s.trunk.v,
      ],
      [
        "belt",
        1,
        [
          [ex, end[1] + 30],
          [ex + 2, end[1] + 30],
        ],
        made,
      ],
      ["lift", ex + 3, end[1] + 30, 1, 2, made],
      [
        "belt",
        2,
        [
          [ex + 3, end[1] + 29],
          [ex + 3, tz + 2],
        ],
        made,
      ],
      ["merge4", ex + 3, HIGH[2], tz],
      [
        "belt",
        2,
        [
          [ex + 5, tz],
          [BR - 6, tz],
        ],
        s.trunk.v + made,
      ],
      // Up to the bridge, over it, and down to the start of the storage hub.
      ["riser", BR - 5, tz, 6.6, FLOOR + 2.6],
      [
        "use",
        [
          [
            "belt",
            0,
            [
              [BR - 4, tz],
              [BR, tz],
            ],
            TOP,
          ],
        ],
        0,
        FLOOR,
        0,
      ],
      ["use", "leg", BR, 0, tz - 4],
      ["use", "leg", BR + 24, 0, tz - 4],
      ["use", "bridge", BR, FLOOR, tz - 4],
      [
        "use",
        [
          [
            "belt",
            0,
            [
              [BR + 32, tz],
              [BR + 34, tz],
            ],
            TOP,
          ],
        ],
        0,
        FLOOR,
        0,
      ],
      ["riser", BR + 35, tz, 1.6, FLOOR + 2.6],
      [
        "belt",
        0,
        [
          [BR + 36, tz],
          [BX, tz],
        ],
        TOP,
      ],
      ["use", h.p, BX, 0, tz + 28],
    ],
    l: [["Storage Hub", "", BX + 16, 21, tz + 28]],
    t: [["The storage belt", tx + 3, 7.6, tz]],
  };
}
