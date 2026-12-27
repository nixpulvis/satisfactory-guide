import fs from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";
import { writeBlueprint } from "satisfactory-blueprint-viewer/blueprint";
import { defineConfig } from "vite";
import { factoryItems, toBlueprint } from "./tools/to-blueprint.mjs";

const GUIDE = path.join(import.meta.dirname, "src/guide");
const chapters = () =>
  fs
    .readdirSync(path.join(GUIDE, "chapters"))
    .filter((f) => /^\d/.test(f))
    .sort()
    .map((f) => path.join(GUIDE, "chapters", f));

// A number and its unit stay on one line of text. The space between them becomes one that does not break.
const keepUnits = (text) => text.replace(/(?:(?<=[\d}])|(?<=\+ ")) (?=(?:m|m³|MW|km\/h)\b(?!\s*[=(]))/g, "\u00a0");

/** Puts the chapters of the guide together in index.html, in the order of their file names. */
function guide() {
  return {
    name: "guide",
    transformIndexHtml: {
      order: "pre",
      handler(html, { filename }) {
        if (path.basename(filename) !== "index.html") return;
        const body = keepUnits(
          chapters()
            .map((f) => fs.readFileSync(f, "utf8").replace(/^\n+|\n+$/g, ""))
            .join("\n"),
        );
        // A link to a chapter that does not exist is a mistake.
        const ids = new Set([...body.matchAll(/id="([\w-]+)"/g)].map((m) => m[1])),
          dead = [...body.matchAll(/href="#([\w-]+)"/g)].map((m) => m[1]).filter((a) => !ids.has(a));
        if (dead.length) throw new Error("links to chapters that do not exist: " + [...new Set(dead)].join(", "));
        return html.replace("<!-- guide:head -->", () => fs.readFileSync(path.join(GUIDE, "chapters/head.html"), "utf8")).replace("<!-- guide:body -->", () => body);
      },
    },
    transform(code, id) {
      if (id.startsWith(GUIDE) && /\.js$/.test(id)) return { code: keepUnits(code), map: null };
    },
    configureServer(server) {
      server.watcher.on("change", (f) => f.startsWith(path.join(GUIDE, "chapters")) && server.ws.send({ type: "full-reload" }));
    },
  };
}

/** The blueprints that the site serves: all .sbp files in public/blueprints. The viewer page gets their names from "virtual:blueprints". */
function blueprints() {
  const DIR = path.join(import.meta.dirname, "public/blueprints"),
    ID = "\0virtual:blueprints",
    list = () =>
      fs
        .readdirSync(DIR, { recursive: true })
        .map((f) => f.split(path.sep).join("/"))
        .filter((f) => f.endsWith(".sbp"))
        .sort()
        .map((f) => ({ name: f.slice(0, -4), config: fs.existsSync(path.join(DIR, f + "cfg")) }));
  return {
    name: "blueprints",
    resolveId: (id) => (id === "virtual:blueprints" ? ID : undefined),
    load: (id) => (id === ID ? `export default ${JSON.stringify(list())}` : undefined),
  };
}

/** The download in the intro: all factory blueprints as files for the game. Each build makes it from the layouts, so the two are always the same. */
function download() {
  const NAME = "factory-blueprints.zip",
    zip = () =>
      // The game keeps the files of a session side by side in one folder.
      zipSync(
        Object.fromEntries(
          factoryItems().flatMap((it) => {
            const blueprint = toBlueprint(it),
              { sbp, sbpcfg } = writeBlueprint(blueprint);
            return [
              [blueprint.name + ".sbp", sbp],
              [blueprint.name + ".sbpcfg", sbpcfg],
            ];
          }),
        ),
      );
  return {
    name: "download",
    configureServer(server) {
      server.middlewares.use("/" + NAME, (_, response) => response.end(zip()));
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: NAME, source: zip() });
    },
  };
}

export default defineConfig({
  // Relative addresses, so that the site works in any folder of any static host.
  base: "./",
  plugins: [guide(), blueprints(), download()],
  build: {
    target: "es2023",
    // The page uses new CSS such as light-dark(). Keep it as it is written.
    cssTarget: "esnext",
    rollupOptions: { input: { index: path.join(import.meta.dirname, "index.html"), viewer: path.join(import.meta.dirname, "viewer.html") } },
  },
});
