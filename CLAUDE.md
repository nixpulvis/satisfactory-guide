# Satisfactory guide and blueprint viewer

A static site with two pages: the guide (`index.html`, `src/guide`) and the standalone viewer (`viewer.html`, `src/viewer`). The README has the folders and the commands.

Two other repositories belong to it:
- [satisfactory-blueprint-viewer](https://github.com/nixpulvis/satisfactory-blueprint-viewer): the library that draws, reads blueprint files and has the recipes.
- [satisfactory-composer](https://github.com/nixpulvis/satisfactory-composer): the tool that plans factories. It uses the same library.

## Before you change something

- **The guide's content or models:** read `docs/guide-rules.md` first. It has the owner's decisions and the facts about the game. Add new decisions there.
- **Drawing, recipes, belt speeds, power, colors, reading files:** these belong in the library, so that all apps share them. Do not copy them into this repository.
- **The viewer page** has no link to the guide, on purpose.

## The rules that matter most

- Only the intro looks ahead. No later chapter uses, names or links to something that comes after it.
- A model has only the parts that its recipe uses, and no belt or pipe that leads nowhere.
- Fluids stay on the floor. Belts come in above them, with lifts right on the machines.
- Pipes turn with junctions, exactly 90 degrees, and their ends meet at exactly the same point.
- Write rates as 30/min or 30 m³/min.
- Descriptions of items are the text of the game or the wiki, never our own.
- Look up sizes and facts of the game. Do not guess them.
- Text on the page is short and plain English.

## Test and publish

- `npm test` checks the data, builds, and opens both pages in Chromium. If you change a model, also look at a screenshot of it.
- New rules get a check in `checks/check.mjs`, if a program can check them.
- Each push to `master` that passes the tests goes live by itself at https://nixpulvis.com/satisfactory-guide/. Look at the live page after it.
- Commits have no co-author or attribution lines.

## Update the library

Push the library first, then run `npm run update-library` and `npm test` here. See the README.

Known limits and ideas are in the [issues](https://github.com/nixpulvis/satisfactory-guide/issues).
