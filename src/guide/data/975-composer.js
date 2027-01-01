import { Plan } from "satisfactory-engine/factory";
import { Item } from "satisfactory-engine/plan";
import { deepOf, wide } from "./1-blueprints.js";
import { itemClass } from "./2-recipes.js";
import { sized } from "./3-items.js";
import { itemOf } from "./35-alternates.js";
import { flow } from "./4-lanes.js";

// A site of the guide as a plan of Composer: the same blueprints at the same places, with the rates of the guide. Composer has the blueprints of the guide as examples, with the same ids.
const COMPOSER = "https://nixpulvis.com/satisfactory-composer/",
  EPS = 1e-6;

// Each blueprint in a list, with its middle on the site. turn is a number of quarter turns, as in "use", and y is the height of its floor.
function stampsOf(list, put = (x, z) => [x, z], turn = 0, y = 0) {
  return list.flatMap(([t, ...a]) => {
    if (t === "use" && Array.isArray(a[0])) {
      const [inner, dx, dy, dz, q = 0] = a;
      return stampsOf(
        inner,
        (x, z) => {
          for (let i = 0; i < q; i++) [x, z] = [z, -x];
          return put(x + dx, z + dz);
        },
        (turn + q) % 4,
        y + dy,
      );
    }
    if (t !== "blueprint") return [];
    const [id, x, z, lanes, , n, , speed = 1] = a,
      it = sized(itemOf(id), n),
      [w, d] = [wide(it.c), deepOf(it.c)],
      [mx, mz] = put(x + w / 2, z + d / 2);
    return [{ it, key: n ? `${id}:${n}` : id, x: mx, y, z: mz, w, turn, rate: lanes.O, speed }];
  });
}

// Blueprints of one kind in a row are one place with copies. The place is that of the first one, and the rate is that of the row.
function rowsOf(stamps) {
  const rows = [];
  for (const s of stamps) {
    const along = s.turn % 2 ? "z" : "x",
      across = s.turn % 2 ? "x" : "z",
      row = rows.find((r) => r.key === s.key && r.turn === s.turn && r.y === s.y && r[across] === s[across] && r.all.some((o) => Math.abs(o[along] - s[along]) < s.w + EPS));
    if (!row) {
      rows.push({ ...s, all: [s] });
      continue;
    }
    row.all.push(s);
    // The copies of a stack go to its right, which is the other way after half a turn.
    if (s.turn === 1 || s.turn === 2 ? s[along] > row[along] : s[along] < row[along]) row[along] = s[along];
  }
  return rows;
}

// hub is the place of the storage, and fast is the clock speed. Each row takes its parts from the nearest row that still has some, and all that is left goes to the storage.
// stored and short are for the checks: what goes to the storage, and the parts that the factory makes too few of.
function composerPlan({ n, p, hub, fast }) {
  const plan = new Plan({ name: n, data: { manual: true, places: [], links: [] } }),
    itemOfName = (name) => Item.of(itemClass(name)),
    rows = rowsOf(stampsOf(p)).map((r) => {
      const item = r.it.n,
        output = { item: itemOfName(item), rate: r.rate },
        place = plan.add("example:" + r.key, { at: [r.x, r.y, r.z], turns: r.turn, output, ...(fast > 1 && { clock: fast }) });
      return { ...r, item, place, left: r.rate };
    }),
    store = plan.add("storage", { at: [hub[0], 0, hub[1]], turns: 3 }),
    parts = [],
    short = [];
  for (const r of rows) {
    const { i, out } = flow(r.it);
    for (const [item, each] of Object.entries(i)) {
      let need = (each * r.rate) / out;
      const from = rows.filter((o) => o !== r && o.item === item).sort((a, b) => Math.hypot(a.x - r.x, a.z - r.z) - Math.hypot(b.x - r.x, b.z - r.z));
      for (const o of from) {
        const v = Math.min(need, o.left);
        if (v < EPS) continue;
        parts.push([o, r, item]);
        o.left -= v;
        need -= v;
      }
      if (from.length && need > 0.01) short.push([item, need]);
    }
  }
  const stored = rows.filter((r) => r.left > EPS);
  // Composer gives the first connections their way first. Those to the storage are the longest.
  for (const r of stored) plan.connect(r.place, store, itemOfName(r.item));
  for (const [from, to, item] of parts) plan.connect(from.place, to.place, itemOfName(item));
  return { plan, stored: stored.map((r) => [r.item, r.left]), short };
}

const composerLink = (b) => composerPlan(b).plan.linkTo(COMPOSER);

export { composerLink, composerPlan };
