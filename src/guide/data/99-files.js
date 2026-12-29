import packed from "#factory";
import { markOf, placed, upperFloor } from "satisfactory-blueprint-viewer/blueprint";
import { BELTS, PIPES, flowsOf, lanesOf as lanesIn, markFor, pieceOf, pipeRuns, throughOf } from "satisfactory-blueprint-viewer/plan";
import { BLUEPRINTS } from "./1-blueprints.js";
import { itemClass } from "./2-recipes.js";
import { laneMap, lanesOf, middleOf, openingOf } from "./4-lanes.js";
import { blueprintName } from "./93-folders.js";
import { state } from "../state.js";

// The files of the factory blueprints, as the game reads them (blueprints/factory). The models come from these, and not from the layouts in
// 1-blueprints.js. Thus a blueprint that somebody fixed in the game also changes its model. A layout is only a way to make a first file.
const all = packed.buildings.map((b) => ({ rotation: [0, 0, 0, 1], scale: [1, 1, 1], ...b })),
  known = {};

const isHole = (b) => b.type === "FoundationPassthrough_Lift";

/**
 * The file of an item: its buildings, and
 * - lanes: for each lane of the guide (L1 to L6 and O) its line in the file, with the places at and next, and the ids of its lines.
 * - tails: the belt or the pipe of each lane between its last machine and the next copy, with its path in the direction of the items. At the end of a row nothing is on it.
 * - flows: how much goes through each belt, lift and pipe.
 * - upper: if it has an upper floor. holes: if a lift goes through that.
 * With chained power (state.chained), it has no poles, and its power lines go from machine to machine.
 * All places are those of the file, where 0 is the middle of the designer and the top of the floor. middleOf has that place in the guide.
 */
function fileOf(it) {
  const name = blueprintName(it),
    key = `${name} ${!!state.chained}`;
  if (known[key]) return known[key];
  const { size = 32 } = BLUEPRINTS[it.c],
    base = packed.files[name];
  if (!base) throw new Error(`blueprints/factory has no ${name}. Run: npm run blueprints`);
  const { without, extra } = packed.chained[name],
    list = state.chained ? [...base.filter((i) => !without.includes(i)), ...extra] : base,
    blueprint = { name, description: "", designer: [size / 8, size / 8, size / 8], cost: [], buildings: list.map((i) => all[i]), gameBuild: 0 },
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
    lanes[q.key] = lane;
    items.set(lane.port.id, itemClass(q.item));
  }
  const flows = flowsOf(blueprint, (port) => items.get(port.id));
  const tails = new Map(
    Object.entries(lanes).flatMap(([lane, { port, next, lines }]) => {
      const last = blueprint.buildings.find((b) => b.id === [...lines].at(-1)),
        ends = last?.path && [placed(last, last.path[0]), placed(last, last.path.at(-1))],
        far = ends?.findIndex((p) => next && Math.hypot(...p.map((v, i) => v - next[i])) < 0.05);
      return ends && far >= 0 ? [[last.id, { lane, path: (far === 1) !== port.out ? ends : ends.reverse() }]] : [];
    }),
  );
  return (known[key] = { blueprint, lanes, tails, flows, upper: upperFloor(blueprint) !== undefined, holes: blueprint.buildings.some(isHole) });
}
/** How much is on a belt or a pipe of a file, if lanes has the flows of the lanes, and its mark. A faster one that a player chose stays. */
function beltIn(it, b, lanes) {
  const { lanes: lines, flows } = fileOf(it),
    [key] = Object.entries(lines).find(([, l]) => l.lines.has(b.id)) ?? [],
    // The flows in the file are those at 100%.
    flow = key ? lanes[key] || 0 : Math.abs(flows.get(b.id) ?? 0) * (it.boost ?? 1),
    own = key ? laneMap(lanesOf(it))[key] : flow,
    pipe = b.type.startsWith("Pipeline"),
    least = (v) => markFor(v, pipe) || (pipe ? PIPES : BELTS).length,
    mark = markOf(b);
  return { flow, mark: Math.max(least(flow), mark > least(own) ? mark : 1) };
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
    const { at, port: opening } = lanes[q.key],
      port = openingOf(it, q),
      { row, floor } = ways.get(opening.id) ?? {},
      through = { row: row && { from: moved(row.from), to: moved(row.to) }, floor: floor && { ...floor, at: moved(floor.at) } };
    // The points of a belt are on its top. A splitter at the side of the blueprint has its opening a little inside it.
    return { ...port, at: [port.at[0], at[1] + middle[1] + (port.pipe ? 0 : 0.1), at[2] + middle[2]], through };
  });
};
/** The parts of the pipes of a copy in a Stack, each in the direction of its fluid, by the id of the pipe. A copy that joins no other row or floor has none. */
function runsOf(it, stack, copy) {
  const { blueprint, lanes, flows } = fileOf(it),
    middle = middleOf(it),
    list = lanesOf(it).flatMap((q) => {
      const port = stack.piece.ports.find((p) => p.id === "L" + q.n),
        taps = port.pipe ? stack.taps(port, copy) : [];
      return taps.length
        ? [
            ...(pipeRuns(
              blueprint,
              lanes[q.key],
              flows,
              taps.map((t) => ({ ...t, at: t.at?.map((v, i) => v - middle[i]) })),
            ) ?? []),
          ]
        : [];
    });
  return new Map(list);
}

export { beltIn, fileOf, portsOf, runsOf };
