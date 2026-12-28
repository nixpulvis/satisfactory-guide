// What the page needs from the files in blueprints/factory, to draw the factory blueprints with the recipes of each item. The page and the checks import it as #factory:
// the build puts it in the page (vite.config.js), and Node uses this file.
import fs from "node:fs";
import path from "node:path";
import { usualPaint } from "satisfactory-blueprint-viewer/blueprint";
import { blueprintName, layoutName } from "../src/guide/data/93-folders.js";
import { factoryItems, factoryLayouts } from "./to-blueprint.mjs";
import { CHAINED, FACTORY } from "./folders.mjs";
import { variant } from "./variant.mjs";

const round = (v) => (typeof v === "number" ? +v.toFixed(4) : Array.isArray(v) ? v.map(round) : v),
  isStraight = (rotation) => rotation.join() === "0,0,0,1",
  isPlain = (scale) => scale.join() === "1,1,1";

/** The blueprint of an item, from the file of its layout. folder is the one with poles, or the one with chained power. */
export function itemFrom(it, folder = FACTORY) {
  const content = new Uint8Array(fs.readFileSync(path.join(folder, layoutName(it.c) + ".sbp"))).buffer;
  return variant(
    content,
    factoryLayouts().find((q) => q.c === it.c),
    it,
  );
}

/**
 * All items: files has the numbers of the buildings of each one, and buildings has each building once. Most of them are in many files, because
 * the items with the same layout differ only in their recipes and belts. For that, the id of a building is its type and its place.
 * chained has what is different with chained power: the numbers of the buildings that go away, and of those that are extra.
 */
export function pack() {
  const buildings = new Map(),
    files = {},
    chained = {};
  /** The numbers of the buildings in a list. */
  const numbersOf = (list) => {
    const ids = new Map(),
      used = new Map();
    for (const b of list) {
      // A faster belt is still the same one.
      const id = `${b.type.replace(/Mk\d$|MK2$/, "")} ${round(b.position)}`,
        n = used.get(id) ?? 0;
      used.set(id, n + 1);
      ids.set(b.id, n ? `${id} ${n}` : id);
    }
    return list.map(({ id, type, position, rotation, scale, path, top, topTurn, holes, length, paint, recipe, recipeClass, clock, boost, ends, wire, line }) => {
      const text = JSON.stringify({
        ...{ id: ids.get(id), type, position: round(position), path: round(path), top: round(top), topTurn: round(topTurn), length, recipe, recipeClass, clock, boost },
        rotation: isStraight(rotation) ? undefined : round(rotation),
        scale: isPlain(scale) ? undefined : round(scale),
        paint: paint === usualPaint(type) ? undefined : paint,
        wire: wire?.map((end) => ids.get(end)),
        line: round(line),
        holes: holes?.map((hole) => hole && ids.get(hole)),
        ends: ends?.map(({ name, pipe, to }) => ({ name, pipe, to: to && [ids.get(to[0]), to[1]] })),
      });
      if (!buildings.has(text)) buildings.set(text, buildings.size);
      return buildings.get(text);
    });
  };
  for (const it of factoryItems()) {
    const name = blueprintName(it),
      [base, other] = [FACTORY, CHAINED].map((folder) => numbersOf(itemFrom(it, folder).buildings));
    files[name] = base;
    chained[name] = { without: base.filter((i) => !other.includes(i)), extra: other.filter((i) => !base.includes(i)) };
  }
  return { buildings: [...buildings.keys()].map((text) => JSON.parse(text)), files, chained };
}

export default pack();
