// The files that a person adds: single files, or folders with all that is in them.

export interface Added {
  /** The folders and the name, such as blueprints/My Factory/Smelter.sbp. */
  path: string;
  file: File;
}

export const fromInput = (list: FileList): Added[] => [...list].map((file) => ({ path: file.webkitRelativePath || file.name, file }));

const isFile = (e: FileSystemEntry): e is FileSystemFileEntry => e.isFile;
async function inside(entry: FileSystemEntry): Promise<Added[]> {
  if (isFile(entry)) {
    if (!/\.(sbp|sbpcfg|sav)$/i.test(entry.name)) return [];
    const file = await new Promise<File>((ok, no) => entry.file(ok, no));
    return [{ path: entry.fullPath.slice(1), file }];
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader(),
    all: FileSystemEntry[] = [];
  // The browser gives a large folder in parts, and an empty part at the end.
  for (;;) {
    const part = await new Promise<FileSystemEntry[]>((ok, no) => reader.readEntries(ok, no));
    if (!part.length) break;
    all.push(...part);
  }
  return (await Promise.all(all.map(inside))).flat();
}
/** The files of a drop. Call it in the event itself, because the browser takes the list away after it. */
export function fromDrop(data: DataTransfer): Promise<Added[]> {
  const entries = [...data.items].flatMap((i) => i.webkitGetAsEntry?.() ?? []);
  if (!entries.length) return Promise.resolve(fromInput(data.files));
  return Promise.all(entries.map(inside)).then((l) => l.flat());
}
