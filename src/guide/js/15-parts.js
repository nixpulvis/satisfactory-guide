// Draws the parts in the lists of the data files. An entry of such a list is short: ["lamp", x, y, z, direction].
// This file gives each kind of entry its function in the library, and turns the numbers into the options of that function.
import * as LIBRARY from "satisfactory-blueprint-viewer/model";

// The colors that have a shorter name in the data than in the library.
const COLORS = { or: "orange", conc: "concrete", gen: "generator", ext: "extractor", plat: "platform", glassf: "glassFloor" };
const material = (name) => LIBRARY.MAT[COLORS[name] ?? name];
const at = (x, y, z) => ({ at: [x, y, z] });
const turnedAt = (x, y, z, turns) => ({ at: [x, y, z], turns });
const facing = (x, y, z, direction) => ({ at: [x, y, z], direction });
const sign = (facing) => (x, y, z, width, height, text) => ({ at: [x, y, z], width, height, text, facing });

// The name in the data: [the function of the library, the options from the numbers].
const PARTS = {
  split4: ["splitter", at],
  merge4: ["splitter", at],
  coal: ["coalGenerator", turnedAt],
  fuel: ["fuelGenerator", turnedAt],
  ext: ["waterExtractor", turnedAt],
  miner: ["miner", (x, y, z, mark) => ({ at: [x, y, z], mark })],
  b: ["block", (x0, y0, z0, x1, y1, z1, m) => ({ from: [x0, y0, z0], to: [x1, y1, z1], material: material(m) })],
  path: ["hypertube", (points) => ({ points })],
  // The axis of the tube, x or y.
  reg: ["hypertubeRegulator", (x, y, z, axis) => ({ at: [x, y, z], axis })],
  // A branch or a junction, with the direction of each opening.
  split: ["hypertubeJunction", (x, y, z, openings) => ({ at: [x, y, z], openings })],
  // way is 0 for a tube along x, 1 for a tube along z, and 2 for a tube that goes up.
  ring: ["ring", (x, y, z, m, way = 0) => ({ at: [x, y, z], material: material(m), axis: "xzy"[way] })],
  arrow: ["arrow", facing],
  sign: ["sign", sign("x")],
  // A sign that faces the back.
  signz: ["sign", sign("z")],
  rail: ["railing", (x0, z0, x1, z1, y) => ({ from: [x0, y, z0], to: [x1, y, z1] })],
  rails: ["railway", (points) => ({ points })],
  plat: ["trainPlatform", (x, y, z, turns, kind) => ({ at: [x, y, z], turns, kind })],
  cont: ["industrialContainer", at],
  sink: ["awesomeSink", at],
  hq: ["hub", at],
  depot: ["dimensionalDepot", at],
  tank: ["fluidBuffer", at],
  car: ["trainCar", (x, y, z, engine) => ({ at: [x, y, z], engine: !!engine })],
  sig: ["trainSignal", (x, y, z, path, direction) => ({ at: [x, y, z], kind: path ? "path" : "block", direction })],
  ramp: ["ramp", (x, y, z, length, height, width, down, m = "conc") => ({ at: [x, y, z], length, height, width, down: !!down, material: material(m) })],
  frus: ["pillarSupport", (x, y, z, height, bottomWidth, topWidth, m) => ({ at: [x, y, z], height, bottomWidth, topWidth, material: material(m) })],
  dim: ["ruler", (x, z, heights) => ({ at: [x, z], heights })],
  lamp: ["streetLight", facing],
  flood: ["floodlight", at],
  pole: ["powerPole", (x, y, z, height) => ({ at: [x, y, z], height })],
  beam: ["beam", (from, to, width, m) => ({ from, to, width, material: material(m) })],
  // A Beam Connector, along the direction of its beam.
  joint: ["beam", (p, way) => ({ from: p.map((v, i) => v - 0.55 * way[i]), to: p.map((v, i) => v + 0.55 * way[i]), width: 1.1, material: material("dark") })],
  ladder: ["ladder", (x, y, z, height, turns) => ({ at: [x, y, z], height, turns })],
  outlet: ["wallOutlet", (x, y, z, axis) => ({ at: [x, y, z], axis })],
  wire: ["wire", (from, to) => ({ from, to })],
  quad: ["quad", (a, b, c, d, m) => ({ corners: [a, b, c, d], material: material(m) })],
  man: ["person", at],
  // The shaft of a Personnel Elevator, and its stops. turns is 0 for a door at +x.
  elev: ["elevatorShaft", (x, y, z, height) => ({ at: [x, y, z], height })],
  estop: ["elevatorStop", turnedAt],
};

/** Draw one entry of a list in a group. */
const drawPart = (group, kind, ...numbers) => {
  const [name, options] = PARTS[kind];
  LIBRARY[name](group, options(...numbers));
};

export { drawPart };
