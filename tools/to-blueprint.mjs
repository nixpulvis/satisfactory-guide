// Makes a blueprint of the game from a layout in src/guide/data/1-blueprints.js. The layout says where the machines are and how the belts and
// the pipes run. Here each building gets the direction, the connectors and the height that it has in the game, from the measured places in
// the library. What does not fit is an error.
import { connectorsOf, iconOf, placed, roundedSpline } from "satisfactory-blueprint-viewer/blueprint";
import { BELTS, PIPES, RECIPES, isFluid as isFluidItem, markFor } from "satisfactory-blueprint-viewer/plan";
import { BLUEPRINTS, HIGH, MACHINE, SIZES, deepOf, wide } from "../src/guide/data/1-blueprints.js";
import { isFluid, recipeClass } from "../src/guide/data/2-recipes.js";
import { ITEMS, clock, sized, slots } from "../src/guide/data/3-items.js";
import { ALTS } from "../src/guide/data/35-alternates.js";
import { UP } from "../src/guide/data/6-upgrades.js";
import { hasUpper, lanesOf, middleOf, partsOf } from "../src/guide/data/4-lanes.js";
import { blueprintName, saveAs } from "../src/guide/data/93-folders.js";

const TILE = 8, // The width of a foundation.
  FLOOR = 1, // The height of a foundation.
  BELT = 1, // The height of a belt above its floor, at a machine too.
  PIPE = 1.75, // The height of a pipe at a machine. All pipes on the floor have it, so that none has a slope.
  ARM = 1, // From the middle of a junction to its connectors.
  REACH = 3, // A lift joins a machine, a splitter or a merger that is up to 3 m in front of it. With more room, there is a belt between them.
  BEND = 2, // The smallest radius of a belt.
  POLE_WIRES = 4,
  NEAR = 0.05;

const minus = (a, b) => a.map((v, i) => v - b[i]),
  plus = (a, b) => a.map((v, i) => v + b[i]),
  times = (a, k) => a.map((v) => v * k),
  size = (v) => Math.hypot(...v),
  unit = (v) => times(v, 1 / size(v)),
  dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0),
  same = (a, b) => size(minus(a, b)) < NEAR,
  quarter = (n) => [0, Math.sin((n * Math.PI) / 4), 0, Math.cos((n * Math.PI) / 4)],
  QUARTERS = [0, 1, 2, 3].map(quarter),
  turned = (rotation, p) => placed({ position: [0, 0, 0], rotation }, p),
  /** The quarter turn that points the direction a of a building to the direction b. */
  turnTo = (a, b) => QUARTERS.find((r) => same(turned(r, a), b));

const isFloor = ({ type }) => type.startsWith("Foundation_");

/** The connectors of a building in the blueprint. */
export const connectors = (b) => connectorsOf(b.type).map((c) => ({ ...c, at: placed(b, c.at), way: turned(b.rotation, c.way) }));

/** Each item of the guide that a factory blueprint makes, with one for each size. */
const FACTORY_ITEMS = [...ITEMS, ...ALTS, ...UP].flatMap((it) => (SIZES[it.c] ? Array.from({ length: slots(it) }, (_, i) => sized(it, i + 1)) : [it]));
export const factoryItems = () => FACTORY_ITEMS;

/**
 * The factory blueprints, which are files. Each one is for all items of its layout, so it has all belts and pipes, and a player sets the
 * recipes. Only a machine that does the same for all items has its recipe.
 */
const LAYOUTS = [...Map.groupBy(FACTORY_ITEMS, (it) => it.c)].map(([c, items]) => {
  const [first] = items,
    fixed = Object.entries(first.s).filter(([slot, made]) => items.every((it) => it.s[slot].join() === made.join()));
  return { c, general: true, s: Object.fromEntries(fixed) };
});
export const factoryLayouts = () => LAYOUTS;

/**
 * The blueprint of an item of the guide (an entry of ITEMS or ALTS, or one that sized made smaller), or of a layout (an entry of factoryLayouts).
 * A layout does not know its flows, so it has the slowest belts and pipes. A player upgrades those that need it.
 * Each machine also has its slot in the layout, and flows: how much goes through each of its connectors. For a pipe that is only 1.
 */
