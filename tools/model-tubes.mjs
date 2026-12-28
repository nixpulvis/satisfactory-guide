// The hypertubes and the railways of a model, as buildings of the game that are joined.
import { NEAR, connectors, dot, eased, join, minus, placeOn, plus, quarter, same, size, smooth, splineOf, times, turned, unit } from "./geometry.mjs";

const SHORT = 1, // A tube that is shorter than this is not worth a building.
  AT_JUNCTION = 0.7; // How far the end of a tube in a model can be from the opening of the junction.

/** One hypertube of a model, as the parts between its supports. rings has the supports, and inside says if a place is inside the piece. */
export function tubesOf(points, { rings, junctions, inside }) {
  const path = [...points],
    on = rings
      .map((at) => ({ at, ...placeOn(points, at) }))
      .filter(({ off }) => off < 0.1)
      .sort((a, b) => a.i + a.part - b.i - b.part),
    openings = junctions.flatMap((b) => connectors(b).map((c) => ({ ...c, b })));
  // A model can show more of the tube than what is in the blueprint. That part goes from a support to the next piece, and it is by hand.
  let list = on.map((q) => q.at);
  if (!inside(path[0])) {
    if (!on.length) return [];
    path.splice(0, on[0].i + 1, on[0].at);
  }
  if (!inside(path.at(-1))) {
    if (!on.length) return [];
    path.splice(placeOn(path, on.at(-1).at).i + 1, Infinity, on.at(-1).at);
  }
  if (path.length < 2 || size(minus(path[0], path.at(-1))) < SHORT) return [];
  const joins = [0, path.length - 1].map((k) => {
    const hole = openings.find((c) => size(minus(c.at, path[k])) < AT_JUNCTION);
    if (hole) path[k] = hole.at;
    return hole;
  });
  list = list.filter((p) => [path[0], path.at(-1)].every((e) => size(minus(e, p)) > 2 * SHORT));
  const [a, b] = [path[0], path.at(-1)],
    level = path.every((q) => Math.abs(size(minus(q, a)) + size(minus(b, q)) - size(minus(b, a))) < 1e-3),
    curve = !level ? smooth(path, list) : Math.abs(a[1] - b[1]) < NEAR ? smooth([a, b], list) : eased(a, b),
    stops = [0, ...list.map((p) => curve.points.findIndex((q) => same(q, p))).sort((i, j) => i - j), curve.points.length - 1];
  // At a junction, the tube leaves straight out of the opening.
  if (joins[0]) curve.ways[0] = joins[0].way;
  if (joins[1]) curve.ways[curve.ways.length - 1] = times(joins[1].way, -1);
  return stops.slice(1).map((to, i) => ({
    spline: splineOf({ points: curve.points.slice(stops[i], to + 1), ways: curve.ways.slice(stops[i], to + 1) }),
    at: curve.points[stops[i]],
    joins: [i ? undefined : joins[0], to === curve.points.length - 1 ? joins[1] : undefined],
  }));
}

/** The two ends of a line with a curve: its place, and the direction out of the line. */
const endsOf = (b) =>
  [0, 1].map((i) => {
    const { at, arrive, leave } = b.spline.at(-i);
    return { b, i, at: plus(b.position, turned(b.rotation, at)), way: unit(turned(b.rotation, i ? arrive : times(leave, -1))) };
  });

/** Joins the ends of the tubes that meet, and the tubes at an entrance. */
export function joinTubes(tubes, entrances) {
  const ends = tubes.flatMap(endsOf);
  ends.forEach((e, k) => {
    for (const o of ends.slice(k + 1)) if (same(e.at, o.at) && dot(e.way, o.way) < -0.99) join(e.b, `PipeHyperConnection${e.i}`, o.b, `PipeHyperConnection${o.i}`);
    for (const b of entrances) if (same(connectors(b)[0].at, e.at)) join(e.b, `PipeHyperConnection${e.i}`, b, connectors(b)[0].name);
  });
}

/** Joins the tracks that meet, and gives each signal and each switch its tracks. A switch stands where a track goes on in more than one other track. */
export function joinTracks({ add, fail, tracks, signals }) {
  const ends = tracks.flatMap(endsOf),
    next = (e) => ends.filter((o) => o !== e && same(o.at, e.at) && dot(o.way, e.way) < -0.999);
  ends.forEach((e, k) => {
    for (const o of next(e)) if (ends.indexOf(o) > k) join(e.b, `TrackConnection${e.i}`, o.b, `TrackConnection${o.i}`);
    if (next(e).length < 2) return;
    const s = add("RailroadSwitchControl", e.at, quarter(-Math.atan2(e.way[2], e.way[0]) / (Math.PI / 2)));
    s.ends = [{ name: "ControlledConnection", pipe: false, to: [e.b.id, `TrackConnection${e.i}`] }];
  });
  for (const s of signals) {
    const way = turned(s.rotation, [1, 0, 0]),
      at = (sign) => ends.filter((e) => same(e.at, s.position) && dot(e.way, way) * sign > 0.999);
    if (!at(1).length || !at(-1).length) fail("A signal is not between two tracks", s.position);
    s.ends = [
      ...at(1).map((e) => ({ name: "GuardedConnection", pipe: false, to: [e.b.id, `TrackConnection${e.i}`] })),
      ...at(-1).map((e) => ({ name: "ObservedConnection", pipe: false, to: [e.b.id, `TrackConnection${e.i}`] })),
    ];
  }
}

/** Joins the platforms of a station that touch. Each one has a track of its own. */
export function joinPlatforms(platforms) {
  const ends = platforms.flatMap((b) => [0, 1].map((i) => ({ b, i, at: plus(b.position, turned(b.rotation, [i ? -8 : 8, 0, 0])) })));
  ends.forEach((e, k) => {
    for (const o of ends.slice(k + 1)) if (o.b !== e.b && same(e.at, o.at)) join(e.b, `PlatformConnection${e.i}`, o.b, `PlatformConnection${o.i}`);
  });
}
