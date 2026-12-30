// Two faces in the same plane that look the same way flicker in the game, because it draws both (z-fighting). This finds them where a person can see them, and moves a
// part by a few centimeters. It only knows the buildings that are boxes: floors, flat roofs, beams, pillars and walls. The thickness of a wall is a guess.
import { minus, plus, size, times, turned, dot } from "./geometry.mjs";

const SAME = 0.015, // Faces that are closer to each other than this flicker.
  STEP = 0.125, // The distance between the points of a face that are looked at.
  LEAST = 0.01, // Less than this many square meters does not count.
  MOVES = [0.03, 0.05, 0.07, 0.09];

const box = (x, y, z, low) => [[-x / 2, low, -z / 2], [x / 2, low + y, z / 2]]; // prettier-ignore
/** The two corners of the box of a building, from its origin. A beam goes along its x. */
function boxOf({ type, length }) {
  const high = +(type.match(/8x(\d)/)?.[1] ?? 1);
  if (/^Foundation(?!Passthrough)/.test(type)) return box(8, high, 8, -high / 2);
  if (type.startsWith("QuarterPipeMiddle_")) return box(4, high, 8, -high / 2);
  if (/^Roof_\w+_01$/.test(type)) return box(8, 0.5, 8, 0);
  if (type === "Beam_Painted") return [[0, -0.5, -0.5], [length, 0.5, 0.5]]; // prettier-ignore
  if (type === "Beam") return [[0, -0.5, -0.4], [length, 0.5, 0.4]]; // prettier-ignore
  if (type === "PillarMiddle") return box(4, 4, 4, -2);
  if (type.startsWith("Pillar_Small")) return box(2, 4, 2, -2);
  if (type.startsWith("Wall_")) return box(0.5, high, 8, 0);
}

/** A building as a solid: its corners, its axes and its six faces, each with a corner, two edges and the way that it looks. */
function solidOf(b) {
  const [low, high] = boxOf(b),
    axes = [0, 1, 2].map((k) => turned(b.rotation, [0, 1, 2].map((i) => +(i === k)))), // prettier-ignore
    long = minus(high, low),
    start = plus(b.position, turned(b.rotation, low)),
    middle = plus(b.position, turned(b.rotation, times(plus(low, high), 0.5))),
    faces = [0, 1, 2].flatMap((k) => {
      const [u, v] = [(k + 1) % 3, (k + 2) % 3].map((i) => times(axes[i], long[i]));
      return [-1, 1].map((side) => {
        const at = side > 0 ? plus(start, times(axes[k], long[k])) : start,
          way = times(axes[k], side);
        return { at, u, v, way, far: dot(at, way), axis: k, side };
      });
    });
  return { b, axes, half: times(long, 0.5), middle, reach: size(long) / 2, faces };
}
const inside = ({ axes, half, middle }, p) => {
  const d = [p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]];
  return half.every((h, k) => Math.abs(d[0] * axes[k][0] + d[1] * axes[k][1] + d[2] * axes[k][2]) < h);
};
const near = (a, b) => size(minus(a.middle, b.middle)) < a.reach + b.reach + 0.1;

/** Two beams of the same kind can overlap in the game without a flicker. The owner tried it. */
const alike = (a, b) => a.type === b.type && a.type.startsWith("Beam");

/** The faces that two solids share, with their square meters that no other solid hides. */
function shared(s, t, solids) {
  if (alike(s.b, t.b) || !near(s, t)) return [];
  const found = [],
    // What stands on a wall hides its top.
    walls = [s, t].some(({ b }) => b.type.startsWith("Wall_"));
  let round;
  for (const f of s.faces)
    for (const g of t.faces) {
      if (dot(f.way, g.way) < 0.9999 || Math.abs(f.far - g.far) > SAME || (walls && Math.abs(f.way[1]) > 0.99)) continue;
      round ??= solids.filter((o) => near(o, s) && near(o, t));
      const [small, large] = size(f.u) * size(f.v) < size(g.u) * size(g.v) ? [f, g] : [g, f],
        [n, m] = [small.u, small.v].map((e) => Math.ceil(size(e) / STEP)),
        within = (e, d) => dot(d, e) > 0 && dot(d, e) < dot(e, e);
      let count = 0;
      for (let x = 0; x < n; x++)
        for (let y = 0; y < m; y++) {
          const p = plus(small.at, plus(times(small.u, (x + 0.5) / n), times(small.v, (y + 0.5) / m))),
            d = minus(p, large.at);
          if (!within(large.u, d) || !within(large.v, d)) continue;
          const out = plus(p, times(f.way, 0.1));
          if (!round.some((o) => inside(o, out))) count++;
        }
      const area = (count * size(small.u) * size(small.v)) / (n * m);
      if (area > LEAST) found.push({ solids: [s, t], faces: [f, g], area });
    }
  return found;
}
const sharedOf = (solids) => solids.flatMap((s, i) => solids.slice(i + 1).flatMap((t) => shared(s, t, solids)));

