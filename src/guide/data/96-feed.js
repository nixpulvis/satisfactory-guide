import { floorOf, floorTiles, rowsOf, stamped, stepsOf } from "./5-designs.js";
import { FLOOR, STORE, hub } from "./91-storage.js";
import { HIGH, SIZES, deepOf, wide } from "./1-blueprints.js";
import { tiles } from "./7-hypertubes.js";
import { blueprintName } from "./93-folders.js";
import { itemOf } from "./35-alternates.js";
import { TOP } from "./9-trains.js";
import { BRIDGE, deckLanes } from "./956-bridges.js";

// This file is after 93-folders.js, because it uses the names of the factory blueprints.
// A factory that sends its extra parts to the storage: a small design from 5-designs.js, a deck, and a storage hub with one floor.
// The start of the storage hub is at x = BX, and its shared belt starts in line with the storage belt of the factory.
{
  const s = stepsOf("smart-plating", 1)[0],
    h = hub(8, 1),
    lanes = rowsOf("smart-plating", s),
    end = s.stamps.at(-1),
    ex = end[0] + wide(stamped(end).c),
    // The place of the lane where the end product leaves.
    ez = end[1] + deepOf(stamped(end).c) - 2,
    [tx, tz] = s.trunk.at,
    made = s.rate,
    BR = 104,
    BX = BR + 40,
    // The foundations in the aisle that are not in an Overflow Splitter.
    belt = (d, v, ...path) => ["belt", d, path, v],
    stamps = s.stamps.map((u) => {
      const r = lanes.find((q) => q.z === u[1] && q.t.id === u[2]);
      return ["blueprint", u[2], u[0], u[1], r.lanes, 0, SIZES[itemOf(u[2]).c] ? u[3] : undefined];
    }),
    below = floorOf(stamps),
    aisle = floorTiles(s)
      .filter(([x, z]) => ![...below, ...s.spills].some((q) => q[0] === x && q[1] === z))
      .flatMap(([x, z]) => tiles(x, z, x + 8, z + 8, 1)),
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
    azimuth: -0.5,
    elevation: 0.46,
    distance: 225,
    target: [88, 6, 24],
    use: "A factory that keeps your storage full by itself.",
    facts: [
      ["The factory makes", `${made} smart plating/min`],
      ...s.store.map(([n, w]) => [`Extra ${n.toLowerCase()}`, `${+w.toFixed(1)}/min`]),
      ["Unlocks at", "Tier 4, and caterium research in the MAM"],
    ],
    uses: [
      ...Object.entries(count).map(([n, q]) => [q, n]),
      [s.spills.length, "Overflow Splitter"],
      [1, "Belt Deck x1"],
      [1, "Belt Deck Exit x1"],
      [1, "Leg"],
      ...h.uses.map(([n, name]) => [n, name, ...(name === "Sink" ? ["at the end of the belt, not in the model"] : [])]),
    ],
    hand: [
      [below.length, "Foundation, 1 m, under the factory blueprints"],
      [aisle.length + 1, "Foundation, 1 m, for the rest of the aisle and under the Exit"],
      [s.links.filter((q) => q.level).length, "Conveyor lift, 5 m, from an Overflow Splitter to lane 4 of the next row"],
      [1, "Conveyor lift, 11 m, for the smart plating"],
      [2, "Conveyor lift, 16 m, up to the deck and down in the Exit"],
      [1, "Merger, where the smart plating joins the storage belt"],
    ],
    steps: [
      'Pick a <a href="#designs">factory design</a> and set Extra for storage, so its rows make more than the next row takes.',
      "Stamp an Overflow Splitter at the end of every row, and join them with one belt along the aisle. That's the storage belt.",
      "Run the storage belt along the front of the factory. Each aisle joins it with a merger. The end product goes on it too, unless you need it somewhere else.",
      'Take it up with a lift, over your paths on a <a href="#bridges" data-go="bridges ubridge 1,0,Off">Belt Deck</a>, and down again with a <a href="#bridges" data-go="bridges ubexit 1,0,Off">Belt Deck Exit</a> at the start of the Storage Hub.',
      "Give every item its own Storage Bay, and finish the belt in a Sink.",
    ],
    how: "For another factory, join its storage belt with a merger. This belt carries the extra from every row, so upgrade it first. The Sink keeps the rows running once storage is full, so they always need their full input.",
    p: [
      ...stamps,
      // The Overflow Splitters with their floors, and the rest of the floor in the aisle.
      ...s.spills.map(([x, z]) => ["use", Object.assign(tiles(0, 0, 8, 8, 1), { nm: "Overflow Splitter", box: [8, 14, 8] }), x, 0, z]),
      ...aisle,
      // The storage belt of the design, but its trunk goes on to the merger of the end product.
      ...s.more.b.map(([d, ...q]) => ["belt", d, q.slice(0, -1), q.at(-1)]),
      ...s.more.s.map(([d, x, z, kind]) => (kind === "smart" ? ["split4", x, HIGH[d], z, "side"] : ["merge4", x, HIGH[d], z])),
      ...s.more.l.map(([x, z, a, b, v]) => ["lift", x, z, a, b, v]),
      belt(1, s.trunk.v, [tx, tz], [ex + 1, tz]),
      belt(0, made, [ex, ez], [ex + 2, ez]),
      ["lift", ex + 3, ez, 0, 1, made],
      belt(1, made, [ex + 3, ez - 1], [ex + 3, tz + 2]),
      ["merge4", ex + 3, HIGH[1], tz],
      belt(1, s.trunk.v + made, [ex + 5, tz], [BR - 6, tz]),
      // Up to the deck, over it, and down to the start of the storage hub.
      ["riser", BR - 5, tz, 12.6, FLOOR + 2.6],
      ["use", [belt(0, TOP, [BR - 4, tz], [BR, tz])], 0, FLOOR, 0],
      ["use", "leg", BR, 0, tz - deckLanes(1, 0)[0]],
      ["use", BRIDGE("straight", "Belts", 1).list, BR, FLOOR, tz - deckLanes(1, 0)[0]],
      ...["list", "hand"].map((k) => ["use", BRIDGE("exit", "Belts", 1)[k], BR + 32, 0, tz - deckLanes(1, 0)[0]]),
      ["use", h.p, BX, 0, tz + 28],
    ],
    l: [["Storage Hub", "", BX + 16, 21, tz + 28]],
    t: [["The storage belt", tx + 3, 13.6, tz]],
  };
}
