// Makes the buildings of a blueprint from the list of parts that draws it in the guide (the format is in src/guide/js/15-parts.js). Thus the model
// and the file can't be different. A part without a rule here is an error.
import { connectorsOf, placed } from "satisfactory-blueprint-viewer/blueprint";

const TILE = 8,
  NEAR = 0.05,
  BELT_UP = 2, // The height of a belt above the level of its floor's bottom: the floor is 1 m thick, and the belt is 1 m above it.
  PIPE_UP = 1.75, // The height of a pipe above its floor.
  HOLDER = 1.75, // From the bottom of a hypertube support to the middle of the tube. It is the lowest one that the game makes.
  RING_UP = 1.3, // The same in the models.
  EASE = 2; // A belt, a pipe or a tube that climbs starts and ends level, so that it joins the next one. The bend for that has this length.

export const size = (v) => Math.hypot(...v),
  minus = (a, b) => a.map((v, i) => v - b[i]),
  plus = (a, b) => a.map((v, i) => v + b[i]),
  times = (a, k) => a.map((v) => v * k),
  unit = (v) => times(v, 1 / size(v)),
  dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0),
  same = (a, b, near = NEAR) => size(minus(a, b)) < near,
  /** Turns around the vertical axis by quarters: one turn takes the front of a building from +z to +x. */
  quarter = (n) => [0, Math.sin((n * Math.PI) / 4), 0, Math.cos((n * Math.PI) / 4)],
  /** The turn that takes +x to a direction. A beam goes along its x. */
  along = ([x, y, z]) => {
    const length = size([x, y, z]),
      half = [length + x, y, z],
      k = size([half[0], z, y]);
    return k < 1e-6 ? [0, 1, 0, 0] : [0, -z / k, y / k, half[0] / k];
  },
  /** Two turns, first b and then a. */
  both = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
const QUARTERS = [0, 1, 2, 3].map(quarter),
  turned = (rotation, p) => placed({ position: [0, 0, 0], rotation }, p),
  /** The quarter turn that points the direction a of a building to the direction b. */
  turnTo = (a, b) => QUARTERS.findIndex((r) => same(turned(r, a), b)),
  connectors = (b) => connectorsOf(b.type).map((c) => ({ ...c, at: placed(b, c.at), way: turned(b.rotation, c.way) }));

/** Joins an end of a building to an end of another one. */
export function join(a, end, b, otherEnd) {
  const pipe = /^(Pipeline|Connection)/.test(end);
  (a.ends ??= []).push({ name: end, pipe, to: [b.id, otherEnd] });
  (b.ends ??= []).push({ name: otherEnd, pipe, to: [a.id, end] });
}

/** The points of a line that climbs from a to b, with level ends. */
function eased(a, b) {
  const way = minus(b, a),
    run = Math.hypot(way[0], way[2]),
    rise = way[1],
    flat = [way[0] / run, 0, way[2] / run],
    // The part between the two bends is steeper, because both bends only climb by half of it.
    steep = rise / (run - EASE),
    up = unit([flat[0], steep, flat[2]]),
    first = plus(a, [flat[0] * EASE, (steep * EASE) / 2, flat[2] * EASE]),
    last = minus(b, [flat[0] * EASE, (steep * EASE) / 2, flat[2] * EASE]);
  return { points: [a, first, last, b], ways: [flat, up, up, flat] };
}

/** The curve of the game through points with a direction at each one. Between two points it is a part of a circle, if they fit one. */
function splineOf({ points, ways }) {
  const long = points.slice(1).map((p, i) => {
    const chord = size(minus(p, points[i])),
      angle = Math.acos(Math.min(1, dot(ways[i], ways[i + 1])));
    return angle < 1e-3 ? chord : ((2 * chord) / Math.sin(angle / 2)) * Math.tan(angle / 4);
  });
  return points.map((p, i) => ({ at: minus(p, points[0]), arrive: times(ways[i], long[i - 1] ?? long[0]), leave: times(ways[i], long[i] ?? long.at(-1)) }));
}

