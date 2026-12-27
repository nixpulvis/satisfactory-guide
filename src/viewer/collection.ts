// All the blueprints that a person added, in the groups of the game. A blueprint file does not say which group it is in: the save
// file of the session does (see categories.ts in the library).
import { SaveError, groupBlueprints, readCategories, readSaveInfo, type Category } from "satisfactory-blueprint-viewer/blueprint";
import type { Added } from "./files";

export interface Item {
  name: string;
  main?: File;
  config?: File;
}
export interface Session {
  /** The name of the folder, which is the name of the session. It is empty for files that came without a folder. */
  name: string;
  /** If the groups come from a save. */
  grouped: boolean;
  count: number;
  groups: ReturnType<typeof groupBlueprints<Item>>;
}
interface Save {
  file: File;
  session: string;
  saved: number;
}

const items = new Map<string, Map<string, Item>>(),
  saves: Save[] = [],
  /** The groups of a save that this page read before. */
  known = new Map<Save, Category[]>();

async function info(file: File): Promise<Save> {
  const START = 1e6;
  try {
    return { file, ...readSaveInfo(await file.slice(0, START).arrayBuffer()) };
  } catch (e) {
    if (file.size <= START) throw e;
    // The list of the mods is at the start, and it can be long.
    return { file, ...readSaveInfo(await file.arrayBuffer()) };
  }
}

/** Add files. The result has the problems, for the person. */
export async function add(files: Added[]): Promise<string[]> {
  const problems: string[] = [];
  for (const { path, file } of files) {
    const [, folder = "", name, end] = path.match(/^(?:.*?([^/]+)\/)?([^/]+)\.(sbp|sbpcfg|sav)$/i) ?? [];
    if (!name) continue;
    if (/^sav$/i.test(end)) {
      try {
        saves.push(await info(file));
      } catch (e) {
        if (!(e instanceof SaveError)) throw e;
        problems.push(`${file.name}: ${e.message}`);
      }
      continue;
    }
    if (!items.has(folder)) items.set(folder, new Map());
    const session = items.get(folder)!,
      item = session.get(name) ?? { name };
    item[/^sbp$/i.test(end) ? "main" : "config"] = file;
    session.set(name, item);
  }
  return problems;
}

/** The blueprints in their groups. The session that was saved last comes first. */
export async function sessions(): Promise<{ list: Session[]; problems: string[] }> {
  const problems: string[] = [],
    newest = [...saves].sort((a, b) => b.saved - a.saved),
    list: (Session & { saved: number })[] = [];
  for (const [name, all] of items) {
    const blueprints = [...all.values()].filter((i) => i.main);
    if (!blueprints.length) continue;
    // Files without a folder can be from any session, thus take the newest save.
    const save = newest.find((s) => !name || s.session === name);
    if (save && !known.has(save))
      try {
        known.set(save, readCategories(await save.file.arrayBuffer()));
      } catch (e) {
        if (!(e instanceof SaveError)) throw e;
        problems.push(`${save.file.name}: ${e.message}`);
        known.set(save, []);
      }
    const categories = save ? known.get(save)! : [];
    list.push({ name, grouped: categories.length > 0, count: blueprints.length, saved: save?.saved ?? 0, groups: groupBlueprints(blueprints, categories) });
  }
  return { list: list.sort((a, b) => b.saved - a.saved || a.name.localeCompare(b.name)), problems };
}
/** The number of descriptions that came without their blueprint, and of saves. */
export const lonely = () => ({ configs: [...items.values()].flatMap((s) => [...s.values()]).filter((i) => !i.main), saves: saves.length });
