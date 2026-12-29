// The belts, lifts and pipes of a model, as buildings of the game that are joined to each other, to splitters and mergers, and to machines.
// In a model, a line ends at the side of a block. In the game it ends at a connector, thus its last meter can be longer or shorter here.
import { NEAR, QUARTERS, connectors, dot, join, lineOf, minus, plus, quarter, same, size, smooth, splineOf, times, turnTo, unit, both } from "./geometry.mjs";

const TOO_LONG = 1.05, // How far a line of a model can go into a machine.
  GAP = 3.05, // The largest gap between a line of a model and a machine. A lift joins a machine at this distance too.
  isBelt = (name) => /^(Input|Output)/.test(name);

/**
 * Join the lines. add makes a building, and fail stops with a message. Of the machines, turnable has those that can stand in more than one direction: rotations has the
 * possible ones, and the lines decide. inside says if a place is inside the piece or at its edge.
 */
export function joinLines({ add, fail, belts, lifts, pipes, machines, turnable, inside }) {
  const ports = [
      ...machines.flatMap((b) => connectors(b).map((c) => ({ ...c, b }))),
      // Each direction of such a machine has a connector at the same places, thus only the names are open.
      ...turnable.flatMap((m) => connectors({ ...m.b, rotation: m.rotations[0] }).map((c) => ({ ...c, name: undefined, m, used: undefined }))),
    ],
    beltPorts = ports.filter((c) => c.m || isBelt(c.name)),
    pipePorts = ports.filter((c) => !c.m && !isBelt(c.name)),
    /** The connector in front of a place, in this direction, that looks back at it. */
    portAt = (list, p, way) =>
      list
        .map((c) => ({ c, far: dot(minus(c.at, p), way) }))
        .filter(({ c, far }) => far > -TOO_LONG && far < GAP && dot(c.way, way) < -0.999 && size(minus(minus(c.at, p), times(way, far))) < NEAR)
        .sort((a, b) => Math.abs(a.far) - Math.abs(b.far))[0]?.c,
    /** A line takes a connector. i is 0 if the line starts there. */
    take = (c, i, line, end) => {
      if (c.used) fail("Two lines at one connector", c.at);
      c.used = { i, line, end };
    };

  // A splitter in a rack has no belts in the model, because the next one touches it. The items go toward +z. Any other one without a belt that brings items gets a short
  // one from the edge of the piece.
  const inFront = (c, p) => {
      const way = minus(p, c.at),
        far = dot(way, c.way);
      return far > -TOO_LONG && far < GAP && size(minus(way, times(c.way, far))) < NEAR;
    },
    /** The lines of a model at a connector: 0 for one that starts there, and 1 for one that ends there. */
    at = (c) => [...belts.map((q) => [q.curve.points[0], q.curve.points.at(-1)]), ...lifts.map((l) => l.ends)].flatMap((ends) => [0, 1].filter((i) => inFront(c, ends[i]))),
    straight = (a, b) => belts.push({ curve: { points: [a, b], ways: Array(2).fill(unit(minus(b, a))) } }),
    splitters = turnable
      .filter((m) => m.splitter)
      .map((m) => beltPorts.filter((c) => c.m === m))
      .map((sides) => ({ sides, lines: sides.flatMap(at) })),
    toward = ({ sides }, way) => sides.find((c) => same(c.way, way)),
    edge = (c) => plus(c.at, c.way),
    isEdge = (c) => inside(edge(c)) && !inside(plus(edge(c), times(c.way, 0.1)));
  for (const s of splitters) {
    if (s.lines.includes(1)) continue;
    const inRack = !s.lines.length,
      from = (inRack ? [[0, 0, -1]] : [[-1, 0, 0], [0, 0, -1]]).map((way) => toward(s, way)).find(isEdge); // prettier-ignore
    if (from) straight(edge(from), from.at);
    if (!inRack) continue;
    const to = toward(s, [0, 0, 1]),
      next = splitters.map((o) => toward(o, [0, 0, -1])).find((c) => same(c.at, plus(to.at, [0, 0, 2])));
    if (next || isEdge(to)) straight(to.at, next?.at ?? edge(to));
  }

  // A belt goes on to the middle of a lift that it touches, and the lift looks at the belt.
  const touching = (p, way) =>
    lifts
      .flatMap((l) => l.ends.map((e, i) => ({ l, i, far: dot(minus(e, p), way), e })))
      .find(({ far, e }) => far > -NEAR && far < 1 + NEAR && Math.hypot(e[0] - p[0] - way[0] * far, e[2] - p[2] - way[2] * far) < NEAR && Math.abs(e[1] - p[1]) < NEAR);
  for (const q of belts) {
    const { points, ways } = q.curve;
    q.lifts = [0, 1].map((i) => {
      const out = i ? ways.at(-1) : times(ways[0], -1),
        last = i ? points.length - 1 : 0,
        found = touching(points[last], out);
      if (!found) {
        const port = portAt(beltPorts, points[last], out);
        if (port) {
          points[last] = port.at;
          take(port, i, q, `ConveyorAny${i}`);
        }
        return;
      }
      if (found.i === i) fail("A belt and a lift go against each other", points);
      points[last] = found.e;
      (found.l.ways ??= [])[found.i] = times(out, -1);
      return found.l;
    });
  }
  // A lift without a belt at an end stands right in front of a connector there. At a splitter or a merger, its end can be at the connector itself. (save of the owner)
  for (const l of lifts)
    l.ends.forEach((e, i) => {
      if (l.ways?.[i]) return;
      const near = beltPorts
          .filter((c) => !c.used)
          .map((c) => ({ c, far: dot(minus(e, c.at), c.way) }))
          .filter(({ c, far }) => far > -NEAR && far < GAP && size(minus(minus(e, c.at), times(c.way, far))) < NEAR)
          .sort((a, b) => a.far - b.far),
        port = near[0]?.c;
      if (!port) fail("A lift joins nothing", l.ends);
      (l.ways ??= [])[i] = times(port.way, -1);
      take(port, i, l, `ConveyorAny${i}`);
    });

  // The direction of each splitter, merger and container: each line that starts there needs an output, and each one that ends there an input.
  for (const m of turnable) {
    const lines = beltPorts.filter((c) => c.m === m && c.used),
      fits = (rotation) => {
        const named = connectors({ ...m.b, rotation });
        return lines.every((c) => named.some((n) => same(n.at, c.at) && n.name.startsWith(c.used.i ? "Input" : "Output")));
      },
      // With only two lines, more than one direction is possible. In a straight one, the items go on to the other side.
      onward = (rotation) => connectors({ ...m.b, rotation }).filter((n) => /^(Input1|Output1)$/.test(n.name) && lines.some((c) => same(n.at, c.at))).length,
      possible = m.rotations.filter(fits).sort((a, b) => onward(b) - onward(a));
    if (!possible.length || !lines.length) fail("A splitter, a merger or a container does not fit its belts", m.b);
    m.b.rotation = possible[0];
    for (const c of lines) Object.assign(c, { b: m.b, name: connectors(m.b).find((n) => same(n.at, c.at)).name });
  }

  for (const l of lifts) {
    const start = turnTo([1, 0, 0], l.ways[0]),
      end = (turnTo([1, 0, 0], l.ways[1]) - start + 4) % 4;
    l.b = add("ConveyorLiftMk1", l.ends[0], quarter(start), { top: minus(l.ends[1], l.ends[0]), ...(end && { topTurn: quarter(end) }) });
  }
  for (const q of belts) {
    // The bends come last, because a longer end leaves more room for them.
    const { points } = q.curve,
      spline = splineOf(q.path ? smooth([points[0], ...q.path.slice(1, -1), points.at(-1)]) : q.curve);
    q.b = add("ConveyorBeltMk1", q.curve.points[0], quarter(0), { spline, path: spline.map((p) => p.at) });
    if (q.lifts[0]) join(q.lifts[0].b, "ConveyorAny1", q.b, "ConveyorAny0");
    if (q.lifts[1]) join(q.b, "ConveyorAny1", q.lifts[1].b, "ConveyorAny0");
  }
  for (const c of beltPorts.filter((q) => q.used)) join(c.used.line.b, c.used.end, c.b, c.name);

  // The pipes are straight pieces between places. A place with two or more is a junction, because that is the only exact corner.
  const places = [];
  const placeAt = (p) => places.find((q) => same(q.at, p)) ?? places[places.push({ at: p, ways: [] }) - 1];
  for (const q of pipes)
    [0, 1].forEach((i) => {
      const alone = pipes.every((o) => o === q || o.every((p) => !same(p, q[i]))),
        port = alone && portAt(pipePorts, q[i], unit(minus(q[i], q[1 - i])));
      if (port) q[i] = port.at;
    });
  // A pipe that another one joins on its way has a junction there.
  const cut = ([a, b]) => {
    const way = unit(minus(b, a)),
      far = (p) => dot(minus(p, a), way),
      on = pipes.flat().filter((p) => far(p) > NEAR && far(p) < size(minus(b, a)) - NEAR && size(minus(minus(p, a), times(way, far(p)))) < NEAR),
      all = [a, ...on.sort((p, q) => far(p) - far(q)), b].filter((p, i, l) => !i || !same(p, l[i - 1]));
    return all.slice(1).map((p, i) => [all[i], p]);
  };
  const pieces = pipes.flatMap(cut).map((ends) => ends.map(placeAt));
  for (const [a, b] of pieces) {
    a.ways.push(unit(minus(b.at, a.at)));
    b.ways.push(unit(minus(a.at, b.at)));
  }
  for (const q of places.filter(({ ways }) => ways.length > 1)) {
    const up = q.ways.some((w) => Math.abs(w[1]) > NEAR),
      flat = q.ways.find((w) => Math.abs(w[1]) < NEAR);
    // The arms are along x and z. Turned around x, those along z go up.
    q.b = add("PipelineJunction_Cross", q.at, up ? both(quarter(turnTo([1, 0, 0], flat)), [Math.SQRT1_2, 0, 0, Math.SQRT1_2]) : quarter(0));
  }
  for (const two of pieces) {
    const arms = two.map((q, i) => {
        const way = unit(minus(two[1 - i].at, q.at));
        if (q.b) return { ...(connectors(q.b).find((c) => same(c.way, way)) ?? fail("A junction has no arm in this direction", q.at)), b: q.b };
        return pipePorts.find((c) => same(c.at, q.at)) ?? { at: q.at };
      }),
      spline = splineOf(lineOf(...arms.map((q) => q.at))),
      pipe = add("Pipeline", arms[0].at, quarter(0), { spline, path: spline.map((p) => p.at) });
    arms.forEach((q, i) => q.b && join(pipe, `PipelineConnection${i}`, q.b, q.name));
  }
}

/** The directions of a splitter or a merger, and of a container that can only stand in two. */
export const EVERY_WAY = QUARTERS,
  TWO_WAYS = [QUARTERS[0], QUARTERS[2]];
