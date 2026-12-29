// The blueprints that are not for a recipe, as files for the game. Those of the General part and the Belt Elevators are lists of buildings here. All others come from
// the parts of their model (from-model.mjs). The places are the same as in the model of the guide: 0 is a corner of the piece, on the ground.
// The directions and the origins of the buildings are measured in a save of the owner.
import { iconOf, roundedSpline } from "satisfactory-blueprint-viewer/blueprint";
import { FLOOR } from "../src/guide/data/91-storage.js";
import { ELEVATOR } from "../src/guide/data/958-elevator.js";
import { PIECES, versionsOf } from "../src/guide/data/98-chapters.js";
import { FOLDERS, saveAs } from "../src/guide/data/93-folders.js";
import { flip } from "../src/guide/data/9-trains.js";
import { apart } from "./faces.mjs";
import { buildingsOf } from "./from-model.mjs";
import { along, both, join, minus, quarter, size } from "./geometry.mjs";

const TILE = 8,
  WALL = 1, // The game puts what is on a wall 0.5 m from its middle.
  range = (n, from = 0, step = 1) => Array.from({ length: n }, (_, i) => from + i * step);

/** What a piece can add. Each one takes the place of the building in the piece. */
function builder() {
  const buildings = [],
    add = (type, position, turn = 0, more = {}) => {
      const b = { id: `${type} ${buildings.length}`, type, position, rotation: Array.isArray(turn) ? turn : quarter(turn), scale: [1, 1, 1], ...more };
      buildings.push(b);
      return b;
    },
    beam = (from, to, type = "Beam_Painted") => {
      const way = minus(to, from);
      return add(type, from, along(way), { length: +size(way).toFixed(4) });
    };
  return {
    buildings,
    add,
    beam,
    metal: (from, to) => beam(from, to, "Beam"),
    /** Foundations over an area of whole tiles. top is the height of the floor. */
    floor: (w, l, top, type = "Foundation_8x1_01", h = 1) => range(w / TILE).forEach((i) => range(l / TILE).forEach((k) => add(type, [TILE * i + 4, top - h / 2, TILE * k + 4]))),
    /** Modern Railings of 4 m along x, or along z. */
    railX: (x, z, y, n) => range(n).forEach((i) => add("Railing_01", [x + 2 + 4 * i, y, z], 1)),
    railZ: (x, z, y, n) => range(n).forEach((i) => add("Railing_01", [x, y, z + 2 + 4 * i])),
    /** A power pole, with a power line to each of these. */
    power: (at, ...users) => {
      const pole = add("PowerPoleMk1", at);
      for (const b of users) add("PowerLine", [0, 0, 0], 0, { wire: [pole.id, b.id] });
    },
  };
}

/** A pillar of 16 m with a beam on it, for the Flood Light and the Sign Tower. */
function mast({ add, beam, floor }) {
  floor(8, 8, 1);
  add("PillarBase_Small", [4, 2, 4]);
  for (const y of range(4, 3, 4)) add("Pillar_Small_Metal", [4, y, 4]);
  beam([0, 17, 4], [8, 17, 4]);
}
/** The edge of a yard, 16 m, with the low wall. */
function yardEdge({ add, beam, floor }) {
  floor(16, 8, 4, "Foundation_Concrete_8x4", 4);
  for (const x of range(4, 2, 4)) add("Concrete_Barrier_01", [x, 4, 0.5], 1);
  beam([0, 3.6, 0.5], [16, 3.6, 0.5]);
}
/** The corner of a yard, with the low wall on two sides. */
function yardCorner({ add, beam, floor }) {
  floor(8, 8, 4, "Foundation_Concrete_8x4", 4);
  for (const q of [2, 6]) {
    add("Concrete_Barrier_01", [q, 4, 0.5], 1);
    // A little lower, because the tops of two barriers would flicker where they cross.
    add("Concrete_Barrier_01", [0.5, 3.98, q]);
  }
  // Both beams go around the corner and come out of the floor as far as those of the edges, so that no gap stays.
  beam([-0.03, 3.6, 0.47], [8, 3.6, 0.47]);
  beam([0.47, 3.6, -0.03], [0.47, 3.6, 8]);
}
/** The corner where the edge of a yard turns outward. The barrier is a little lower than the ones of the edges, which it crosses. */
function yardInner({ add, floor }) {
  floor(8, 8, 4, "Foundation_Concrete_8x4", 4);
  add("Concrete_Barrier_01", [0, 3.95, 0], -0.5);
}
/** The four angled beams of a big pillar. */
const CORNERS = [1, -1].flatMap((i) => [1, -1].map((k) => [i, k]));

