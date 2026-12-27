// Updates the blueprint files of the download:
//
//   npm run blueprints                       after a change of the guide or the library
//   npm run blueprints -- <files or folder>  takes the blueprints that you fixed in the game
//
// A fixed blueprint also updates all others with the same layout: a new Iron Plate Constructor x4 also makes a new Wire Constructor x4.
// It lists what changed. Nothing goes to the site before you commit and push it.
import { execFileSync } from "node:child_process";
import { makeAll, publish, take, write } from "./game-files.mjs";

const places = process.argv.slice(2),
  say = (title, list) => list.length && console.log(`${title} (${list.length}):\n${list.map((q) => "  " + q).join("\n")}`);

// The descriptions have the versions, and a program reads those only when it starts. Thus the files are written in a second run.
if (places[0] === "--write") {
  const { files, problems } = makeAll(),
    { changed, removed } = write(files);
  say("Updated", changed);
  say("Removed", removed);
  say("These have a fixed blueprint with the same layout, but they are still from the code", problems);
  if (!changed.length && !removed.length) console.log("No blueprint changed.");
} else {
  if (places.length) {
    const { taken, refused, unknown, open } = take(places);
    say("Taken from the game", taken);
    say("Refused", refused);
    say("Look at these", open);
    say("Not a factory blueprint of the guide", unknown);
    if (!taken.length) console.log("No factory blueprint in there is different from the download.");
  }
  publish();
  execFileSync(process.execPath, [import.meta.filename, "--write"], { stdio: "inherit" });
}
