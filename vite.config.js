import fs from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";
import { defineConfig } from "vite";
import { pack } from "./tools/factory.mjs";
import { CHAINED, DOWNLOADS, FACTORY } from "./tools/folders.mjs";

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

/** The files in blueprints/factory and blueprints/chained for the models. The page imports them as #factory. */
function factory() {
  const id = "\0factory";
  return {
    name: "factory",
    enforce: "pre",
    resolveId: (name) => (name === "#factory" ? id : undefined),
    load: (name) => (name === id ? `export default JSON.parse(${JSON.stringify(JSON.stringify(pack()))})` : undefined),
    configureServer(server) {
      server.watcher.add([FACTORY, CHAINED]);
      server.watcher.on("change", (f) => {
        if (![FACTORY, CHAINED].some((dir) => f.startsWith(dir))) return;
        const module = server.moduleGraph.getModuleById(id);
        if (module) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: "full-reload" });
      });
    },
  };
}

/** The downloads in the intro: a zip for each set in DOWNLOADS, with its files side by side as in the folder of the game, and the categories for them. */
function download() {
  const CATEGORIES = "categories.json",
    categories = () => fs.readFileSync(path.join(import.meta.dirname, "blueprints", CATEGORIES)),
    zip = ({ folders }) => zipSync(Object.fromEntries(folders.flatMap((dir) => fs.readdirSync(dir).map((f) => [f, new Uint8Array(fs.readFileSync(path.join(dir, f)))]))));
  return {
    name: "download",
    transformIndexHtml: (html) =>
      html.replace("<!-- guide:downloads -->", DOWNLOADS.map(({ name, about, file }) => `<li><a href="./${file}" download>${name}</a><span>${about}</span></li>`).join("\n")),
    configureServer(server) {
      for (const set of DOWNLOADS) server.middlewares.use("/" + set.file, (_, response) => response.end(zip(set)));
      server.middlewares.use("/" + CATEGORIES, (_, response) => response.end(categories()));
    },
    generateBundle() {
      for (const set of DOWNLOADS) this.emitFile({ type: "asset", fileName: set.file, source: zip(set) });
      this.emitFile({ type: "asset", fileName: CATEGORIES, source: categories() });
    },
  };
}

export default defineConfig({
  // Relative addresses, so that the site works in any folder of any static host.
  base: "./",
  plugins: [guide(), factory(), download()],
  build: {
    target: "es2023",
    // The page uses new CSS such as light-dark(). Keep it as it is written.
    cssTarget: "esnext",
  },
});