// The keys are those of the pieces, and icon is a building.
const GENERAL = {
  leg: {
    icon: "PillarMiddle",
    build({ add, beam, floor }) {
      floor(8, 8, 1);
      // The last pillar of a stack goes into the one below it, because there are only 14 m between the floors.
      for (const z of [1, 7]) for (const y of [3, 7, 11, 13]) add("Pillar_Small_Metal", [4, y, z]);
      beam([4, 1.6, 2], [4, 14.4, 6]);
      beam([4, 1.6, 6], [4, 14.4, 2]);
      floor(8, 8, 16);
    },
  },
  fpillar: {
    icon: "PillarMiddle",
    build({ add, beam, metal, floor }) {
      add("PillarMiddle", [8, 2, 8]);
      // The wide side is up.
      add("PillarBase", [8, 6, 8], [1, 0, 0, 0]);
      for (const [i, k] of CORNERS) metal([8 + 2 * i, 0.9, 8 + 2 * k], [8 + 7 * i, 7.6, 8 + 7 * k]);
      // All four go around the corners and come a little out of the floor, so that no gap stays.
      for (const q of [0.47, 15.53]) {
        beam([-0.03, 8, q], [16.03, 8, q]);
        beam([q, 8, -0.03], [q, 8, 16.03]);
      }
      floor(16, 16, 9);
    },
  },
  middle: {
    icon: "PillarMiddle",
    build({ add, beam }) {
      for (const y of [2, 6]) add("PillarMiddle", [8, y, 8]);
      for (const q of [5.5, 10.5]) {
        beam([5, 7, q], [11, 7, q]);
        beam([q, 7, 6], [q, 7, 10]);
      }
      for (const x of [5.6, 10.4]) beam([x, 0.4, 6.2], [x, 7, 9.8]);
    },
  },
  bottom: {
    icon: "PillarBase",
    build({ add, beam }) {
      add("PillarBase", [8, 2, 8]);
      add("PillarMiddle", [8, 6, 8]);
      for (const [i, k] of CORNERS) beam([8 + 7.3 * i, 0.3, 8 + 7.3 * k], [8 + 2 * i, 7.4, 8 + 2 * k]);
    },
  },
  ftruss: {
    icon: "Beam",
    build({ beam, metal, floor }) {
      for (const z of [0.5, 7.5]) {
        beam([0, 8, z], [16, 8, z]);
        metal([0, 4, z], [16, 4, z]);
        for (const x of [0.5, 15.5]) metal([x, 4, z], [x, 8, z]);
        metal([1, 4.4, z], [8, 7.6, z]);
        metal([15, 4.4, z], [8, 7.6, z]);
      }
      for (const x of [0.5, 15.5]) metal([x, 4, 1], [x, 4, 7]);
      floor(16, 8, 9);
    },
  },
  fbase: {
    icon: "Wall_Concrete_8x4",
    build({ add, beam, metal, floor }) {
      for (const x of [4, 12]) for (const y of [0, 4]) add("Wall_Concrete_8x4", [x, y, 1.25], 1);
      for (const x of [0.5, 8.5]) metal([x, 0, 0.5], [x, 8, 0.5]);
      beam([0, 8, 0.5], [16, 8, 0.5]);
      floor(16, 8, 9);
    },
  },
  yedge: { icon: "Concrete_Barrier_01", build: yardEdge },
  yedgelit: {
    icon: "StreetLight",
    build(b) {
      yardEdge(b);
      b.add("StreetLight", [8, 4, 1]);
    },
  },
  ycorner: { icon: "Concrete_Barrier_01", build: yardCorner },
  ycornerlit: {
    icon: "StreetLight",
    build(b) {
      yardCorner(b);
      // The arm goes in at 45 degrees.
      b.add("StreetLight", [1.6, 4, 1.6], 0.5);
    },
  },
  yinner: { icon: "Concrete_Barrier_01", build: yardInner },
  yinnerlit: {
    icon: "StreetLight",
    build(b) {
      yardInner(b);
      b.add("StreetLight", [1.2, 4, 1.2], 0.5);
    },
  },
  yopen: {
    icon: "Beam_Painted",
    build({ beam, floor }) {
      floor(8, 8, 4, "Foundation_Concrete_8x4", 4);
      beam([0, 3.6, 0.5], [8, 3.6, 0.5]);
    },
  },
  walk: {
    icon: "WalkwayStraight",
    build({ add, floor, railX }) {
      floor(16, 8, 1, "FoundationGlass_01");
      for (const z of [0, 8]) railX(0, z, 1, 4);
      add("StreetLight", [8, 1, 1]);
    },
  },
  wturn: {
    icon: "WalkwayTrun",
    build({ add, floor, railX, railZ }) {
      floor(8, 8, 1, "FoundationGlass_01");
      railX(0, 0, 1, 2);
      railZ(8, 0, 1, 2);
      add("StreetLight", [7, 1, 1], 3);
    },
  },
  wcross: {
    icon: "WalkwayCross",
    build({ add, beam, floor }) {
      floor(8, 8, 1, "FoundationGlass_01");
      for (const [x, z] of [[0.5, 0.5], [7.5, 7.5], [0.5, 7.5]]) beam([x, 1, z], [x, 2, z]); // prettier-ignore
      add("StreetLight", [7.3, 1, 0.7]);
      add("StandaloneWidgetSign_Medium", [6.1, 4.2, 0.9]);
    },
  },
  wramp: {
    icon: "WalkwayRamp",
    build({ add }) {
      for (const x of [4, 12]) {
        add("Foundation_Concrete_8x1", [x, 0.5, 4]);
        // The high side of a ramp is at -x.
        add("Ramp_Concrete_8x2", [x, x / 4 + 1, 4], 2);
      }
      add("Foundation_Concrete_8x2", [12, 2, 4]);
      const up = along([4, 1, 0]);
      for (const z of [0, 8]) for (const x of range(4, 2, 4)) add("Railing_01", [x, 1 + x / 4, z], both(up, quarter(1)));
    },
  },
  stairs: {
    icon: "CatwalkStairs",
    build({ add, metal }) {
      for (const x of [0.5, 7.5]) for (const z of [0.5, 15.5]) metal([x, 0, z], [x, 16, z]);
      // A corner has a railing on two sides, so the landings let you turn around. A T has one on one side, for the way in.
      add("CatwalkT", [2, 1, 2], 2);
      add("CatwalkT", [6, 1, 2]);
      add("CatwalkCorner", [2, 9, 2], 1);
      add("CatwalkCorner", [6, 9, 2]);
      for (const y of [5, 13]) {
        add("CatwalkCorner", [2, y, 14], 2);
        add("CatwalkCorner", [6, y, 14], 3);
      }
      // Four flights of two ramps. A ramp goes up along its x, and its origin is at the low end.
      range(4).forEach((i) => {
        for (const n of [0, 1]) add("CatwalkRamp", [i % 2 ? 6 : 2, 1 + 4 * i + 2 * n, i % 2 ? 10 - 4 * n : 6 + 4 * n], i % 2 ? 1 : 3);
      });
    },
  },
  lamppost: {
    icon: "StreetLight",
    build({ add, floor }) {
      floor(8, 8, 1);
      add("StreetLight", [4, 1, 1]);
    },
  },
  floodmast: {
    icon: "FloodlightWall",
    build(b) {
      mast(b);
      b.add("Wall_Concrete_8x4", [4, 17, 4], 1);
      b.beam([0, 21, 4], [8, 21, 4]);
      b.power([7, 1, 7], ...[1, -1].map((side) => b.add("FloodlightWall", [4, 20.2, 4 + (side * WALL) / 2], side > 0 ? 3 : 1)));
    },
  },
  tower: {
    icon: "StandaloneWidgetSign_Large",
    build(b) {
      mast(b);
      b.add("Wall_Concrete_8x4", [4, 17, 4], 1);
      for (const y of [21, 22]) b.add("Wall_Concrete_8x1", [4, y, 4], 1);
      b.beam([0, 23, 4], [8, 23, 4]);
      for (const side of [1, -1]) b.add("StandaloneWidgetSign_Large", [4, 19, 4 + (side * WALL) / 2], side > 0 ? 0 : 2);
      b.power([7, 1, 7], b.add("FloodlightWall", [4, 22.2, 4 + WALL / 2], 3));
    },
  },
};