/** The points and the directions of a path. The data has a bend as many short straight pieces, and a file only needs a few points. */
function smooth(path) {
  const pieces = path.slice(1).map((p, i) => minus(p, path[i])),
    long = pieces.map(size),
    way = pieces.map(unit),
    // Next to a piece that is much longer, the bend starts or ends in the direction of that one.
    isBend = (i) => long[i - 1] < 1.5 * long[i] && long[i] < 1.5 * long[i - 1] && dot(way[i - 1], way[i]) < 0.99999,
    ways = path.map((_, i) => (i && i < pieces.length ? (isBend(i) ? unit(plus(way[i - 1], way[i])) : long[i - 1] > long[i] ? way[i - 1] : way[i]) : undefined)),
    // The end of a bend: the direction there and the one at the point before it have the same angle to the piece between them.
    mirrored = (piece, next) => unit(minus(times(piece, 2 * dot(piece, next)), next));
  ways[0] = pieces.length > 1 && isBend(1) ? mirrored(way[0], ways[1]) : way[0];
  ways[path.length - 1] = pieces.length > 1 && isBend(pieces.length - 1) ? mirrored(way.at(-1), ways.at(-2)) : way.at(-1);
  // Keep the ends, the start and the end of each bend, and a point for each 45 degrees.
  const keep = [0];
  for (let i = 1; i < path.length - 1; i++) {
    const last = keep.at(-1),
      turns = (k) => Math.acos(Math.min(1, dot(ways[last], ways[k])));
    if ((!isBend(i) && !(turns(i) < 1e-3 && same(way[i - 1], way[i], 1e-3))) || turns(i + 1) > Math.PI / 4 + 0.01) keep.push(i);
  }
  keep.push(path.length - 1);
  return { points: keep.map((i) => path[i]), ways: keep.map((i) => ways[i]) };
}