/** Each pair of buildings with faces in one plane. */
export const sharedFaces = (buildings) => sharedOf(buildings.filter(boxOf).map(solidOf)).map(({ solids: [a, b], faces: [{ way }], area }) => ({ a: a.b, b: b.b, way, area }));

/** A stack of pillars moves as one, because a person sees if one of them is a few centimeters to the side. */
const stackOf = (s, solids) =>
  s.b.type.startsWith("Pillar") ? solids.filter(({ b }) => b.type === s.b.type && [0, 2].every((k) => Math.abs(b.position[k] - s.b.position[k]) < 0.001)) : [s];

/** What moves first: a beam, then a pillar, then a wall. A floor and a roof stay, because all else is on their grid. */
const RANK = [/^(Foundation|QuarterPipe|Roof)/, /^Wall/, /^Pillar/, /^Beam/],
  rank = ({ b }) => RANK.findIndex((r) => r.test(b.type));

/** The same buildings, with small moves so that no two faces share a plane. It is an error if that is not possible. */
export function apart(buildings) {
  const solids = buildings.filter(boxOf).map(solidOf),
    middle = times(
      solids.reduce((sum, s) => plus(sum, s.middle), [0, 0, 0]),
      1 / (solids.length || 1),
    ),
    moved = new Map(),
    all = (s, others) => others.reduce((sum, t) => sum + (t === s ? 0 : shared(s, t, others).reduce((a, q) => a + q.area, 0)), 0);
  let found = sharedOf(solids),
    fresh = true,
    turns = 0;
  while (found.length) {
    let done = false;
    for (const { solids: pair, faces, area } of found.sort((p, q) => q.area - p.area)) {
      const order = [0, 1].sort((i, j) => rank(pair[j]) - rank(pair[i]) || pair[i].reach - pair[j].reach).filter((i) => rank(pair[i]) > 0);
      // The first move that ends this pair and makes no new one is enough.
      let best;
      for (const i of order) {
        const s = pair[i],
          f = faces[i],
          // A beam that is sunk into a floor comes out of it. All else goes toward the middle of the piece.
          out = rank(pair[1 - i]) === 0 ? 1 : dot(f.way, minus(s.middle, middle)) > 0 ? -1 : 1,
          group = stackOf(s, solids),
          before = group.reduce((sum, m) => sum + all(m, solids), 0);
        for (const sign of [out, -out])
          for (const d of MOVES) {
            if (best?.after <= before - 0.7 * area) break;
            // The end of a beam moves, and the beam gets longer or shorter. All other faces move with their building.
            const end = s.b.length && f.axis === 0,
              b = end
                ? { ...s.b, length: +(s.b.length + sign * d).toFixed(4), position: f.side < 0 ? plus(s.b.position, times(f.way, sign * d)) : s.b.position }
                : { ...s.b, position: plus(s.b.position, times(f.way, sign * d)) },
              move = minus(b.position, s.b.position),
              next = new Map(group.map((m) => [m, solidOf(m === s ? b : { ...m.b, position: plus(m.b.position, move) })])),
              others = solids.map((o) => next.get(o) ?? o),
              after = [...next.values()].reduce((sum, t) => sum + all(t, others), 0);
            if (after < before - LEAST / 2 && (!best || after < best.after - LEAST / 2)) best = { next, after };
          }
        if (best?.after <= before - 0.7 * area) break;
      }
      if (!best) continue;
      const old = [...best.next.keys()],
        now = [...best.next.values()];
      old.forEach((s, i) => (solids[solids.indexOf(s)] = now[i]));
      // Only the pairs of what moved are looked at again. The part can also hide more or less of the others now, thus all pairs are looked at in the end.
      found = [...found.filter((q) => !q.solids.some((s) => old.includes(s))), ...now.flatMap((t) => solids.flatMap((o) => (now.includes(o) ? [] : shared(t, o, solids))))];
      fresh = !found.length;
      if (fresh) found = sharedOf(solids);
      for (const { b } of now) moved.set(b.id, b);
      done = true;
      break;
    }
    if (!done && !fresh) {
      found = sharedOf(solids);
      fresh = true;
    } else if (!done || ++turns > 200) throw new Error(`Two faces share a plane: ${found[0].solids.map(({ b }) => b.id).join(" and ")}`);
  }
  return buildings.map((b) => moved.get(b.id) ?? b);
}