/** The Belt Elevator for n belts. The model (958-elevator.js) says why it has this form. All belts are Mk.1, as in the factory blueprints. */
const elevator = (n) => ({
  icon: "ConveyorLiftMk1",
  build({ add, beam, metal, floor }) {
    const { IN, OUT, MIDDLE, lanes } = ELEVATOR,
      line = (type, at, turn, more) => add(type, at, turn, { ends: [], ...more }),
      lift = (x, z, from, to, turn, more) => line("ConveyorLiftMk1", [x, from, z], turn, { top: [0, to - from, 0], ...more });
    for (const x of [0.5, 7.5]) for (const z of [0.5, 7.5]) metal([x, 0, z], [x, FLOOR - 1, z]);
    for (const z of [0.5, 7.5]) beam([1, MIDDLE - 1, z], [7, MIDDLE - 1, z]);
    beam([4, MIDDLE - 1, 1], [4, MIDDLE - 1, 7]);
    floor(8, 8, FLOOR);
    for (const z of lanes[n]) {
      const inFloor = FLOOR - 0.5,
        hole = add("FoundationPassthrough_Lift", [OUT, inFloor, z], 0, { length: 1 }),
        spline = roundedSpline([[0, 0, 0], [OUT - IN, 0, 0]]), // prettier-ignore
        // A lift is open toward its +x: the first one toward -x, where the belts come from, and the second one toward +x.
        first = lift(IN, z, 1, MIDDLE, 2),
        back = line("ConveyorBeltMk1", [IN, MIDDLE, z], 0, { spline, path: spline.map((p) => p.at) }),
        // A lift stops at a floor hole, and another one goes on from there.
        second = lift(OUT, z, MIDDLE, inFloor, 0, { holes: [undefined, hole.id] }),
        last = lift(OUT, z, inFloor, FLOOR + 1, 0, { holes: [hole.id] });
      for (const [a, b] of [[first, back], [back, second], [second, last]]) join(a, "ConveyorAny1", b, "ConveyorAny0"); // prettier-ignore
    }
  },
});

