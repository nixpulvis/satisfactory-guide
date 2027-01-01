// Places, directions and curves, for the scripts that make blueprints of the game.
import { Building } from "satisfactory-engine/factory";

export const NEAR = 0.05;
const EASE = 2; // A belt, a pipe or a tube that climbs starts and ends level, so that it joins the next one. The bend for that has this length.

export const size = (v) => Math.hypot(...v),
  minus = (a, b) => a.map((v, i) => v - b[i]),
  plus = (a, b) => a.map((v, i) => v + b[i]),
  times = (a, k) => a.map((v) => v * k),
  unit = (v) => times(v, 1 / size(v)),
  dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0),
  cross = ([ax, ay, az], [bx, by, bz]) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx],
  same = (a, b, near = NEAR) => size(minus(a, b)) < near,
  /** Turns around the vertical axis by quarters: one turn takes the front of a building from +z to +x. */
  quarter = (n) => [0, Math.sin((n * Math.PI) / 4), 0, Math.cos((n * Math.PI) / 4)],
  /**
   * The turn that takes +x to a direction. A beam goes along its x. Its z stays level, as in all 4,000 angled beams in a save of the owner: a beam that also turns around itself
   * looks wrong beside a pillar.
   */
  along = ([x, y, z]) => {
    const length = size([x, y, z]),
      half = [length + x, y, z],
      k = size([half[0], z, y]);
    // The shortest turn keeps the z level if the direction is level, or goes up or down along x.
    if (!y || (!z && x >= 0)) return k < 1e-6 ? [0, 1, 0, 0] : [0, -z / k, y / k, half[0] / k];
    const around = Math.atan2(-z, x) / 2,
      up = Math.asin(y / length) / 2;
    return [Math.sin(around) * Math.sin(up), Math.sin(around) * Math.cos(up), Math.cos(around) * Math.sin(up), Math.cos(around) * Math.cos(up)];
  },
  /** Two turns, first b and then a. */
  both = ([ax, ay, az, aw], [bx, by, bz, bw]) => [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
export const QUARTERS = [0, 1, 2, 3].map(quarter),
  /** A direction after a turn. */
  turned = ([x, y, z, w], p) => {
    const t = times(cross([x, y, z], p), 2);
    return plus(plus(p, times(t, w)), cross([x, y, z], t));
  },
  /** The place of a point of a building, in its blueprint. */
  placed = ({ position, rotation }, p) => plus(position, turned(rotation, p)),
  /** The quarter turn that points the direction a of a building to the direction b. */
  turnTo = (a, b) => QUARTERS.findIndex((r) => same(turned(r, a), b)),
  connectors = (b) => Building.from(b).ports;

/** Joins an end of a building to an end of another one. */
export function join(a, end, b, otherEnd) {
  const pipe = /^(Pipeline|Connection)/.test(end);
  (a.ends ??= []).push({ name: end, pipe, to: [b.id, otherEnd] });
  (b.ends ??= []).push({ name: otherEnd, pipe, to: [a.id, end] });
}

/** The points of a line that climbs from a to b, with level ends. */
export function eased(a, b) {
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
export function splineOf({ points, ways }) {
  const long = points.slice(1).map((p, i) => {
    const chord = size(minus(p, points[i])),
      angle = Math.acos(Math.min(1, dot(ways[i], ways[i + 1])));
    return angle < 1e-3 ? chord : ((2 * chord) / Math.sin(angle / 2)) * Math.tan(angle / 4);
  });
  return points.map((p, i) => ({ at: minus(p, points[0]), arrive: times(ways[i], long[i - 1] ?? long[0]), leave: times(ways[i], long[i] ?? long.at(-1)) }));
}

const RADIUS = 2; // The smallest radius of a belt.
/** A path with bends in place of its corners. */
function roundCorners(path) {
  const ways = path.slice(1).map((p, i) => unit(minus(p, path[i]))),
    isCorner = (i) => i > 0 && i < path.length - 1 && dot(ways[i - 1], ways[i]) < 0.5,
    N = 8;
  const rounded = path.flatMap((p, i) => {
    if (!isCorner(i)) return [p];
    // Two corners share the piece between them.
    const room = [i - 1, i + 1].map((k) => size(minus(path[k], p)) / (isCorner(k) ? 2 : 1)),
      r = Math.min(RADIUS, ...room),
      middle = plus(p, times(minus(ways[i], ways[i - 1]), r));
    return Array.from({ length: N + 1 }, (_, k) => (Math.PI / 2) * (k / N)).map((a) => plus(middle, plus(times(ways[i], -r * Math.cos(a)), times(ways[i - 1], r * Math.sin(a)))));
  });
  return rounded.filter((p, i) => !i || !same(p, rounded[i - 1], 1e-6));
}
/**
 * The points and the directions of a path. The data has a bend as many short straight pieces, and a file only needs a few points. cuts are places on the path that
 * stay points too.
 */
export function smooth(corners, cuts = []) {
  const path = roundCorners(corners);
  const pieces = path.slice(1).map((p, i) => minus(p, path[i])),
    long = pieces.map(size),
    way = pieces.map(unit),
    // Next to a piece that is much longer, the bend starts or ends in the direction of that one.
    isBend = (i) => long[i - 1] < 1.5 * long[i] && long[i] < 1.5 * long[i - 1] && dot(way[i - 1], way[i]) < 0.99999,
    ways = path.map((_, i) => (i && i < pieces.length ? (isBend(i) ? unit(plus(way[i - 1], way[i])) : long[i - 1] > long[i] ? way[i - 1] : way[i]) : undefined)),
    /** The pieces of a bend turn the same way, one after the other. A line that only moves over a little turns back at once, and its ends are straight. */
    startsInBend = (list) =>
      list.length > 1 && isBend(list[0] === way[0] ? 1 : pieces.length - 1) && (list.length < 3 || dot(cross(list[0], list[1]), cross(list[1], list[2])) >= 0),
    // The end of a bend: the direction there and the one at the point before it have the same angle to the piece between them.
    mirrored = (piece, next) => unit(minus(times(piece, 2 * dot(piece, next)), next));
  ways[0] = startsInBend(way) ? mirrored(way[0], ways[1]) : way[0];
  ways[path.length - 1] = startsInBend(way.toReversed()) ? mirrored(way.at(-1), ways.at(-2)) : way.at(-1);
  // Keep the ends, the start and the end of each bend, and a point for each 45 degrees.
  const keep = [0];
  for (let i = 1; i < path.length - 1; i++) {
    const last = keep.at(-1),
      turns = (k) => Math.acos(Math.min(1, dot(ways[last], ways[k])));
    if ((!isBend(i) && !(turns(i) < 1e-3 && same(way[i - 1], way[i], 1e-3))) || turns(i + 1) > Math.PI / 4 + 0.01) keep.push(i);
  }
  keep.push(path.length - 1);
  const all = keep.map((i) => ({ far: i, at: path[i], way: ways[i] }));
  for (const cut of cuts) {
    const { i, part } = placeOn(path, cut);
    if (all.some((q) => same(q.at, cut))) continue;
    all.push({ far: i + part, at: cut, way: unit(plus(times(ways[i], 1 - part), times(ways[i + 1], part))) });
  }
  all.sort((a, b) => a.far - b.far);
  return { points: all.map((q) => q.at), ways: all.map((q) => q.way) };
}

/** Where a point is on a path: the number of the piece, the part of that piece before it, and how far it is from the path. */
export const placeOn = (path, p) =>
  path
    .slice(1)
    .map((b, i) => {
      const way = minus(b, path[i]),
        part = Math.min(1, Math.max(0, dot(minus(p, path[i]), way) / dot(way, way)));
      return { i, part, off: size(minus(p, plus(path[i], times(way, part)))) };
    })
    .reduce((a, b) => (b.off < a.off ? b : a));

/** A straight line between two points, or one with level ends if it climbs. */
export const lineOf = (a, b) =>
  Math.abs(a[1] - b[1]) < NEAR || Math.hypot(a[0] - b[0], a[2] - b[2]) < NEAR ? { points: [a, b], ways: Array(2).fill(unit(minus(b, a))) } : eased(a, b);