/** The buildings of a list of parts. pieceOf gives the parts of a piece from its key. */
export function buildingsOf(list, pieceOf) {
  const buildings = [],
    belts = [],
    lifts = [],
    pipes = [];
  const add = (type, position, rotation = quarter(0), more = {}) => {
    const b = { id: `${type} ${buildings.length}`, type, position, rotation, scale: [1, 1, 1], ...more };
    buildings.push(b);
    return b;
  };
  const beam = (type, from, to) => add(type, from, along(minus(to, from)), { length: +size(minus(to, from)).toFixed(4) }),
    beamType = (m) => (m === "or" ? "Beam_Painted" : "Beam"),
    fail = (what, part) => {
      throw new Error(`${what}: ${JSON.stringify(part)}`);
    };

  /** Go through the parts. at gives the place of a point, and turns is how much this part of the list is turned. */
  const walk = (parts, at, turns) => {
    const RULES = {
      b(x0, y0, z0, x1, y1, z1, m) {
        const sides = [x1 - x0, y1 - y0, z1 - z0],
          middle = [x0 + x1, y0 + y1, z0 + z1].map((v) => v / 2),
          thin = sides.filter((v) => Math.abs(v - 1) < NEAR).length;
        if (["conc", "path"].includes(m) && sides.join() === "8,1,8") return add("Foundation_8x1_01", at(middle), quarter(turns), m === "path" ? { paint: "Concrete" } : {});
        // A half foundation is 4 m along its x and 8 m along its z.
        const half = m === "conc" ? ["4,1,8", "8,1,4"].indexOf(sides.join()) : -1;
        if (half >= 0) return add("QuarterPipeMiddle_Ficsit_8x1", at(middle), quarter(turns + half));
        if (!["or", "slate"].includes(m) || thin < 2) return false;
        // A beam: its line goes through its middle, from end to end.
        const axis = Math.max(
          0,
          sides.findIndex((v) => Math.abs(v - 1) >= NEAR),
        );
        return beam(beamType(m), ...[middle.with(axis, [x0, y0, z0][axis]), middle.with(axis, [x1, y1, z1][axis])].map(at));
      },
      beam: (from, to, _, m) => beam(beamType(m), at(from), at(to)),
      // The high side of a ramp is at -x.
      ramp: (x, y, z, l, h, w, down, m = "conc") =>
        m === "conc" && l === TILE && w === TILE && add(`Ramp_8x${h}_01`, at([x + l / 2, y + h / 2, z + w / 2]), quarter(turns + (down ? 0 : 2))),
      pole: (x, y, z) => add("PowerPoleMk1", at([x, y, z])),
      ring: (x, y, z, _, way = 0) => way < 2 && add("PipeHyperSupport", at([x, y - RING_UP, z]), quarter(turns + way), { length: HOLDER }),
      path(points) {
        const p = points.map(([x, y, z]) => at([x, y - RING_UP + HOLDER, z])),
          [a, b] = [p[0], p.at(-1)],
          straight = p.every((q) => Math.abs(size(minus(q, a)) + size(minus(b, q)) - size(minus(b, a))) < 1e-3),
          spline = splineOf(!straight ? smooth(p) : Math.abs(a[1] - b[1]) < NEAR ? { points: [a, b], ways: Array(2).fill(unit(minus(b, a))) } : eased(a, b));
        return add("PipeHyper", a, quarter(0), { spline, path: spline.map((q) => q.at) });
      },
      belt: (d, p) => d === 0 && belts.push({ curve: smooth(p.map(([x, z]) => at([x, BELT_UP, z]))) }),
      beltup: (a, b) => belts.push({ curve: eased(...[a, b].map(([x, y, z]) => at([x, y + BELT_UP - 1, z]))) }),
      // In the models, a lift starts a little below its lower belt and ends a little above its upper one.
      riser: (x, z, y0, y1) => lifts.push({ ends: [y0, y1].map((y, i) => at([x, y + (y < [y1, y0][i] ? 0.4 : -0.6), z])) }),
      pipe: (d, p) => d === 0 && pipes.push(...p.slice(1).map((q, i) => [p[i], q].map(([x, z]) => at([x, 1 + PIPE_UP, z])))),
      pipeup: (p) => pipes.push(...p.slice(1).map((q, i) => [p[i], q].map(([x, y, z]) => at([x, y + PIPE_UP, z])))),
      // Only for the eye: what moves, and what a person draws by hand.
      ride: () => true,
      arrow: () => true,
      man: () => true,
      use(piece, x, y, z, q = 0) {
        const inner = quarter(q);
        walk(Array.isArray(piece) ? piece : pieceOf(piece).p, (p) => at(plus(turned(inner, p), [x, y, z])), turns + q);
        return true;
      },
    };
    for (const [kind, ...numbers] of parts) if (!RULES[kind]?.(...numbers)) fail("No rule for this part", [kind, ...numbers]);
  };
  walk(list, (p) => p, 0);

  // A belt goes on to the middle of a lift that it touches, and the lift looks at the belt.
  const touching = (p, way) =>
    lifts
      .flatMap((l) => l.ends.map((e, i) => ({ l, i, far: dot(minus(e, p), way), e })))
      .find(({ far, e }) => far > -NEAR && far < 1 + NEAR && Math.hypot(e[0] - p[0] - way[0] * far, e[2] - p[2] - way[2] * far) < NEAR && Math.abs(e[1] - p[1]) < NEAR);
  for (const q of belts) {
    const { points, ways } = q.curve;
    q.lifts = [0, 1].map((i) => {
      const out = i ? ways.at(-1) : times(ways[0], -1),
        found = touching(points.at(-i), out);
      if (!found) return;
      if (found.i === i) fail("A belt and a lift go against each other", points);
      points[i ? points.length - 1 : 0] = found.e;
      (found.l.ways ??= [])[found.i] = times(out, -1);
      return found.l;
    });
  }
  for (const l of lifts) {
    if (!l.ways?.[0] || !l.ways[1]) fail("A lift joins no belt", l.ends);
    const start = turnTo([1, 0, 0], l.ways[0]),
      end = (turnTo([1, 0, 0], l.ways[1]) - start + 4) % 4;
    l.b = add("ConveyorLiftMk1", l.ends[0], quarter(start), { top: minus(l.ends[1], l.ends[0]), ...(end && { topTurn: quarter(end) }) });
  }
  for (const q of belts) {
    const spline = splineOf(q.curve);
    q.b = add("ConveyorBeltMk1", q.curve.points[0], quarter(0), { spline, path: spline.map((p) => p.at) });
    if (q.lifts[0]) join(q.lifts[0].b, "ConveyorAny1", q.b, "ConveyorAny0");
    if (q.lifts[1]) join(q.b, "ConveyorAny1", q.lifts[1].b, "ConveyorAny0");
  }

  // The pipes are straight pieces between places. A place with two or more is a junction, because that is the only exact corner.
  const places = [];
  const placeAt = (p) => places.find((q) => same(q.at, p)) ?? places[places.push({ at: p, ways: [] }) - 1];
  const lines = pipes.map((ends) => ends.map(placeAt));
  for (const [a, b] of lines) {
    a.ways.push(unit(minus(b.at, a.at)));
    b.ways.push(unit(minus(a.at, b.at)));
  }
  for (const q of places.filter(({ ways }) => ways.length > 1)) {
    const up = q.ways.some((w) => Math.abs(w[1]) > NEAR),
      flat = q.ways.find((w) => Math.abs(w[1]) < NEAR);
    // The arms are along x and z. Turned around x, those along z go up.
    q.b = add("PipelineJunction_Cross", q.at, up ? both(quarter(turnTo([1, 0, 0], flat)), [Math.SQRT1_2, 0, 0, Math.SQRT1_2]) : quarter(0));
  }
  for (const two of lines) {
    const arms = two.map((q, i) => {
        const way = unit(minus(two[1 - i].at, q.at));
        return q.b ? (connectors(q.b).find((c) => same(c.way, way)) ?? fail("A junction has no arm in this direction", q.at)) : { at: q.at };
      }),
      [a, b] = arms.map((q) => q.at),
      spline = splineOf(Math.abs(a[1] - b[1]) < NEAR || Math.hypot(a[0] - b[0], a[2] - b[2]) < NEAR ? { points: [a, b], ways: Array(2).fill(unit(minus(b, a))) } : eased(a, b)),
      pipe = add("Pipeline", a, quarter(0), { spline, path: spline.map((p) => p.at) });
    two.forEach((q, i) => q.b && join(pipe, `PipelineConnection${i}`, q.b, arms[i].name));
  }
  return buildings;
}