/**
 * The pieces that have a file from their model: all that the Folders chapter lists, but not those above. A Utility Bridge has a file with 1, 2 and 3 belts. The card in the
 * guide has many more versions of it, and a menu with a file for each of them would be too long. The Hub pieces are blueprints that the owner built in the game, so a
 * file from here would take the place of a better one.
 */
export const NO_FILE = ["court", "shop", "deckup", "gate"];
const BRIDGES = ["ubridge", "ubshort", "ubup", "ubdown", "ubcorner", "ubentry", "ubexit"],
  MODELS = FOLDERS.flatMap(([, , , subs]) => Object.values(subs).flatMap((list) => (Array.isArray(list) ? [] : Object.keys(list))))
    .filter((key) => !(key in GENERAL) && key !== "elevator" && !NO_FILE.includes(key))
    .flatMap((key) => (BRIDGES.includes(key) ? [1, 2, 3].map((belts) => PIECES[key].make(belts)) : [PIECES[key]]));
/** What goes on a floor that the player builds first has none in its file. */
const withoutFloor = (buildings) =>
  buildings.filter((b) => !b.type.startsWith("Foundation_")).map((b) => (b.type === "PowerLine" ? b : { ...b, position: b.position.with(1, b.position[1] - 1) }));

/** Floors in the Concrete material with the FICSIT Foundation Swatch, as the owner wants them in a mine. */
const inConcrete = (buildings) =>
  buildings.map((b) => (b.type.startsWith("Foundation_8x") ? { ...b, type: b.type.replace(/_01$/, "").replace("Foundation", "Foundation_Concrete"), paint: "Slot16" } : b));

const APART = 0.04;
/**
 * The Factory Roof stands on the beams at the top of the walls, in the same place. Thus those beams go out and up a little, and the lowest beams of the roof get shorter and go to the
 * side, so that no faces of two blueprints share a plane (faces.mjs only looks at one blueprint).
 */
const forRoof = (key, buildings) =>
  buildings.map((b) => {
    const [x, y, z] = b.position;
    if (key === "froof" && b.type === "Beam" && b.length > 8) return { ...b, position: [x - APART, y - APART, z + 1.5 * APART], length: b.length - 3 * APART };
    if (!["fwall", "fgate", "fcorner"].includes(key) || b.type !== "Beam_Painted" || y !== FLOOR) return b;
    // The outer edge is at 0. A beam along x has its middle at 0.5 on z, and the other way around.
    return { ...b, position: [x === 0.5 ? x - APART : x, y + APART, z === 0.5 ? z - APART : z] };
  });

