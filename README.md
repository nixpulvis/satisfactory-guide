# Satisfactory blueprint guide

A static website with two pages:

- **The guide** (`index.html`): the blueprint guide, with a 3D model of each blueprint.
- **The viewer** (`viewer.html`): opens blueprint files from the game, one or a whole folder, and shows them in 3D. With the save file, they are in the same groups as in the game. The files stay in the browser.

There is no server part. `npm run build` makes a folder of files that any web host can serve. Each page works alone. A small bar at the top of the guide links to the viewer.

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

Any other static host works too: run `npm run build` and copy the content of `dist`. All addresses are relative, so a subfolder works. The pages must come from a web server: a browser does not load them if you open the files directly.

## Where things are

| Folder | What it has |
| --- | --- |
| `index.html`, `src/guide` | The guide: its chapters (HTML), its data, and the code of its page |
| `viewer.html`, `src/viewer` | The viewer |
| `public/blueprints` | Blueprints that the site serves |
| `blueprints` | The factory blueprints as files for the game |
| `checks`, `tools` | Tests, and the update of the library |

## Get a new version of the library

`package.json` has the library as a commit of [satisfactory-blueprint-viewer](https://github.com/nixpulvis/satisfactory-blueprint-viewer), and `npm install` builds it. Thus the site builds with exactly the version that was tested with it. Push the library first. Then:

```sh
npm run update-library
npm test
```

This takes the newest commit on `master`. For a different one, use `npm run update-library -- FULL_HASH`.

To try a change of the library that is not on GitHub, clone it next to this folder, run `npm install` and `npm run build` there, and then `npm link ../satisfactory-blueprint-viewer` here. `npm ci` goes back to the commit.

## Serve your own blueprints

Put the `.sbp` file, and the `.sbpcfg` file with the same name, in `public/blueprints`. Folders are the groups in the list: `Category/Subcategory/NAME.sbp`. Then build. The viewer lists them (but not `Demo`, which it shows when it opens), and `viewer.html?blueprint=Category/Subcategory/NAME` opens one directly.

## Files for the game

`blueprints/factory` has all factory blueprints as files for the game. The download in the intro is a zip of them. No blueprint changes by itself: `npm test` fails if a change of the guide or the library would make a different file.

To bring back blueprints that you fixed in the game, save them there with the same name. Then:

```sh
npm run blueprints -- "%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\blueprints\YOUR SESSION"
```

It takes only the files that are different from the download, keeps them in `blueprints/fixed`, and updates all other blueprints with the same layout: a fixed Iron Plate Constructor x4 also gives a new Wire Constructor x4. It lists what it changed, and what it could not change. The version in the description of each changed blueprint goes up. Look at the list, then commit and push.

A fixed file always wins over the layout in the code. To go back, remove its files from `blueprints/fixed` and its name from `fixed` in `blueprints/log.json`, and run `npm run blueprints`. After a change of a layout or the library, also run `npm run blueprints`.

The 3D models of the guide still come from the layouts in the code, so change those too when a fix moves something.

## The demo

The viewer starts with `public/blueprints/Demo.sbp`. `node tools/demo.mjs` makes it. To show a different one, replace `Demo.sbp` and `Demo.sbpcfg` with files from the game.

## Add a building to the viewer

That is in the library: see its README.

## Change the guide

Edit `src/guide`: the text is in `chapters`, and the recipes, blueprints and designs are in `data`. Read `docs/guide-rules.md` first. It has the decisions behind the designs.

## Tests

```sh
npm test               # checks the data of the guide, builds, and opens both pages in Chromium
```

The tests need Chromium once: `npx playwright install chromium`.

`checks/test.py` is a longer test of the guide: each chapter, panel and button, on a desktop and a phone. It needs Python and `pip install playwright pillow`. On a slow computer it can stop at the chapter bar, because it clicks a link while the bar changes.

## License

[MIT](LICENSE).

## Third-party work

`public/licenses.txt` has the license texts, and the built site includes it: three.js, satisfactory-file-parser and pako (MIT), and the Barlow fonts (SIL Open Font License 1.1).

Satisfactory is a game of Coffee Stain Studios. This project is not connected to them.
