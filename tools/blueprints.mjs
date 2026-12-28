// Updates the blueprint files of the download:
//
//   npm run blueprints                       after a change of the guide or the library
//   npm run blueprints -- <files or folder>  takes the blueprints that you fixed in the game
//
// A fixed factory blueprint also changes the models of all items that it makes.
// It lists what changed. Nothing goes to the site before you commit and push it.
import { execFileSync } from "node:child_process";
import { makeAll, publish, take, write } from "./game-files.mjs";

const places = process.argv.slice(2),
  say = (title, list) => list.length && console.log(`${title} (${list.length}):\n${list.map((q) => "  " + q).join("\n")}`);

// The descriptions have the versions, and a program reads those only when it starts. Thus the files are written in a second run.
if (places[0] === "--write") {
  const files = makeAll(),
    { changed, removed } = write(files);
  say("Updated", changed);
  say("Removed", removed);
  if (!changed.length && !removed.length) console.log("No blueprint changed.");
} else {
  if (places.length) {
    const { taken, refused, unknown, open } = take(places);
    say("Taken from the game", taken);
    say("Refused", refused);
    say("Look at these", open);
    if (unknown.length) console.log(`${unknown.length} other blueprints are not in the download.`);
    if (!taken.length) console.log("No blueprint in there is different from the download.");
  }
  publish();
  execFileSync(process.execPath, [import.meta.filename, "--write"], { stdio: "inherit" });
}