export function toBlueprint(it) {
  const layout = BLUEPRINTS[it.c],
    depth = deepOf(it.c),
    side = layout.size ?? 32,
    width = wide(it.c),
    // The middle of the designer is at 0, and so is the floor that a player already has.
    move = times(middleOf(it), -1),
    slow = (list) => list.map((part) => [part, 1]),
    parts = it.general ? { b: slow(layout.b), l: slow(layout.l), m: layout.m } : partsOf(it),
    { name, text, code } = { ...saveAs(it), ...(!it.general && { name: blueprintName(it) }) },
    buildings = [],
    fail = (what, ...at) => {
      throw new Error(`${name}: ${what}${at.length ? " at " + at.map((p) => `(${p.join(", ")})`).join(" and ") : ""}`);
    };
  const add = (type, position, more = {}) => {
    const b = { id: `${type} ${buildings.length}`, type, position, rotation: quarter(0), scale: [1, 1, 1], ...more };
    buildings.push(b);
    return b;
  };
  const link = (b, end, other, otherEnd) => {
    const pipe = /^(Pipe|Connection)/.test(end);
    (b.ends ??= []).push({ name: end, pipe, to: [other.id, otherEnd] });
    (other.ends ??= []).push({ name: otherEnd, pipe, to: [b.id, end] });
  };

  const floor = (from, to, y) => {
    for (let x = 0; x < width; x += TILE) for (let z = Math.floor(from / TILE) * TILE; z < to; z += TILE) add("Foundation_8x1_01", [x + TILE / 2, y - FLOOR / 2, z + TILE / 2]);
  };
  // The floor below the machines is not in the blueprint (the owner), only the one for the machines above others.
  if (hasUpper(parts)) floor(...layout.deck, HIGH[1]);
  /** The upper floor at a place, if a lift between these two heights goes through it. A lift can stand where two foundations meet. */
  const floorIn = (x, z, [p, q]) =>
    buildings.find((b) => {
      const [bx, y, bz] = b.position;
      return isFloor(b) && Math.max(Math.abs(bx - x), Math.abs(bz - z)) < TILE / 2 + NEAR && Math.min(p, q) < y && Math.max(p, q) > y;
    });

  // What a belt or a pipe can join. uses are the ends of the belts, the lifts and the pipes at it.
  const boxes = parts.m
    .filter((m) => m.k !== "p")
    .map((m) => {
      const joint = m.k === "s" || m.k === "m",
        b = joint
          ? add(m.k === "s" ? "ConveyorAttachmentSplitter" : "ConveyorAttachmentMerger", [m.x, HIGH[m.d] + BELT, m.z])
          : add(MACHINE[m.k], [m.x, HIGH[m.d], m.z], {
              ...(it.s[m.id] && { recipeClass: recipeClass(it.s[m.id][0]), recipe: it.s[m.id][0], clock: clock(it.s[m.id]) }),
              slot: m.id,
              flows: {},
            });
      return { b, joint, d: m.d, x: m.x, z: m.z, w: m.w / 2, l: m.l / 2, uses: [] };
    });
  const poles = parts.m.filter((m) => m.k === "p").map((m) => add("PowerPoleMk1", [m.x, HIGH[m.d], m.z]));

  // The ends of the belts and the lifts. Each path goes with the flow, so its last end goes into something.
  const ends = [],
    end = (e) => (ends.push(e), e),
    belts = parts.b
      .filter(([q]) => q.at(-1) !== "pipe")
      .map(([[d, ...p], flow]) => ({ d, p: p.map(([x, z]) => [x, HIGH[d] + BELT, z]), flow, ends: [p[0], p.at(-1)].map(([x, z], i) => end({ x, z, d, r: 0, last: !!i })) })),
    lifts = parts.l
      .filter(([q]) => q[4] !== "pipe")
      .map(([[x, z, from = 0, to = 1], flow]) => ({ x, z, flow, ends: [from, to].map((d, i) => end({ x, z, d, r: 1, last: !!i, lift: true })) })),
    gap = (e, s) => Math.max(Math.abs(e.x - s.x) - s.w - e.r, Math.abs(e.z - s.z) - s.l - e.r),
    // A splitter or a merger can stand partly in the box of a machine, and an end there joins it and not the machine.
    boxAt = (e, is = () => true) => boxes.filter((s) => s.d === e.d && is(s) && gap(e, s) < NEAR).sort((a, b) => gap(e, a) - gap(e, b) || b.joint - a.joint)[0];
  for (const e of ends) {
    // At the side of the blueprint, a belt goes on to the next copy.
    if (e.mate || e.box || (!e.lift && (e.x === 0 || e.x === width))) continue;
    e.mate = ends.find((o) => o !== e && !o.mate && !o.box && o.d === e.d && o.last !== e.last && Math.max(Math.abs(o.x - e.x), Math.abs(o.z - e.z)) < e.r + o.r + NEAR);
    if (e.mate) e.mate.mate = e;
    else {
      e.box = boxAt(e);
      e.box?.uses.push({ x: e.x, z: e.z, out: !e.last, e });
      if (!e.box) fail("a belt or a lift ends at nothing", [e.x, e.z]);
    }
  }

  // The pipes are straight pieces between nodes. A node with two or more pieces is a junction, because that is the only exact corner of 90°.
  const pieces = [
      ...parts.b.filter(([q]) => q.at(-1) === "pipe").flatMap(([[d, ...q]]) => q.slice(1, -1).map((to, i) => [q[i], to].map(([x, z]) => [x, HIGH[d] + PIPE, z]))),
      ...parts.l.filter(([q]) => q[4] === "pipe").map(([[x, z, from, to]]) => [from, to].map((d) => [x, HIGH[d] + PIPE, z])),
    ],
    corners = pieces.flat(),
    between = (p, [a, b]) => !same(p, a) && !same(p, b) && Math.abs(size(minus(p, a)) + size(minus(b, p)) - size(minus(b, a))) < NEAR,
    cut = pieces.flatMap(([a, b]) => {
      const stops = [a, ...corners.filter((p) => between(p, [a, b])), b].sort((p, q) => size(minus(p, a)) - size(minus(q, a))).filter((p, i, all) => !i || !same(p, all[i - 1]));
      return stops.slice(1).map((p, i) => [stops[i], p]);
    }),
    nodes = [];
  const nodeAt = (p) => nodes.find((n) => same(n.at, p)) ?? (nodes.push({ at: p, pieces: [] }), nodes.at(-1));
  const pipes = cut.map(([a, b]) => {
    const piece = { nodes: [nodeAt(a), nodeAt(b)] };
    for (const n of piece.nodes) n.pieces.push(piece);
    return piece;
  });
  for (const n of nodes) {
    if (n.pieces.length > 1) continue;
    const [x, y, z] = n.at,
      // The pieces of the layout go with the flow.
      e = { x, z, d: 0, r: 0 };
    if (x === 0 || x === width) continue;
    n.box = y === HIGH[0] + PIPE && boxAt(e, (s) => !s.joint);
    if (!n.box) fail("a pipe ends at nothing", n.at);
    n.box.uses.push({ x, z, pipe: true, out: n.pieces[0].nodes[0] === n, e: n });
  }

  // Turn each building so that all of its ends are at a connector.
  for (const s of boxes) {
    const at = s.b.position,
      // The line of an end: an end is on the line that goes straight out of its connector.
      fits = (u, c) => {
        const way = minus([u.x, c.at[1], u.z], c.at),
          far = dot(way, c.way);
        return (
          !!u.pipe === c.pipe &&
          u.out === /Output/.test(c.name) &&
          far > -REACH - s.l &&
          size(minus(way, times(c.way, far))) < NEAR &&
          dot(minus([u.x, 0, u.z], [at[0], 0, at[2]]), c.way) > 0
        );
      };
    s.b.rotation = QUARTERS.find((rotation) => {
      const all = connectors({ ...s.b, rotation }),
        taken = s.uses.map((u) => {
          const c = all.find((q) => fits(u, q) && !q.taken);
          if (c) c.taken = true;
          return c;
        });
      if (taken.includes(undefined)) return false;
      s.uses.forEach((u, i) => (u.e.joint = taken[i]));
      return true;
    });
    if (!s.b.rotation) fail(`no direction of the ${s.b.type} fits its belts and pipes`, [s.x, s.z]);
  }

  // The belts end at the real connectors, or in the middle of a lift.
  const beltType = (flow) => (flow > BELTS.at(-1) ? fail("too much for a belt") : "ConveyorBeltMk" + markFor(flow));
  const belt = (points, flow) => {
    points = points.filter((p, i) => !i || !same(p, points[i - 1]));
    points.slice(1).forEach((p, i) => {
      const [x, y, z] = minus(p, points[i]);
      if (Math.abs(y) > NEAR || (Math.abs(x) > NEAR && Math.abs(z) > NEAR)) fail("a belt is not straight", points[i], p);
      // A corner needs its radius on both sides.
      const needs = (i > 0 ? BEND : 0) + (i < points.length - 2 ? BEND : 0);
      if (Math.hypot(x, z) < needs - NEAR) fail("no room for the bend of a belt", points[i], p);
    });
    const spline = roundedSpline(
      points.map((p) => minus(p, points[0])),
      BEND,
    );
    return add(beltType(flow), points[0], { spline, path: spline.map((p) => p.at), ends: [] });
  };
  const placeOf = (e) => (e.joint ? e.joint.at : e.mate?.lift ? [e.x === e.mate.x ? e.x : e.mate.x, HIGH[e.d] + BELT, e.z === e.mate.z ? e.z : e.mate.z] : undefined);
  for (const q of belts) {
    const p = [...q.p];
    q.ends.forEach((e, i) => {
      const at = placeOf(e);
      if (at) p[i ? p.length - 1 : 0] = at;
    });
    q.b = belt(p, q.flow);
    q.ends.forEach((e, i) => ((e.b = q.b), (e.name = "ConveyorAny" + i), (e.next = i ? p.at(-2) : p[1])));
  }
  for (const q of lifts) {
    const y = q.ends.map((e) => HIGH[e.d] + BELT),
      // The direction in which each end is open.
      ways = q.ends.map((e, i) => {
        const to = e.joint?.at ?? e.mate?.next;
        if (!to) fail("a lift joins nothing", [q.x, q.z]);
        const way = minus(to, [q.x, y[i], q.z]);
        if (Math.min(Math.abs(way[0]), Math.abs(way[2])) > NEAR) fail("a lift is not in line with what it joins", [q.x, q.z], to);
        // A lift can hang right on a splitter, with no room between them.
        return size(way) < NEAR ? times(e.joint.way, -1) : unit(way);
      }),
      rotation = turnTo([1, 0, 0], ways[0]),
      top = QUARTERS.findIndex((r) => same(turned(rotation, turned(r, [1, 0, 0])), ways[1]));
    const type = beltType(q.flow).replace("Belt", "Lift"),
      lift = (from, to, more) => add(type, [q.x, from, q.z], { rotation, top: [0, to - from, 0], ends: [], ...more }),
      turn = top && { topTurn: quarter(top) },
      through = floorIn(q.x, q.z, y);
    if (through) {
      // In the game, a lift stops at a floor hole, in the middle of the floor, and a second lift goes on from there.
      const middle = through.position[1],
        hole = add("FoundationPassthrough_Lift", [q.x, middle, q.z], { length: FLOOR });
      q.b = [lift(y[0], middle, { holes: [undefined, hole.id] }), lift(middle, y[1], { holes: [hole.id], ...turn })];
      link(q.b[0], "ConveyorAny1", q.b[1], "ConveyorAny0");
    } else q.b = [lift(...y, turn)];
    q.ends.forEach((e, i) => ((e.b = q.b.at(-i)), (e.name = "ConveyorAny" + i)));
  }
  for (const { flow, ends: two } of [...belts, ...lifts]) for (const e of two) if (e.joint && e.box.b.flows) e.box.b.flows[e.joint.name] = flow;
  for (const n of nodes) if (n.joint) n.box.b.flows[n.joint.name] = 1;
  for (const e of ends) {
    if (e.mate && !e.last) link(e.b, e.name, e.mate.b, e.mate.name);
    if (!e.joint) continue;
    const at = [e.x, HIGH[e.d] + BELT, e.z],
      far = size(minus(at, e.joint.at));
    if (!e.lift || far < REACH + NEAR) {
      link(e.b, e.name, e.box.b, e.joint.name);
      continue;
    }
    const lift = lifts.find((q) => q.ends.includes(e)),
      between = belt(e.last ? [at, e.joint.at] : [e.joint.at, at], lift.flow);
    link(between, e.last ? "ConveyorAny0" : "ConveyorAny1", e.b, e.name);
    link(between, e.last ? "ConveyorAny1" : "ConveyorAny0", e.box.b, e.joint.name);
  }

  // A junction has four arms in one plane.
  for (const n of nodes) {
    if (n.pieces.length < 2) continue;
    const ways = n.pieces.map((q) => unit(minus(q.nodes.find((o) => o !== n).at, n.at))),
      up = ways.find((w) => Math.abs(w[1]) > NEAR),
      flat = ways.find((w) => Math.abs(w[1]) < NEAR),
      // Its arms are along x and z. Turned around x, those along z go up.
      rotation = up ? product(turnTo([1, 0, 0], flat), [Math.SQRT1_2, 0, 0, Math.SQRT1_2]) : quarter(0);
    n.b = add("PipelineJunction_Cross", n.at, { rotation, ends: [] });
    n.arms = n.pieces.map((q, i) => connectors(n.b).find((c) => same(c.way, ways[i])) ?? fail("a pipe junction has no arm in this direction", n.at));
  }
  const most = Math.max(0, ...(it.general ? [] : lanesOf(it)).flatMap((q) => (isFluid(q.item) ? [q.v] : []))),
    pipeType = most > PIPES[0] ? "PipelineMK2" : "Pipeline";
  for (const { nodes: two } of pipes) {
    const piece = pipes.find((q) => q.nodes === two),
      joints = two.map((n) => (n.b ? { b: n.b, ...n.arms[n.pieces.indexOf(piece)] } : n.joint ? { b: n.box.b, ...n.joint } : { at: n.at })),
      way = minus(joints[1].at, joints[0].at);
    // A junction with its arm at the side of the blueprint needs no pipe there.
    if (size(way) < NEAR && joints.some((j) => !j.b)) continue;
    if (dot(way, minus(two[1].at, two[0].at)) <= 0 || size(way) < ARM - NEAR) fail("no room for a pipe", two[0].at, two[1].at);
    const b = add(pipeType, joints[0].at, { path: [[0, 0, 0], way], ends: [] });
    joints.forEach((j, i) => j.b && link(b, "PipelineConnection" + i, j.b, j.name));
  }

  wires(poles, boxes.filter((s) => !s.joint).map((s) => s.b), fail).forEach((wire) => add("PowerLine", [0, 0, 0], { wire })); // prettier-ignore

  for (const b of buildings) b.position = plus(b.position, move);
  return {
    name,
    description: text.join("\n"),
    color: code,
    icon: iconOf("Build_" + MACHINE[layout.m.filter((m) => m.id).at(-1).k]),
    designer: [side / TILE, side / TILE, side / TILE],
    cost: [],
    buildings,
    gameBuild: 0,
  };
}

