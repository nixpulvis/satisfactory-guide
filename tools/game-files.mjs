// The files in blueprints/: what a player downloads, and the blueprints that somebody fixed in the game.
//
//   blueprints/factory  one .sbp and one .sbpcfg file for each factory blueprint
//   blueprints/general  the same for the General part. Both folders are the download of the guide.
//   blueprints/categories.json  the category of each blueprint, as rules for https://github.com/gudkovWay/satisfactory-tools
//   blueprints/fixed    files that the game saved. They always win over the layouts of the guide.
//   blueprints/log.json the names of the fixed files, the newest last, and a hash of each version of each file that was in the download.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { readBlueprint, writeBlueprint } from "satisfactory-blueprint-viewer/blueprint";
import { FOLDERS, saveAs } from "../src/guide/data/93-folders.js";
import { FACTORY, GENERAL } from "./factory.mjs";
import { generalBlueprints } from "./pieces.mjs";
import { factoryItems, toBlueprint } from "./to-blueprint.mjs";
import { machinesOf, missing, variant } from "./variant.mjs";

const ROOT = path.resolve(import.meta.dirname, ".."),
  DIR = path.join(ROOT, "blueprints"),
  LOG = path.join(DIR, "log.json"),
  VERSIONS = path.join(ROOT, "src/guide/data/versions.json");
export const FIXED = path.join(DIR, "fixed"),
  CATEGORIES = path.join(DIR, "categories.json");

const bytes = (file) => new Uint8Array(fs.readFileSync(file)).buffer,
  hash = (content) => crypto.createHash("sha256").update(new Uint8Array(content)).digest("hex").slice(0, 16),
  same = (file, content) => fs.existsSync(file) && Buffer.compare(fs.readFileSync(file), Buffer.from(content)) === 0,
  save = (file, value, indent = 1) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value, null, indent) + "\n");
  };

// The first download had this icon for all blueprints, a FICSMAS tree. Nobody chose it.
const OLD_ICON = 14;

const readLog = () => (fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, "utf8")) : { fixed: [], published: {} });

/** All blueprints that are files: from the layouts of the factory part, and from the pieces of the General part. dir is where the file goes, and it is the item. */
export const blueprints = () => [
  ...factoryItems().map((it) => ({ it, plan: toBlueprint(it), dir: FACTORY, folder: saveAs(it).folder })),
  ...generalBlueprints().map(({ blueprint, folder }) => ({ plan: blueprint, dir: GENERAL, folder })),
];

/** All files as they must be now. For each one: its name, its folder, its two contents, and from where it comes. Problems are texts for the person. */
export function makeAll({ fixed } = readLog()) {
  const all = blueprints(),
    byName = new Map(all.map((q) => [q.plan.name, q])),
    problems = [],
    // The newest first.
    sources = [...fixed].reverse().map((name) => ({ name, it: byName.get(name)?.it, content: bytes(path.join(FIXED, name + ".sbp")) }));
  const files = all.map(({ it, plan, dir }) => {
    const about = { name: plan.name, dir };
    const own = sources.find((s) => s.name === plan.name);
    if (own) {
      const config = path.join(FIXED, plan.name + ".sbpcfg"),
        { icon, color } = readBlueprint(plan.name, own.content, fs.existsSync(config) ? bytes(config) : undefined),
        before = readBlueprint(plan.name, own.content),
        { sbpcfg } = writeBlueprint(
          { ...before, icon: icon === undefined || icon === OLD_ICON ? plan.icon : icon, color: color ?? plan.color, description: plan.description },
          own.content,
        );
      return { ...about, from: own.name, sbp: new Uint8Array(own.content), sbpcfg };
    }
    const why = new Set();
    for (const s of sources.filter((q) => it && q.it?.c === it.c))
      try {
        return { ...about, from: s.name, ...variant(s.content, s.it, it) };
      } catch (e) {
        why.add(`${s.name}: ${e.message}`);
      }
    if (why.size) problems.push(`${plan.name}, because ${[...why].join(", and ")}`);
    return { ...about, from: undefined, ...writeBlueprint(plan) };
  });
  return { files, problems };
}

/**
 * The rules that sort the blueprints into the folders of the guide. The game keeps categories only in the save file, so satisfactory-tools
 * writes them there. Each rule has the exact names, because a player can have other blueprints with similar names.
 */
