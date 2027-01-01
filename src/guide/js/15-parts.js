// Draws the parts in the lists of the data files. An entry of such a list is short: ["lamp", x, y, z, direction].
// This file gives each kind of entry its building or its function in the library, and turns the numbers into the options of that.
import { Beam, Building, Extractor, Generator, Hypertube, PowerLine, Railway, Sign } from "satisfactory-engine/factory";
import * as LIBRARY from "satisfactory-engine/model";

// The colors that have a shorter name in the data than in the library.
const COLORS = { or: "primary", slate: "secondary", conc: "concrete", gen: "generator", ext: "extractor", plat: "platform", glassf: "glassFloor" };
const material = (name) => LIBRARY.MATERIALS[COLORS[name] ?? name];
const at = (x, y, z) => ({ at: [x, y, z] });
const turnedAt = (x, y, z, turns) => ({ at: [x, y, z], turns });
const facing = (x, y, z, direction) => ({ at: [x, y, z], direction });

// The name in the data: [the function of the library, the options from the numbers].
const PARTS = {
  b: ["block", (x0, y0, z0, x1, y1, z1, m) => ({ from: [x0, y0, z0], to: [x1, y1, z1], material: material(m) })],
  // The axis of the tube, x or y.
  reg: ["hypertubeRegulator", (x, y, z, axis) => ({ at: [x, y, z], axis })],
  // way is 0 for a tube along x, 1 for a tube along z, and 2 for a tube that goes up.
  ring: ["ring", (x, y, z, m, way = 0) => ({ at: [x, y, z], material: material(m), axis: "xzy"[way] })],
  arrow: ["arrow", facing],
  ramp: ["ramp", (x, y, z, length, height, width, down, m = "conc") => ({ at: [x, y, z], length, height, width, down: !!down, material: material(m) })],
  dim: ["ruler", (x, z, heights) => ({ at: [x, z], heights })],
  // A wall outlet, at both sides of its place. axis is the direction out of the wall.
  outlet: ["box", (x, y, z, axis) => ({ at: [x, y, z], size: [axis === "x" ? 0.4 : 0.8, 0.8, axis === "z" ? 0.4 : 0.8], material: material("power") })],
  quad: ["quad", (a, b, c, d, m) => ({ corners: [a, b, c, d], material: material(m) })],
  man: ["person", at],
};
// The buildings of the game. A direction on the ground is 0 for +x, 1 for +z, 2 for -x and 3 for -z.
// The signs of the game, by their size in the data.
const SIGNS = { "8 4": "Large", "2 1": "Medium", "1.6 1.1": "Medium", "4 0.5": "SmallVeryWide" };
const sign = (turns) => (x, y, z, width, height, text) => new Sign({ ...turnedAt(x, y, z, turns), size: SIGNS[`${width} ${height}`], text });
const PLATFORMS = { station: "TrainStation", item: "TrainDockingStation", fluid: "TrainDockingStationLiquid" };
const BUILDINGS = {
  coal: (x, y, z, turns) => new Generator("GeneratorCoal", turnedAt(x, y, z, turns)),
  fuel: (x, y, z, turns) => new Generator("GeneratorFuel", turnedAt(x, y, z, turns)),
  ext: (x, y, z, turns) => new Extractor("WaterPump", turnedAt(x, y, z, turns)),
  miner: (x, y, z, mark = 1) => new Extractor("MinerMk" + mark, at(x, y, z)),
  plat: (x, y, z, turns, kind = "station") => new Building(PLATFORMS[kind], turnedAt(x, y, z, turns)),
  cont: (x, y, z) => new Building("StorageContainerMk2", at(x, y, z)),
  sink: (x, y, z) => new Building("ResourceSink", turnedAt(x, y, z, 2)),
  hq: (x, y, z) => new Building("TradingPost", at(x, y, z)),
  depot: (x, y, z) => new Building("CentralStorage", at(x, y, z)),
  tank: (x, y, z) => new Building("IndustrialTank", at(x, y, z)),
  sig: (x, y, z, path, direction = 0) => new Building(path ? "RailroadPathSignal" : "RailroadBlockSignal", turnedAt(x, y, z, -direction)),
  // Without a turn, its light goes to +z.
  lamp: (x, y, z, direction = 0) => new Building("StreetLight", turnedAt(x, y, z, 1 - direction)),
  flood: (x, y, z) => new Building("FloodlightWall", turnedAt(x, y, z, -1)),
  pole: (x, y, z) => new Building("PowerPoleMk1", at(x, y, z)),
  ladder: (x, y, z, height, turns) => new Building("Ladder", { ...turnedAt(x, y, z, turns), height }),
  // The shaft of a Personnel Elevator, and its stops. turns is 0 for a door at +x.
  elev: (x, y, z, height) => new Building("Elevator", { ...at(x, y, z), height }),
  path: (points) => new Hypertube(points),
  // A branch, with the direction of each opening. They are 120 degrees apart, and one of them goes to +z without a turn.
  split: (x, y, z, [[dx, , dz]]) => new Building("HyperTubeJunction", turnedAt(x, y, z, 1 - Math.atan2(dz, dx) / (Math.PI / 2))),
  rails: (points) => new Railway(points),
  car: (x, y, z, engine) => new Building(engine ? "Locomotive" : "FreightWagon", at(x, y, z)),
  wire: (from, to) => new PowerLine(from, to),
  // A sign that faces +x, and one that faces the back.
  sign: sign(1),
  signz: sign(0),
  // A beam is 1 m thick in the game. A thin one is the rail of stairs, which goes up with them.
  beam: (from, to, width, m) =>
    width > 0.5 ? new Beam(from, to, { type: m === "or" ? "Beam_Painted" : "Beam" }) : { draw: (_, { group }) => LIBRARY.bar(group, { from, to, width, material: material(m) }) },
  // A Beam Connector, along the direction of its beam.
  joint: (p, way) => new Building("Beam_Connector", { at: p, rotation: new Beam([0, 0, 0], way).rotation }),
  // A Big Pillar Support, which is 4 m high. Without a turn, its wide side is down.
  frus: (x, y, z, height, bottom, top) => new Building("PillarBase", { at: [x, y + height / 2, z], rotation: top > bottom ? [1, 0, 0, 0] : [0, 0, 0, 1] }),
  // Railings are 4 m long, thus those in a row can overlap a little.
  rail: (x0, z0, x1, z1, y) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 4));
    return Array.from({ length: n }, (_, i) => (i + 0.5) / n).map((k) => new Building("Railing_01", turnedAt(x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k, x0 === x1 ? 0 : 1)));
  },
  estop: (x, y, z, turns) => new Building("ElevatorFloorStop", turnedAt(x, y, z, turns)),
};

/** Draw one entry of a list in a group of the model. */
const drawPart = (model, group, kind, ...numbers) => {
  if (BUILDINGS[kind]) {
    for (const building of [BUILDINGS[kind](...numbers)].flat()) building.draw(model, { group });
    return;
  }
  const [name, options] = PARTS[kind];
  LIBRARY[name](group, options(...numbers));
};

export { drawPart };
