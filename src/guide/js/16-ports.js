// Where the belts and the lifts join the splitters and the mergers that are not in a blueprint file. The arrows on them show it.
import { portsAt } from "satisfactory-blueprint-viewer/model";
import { HIGH } from "../data/1-blueprints.js";

// The belts and the lifts of a list, as lines in the direction of their items. The heights are those of the top of the belts.
export const linesOf = (list, [ox, oy, oz] = [0, 0, 0]) =>
  list.flatMap(([k, ...a]) => {
    const line = (...path) => [path.map(([x, y, z]) => [x + ox, y + oy, z + oz])],
      // The ends of a lift are a little below the belt at its bottom, and above it at its top.
      upright = (x, z, y0, y1) => line([x, y0 + (y0 < y1 ? 0.5 : -0.5), z], [x, y1 + (y0 < y1 ? -0.5 : 0.5), z]);
    if (k === "belt") return line(...a[1].map(([x, z]) => [x, HIGH[a[0]] + 1.1, z]));
    if (k === "lift") return line(...[a[2], a[3]].map((d) => [a[0], HIGH[d] + 1.1, a[1]]));
    if (k === "riser") return upright(...a);
    return k === "use" && Array.isArray(a[0]) && !a[4] ? linesOf(a[0], [ox + a[1], oy + a[2], oz + a[3]]) : [];
  });
// If a line is a lift, and not a belt.
const upright = (path) => path[0][1] !== path.at(-1)[1];
const near = ([a, b, c], [x, y, z], most) => Math.abs(b - y) < 0.1 && Math.min(Math.abs(a - x), Math.abs(c - z)) < 0.1 && Math.hypot(a - x, c - z) < most + 0.1;
// The ports of a splitter or a merger. The belts of the data end at its side, 2 m from its middle, and a lift beside it is 3 m from there.
// A merger that has only one belt in looks like a splitter to the library, so merger says what it is.
// overflow is where a Smart Splitter sends what is too much: "side", or "on" for straight on. Then its item goes to the side.
export function splitterPorts([x, y, z], lines, { overflow, merger } = {}) {
  const middle = [x, y + 1.1, z],
    ends = lines.filter((path) => !upright(path)).flatMap((path) => [path[0], path.at(-1)]),
    // A lift that has a belt at this end does not touch the splitter.
    joins = (p, path) => (upright(path) ? near(p, middle, 3) && !ends.some((q) => near(p, q, 1)) : near(p, middle, 2)),
    ports = portsAt(
      middle,
      lines.map((path) => ({ path: [...(joins(path[0], path) ? [middle] : []), ...path, ...(joins(path.at(-1), path) ? [middle] : [])] })),
    );
  if (merger) {
    // The library names the sides with a belt first, and takes the free sides of a splitter as ways out.
    const out = ports.find((p) => p.out);
    return ports.map((p) => (p === out ? p : { ...p, out: false }));
  }
  // At the end of a row, the items come straight out of the last blueprint, and the rows go along x.
  if (ports.length && ports.every((p) => p.out)) ports.push({ way: [-1, 0], out: false });
  const from = ports.find((p) => !p.out);
  if (!overflow || !from) return ports;
  // What it sends straight on can go into the next splitter, without a belt.
  const ahead = from.way.map((v) => -v);
  if (!ports.some(({ way }) => way[0] * ahead[0] + way[1] * ahead[1] > 0.5)) ports.push({ way: ahead, out: true });
  return ports.map((p) => {
    if (!p.out) return p;
    const on = p.way[0] * ahead[0] + p.way[1] * ahead[1] > 0.5;
    return { ...p, rules: [on === (overflow === "on") ? "overflow" : overflow === "on" ? "item" : "any"] };
  });
}