/** The product of two turns: first b, then a. */
function product([ax, ay, az, aw], [bx, by, bz, bw]) {
  return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
}

/** The power lines: the poles in a line, and each machine at the nearest pole that has room. */
function wires(poles, machines, fail) {
  const far = (a, b) => size(minus(a.position, b.position)),
    list = [],
    room = new Map(poles.map((p) => [p, POLE_WIRES])),
    wire = (a, b) => {
      list.push([a.id, b.id]);
      for (const p of [a, b]) if (room.has(p)) room.set(p, room.get(p) - 1);
    };
  const line = poles.slice(0, 1),
    rest = poles.slice(1);
  while (rest.length) {
    rest.sort((a, b) => far(a, line.at(-1)) - far(b, line.at(-1)));
    const next = rest.shift();
    wire(line.at(-1), next);
    line.push(next);
  }
  const pairs = machines.flatMap((m) => poles.map((p) => ({ m, p, far: far(m, p) }))).sort((a, b) => a.far - b.far),
    done = new Set();
  for (const { m, p } of pairs) {
    if (done.has(m) || !room.get(p)) continue;
    wire(p, m);
    done.add(m);
  }
  if (done.size < machines.length) fail("not enough power poles");
  return list;
}

/**
 * What is wrong with the connections of a blueprint. Both ends of each one must be at the same place and face each other. corner is for a piece
 * that a belt or a pipe can leave at each of its four sides, and not only at the two along x.
 */