const local = (b, p) => turned([-b.rotation[0], -b.rotation[1], -b.rotation[2], b.rotation[3]], minus(p, b.position)),
  CONNECTOR = 0.55; // Half of a Beam Connector.
/** A big pillar support gets narrower toward its top, from 8 m to 4 m. All its sides are taken as straight. */
const inSupport = (b, p) => {
  const [x, y, z] = local(b, p);
  return Math.abs(y) < 2 && Math.max(Math.abs(x), Math.abs(z)) < 3 - y / 2;
};

/**
 * The ends of angled beams that a person can see: b is the beam, and at is the place. Such an end is cut straight, thus all its corners must be in the pillar, the beam or the
 * floor that it meets. apart moves parts by a few centimeters, thus the corners are a little closer to the middle here.
 */
export function openEnds(buildings) {
  const solids = buildings.filter(boxOf).map(solidOf),
    supports = buildings.filter((b) => b.type === "PillarBase"),
    connectors = buildings.filter((b) => b.type.startsWith("Beam_Connector"));
  return solids
    .filter(({ b, axes }) => b.type.startsWith("Beam") && axes[0].filter((v) => Math.abs(v) > 0.01).length > 1)
    .flatMap((s) => {
      const { b } = s,
        others = solids.filter((o) => o !== s && near(o, s)),
        [low, high] = boxOf(b),
        hidden = (p) => others.some((o) => inside(o, p)) || supports.some((q) => inSupport(q, p)) || connectors.some((q) => local(q, p).every((v) => Math.abs(v) < CONNECTOR)),
        point = (...p) => plus(b.position, turned(b.rotation, p));
      return [0.02, b.length - 0.02]
        .filter((x) => ![low[1], high[1]].every((y) => [low[2], high[2]].every((z) => hidden(point(x, 0.9 * y, 0.9 * z)))))
        .map((x) => ({ b, at: point(x, 0, 0) }));
    });
}
/** The ends of beams that a person can see, also of level and upright ones. Points across the end are looked at, a little outside of it. The ground hides the end of a post. */
export function shownEnds(buildings) {
  const solids = buildings.filter(boxOf).map(solidOf),
    supports = buildings.filter((b) => b.type === "PillarBase"),
    connectors = buildings.filter((b) => b.type.startsWith("Beam_Connector")),
    ACROSS = [-0.9, -0.45, 0, 0.45, 0.9],
    OUT = 0.02;
  return solids
    .filter(({ b }) => /^Beam(_Painted)?$/.test(b.type))
    .flatMap((s) => {
      const { b } = s,
        others = solids.filter((o) => o !== s && near(o, s)),
        [, [, high, wide]] = boxOf(b),
        hidden = (p) => others.some((o) => inside(o, p)) || supports.some((q) => inSupport(q, p)) || connectors.some((q) => local(q, p).every((v) => Math.abs(v) < CONNECTOR)),
        point = (...p) => plus(b.position, turned(b.rotation, p));
      return [-OUT, b.length + OUT]
        .filter((x) => point(x, 0, 0)[1] > 0 && ACROSS.some((y) => ACROSS.some((z) => !hidden(point(x, y * high, z * wide)))))
        .map((x) => ({ b, at: point(x, 0, 0) }));
    });
}
/** The angled beams that also turn around themselves. Their sides are not in line with those of a pillar. */
export const twisted = (buildings) => buildings.filter((b) => b.type.startsWith("Beam") && b.length && Math.abs(turned(b.rotation, [0, 0, 1])[1]) > 0.01);
