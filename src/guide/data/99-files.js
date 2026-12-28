import packed from "#factory";
import { upperFloor } from "satisfactory-blueprint-viewer/blueprint";
import { flowsOf, lanesOf as lanesIn, markFor, pieceOf, throughOf } from "satisfactory-blueprint-viewer/plan";
import { BLUEPRINTS } from "./1-blueprints.js";
import { itemClass } from "./2-recipes.js";
import { laneMap, lanesOf, middleOf, openingOf } from "./4-lanes.js";
import { blueprintName } from "./93-folders.js";

// The files of the factory blueprints, as the game reads them (blueprints/factory). The models come from these, and not from the layouts in
// 1-blueprints.js. Thus a blueprint that somebody fixed in the game also changes its model. A layout is only a way to make a first file.
const all = packed.buildings.map((b) => ({ rotation: [0, 0, 0, 1], scale: [1, 1, 1], ...b })),
  known = {};

const keyOf = (n) => (n === 6 ? "O" : "L" + n),
  isHole = (b) => b.type === "FoundationPassthrough_Lift";

/**
 * The file of an item: its buildings, and
 * - lanes: for each lane of the guide (L1 to L7 and O) its line in the file, with the places at and next, and the ids of its lines.
 * - flows: how much goes through each belt, lift and pipe.
 * - upper: if it has an upper floor. holes: if a lift goes through that.
 * All places are those of the file, where 0 is the middle of the designer. middleOf has that place in the guide.
 */
function fileOf(it) {
  const name = blueprintName(it);
  if (known[name]) return known[name];
  const { size = 32 } = BLUEPRINTS[it.c],
    list = packed.files[name];
  if (!list) throw new Error(`blueprints/factory has no ${name}. Run: npm run blueprints`);
  const blueprint = { name, description: "", designer: [size / 8, size / 8, size / 8], cost: [], buildings: list.map((i) => all[i]), gameBuild: 0 },
    middle = middleOf(it),
    free = lanesIn(blueprint, pieceOf(blueprint).ports),
    lanes = {},
    items = new Map();
  for (const q of lanesOf(it)) {
    // The opening that is the nearest to the place of the lane.
    const { at, out, pipe } = openingOf(it, q),
      far = (l) => Math.hypot(...l.at.map((v, i) => v + middle[i] - at[i])),
      [lane] = free.filter((l) => l.port.out === out && l.port.pipe === pipe && !Object.values(lanes).includes(l)).sort((a, b) => far(a) - far(b));
    if (!lane) throw new Error(`${name} has no opening for lane ${q.n}, ${q.item} ${q.way}`);
    lanes[keyOf(q.n)] = lane;
    items.set(lane.port.id, itemClass(q.item));
  }
  const flows = flowsOf(blueprint, (port) => items.get(port.id));
  return (known[name] = { blueprint, lanes, flows, upper: upperFloor(blueprint) !== undefined, holes: blueprint.buildings.some(isHole) });
}
/** How much is on a belt of a file, if lanes has the flows of the lanes, and its mark. A faster belt that a player chose stays. */
function beltIn(it, b, lanes) {
  const { lanes: lines, flows } = fileOf(it),
    [key] = Object.entries(lines).find(([, l]) => l.lines.has(b.id)) ?? [],
    flow = key ? lanes[key] || 0 : Math.abs(flows.get(b.id) ?? 0),
    own = key ? laneMap(lanesOf(it))[key] : flow,
    mark = +b.type.at(-1);
  return { flow, mark: Math.max(markFor(flow), mark > markFor(own) ? mark : 1) };
}
/** The openings of an item for a Stack, in the places of the guide. */
const portsOf = (it) => {
  const middle = middleOf(it),
    file = fileOf(it),
    { lanes } = file,
    // The ways of the pipes to the next row and the next floor, inside the blueprint.
    ways = (file.ways ??= throughOf(
      file.blueprint,
      Object.values(lanes).map((l) => l.port),
    )),
    moved = (p) => p.map((v, i) => v + middle[i]);
  return lanesOf(it).map((q) => {
    const { at, port: opening } = lanes[keyOf(q.n)],
      port = openingOf(it, q),
      { row, floor } = ways.get(opening.id) ?? {},
      through = { row: row && { from: moved(row.from), to: moved(row.to) }, floor: floor && { ...floor, at: moved(floor.at) } };
    // The points of a belt are on its top. A splitter at the side of the blueprint has its opening a little inside it.
    return { ...port, at: [port.at[0], at[1] + middle[1] + (port.pipe ? 0 : 0.1), at[2] + middle[2]], through };
  });
};

export { beltIn, fileOf, keyOf, portsOf };
