# Satisfactory blueprint guide

A static website: a guide to Satisfactory blueprints, with a 3D model of each one.

There is no server part. `npm run build` makes a folder of files that any web host can serve.

The [blueprint viewer](https://nixpulvis.com/satisfactory-blueprint-viewer/) is a page of the library, and the old address `viewer.html` goes there. The bar at the top of the guide links to the viewer and to [Composer](https://nixpulvis.com/satisfactory-composer/).

The 3D models and the reader of blueprint files come from a library of their own: [satisfactory-blueprint-viewer](https://github.com/nixpulvis/satisfactory-blueprint-viewer).

## Start

You need Node.js 22 or later.

```sh
npm install
npm run dev        # a local site that updates while you edit
npm run build      # makes dist
npm run preview    # serves dist, to look at the final result
```

## Host it

The site is at https://nixpulvis.com/satisfactory-guide/. Each push to `master` runs the tests, and then puts the new version there (see `.github/workflows/deploy.yml`).

Each pull request from a branch of this repository has a live preview at `/pr-preview/pr-<number>/` there. A comment on the pull request has the link. It goes away when the pull request closes.

Any other static host works too: run `npm run build` and copy the content of `dist`. All addresses are relative, so a subfolder works. The page must come from a web server: a browser does not load it if you open the file directly.

## Where things are

| Folder | What it has |
| --- | --- |
| `index.html`, `src/guide` | The guide: its chapters (HTML), its data, and the code of its page |
| `blueprints` | The factory and General blueprints as files for the game |
| `checks`, `tools` | Tests, and the update of the library |

## Get a new version of the library

`package.json` has the library as a commit of [satisfactory-blueprint-viewer](https://github.com/nixpulvis/satisfactory-blueprint-viewer), and `npm install` builds it. Thus the site builds with exactly the version that was tested with it. Push the library first. Then:

```sh
npm run update-library
npm test
```

This takes the newest commit on `master`. For a different one, use `npm run update-library -- FULL_HASH`.

To try a change of the library that is not on GitHub, clone it next to this folder, run `npm install` and `npm run build` there, and then `npm link ../satisfactory-blueprint-viewer` here. `npm ci` goes back to the commit.

## Files for the game

`blueprints/factory` has the 16 factory blueprints as files for the game. Each one is for all items of its layout and has no recipes, unless a machine makes the same thing for all of them. `blueprints/general` has all others that have a file: every other blueprint of the guide except the four of the Hub, which the owner built in the game. `tools/pieces.mjs` lists them. Most come from the parts of their model (`tools/from-model.mjs`), so a change of a model changes the file too: run `npm run blueprints` after it. `blueprints/chained` has the factory blueprints again without power poles: the lines go from machine to machine (`chainPower` in the library). The menu in the intro has a zip for each set, and `DOWNLOADS` in `tools/folders.mjs` says what is in it. No blueprint changes by itself: `npm test` fails if a change of the guide or the library would make a different file.

To bring back blueprints that you fixed in the game, save them there with the same name. Then:

```sh
npm run blueprints -- "%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\blueprints\YOUR SESSION"
```

It takes only the files that are different from the download, and keeps them in `blueprints/fixed`. It lists what it changed. A fix also changes the blueprint with chained power, so only fix the one with poles. The version in the description of each changed blueprint goes up. Look at the list, then commit and push.

A fixed file always wins over the layout in the code. To go back, remove its files from `blueprints/fixed` and its name from `fixed` in `blueprints/log.json`, and run `npm run blueprints`. After a change of a layout or the library, also run `npm run blueprints`.

The game keeps the categories of blueprints only in the save file. `blueprints/categories.json` has the folders of the guide as rules for [satisfactory-tools](https://github.com/gudkovWay/satisfactory-tools), which writes them into a save. The intro says how. `npm run blueprints` makes this file too. The link to the tool names one commit that we read and tried, so read the changes before you move it to a newer one.

The 3D models of the factory blueprints come from the same files (`src/guide/data/99-files.js`). `tools/variant.mjs` sets the recipes and the belts of each item, and takes away what the item does not use. So a fix from the game also changes the models, in the designs too. The layouts in `src/guide/data/1-blueprints.js` only make the files that nobody fixed yet. The General files come from `tools/pieces.mjs`, and their models are still drawn by code, so change both.

## Change the guide

Edit `src/guide`: the text is in `chapters`, and the recipes, blueprints and designs are in `data`. Read `docs/guide-rules.md` first. It has the decisions behind the designs.

## Tests

```sh
npm test               # checks the data of the guide, builds, and opens the guide in Chromium
```

The tests need Chromium once: `npx playwright install chromium`.

`checks/test.py` is a longer test of the guide: each chapter, panel and button, on a desktop and a phone. It needs Python and `pip install playwright pillow`.

## License

[MIT](LICENSE).

## Third-party work

`public/licenses.txt` has the license texts, and the built site includes it: three.js, satisfactory-file-parser and pako (MIT), and the Barlow fonts (SIL Open Font License 1.1).

Satisfactory is a game of Coffee Stain Studios. This project is not connected to them.
