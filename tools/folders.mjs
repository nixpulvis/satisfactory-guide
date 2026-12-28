// The two folders with the blueprint files of the download.
import path from "node:path";

const BLUEPRINTS = path.resolve(import.meta.dirname, "../blueprints");
export const FACTORY = path.join(BLUEPRINTS, "factory"),
  GENERAL = path.join(BLUEPRINTS, "general");
