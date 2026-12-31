// Makes the blueprint of one item from the file of its layout, for example an Iron Plate Constructor x4 from the Constructor x4. The guide
// draws its models from these. What is in the file stays: the places, the paint, and all that a player added. Only this changes: the
// recipes and the clock speeds, the marks of the belts and the pipes, and the belts and pipes that the recipe does not use.
import { Factory } from "satisfactory-engine/factory";
import { markFor } from "satisfactory-engine/plan";
import { MACHINE } from "../src/guide/data/1-blueprints.js";
import { toBlueprint } from "./to-blueprint.mjs";

const isBelt = ({ type }) => /^Conveyor(Belt|Lift)Mk/.test(type),
  isJoint = ({ type }) => type.startsWith("ConveyorAttachment"),
  isPipe = ({ type }) => type.startsWith("Pipeline"),
  isMachine = ({ type }) => Object.values(MACHINE).includes(type),
  isFloor = ({ type }) => /^Foundation(?!Passthrough)/.test(type),
  isHole = ({ type }) => type === "FoundationPassthrough_Lift",
  UPPER = 6, // Higher than this is the upper floor.
  far = (a, b) => Math.hypot(...a.position.map((v, i) => v - b.position[i])),
  mark = (b) => +b.type.at(-1);

/** The machines of a file, each with the machine of the layout that it is. */
export function machinesOf(blueprint, layout) {
  const slots = layout.buildings.filter(isMachine),
    found = new Map();
  const pairs = blueprint.buildings
    .filter(isMachine)
    .flatMap((m) => slots.filter((s) => s.type === m.type).map((s) => ({ m, s, far: far(m, s) })))
    .sort((a, b) => a.far - b.far);
  const taken = new Set();
  for (const { m, s } of pairs) {
    if (found.has(m) || taken.has(s)) continue;
    found.set(m, s);
    taken.add(s);
  }
  const count = blueprint.buildings.filter(isMachine).length;
  if (found.size < count || count < slots.length) throw new Error(`its machines are not those of the ${layout.name} in the guide`);
  return found;
}

/** The connectors that a recipe needs and that have no belt or pipe. */
export const missing = (machines, slotOf = (s) => s) =>
  [...machines].flatMap(([m, s]) =>
    Object.keys(slotOf(s).flows)
      .filter((name) => !m.ends?.some((e) => e.name === name && e.to))
      .map((name) => `${m.type} ${name}`),
  );