/** The width and the depth of a piece. */
const sizeOf = (piece) => piece.size.match(/\d+/g).slice(0, 2).map(Number);
/** A file for each piece, and for both sides of a piece that a player can't flip. */
const sidesOf = (piece) => (piece.flip ? [["Right", piece], ["Left", flip(piece)]] : [[undefined, piece]]); // prettier-ignore
const ALL = [
  ...[...Object.entries(GENERAL).map(([key, how]) => [PIECES[key], how]), ...versionsOf(PIECES.elevator).map((piece) => [piece, elevator(...piece.version)])].map(
    ([piece, { icon, build }]) => {
      const b = builder();
      build(b);
      return { piece, icon, buildings: apart(b.buildings) };
    },
  ),
  ...MODELS.flatMap((piece) =>
    sidesOf(piece).map(([side, { p }]) => ({
      piece,
      side,
      buildings: apart(
        forRoof(
          Object.keys(PIECES).find((key) => PIECES[key] === piece),
          (piece.yourFloor ? withoutFloor : piece.concrete ? inConcrete : (b) => b)(buildingsOf(p, (key) => PIECES[key], sizeOf(piece))),
        ),
      ),
    })),
  ),
];

/** The numbers of the icons that the cards name. */
const ICONS = {
  "AWESOME Sink": "ResourceSink",
  "Block Signal": "RailroadBlockSignal",
  "Coal-Powered Generator": "GeneratorCoal",
  "Conveyor Belt": "ConveyorBeltMk1",
  "Conveyor Lift": "ConveyorLiftMk1",
  "Conveyor Merger": "ConveyorAttachmentMerger",
  "Conveyor Splitter": "ConveyorAttachmentSplitter",
  "Fluid Freight Platform": "TrainDockingStationLiquid",
  "Frame Window": "Wall_Concrete_8x4_Window_02",
  "Freight Platform": "TrainDockingStation",
  "Fuel-Powered Generator": "GeneratorFuel",
  "Hypertube Entrance": "PipeHyperStart",
  "Hypertube Support": "PipeHyperSupport",
  "Industrial Fluid Buffer": "IndustrialTank",
  "Industrial Storage Container": "StorageContainerMk2",
  "Metal Beam": "Beam",
  "Miner Mk.1": "MinerMk1",
  "Modern Railing": "Railing_01",
  "Painted Beam": "Beam_Painted",
  "Path Signal": "RailroadPathSignal",
  "Power Pole": "PowerPoleMk1",
  "Power Shard": "PipeHyperSupport",
  Railway: "RailroadTrack",
  Ramp: "Ramp_8x1_01",
  Sign: "StandaloneWidgetSign_Large",
  "Small Metal Pillar": "Pillar_Small_Metal",
  "Smart Splitter": "ConveyorAttachmentSplitterSmart",
  "Catwalk Stairs": "CatwalkStairs",
  "Train Station": "TrainStation",
};

/** The blueprints that are not for a recipe: for each one its piece, its folder, and the blueprint. */
export const generalBlueprints = () =>
  ALL.map(({ piece, side, icon, buildings }) => {
    const { name, text, code, folder, icon: iconName } = saveAs(piece, side),
      [w, l, h] = piece.size.match(/\d+/g).map(Number),
      designer = [4, 5].find((n) => Math.max(w, l) <= n * TILE),
      type = icon ?? ICONS[iconName],
      // The middle of the designer is at 0. The floors stay on its grid.
      move = [w, l].map((v) => TILE * (Math.ceil((designer - Math.ceil(v / TILE)) / 2) - designer / 2));
    if (!designer || !type || h > 40) throw new Error(`${name} has no designer or no icon: ${iconName}`);
    for (const q of buildings) q.position = [q.position[0] + move[0], q.position[1], q.position[2] + move[1]];
    return {
      piece,
      folder,
      blueprint: { name, description: text.join("\n"), color: code, icon: iconOf(`Build_${type}`), designer: [designer, designer, designer], cost: [], buildings, gameBuild: 0 },
    };
  });