export function categories() {
  const folders = new Map();
  for (const { folder, plan } of blueprints()) folders.set(folder, [...(folders.get(folder) ?? []), plan.name]);
  const exactly = (names) => [`re:^(${names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})$`],
    rules = { categories: [], subcategories: [], order: [], sub_order: {} };
  for (const [category, , , subs] of FOLDERS) {
    const used = Object.keys(subs).filter((sub) => folders.has(`${category} / ${sub}`)),
      names = (sub) => folders.get(`${category} / ${sub}`);
    if (!used.length) continue;
    rules.categories.push({ name: category, any: used.flatMap((sub) => exactly(names(sub))) });
    rules.subcategories.push(...used.map((sub) => ({ name: sub, cat: category, any: exactly(names(sub)) })));
    rules.order.push(category);
    rules.sub_order[category] = used;
  }
  return JSON.stringify(rules, null, 1) + "\n";
}
export const categoriesChanged = () => !same(CATEGORIES, categories());

/** The names of the files that are not in their folder as they must be. */
export const changed = (files) => files.filter((f) => !same(path.join(f.dir, f.name + ".sbp"), f.sbp) || !same(path.join(f.dir, f.name + ".sbpcfg"), f.sbpcfg)).map((f) => f.name);

/** Write the files that changed, and count their versions. */
export function publish() {
  const log = readLog(),
    result = makeAll(log),
    versions = {};
  for (const f of result.files) {
    const list = (log.published[f.name] ??= []),
      now = hash(f.sbp);
    if (list.at(-1) !== now) list.push(now);
    if (list.length > 1) versions[f.name] = list.length;
  }
  save(LOG, log);
  save(VERSIONS, versions, 2);
  return result;
}

export function write(files) {
  const list = changed(files),
    right = new Set(files.flatMap((f) => [".sbp", ".sbpcfg"].map((end) => path.join(f.dir, f.name + end))));
  for (const dir of [FACTORY, GENERAL]) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(CATEGORIES, categories());
  for (const f of files.filter((q) => list.includes(q.name))) {
    fs.writeFileSync(path.join(f.dir, f.name + ".sbp"), f.sbp);
    fs.writeFileSync(path.join(f.dir, f.name + ".sbpcfg"), f.sbpcfg);
  }
  const old = [FACTORY, GENERAL].flatMap((dir) => fs.readdirSync(dir).map((f) => path.join(dir, f))).filter((f) => !right.has(f));
  for (const f of old) fs.rmSync(f);
  return { changed: list, removed: old.filter((f) => f.endsWith(".sbp")).map((f) => path.basename(f, ".sbp")) };
}

/**
 * Take the blueprints that somebody fixed in the game from files or folders. A file that is the same as any version of the download was
 * not changed, so a whole folder of the game is fine.
 */
export function take(places) {
  const log = readLog(),
    plans = new Map(blueprints().map(({ plan }) => [plan.name, plan])),
    known = new Set(Object.values(log.published).flat()),
    files = places.flatMap((p) => (fs.statSync(p).isDirectory() ? fs.readdirSync(p).map((f) => path.join(p, f)) : [p])).filter((f) => f.endsWith(".sbp")),
    // Two fixes for the same layout: the one that was saved last counts.
    byTime = files.map((f) => ({ f, time: fs.statSync(f).mtimeMs })).sort((a, b) => a.time - b.time),
    result = { taken: [], refused: [], unknown: [], open: [] };
  for (const { f } of byTime) {
    const name = path.basename(f, ".sbp"),
      plan = plans.get(name),
      content = bytes(f);
    if (!plan) {
      result.unknown.push(name);
      continue;
    }
    if (known.has(hash(content)) || same(path.join(FIXED, name + ".sbp"), content)) continue;
    try {
      const machines = machinesOf(readBlueprint(name, content), plan),
        open = missing(machines);
      if (open.length) result.open.push(`${name} has nothing at ${open.join(", ")}`);
    } catch (e) {
      result.refused.push(`${name}: ${e.message}`);
      continue;
    }
    fs.mkdirSync(FIXED, { recursive: true });
    fs.copyFileSync(f, path.join(FIXED, name + ".sbp"));
    if (fs.existsSync(f + "cfg")) fs.copyFileSync(f + "cfg", path.join(FIXED, name + ".sbpcfg"));
    log.fixed = [...log.fixed.filter((n) => n !== name), name];
    result.taken.push(name);
  }
  save(LOG, log);
  return result;
}
