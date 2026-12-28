// The folders with the blueprint files, and the downloads that are made of them.
import path from "node:path";

const BLUEPRINTS = path.resolve(import.meta.dirname, "../blueprints");
export const FACTORY = path.join(BLUEPRINTS, "factory"),
  /** The factory blueprints again, with power from machine to machine. */
  CHAINED = path.join(BLUEPRINTS, "chained"),
  GENERAL = path.join(BLUEPRINTS, "general");

/** The sets of blueprints in the menu of the intro. Each one is a zip with all files of its folders. A new set only needs a line here. */
export const DOWNLOADS = [
  { name: "Base", about: "Power poles in every factory blueprint. Works from the start.", file: "guide-blueprints.zip", folders: [FACTORY, GENERAL] },
  {
    name: "Chained power",
    about: "No poles between the machines. Power goes from machine to machine, which needs Upgraded Power Connectors from the MAM.",
    file: "guide-blueprints-chained-power.zip",
    folders: [CHAINED, GENERAL],
  },
];
