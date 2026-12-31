// Draws the parts in the lists of the data files. An entry of such a list is short: ["lamp", x, y, z, direction].
// This file gives each kind of entry its building or its function in the library, and turns the numbers into the options of that.
import { Building, Hypertube, Machine, PowerLine, Railway } from "satisfactory-engine/factory";
import * as LIBRARY from "satisfactory-engine/model";

// The colors that have a shorter name in the data than in the library.
const COLORS = { or: "orange", conc: "concrete", gen: "generator", ext: "extractor", plat: "platform", glassf: "glassFloor" };
const material = (name) => LIBRARY.MATERIALS[COLORS[name] ?? name];
const at = (x, y, z) => ({ at: [x, y, z] });
const turnedAt = (x, y, z, turns) => ({ at: [x, y, z], turns });
const facing = (x, y, z, direction) => ({ at: [x, y, z], direction });
const sign = (facing) => (x, y, z, width, height, text) => ({ at: [x, y, z], width, height, text, facing });

// The name in the data: [the function of the library, the options from the numbers].
const PARTS = {
  b: ["block", (x0, y0, z0, x1, y1, z1, m) => ({ from: [x0, y0, z0], to: [x1, y1, z1], material: material(m) })],
  // The axis of the tube, x or y.
  reg: ["hypertubeRegulator", (x, y, z, axis) => ({ at: [x, y, z], axis })],
  // way is 0 for a tube along x, 1 for a tube along z, and 2 for a tube that goes up.
  ring: ["ring", (x, y, z, m, way = 0) => ({ at: [x, y, z], material: material(m), axis: "xzy"[way] })],
  arrow: ["arrow", facing],
  sign: ["sign", sign("x")],
  // A sign that faces the back.
  signz: ["sign", sign("z")],
  rail: ["railing", (x0, z0, x1, z1, y) => ({ from: [x0, y, z0], to: [x1, y, z1] })],
  ramp: ["ramp", (x, y, z, length, height, width, down, m = "conc") => ({ at: [x, y, z], length, height, width, down: !!down, material: material(m) })],
  frus: ["pillarSupport", (x, y, z, height, bottomWidth, topWidth, m) => ({ at: [x, y, z], height, bottomWidth, topWidth, material: material(m) })],
  dim: ["ruler", (x, z, heights) => ({ at: [x, z], heights })],
  beam: ["beam", (from, to, width, m) => ({ from, to, width, material: material(m) })],
  // A Beam Connector, along the direction of its beam.
  joint: ["beam", (p, way) => ({ from: p.map((v, i) => v - 0.55 * way[i]), to: p.map((v, i) => v + 0.55 * way[i]), width: 1.1, material: material("dark") })],
  // A wall outlet, at both sides of its place. axis is the direction out of the wall.
  outlet: ["box", (x, y, z, axis) => ({ at: [x, y, z], size: [axis === "x" ? 0.4 : 0.8, 0.8, axis === "z" ? 0.4 : 0.8], material: material("power") })],
  quad: ["quad", (a, b, c, d, m) => ({ corners: [a, b, c, d], material: material(m) })],
  man: ["person", at],
};
// The buildings of the game. A direction on the ground is 0 for +x, 1 for +z, 2 for -x and 3 for -z.
const PLATFORMS = { station: "TrainStation", item: "TrainDockingStation", fluid: "TrainDockingStationLiquid" };
const BUILDINGS = {
  coal: (x, y, z, turns) => new Machine("GeneratorCoal", turnedAt(x, y, z, turns)),
  fuel: (x, y, z, turns) => new Machine("GeneratorFuel", turnedAt(x, y, z, turns)),
  ext: (x, y, z, turns) => new Machine("WaterPump", turnedAt(x, y, z, turns)),
  miner: (x, y, z, mark = 1) => new Machine("MinerMk" + mark, at(x, y, z)),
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
  ladder: (x, y, z, length, turns) => new Building("Ladder", { ...turnedAt(x, y, z, turns), length }),
  // The shaft of a Personnel Elevator, and its stops. turns is 0 for a door at +x.
  elev: (x, y, z, length) => new Building("Elevator", { ...at(x, y, z), length }),
  path: (points) => new Hypertube(points),
  // A branch, with the direction of each opening. They are 120 degrees apart, and one of them goes to +z without a turn.
  split: (x, y, z, [[dx, , dz]]) => new Building("HyperTubeJunction", turnedAt(x, y, z, 1 - Math.atan2(dz, dx) / (Math.PI / 2))),
  rails: (points) => new Railway(points),
  car: (x, y, z, engine) => new Building(engine ? "Locomotive" : "FreightWagon", at(x, y, z)),
  wire: (from, to) => new PowerLine(from, to),
  estop: (x, y, z, turns) => new Building("ElevatorFloorStop", turnedAt(x, y, z, turns)),
};

/** Draw one entry of a list in a group of the model. */
const drawPart = (model, group, kind, ...numbers) => {
  if (BUILDINGS[kind]) return void BUILDINGS[kind](...numbers).draw(model, { group });
  const [name, options] = PARTS[kind];
  LIBRARY[name](group, options(...numbers));
};

export { drawPart };