/** file: the content of the .sbp file. from: its layout. to: the item of the guide. */
export function variant(file, from, to) {
  const read = Factory.read("file", file),
    // The buildings of a factory do not change, thus these are copies.
    b = { ...read, buildings: read.buildings.map((q) => ({ ...q })) },
    [source, target] = [from, to].map(toBlueprint),
    machines = machinesOf(b, source),
    slotOf = (s) => target.buildings.find((q) => q.slot === s.slot),
    open = missing(machines, slotOf);
  if (open.length) throw new Error(`it has nothing at ${[...new Set(open)].join(" and ")}`);

  const byId = new Map(b.buildings.map((q) => [q.id, q])),
    toMachine = new Map([...machines].map(([m, s]) => [m, { from: s.flows, to: slotOf(s).flows }]));
  /** The connectors of machines that a belt leads to, or comes from. */
  const reach = (start, out) => {
    const seen = new Set(),
      found = [],
      walk = (q) => {
        if (seen.has(q)) return;
        seen.add(q);
        for (const { name, to: next } of q.ends ?? []) {
          const isOut = isBelt(q) ? name.endsWith("1") : name.startsWith("Output"),
            other = next && byId.get(next[0]);
          if (isOut !== out || !other) continue;
          if (toMachine.has(other)) found.push({ machine: toMachine.get(other), name: next[1] });
          else if (isBelt(other) || isJoint(other)) walk(other);
        }
      };
    walk(start);
    return found;
  };
  /**
   * How much is on a belt: what the machines after it take, or what the machines before it make. A belt after a splitter does not carry all
   * that was made, and a belt before a merger does not carry all that is taken. Thus the smaller number is right.
   */
  const flowOf = (q, side) => {
    const sums = [reach(q, true), reach(q, false)].filter((l) => l.length).map((l) => l.reduce((sum, { machine, name }) => sum + (machine[side][name] ?? 0), 0));
    return sums.length ? Math.min(...sums) : undefined;
  };

  // A lane goes straight through the splitters and the mergers, from the side of the blueprint. All of its belts have one mark, because in a row
  // of copies each of them carries what the whole blueprint takes or makes.
  const lane = new Map(),
    /** The most that is on one of the belts of the lane of a belt. On the last one, which only goes on to the next copy, is nothing. */
    mostOf = (q, side) => Math.max(...[...(lane.get(q) ?? [q])].map((o) => flowOf(o, side) ?? 0));
  for (const first of b.buildings.filter(isBelt)) {
    const joined = (q, name) => q.ends?.find((e) => e.name === name)?.to,
      free = [0, 1].filter((i) => !joined(first, "ConveyorAny" + i));
    if (free.length !== 1) continue;
    const all = lane.get(first) ?? new Set();
    for (let q = first, name = "ConveyorAny" + (1 - free[0]); q && isBelt(q);) {
      if (!lane.has(q)) lane.set(q, all.add(q));
      let next = joined(q, name);
      const joint = next && byId.get(next[0]);
      if (joint && isJoint(joint)) next = /put1$/.test(next[1]) ? joined(joint, next[1] === "Input1" ? "Output1" : "Input1") : undefined;
      q = next && byId.get(next[0]);
      name = next && "ConveyorAny" + (1 - next[1].at(-1));
    }
  }

  /** All that belongs to the same pipes. */
  const network = (start) => {
      const seen = new Set([start]),
        machinesAt = [];
      for (const q of seen)
        for (const { to: next } of q.ends ?? []) {
          const other = next && byId.get(next[0]);
          if (!other) continue;
          if (toMachine.has(other)) machinesAt.push({ machine: toMachine.get(other), name: next[1] });
          else if (isPipe(other)) seen.add(other);
        }
      return machinesAt;
    },
    gone = new Set();
  const pipeType = (q) => q.buildings.find((p) => /^Pipeline(MK2)?$/.test(p.type))?.type,
    [pipeBefore, pipeNow] = [source, target].map(pipeType);
  for (const q of b.buildings) {
    if (isBelt(q)) {
      const [before, now] = ["from", "to"].map((side) => (flowOf(q, side) ?? lane.get(q)) && mostOf(q, side));
      if (now === 0) gone.add(q);
      else if (now) {
        // A faster belt that a player chose stays.
        const chosen = before && mark(q) !== markFor(before) ? mark(q) : 1;
        q.type = q.type.slice(0, -1) + Math.max(chosen, markFor(now));
      }
    } else if (isPipe(q)) {
      const at = network(q);
      if (at.length && at.every(({ machine, name }) => !machine.to[name])) gone.add(q);
      else if (pipeNow && pipeBefore !== pipeNow && q.type.replace("_NoIndicator", "") === pipeBefore) q.type = q.type.replace(pipeBefore, pipeNow);
    }
  }
  for (const q of b.buildings) {
    const near = (q.ends ?? []).flatMap((e) => (e.to && byId.get(e.to[0])) || []);
    if (isJoint(q) && near.length && near.every((o) => gone.has(o))) gone.add(q);
  }
  // A floor hole goes with its lifts.
  for (const q of b.buildings.filter(isHole)) {
    const lifts = b.buildings.filter((o) => o.holes?.includes(q.id));
    if (lifts.length && lifts.every((o) => gone.has(o))) gone.add(q);
  }
  if (!target.buildings.some((q) => isFloor(q) && q.position[1] > UPPER)) for (const q of b.buildings) if (isFloor(q) && q.position[1] > UPPER) gone.add(q);
  for (const [m, s] of machines) {
    const { recipe, clock } = slotOf(s);
    Object.assign(m, { recipe, clock });
  }
  const { name, description, color, icon } = target;
  const buildings = b.buildings.filter((q) => !gone.has(q)),
    stays = new Set(buildings.map((q) => q.id));
  // Nothing is joined to what went away.
  for (const q of buildings) q.ends &&= q.ends.map((e) => (e.to && !stays.has(e.to[0]) ? { ...e, to: undefined } : e));
  return { ...b, name, description, color, icon, buildings };
}
