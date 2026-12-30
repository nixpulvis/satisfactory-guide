// Makes the buildings of a blueprint from the list of parts that draws it in the guide (the format is in src/guide/js/15-parts.js). Thus the model
// and the file can't be different. A part without a rule here is an error.
import { placed } from "satisfactory-blueprint-viewer/blueprint";
import { HIGH } from "../src/guide/data/1-blueprints.js";
import { NEAR, along, both, eased, join, minus, plus, quarter, same, size, smooth, splineOf, times, turned, unit } from "./geometry.mjs";
import { EVERY_WAY, TWO_WAYS, joinLines } from "./model-lines.mjs";
import { joinPlatforms, joinTracks, joinTubes, tubesOf } from "./model-tubes.mjs";

const TILE = 8,
  PIPE_UP = 1.75, // The height of a pipe above its floor.
  HOLDER = 1.75, // From the bottom of a hypertube support to the middle of the tube. It is the lowest one that the game makes.
  RING_UP = 1.3, // The same in the models.
  ENTRANCE = [1.91, 1], // From the origin of a hypertube entrance to the end of its tube: across, and up.
  WALL = 4, // The height of a wall.
  STAIRS = 4, // The height of one piece of stairs, 8 m long.
  // The signs that a player can build, by their size in a model.
  SIGNS = { "8,4": "Large", "2,1": "Medium", "4,0.5": "SmallVeryWide", "3,0.5": "SmallWide", "2,2": "Square" },
  // What a power pole in a piece gives power to.
  NEEDS_POWER = /^(ElevatorFloorStop|Generator|ResourceSink|PipeHyperStart|TrainStation|TrainDocking)/,
  // The rules of a Smart Splitter: everything goes on to one side, and what does not fit goes to the others.
  RULES_OF = {
    side: [
      { output: "Output1", rule: "any" },
      { output: "Output2", rule: "overflow" },
      { output: "Output3", rule: "overflow" },
    ],
    // The player gives the side of the container its item.
    on: [
      { output: "Output1", rule: "overflow" },
      { output: "Output2", rule: "none" },
      { output: "Output3", rule: "none" },
    ],
  };

/** The middles of n equal parts of a length. */
const parts = (a, b, long) => {
  const n = Math.max(1, Math.round((b - a) / long));
  return Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
};
/** The middles of the tiles that a wall needs. Walls stay on the grid of the foundations. */
const tilesOf = (a, b) => parts(Math.floor(a / TILE + 0.01) * TILE, Math.ceil(b / TILE - 0.01) * TILE, TILE);