export function problemsOf({ buildings, designer }, { corner = false, grid = TILE } = {}) {
  const byId = new Map(buildings.map((b) => [b.id, b])),
    found = [],
    side = designer[0] * (TILE / 2),
    at = (b, name) => {
      const i = +name.at(-1);
      if (b.path) {
        const q = b.path,
          [p, before] = i ? [q.at(-1), q.at(-2)] : [q[0], q[1]];
        // A bend that starts at the end has its direction in the curve.
        const s = b.spline && (i ? b.spline.at(-1).arrive : times(b.spline[0].leave, -1));
        return { at: placed(b, p), way: unit(turned(b.rotation, s ?? minus(p, before))) };
      }
      if (b.top) return { at: placed(b, i ? b.top : [0, 0, 0]), way: turned(b.rotation, turned((i && b.topTurn) || quarter(0), [1, 0, 0])), lift: true };
      // The connectors of the railways. A platform has one at each end of its track, and a signal and a switch stand right at the end of a track.
      if (name.startsWith("Platform")) return { at: placed(b, [i ? -TILE : TILE, 0, 0]) };
      if (/^(Guarded|Observed|Controlled)Connection$/.test(name)) return { at: b.position };
      return connectors(b).find((c) => c.name === name);
    };
  const holeAt = (b, name) => b.holes?.[+name.at(-1)],
    floors = buildings.filter(isFloor);
  // A lift stops at each floor, and only a floor hole takes the items through it.
  for (const b of buildings.filter((q) => q.top)) {
    const [low, high] = [b.position[1], b.position[1] + b.top[1]].sort((p, q) => p - q);
    if (floors.some(({ position: [x, y, z] }) => Math.max(Math.abs(x - b.position[0]), Math.abs(z - b.position[2])) < TILE / 2 + NEAR && low < y - NEAR && high > y + NEAR))
      found.push(`${b.id} goes through a floor without a floor hole`);
  }
  for (const b of buildings) {
    const names = (b.ends ?? []).map((e) => e.name);
    if (new Set(names).size < names.length) found.push(`${b.id} has two things at one end`);
    for (const { name, to } of b.ends ?? []) {
      const one = at(b, name),
        two = at(byId.get(to[0]), to[1]);
      if (!one?.way || !two?.way) {
        if (!one || !two || !same(one.at, two.at)) found.push(`${b.id} ${name} is not at ${to.join(" ")}`);
        continue;
      }
      const way = minus(two.at, one.at),
        hole = holeAt(b, name),
        far = dot(way, one.way),
        reach = one.lift !== two.lift && !(b.path || byId.get(to[0]).path) ? REACH : 0;
      if (hole) {
        // The two lifts at a floor hole meet in its middle, and each can turn as it likes.
        if (hole !== holeAt(byId.get(to[0]), to[1]) || size(way) > NEAR || size(minus(one.at, byId.get(hole).position)) > NEAR)
          found.push(`${b.id} ${name} does not meet ${to.join(" ")} in a floor hole`);
        continue;
      }
      if (size(minus(way, times(one.way, far))) > NEAR || far < -NEAR || far > reach + NEAR)
        found.push(`${b.id} ${name} is not at ${to.join(" ")}: ${way.map((v) => +v.toFixed(2))}`);
      if (dot(one.way, two.way) > -0.999) found.push(`${b.id} ${name} does not face ${to.join(" ")}`);
    }
    // A belt or a pipe is only open at the side of the blueprint. A hypertube ends at its supports, and a railway can end at an angle.
    if ((b.path || b.top) && !/^(PipeHyper|RailroadTrack)/.test(b.type))
      for (const name of (b.path && /Pipe/.test(b.type) ? ["PipelineConnection0", "PipelineConnection1"] : ["ConveyorAny0", "ConveyorAny1"]).filter((n) => !names.includes(n))) {
        const { at: place, way } = at(b, name),
          atSide = (v) => Math.abs((v + side) % grid) < NEAR && Math.abs(v) < side + NEAR;
        if (!atSide(place[corner && Math.abs(way[2]) > 0.9 ? 2 : 0])) found.push(`${b.id} ${name} is open`);
      }
  }
  for (const { id, position } of buildings) if (Math.max(Math.abs(position[0]), Math.abs(position[2])) > side) found.push(`${id} is outside the designer`);
  // Each machine has a belt or a pipe for each item of its recipe.
  for (const b of buildings.filter((q) => q.recipeClass)) {
    const r = RECIPES[b.recipeClass],
      count = (list, pipe) => list.filter(([item]) => isFluidItem(item) === pipe).length;
    for (const [way, list] of [
      ["In", r.in],
      ["Out", r.out],
    ])
      for (const pipe of [false, true]) {
        const has = b.ends.filter((e) => e.pipe === pipe && e.name.includes(way + "put")).length;
        if (has !== count(list, pipe)) found.push(`${b.id} has ${has} ${pipe ? "pipes" : "belts"} ${way} for ${count(list, pipe)} items`);
      }
  }
  return found;
}
