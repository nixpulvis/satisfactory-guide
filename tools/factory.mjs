// What the page needs from the files in blueprints/factory, to draw the factory blueprints. The page and the checks import it as #factory:
// the build puts it in the page (vite.config.js), and Node uses this file.
import fs from "node:fs";
import path from "node:path";
import { readBlueprint, usualPaint } from "satisfactory-blueprint-viewer/blueprint";

const BLUEPRINTS = path.resolve(import.meta.dirname, "../blueprints");
export const FACTORY = path.join(BLUEPRINTS, "factory"),
  GENERAL = path.join(BLUEPRINTS, "general");

const round = (v) => (typeof v === "number" ? +v.toFixed(4) : Array.isArray(v) ? v.map(round) : v),
  isStraight = (rotation) => rotation.join() === "0,0,0,1",
  isPlain = (scale) => scale.join() === "1,1,1";

/**
 * All files: files has the numbers of the buildings of each one, and buildings has each building once. Most of them are in many files, because
 * the blueprints with the same layout differ only in their recipes and belts. For that, the id of a building is its type and its place.
 */
export function pack() {
  const buildings = new Map(),
    files = {};
  for (const file of fs.readdirSync(FACTORY).filter((f) => f.endsWith(".sbp"))) {
    const name = file.slice(0, -4),
      list = readBlueprint(name, new Uint8Array(fs.readFileSync(path.join(FACTORY, file))).buffer).buildings,
      ids = new Map(),
      used = new Map();
    for (const b of list) {
      // A faster belt is still the same one.
      const id = `${b.type.replace(/Mk\d$|MK2$/, "")} ${round(b.position)}`,
        n = used.get(id) ?? 0;
      used.set(id, n + 1);
      ids.set(b.id, n ? `${id} ${n}` : id);
    }
    files[name] = list.map(({ id, type, position, rotation, scale, path, top, topTurn, holes, length, paint, recipe, recipeClass, clock, boost, ends, wire, line }) => {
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
  }
  return { buildings: [...buildings.keys()].map((text) => JSON.parse(text)), files };
}

export default pack();