/** The buildings of a list of parts. pieceOf gives the parts of a piece from its key. wide and deep are the size of the piece: a line can end at its edges. */
export function buildingsOf(list, pieceOf, [wide, deep]) {
  const slots = [],
    belts = [],
    lifts = [],
    pipes = [],
    machines = [],
    turnable = [],
    steps = [],
    paths = [],
    rings = [],
    junctions = [],
    entrances = [],
    tracks = [],
    signals = [],
    platforms = [];
  let count = 0;
  const make = (type, position, rotation = quarter(0), more = {}) => ({ id: `${type} ${count++}`, type, position, rotation, scale: [1, 1, 1], ...more });
  const add = (...how) => {
    const b = make(...how);
    slots.push(b);
    return b;
  };
  const beam = (type, from, to) => add(type, from, along(minus(to, from)), { length: +size(minus(to, from)).toFixed(4) }),
    beamType = (m) => (m === "or" ? "Beam_Painted" : "Beam"),
    fail = (what, part) => {
      throw new Error(`${what}: ${JSON.stringify(part)}`);
    },
    inside = ([x, , z]) => x > -NEAR && x < wide + NEAR && z > -NEAR && z < deep + NEAR;

  /** Go through the parts. at gives the place of a point, and turns is how much this part of the list is turned. */
  const walk = (parts_, at, turns) => {
    const turn = (n = 0) => quarter(turns + n),
      sign = (n) => (x, y, z, w, h) => SIGNS[[w, h]] && add(`StandaloneWidgetSign_${SIGNS[[w, h]]}`, at([x, y, z]), turn(n)),
      machine = (type, n) => (x, y, z, q) => {
        const b = add(type, at([x, y, z]), turn(n ?? q));
        machines.push(b);
        return b;
      },
      /** What can stand in more than one direction. The belts decide. */
      open = (type, p, rotations, more = {}) => {
        const b = add(type, at(p), rotations[0], more.rules ? { rules: more.rules } : {});
        turnable.push({ b, rotations: rotations.map((r) => both(turn(), r)), splitter: more.splitter });
        return b;
      };
    const RULES = {
      b(x0, y0, z0, x1, y1, z1, m) {
        const sides = [x1 - x0, y1 - y0, z1 - z0].map((v) => +v.toFixed(3)),
          middle = [x0 + x1, y0 + y1, z0 + z1].map((v) => v / 2),
          flat = [0, 1, 2].find((k) => sides[k] <= 0.5),
          rows = (from, to, high) => Array.from({ length: Math.ceil((to - from) / high - 0.01) }, (_, i) => from + high * i);
        if (["conc", "path"].includes(m)) {
          const paint = m === "path" ? { paint: "Concrete" } : {};
          if (sides[0] === TILE && sides[2] === TILE && [1, 2, 3].includes(sides[1])) {
            if (sides[1] > 1) add("Foundation_8x2_01", at([middle[0], y1 - 1, middle[2]]), turn(), paint);
            if (sides[1] !== 2) add("Foundation_8x1_01", at([middle[0], y0 + 0.5, middle[2]]), turn(), paint);
            return true;
          }
          // A half foundation is 4 m along its x and 8 m along its z.
          const half = sides[1] === 1 ? [0, 2].findIndex((k) => sides[k] === 4 && sides[2 - k] % TILE === 0) : -1;
          if (half >= 0) {
            const k = 2 - 2 * half;
            return parts([x0, , z0][k], [x1, , z1][k], TILE).map((v) => add("QuarterPipeMiddle_Ficsit_8x1", at(middle.with(k, v)), turn(half)));
          }
          // The steps of stairs. They are 1 m long.
          if ([0, 2].some((k) => sides[k] === 1 && sides[2 - k] === TILE)) return steps.push([at([x0, y0, z0]), at([x1, y1, z1])]);
        }
        if (flat === 1 && ["glass", "roof"].includes(m)) {
          const across = (k) => {
            const n = Math.ceil(sides[k] / TILE - 0.01);
            return parts(middle[k] - (n * TILE) / 2, middle[k] + (n * TILE) / 2, TILE);
          };
          return across(0).flatMap((x) => across(2).map((z) => add(m === "glass" ? "Roof_Window_01" : "Roof_Tar_01", at([x, y0, z]), turn())));
        }
        if (flat === 0 || flat === 2) {
          const k = 2 - flat,
            wall = (type, high) => rows(y0, y1, high).flatMap((y) => tilesOf(k ? z0 : x0, k ? z1 : x1).map((v) => add(type, at(middle.with(1, y).with(k, v)), turn(k ? 0 : 1))));
          if (m === "conc") return wall("Wall_Concrete_8x4", WALL);
          // A window as thick as a wall is a Full Frame Window.
          if (m === "glass" && sides[2 - k] === 0.3) return wall("Wall_Window_Thin_8x4_01", WALL);
          if (m === "or" && sides[1] === WALL) return wall("Wall_8x4_01", WALL);
          if (m === "glass") return wall("Wall_Concrete_8x4_Window_02", WALL);
          if (sides[1] === 3) return wall("Wall_Orange_8x1", 1);
        }
        if (!["or", "slate"].includes(m)) return false;
        if (m === "slate" && sides[0] === 4 && sides[2] === 4) return sides[1] === 4 && add("PillarMiddle", at(middle), turn());
        if (sides[0] === 2 && sides[2] === 2) {
          // If the height is not a multiple of 4 m, the lowest pillar of a stack goes into the floor. Two pillars never overlap, because that shows.
          return rows(y0, y1, WALL).map((y) => add("Pillar_Small_Metal", at(middle.with(1, y1 - 2 - (y - y0))), turn()));
        }
        const axis = sides.indexOf(Math.max(...sides)),
          thin = sides.filter((_, k) => k !== axis),
          // A beam: its line goes through its middle, from end to end.
          line = (y) =>
            beam(
              beamType(m),
              ...[(axis === 1 ? middle : middle.with(1, y)).with(axis, [x0, y0, z0][axis]), (axis === 1 ? middle : middle.with(1, y)).with(axis, [x1, y1, z1][axis])].map(at),
            );
        // Only for the eye: the bars of a window. The blueprint has a whole window there.
        if (m === "slate" && Math.min(...thin) <= 0.5 && (Math.max(...thin) <= 0.5 || axis === 1)) return true;
        if (sides[1] === 2 && axis !== 1 && Math.min(...thin) === 1) return [y0 + 0.5, y1 - 0.5].map(line);
        // A beam that is partly in the floor, such as a bench, has its top at the same height.
        return Math.max(...thin) <= 1 + NEAR && line(sides[1] < 0.9 ? y1 - 0.5 : middle[1]);
      },
      beam(from, to, width, m) {
        if (width > 0.5) return beam(beamType(m), at(from), at(to));
        // The rail of stairs.
        const way = minus(at(to), at(from)),
          n = Math.round(Math.hypot(way[0], way[2]) / 4);
        return Array.from({ length: n }, (_, i) => add("Railing_01", plus(plus(at(from), times(way, (i + 0.5) / n)), [0, -0.9, 0]), both(along(way), quarter(1))));
      },
      // The high side of a ramp is at -x.
      ramp: (x, y, z, l, h, w, down, m = "conc") => m === "conc" && l === TILE && w === TILE && add(`Ramp_8x${h}_01`, at([x + l / 2, y + h / 2, z + w / 2]), turn(down ? 0 : 2)),
      // A roof with a slope has its high side at -x, and its origin is in the middle.
      quad(a, b, c, d, m) {
        const p = [a, b, c, d],
          [low, high] = [0, 1, 2]
            .map((k) => p.map((q) => q[k]))
            .map((v) => [Math.min(...v), Math.max(...v)])
            .reduce(
              ([l, h], [x, y]) => [
                [...l, x],
                [...h, y],
              ],
              [[], []],
            ),
          mid = (test) => times(p.filter(test).reduce(plus), 1 / p.filter(test).length),
          up = minus(
            mid((q) => q[1] === high[1]),
            mid((q) => q[1] === low[1]),
          ),
          n = Math.abs(up[0]) > NEAR ? (up[0] > 0 ? 2 : 0) : up[2] > 0 ? 1 : 3,
          type = `Roof_${m === "glass" ? "Window" : "Tar"}_0${high[1] - low[1]}`;
        return parts(low[0], high[0], TILE).flatMap((x) => parts(low[2], high[2], TILE).map((z) => add(type, at([x, (low[1] + high[1]) / 2, z]), turn(n))));
      },
      // A big pillar support with its wide side up.
      frus: (x, y, z, h) => h === 4 && add("PillarBase", at([x, y + h / 2, z]), both(turn(), [1, 0, 0, 0])),
      rail(x0, z0, x1, z1, y) {
        const k = x0 === x1 ? 1 : 0;
        // A left version has its rails from the high end to the low one.
        return parts(...(k ? [z0, z1] : [x0, x1]).sort((a, b) => a - b), 4).map((v) => add("Railing_01", at(k ? [x0, y, v] : [v, y, z0]), turn(k ? 0 : 1)));
      },
      sign: sign(1),
      signz: sign(0),
      lamp: (x, y, z, way) => add("StreetLight", at([x, y, z]), turn(1 - way)),
      pole: (x, y, z) => add("PowerPoleMk1", at([x, y, z])),
      // An outlet on a side of a beam. side is the direction that it looks to, along the axis. The place in the beam is from the save of the owner.
      outlet: (x, y, z, axis, side) =>
        !!side &&
        (axis === "x" ? add("PowerPoleWall", at([x - 0.3 * side, y, z]), turn(side > 0 ? 0 : 2)) : add("PowerPoleWall", at([x, y, z - 0.3 * side]), turn(side > 0 ? 3 : 1))),
      joint: (p, way, double) => add(double ? "Beam_Connector_Double" : "Beam_Connector", at(p), along(minus(at(plus(p, way)), at(p)))),
      coal: machine("GeneratorCoal"),
      fuel: machine("GeneratorFuel"),
      tank: machine("IndustrialTank", 0),
      depot: machine("CentralStorage", 0),
      sink: machine("ResourceSink", 2),
      cont: (x, y, z) => open("StorageContainerMk2", [x, y, z], TWO_WAYS),
      split4: (x, y, z, rule) => open(rule ? "ConveyorAttachmentSplitterSmart" : "ConveyorAttachmentSplitter", [x, y + 1, z], EVERY_WAY, { splitter: true, rules: RULES_OF[rule] }),
      merge4: (x, y, z) => open("ConveyorAttachmentMerger", [x, y + 1, z], EVERY_WAY, { splitter: true }),
      ring(x, y, z, m, way = 0) {
        if (way > 1) return false;
        add("PipeHyperSupport", at([x, y - RING_UP, z]), turn(way), { length: HOLDER });
        if (m !== "or") return rings.push(at([x, y - RING_UP + HOLDER, z]));
        // The tube comes from -x, and the opening of the entrance looks to +x. In a model it is a ring at the end of the tube.
        // It is on a support too, right at that end, thus the entrance is 0.75 m above its floor. It is so for almost all entrances in the saves.
        const b = add("PipeHyperStart", at([x - ENTRANCE[0], y - RING_UP + HOLDER - ENTRANCE[1], z]), turn(2));
        entrances.push(b);
        return b;
      },
      split(x, y, z, openings) {
        const [dx, , dz] = openings[0],
          b = add("HyperTubeJunction", at([x, y - RING_UP + HOLDER, z]), turn(Math.atan2(dx, dz) / (Math.PI / 2)));
        junctions.push(b);
        return b;
      },
      path(points) {
        const slot = [];
        slots.push(slot);
        return paths.push({ slot, points: points.map(([x, y, z]) => at([x, y - RING_UP + HOLDER, z])) });
      },
      rails(points) {
        const { points: p, ways } = smooth(points.map(at)),
          spline = splineOf({ points: [p[0], p.at(-1)], ways: [ways[0], ways.at(-1)] });
        return tracks.push(add("RailroadTrack", p[0], quarter(0), { spline, path: spline.map((q) => q.at) }));
      },
      sig: (x, y, z, path, way) => signals.push(add(path ? "RailroadPathSignal" : "RailroadBlockSignal", at([x, y, z]), turn(-way))),
      plat(x, y, z, q, kind) {
        const station = kind === "station",
          type = { station: "TrainStation", item: "TrainDockingStation", fluid: "TrainDockingStationLiquid" }[kind],
          // The back of a station is where its first platform joins it.
          b = add(type, at([x, y, z]), turn(q + (station ? 2 : 0)), station ? {} : { reversed: true }),
          line = [
            [0, 0, 0],
            [2 * TILE, 0, 0],
          ],
          spline = splineOf({ points: line, ways: Array(2).fill([1, 0, 0]) }),
          track = add("RailroadTrackIntegrated", plus(b.position, turned(b.rotation, [TILE, 0, 0])), both(b.rotation, quarter(2)), { spline, path: line });
        b.ends = [0, 1].map((i) => ({ name: `PlatformConnection${i}`, pipe: false, to: [track.id, `TrackConnection${i}`] }));
        platforms.push(b);
        return tracks.push(track);
      },
      belt(d, p) {
        const path = p.map(([x, z]) => at([x, HIGH[d] + 1, z]));
        return belts.push({ path, curve: smooth(path) });
      },
      beltup: (a, b) => belts.push({ curve: eased(...[a, b].map(([x, y, z]) => at([x, y + HIGH[0], z]))) }),
      // In the models, a lift starts a little below its lower belt and ends a little above its upper one.
      riser: (x, z, y0, y1) => lifts.push({ ends: [y0, y1].map((y, i) => at([x, y + (y < [y1, y0][i] ? 0.4 : -0.6), z])) }),
      lift: (x, z, a, b) => lifts.push({ ends: [a, b].map((d) => at([x, HIGH[d] + 1, z])) }),
      pipe: (d, p) => d === 0 && pipes.push(...p.slice(1).map((q, i) => [p[i], q].map(([x, z]) => at([x, 1 + PIPE_UP, z])))),
      pipeup: (p) => pipes.push(...p.slice(1).map((q, i) => [p[i], q].map(([x, y, z]) => at([x, y + PIPE_UP, z])))),
      elev: (x, y, z, height) => add("Elevator", at([x, y, z]), turn(), { length: height, stops: [] }),
      // A stop belongs to the elevator before it.
      estop(x, y, z, q, name, icon) {
        const b = add("ElevatorFloorStop", at([x, y, z]), turn(q));
        slots.findLast((s) => s.type === "Elevator").stops.push({ id: b.id, name, icon });
        return b;
      },
      // Only for the eye: what moves, what a person draws by hand, and a part of a mod.
      ride: () => true,
      arrow: () => true,
      man: () => true,
      wire: () => true,
      reg: () => true,
      use(piece, x, y, z, q = 0) {
        const inner = quarter(q);
        walk(Array.isArray(piece) ? piece : pieceOf(piece).p, (p) => at(plus(turned(inner, p), [x, y, z])), turns + q);
        return true;
      },
    };
    for (const [kind, ...numbers] of parts_) if (!RULES[kind]?.(...numbers)) fail("No rule for this part", [kind, ...numbers]);
  };
  walk(list, (p) => p, 0);

  // The steps of a model become whole stairs. The high side of stairs is at -x, and their origin is in the middle.
  for (const [a, b] of steps.length ? [steps].map((all) => [0, 1].map((i) => [0, 1, 2].map((k) => Math[i ? "max" : "min"](...all.flat().map((p) => p[k]))))) : []) {
    const k = b[0] - a[0] > b[2] - a[2] ? 0 : 2,
      high = (v) =>
        Math.max(
          ...steps
            .filter((s) => s.some((p) => Math.abs(p[k] - v) < NEAR))
            .flat()
            .map((p) => p[1]),
        ),
      upward = high(b[k]) > high(a[k]),
      n = (b[k] - a[k]) / TILE;
    // The highest step is a little lower than the floor behind it.
    if (n % 1 || Math.round((b[1] - a[1] - 0.5) / STAIRS) !== n) fail("These steps are not whole stairs", [a, b]);
    for (let i = 0; i < n; i++) {
      const p = times(plus(a, b), 0.5)
        .with(k, a[k] + TILE * (i + 0.5))
        .with(1, a[1] + 1 + STAIRS * ((upward ? i : n - 1 - i) + 0.5));
      add("Stair_FicsitSet_8x4_01", p, quarter(k ? (upward ? 1 : 3) : upward ? 2 : 0));
    }
  }

  // A tube at an entrance ends in it.
  for (const p of paths)
    for (const b of entrances) {
      const end = plus(b.position, turned(b.rotation, [-ENTRANCE[0], ENTRANCE[1], 0]));
      [0, p.points.length - 1].forEach((k) => same(p.points[k], end) && (p.points[k] = end));
    }
  for (const { slot, points } of paths)
    for (const { at, spline, joins } of tubesOf(points, { rings, junctions, inside })) {
      const b = make("PipeHyper", at, quarter(0), { spline, path: spline.map((q) => q.at) });
      slot.push(b);
      joins.forEach((c, i) => c && join(b, `PipeHyperConnection${i}`, c.b, c.name));
    }
  joinTubes(
    paths.flatMap((p) => p.slot),
    entrances,
  );
  joinPlatforms(platforms);
  joinTracks({ add, fail, tracks, signals });
  joinLines({ add, fail, belts, lifts, pipes, machines, turnable, inside });

  // A power line from the pole to all that needs power. The lines between pieces are by hand.
  const buildings = slots.flat(),
    poles = buildings.filter((b) => b.type.startsWith("PowerPole")),
    // An elevator takes the power from its last stop to the others.
    served = new Set(buildings.flatMap((b) => b.stops?.slice(0, -1).map((s) => s.id) ?? []));
  for (const b of poles.length ? buildings.filter((q) => NEEDS_POWER.test(q.type) && !served.has(q.id)) : []) {
    const near = poles.reduce((p, q) => (size(minus(q.position, b.position)) < size(minus(p.position, b.position)) ? q : p));
    buildings.push(make("PowerLine", [0, 0, 0], quarter(0), { wire: [near.id, b.id] }));
  }
  // The outlets of a piece are one chain, and each lamp is on the one with the nearest plug. The plug counts, because two outlets that are sunk into a beam have their middles the other way around.
  const outlets = buildings.filter((b) => b.type === "PowerPoleWall"),
    plug = (b) => placed(b, [0.8, 0, 0]),
    wire = (a, b) => buildings.push(make("PowerLine", [0, 0, 0], quarter(0), { wire: [a.id, b.id] }));
  outlets.slice(1).forEach((b, i) => wire(outlets[i], b));
  for (const b of outlets.length ? buildings.filter((q) => q.type === "StreetLight") : [])
    wire(
      outlets.reduce((p, q) => (size(minus(plug(q), b.position)) < size(minus(plug(p), b.position)) ? q : p)),
      b,
    );
  return buildings;
}
