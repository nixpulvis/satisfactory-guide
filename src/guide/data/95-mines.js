import { Extractor, Machine } from "satisfactory-engine/factory";
import { inFoundations } from "./1-blueprints.js";
import { around } from "./94-buildings.js";
import { TOP, TOPT } from "./9-trains.js";
import { speedWith } from "./4-lanes.js";
import { GENERAL } from "./92-general.js";
import { tiles } from "./7-hypertubes.js";

// The pieces for a mine. They are a part of GENERAL.
// A miner is always on the middle of its node, thus it is not on the grid. It only turns with the foundations below it. Thus the pieces have room for a miner that is up to 4 m off, in each direction.
// x goes across, and the belt goes toward +z. The middle of the node must be in the orange square: x 4 to 12, z 6 to 14.
// A miner of each mark is 6 m wide. From the middle of its node it goes 5 m back and 9 m forward, and its belt starts 8 m forward. These values come from the game files.
{
  const MID = [8, 10],
    ROOM = 4,
    // The power of a miner at 100%, which is the same for each ore.
    powerOf = (mark) => new Extractor(`MinerMk${mark}`, { item: new Extractor(`MinerMk${mark}`).items[0] }).consumption,
    SHOP = "From the AWESOME Shop";
  // The parts of the Mine Frame. The last one is the power line of the lamp. It is exactly 24 m long, thus its posts stand on the edges of 2 x 3 foundations and in the middle (the owner, 2026-12-30).
  const FRAME = [
    ...[0, 15].flatMap((x) => [
      ...[0, 11.5, 23].map((z) => ["b", x, 0, z, x + 1, 15, z + 1, "slate"]),
      ["b", x, 14.5, 0, x + 1, 15.5, 24, "or"],
      ...[1, 12.5].map((z) => ["b", x, 7.5, z, x + 1, 8.5, z + 10.5, "slate"]),
      // The diagonals are only above the head of a person, thus you can walk in from the sides.
      ["beam", [x + 0.5, 8.9, 0.6], [x + 0.5, 14.1, 12], 0.8, "slate"],
      ["beam", [x + 0.5, 14.1, 12], [x + 0.5, 8.9, 23.4], 0.8, "slate"],
    ]),
    ...[0, 23].map((z) => ["b", 1, 14.5, z, 15, 15.5, z + 1, "or"]),
    // A Beam Connector at each place where level beams meet a post (the owner, 2026-12-30).
    ...[0.5, 15.5].flatMap((x) => [...[8, 15].flatMap((y) => [0.5, 12, 23.5].map((z) => [x, y, z])), [x, 10, 23.5]]).map((at) => ["joint", at, [0, 1, 0]]),
    // The sign is high above the front of a miner, in a frame of its own: a beam on each of its four sides (the owner, 2026-12-30). It is a little behind the front of the beams.
    ["b", 1, 9.5, 23, 15, 10.5, 24, "slate"],
    ...[3, 12].flatMap((x) => [["b", x, 10.5, 23, x + 1, 14.5, 24, "slate"], ...[10, 15].map((y) => ["joint", [x + 0.5, y, 23.5], [0, 1, 0]])]),
    ["signz", 8, 12.5, 23.7, 8, 4, "ORE NAME"],
    // The owner put the lamp there by hand in three mines, at 12.5. It is 1 m further out, for a miner that is off center.
    // The owner wants two outlets, back to back on the beam above the lamp. Both are sunk into the beam, so that only 3 cm of each plug stick out: with more, the box of the blueprint is wider than 16 m, and the frame does not fit on 2 x 3 foundations.
    ["lamp", 13.5, 0, 10, 1],
    ["outlet", 15.47, 15, 2, "x", -1],
    ["outlet", 15.53, 15, 2, "x", 1],
    ["wire", [14.97, 15, 2], [16.03, 15, 2]],
    ["wire", [14.97, 15, 2], [13.5, 9.5, 8.3]],
  ];
  // The mine. m is the mark of the miner, and off is how far the node is from the middle of the square, to the side. along is the same toward the belt, and only check.js uses it. shards is the number of Power Shards in the miner.
  const mine = (m, off, along = 0, shards = 0) => {
    const x = MID[0] + off,
      z = MID[1] + along,
      q = around(16, 32, -3),
      // The bend at the front of the floor: from the place of the miner to the middle. No belt turns with a radius of less than 2 m.
      bend = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        return [x + (MID[0] - x) * t * t * (3 - 2 * t), 22.8 + 7.4 * t];
      });
    return {
      n: "Mine",
      ex: 1,
      open: 0,
      routes: 0,
      azimuth: 0.72,
      elevation: 0.34,
      distance: 90,
      target: [8, 6, 17],
      opts: [
        ["Miner Mk.", [1, 2, 3], m, 1],
        ["Off center", [-4, -3, -2, -1, 0, 1, 2, 3], off, 1],
      ],
      make: (mark, side, on = 0) => mine(mark, side, on, shards),
      withShards: (n) => mine(m, off, along, n),
      use: "A miner in the open, whose floor, frame and belt are all on your grid. The belt bends at the front of the floor, to make up for the place of the miner.",
      uses: [
        [1, "Mine Floor"],
        [1, "Mine Frame", ...(off > 2 ? ["without its lamp"] : [])],
        [5, "Yard Edge"],
        [4, "Yard Corner Light"],
        [2, "Yard Opening"],
      ],
      hand: [
        [1, `Miner Mk.${m}${shards ? `, at ${100 * speedWith(shards)}%` : ""}`],
        [1, "Foundation, 1 m, to close the gap beside the miner"],
        [1, "Conveyor belt, from the miner to the end of the yard"],
        [1, "Power line, from the outlet to the miner"],
      ],
      facts: [
        ["The belt", TOPT],
        ["Power", `${Math.round(powerOf(m) * Machine.powerFactor(speedWith(shards)))} MW, plus lights`],
        ...(shards ? [["Power Shards", String(shards)]] : []),
        ["This node is", off ? `${Math.abs(off)} m to the ${off > 0 ? "right" : "left"} of the middle, seen from the front` : "right in the middle"],
        ["Ground you need", inFoundations(32, 48)],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Clear the rock off the node, if there is one.",
        "Bring your grid to the node with a few foundations, and snap the Mine Floor to them. The middle of the node has to be inside the orange square. If it isn't, move the floor over by one foundation.",
        "Aim at the node through the gap in the floor and build the miner. Turn it so the belt comes out toward the long end of the floor. Then close the gap with a foundation.",
        "Put the Mine Frame on top of the floor, with the sign at the front.",
        "Run a belt from the miner to the middle of the front edge. The default belt mode makes the bend for you.",
        "Connect the inner wall outlet at the top of the frame to the plug on top of the miner. The outer one is for the next lamp or the next mine.",
        "Put the yard around it, with two Yard Openings where the belt leaves. Only the corners have lamps, because the arm of a lamp at an edge would touch the frame. The frame has a lamp of its own.",
      ],
      how: "Off center shows how it looks when the node isn't in the middle. All three miners are the same size on the ground, so you can upgrade later without moving anything.",
      p: [
        ["use", "mfloor", 0, 0, 0],
        // A miner that is far to the right is where the lamp stands.
        ["use", off > 2 ? FRAME.slice(0, -1).filter(([t]) => t !== "lamp") : "mframe", 0, 1, 0],
        ["miner", x, 1, z, m],
        ["belt", 0, [[x, z + 8.6], ...bend, [MID[0], 40]], TOP],
        ["b", 0, 0, 8, 8, 1, 16, "conc"],
        ["wire", [14.97, 16, 2], [x + 1.3, 19, z + 0.2]],
        ...q.corners("ycornerlit"),
        q.front("yedge", 0),
        ...[0, 16].flatMap((s) => [q.left("yedge", s, 16), q.right("yedge", s)]),
        ...[0, 8].map((s) => q.back("yopen", s, 8)),
        ["man", 13.6, 1, 35],
      ],
      l: [["Miner", "built by hand", x, 19, z]],
      t: [["Ore Out", 8, 3, 39.5]],
    };
  };
  Object.assign(GENERAL, {
    mfloor: {
      n: "Mine Floor",
      azimuth: 0.72,
      elevation: 0.6,
      distance: 64,
      target: [8, 1, 16],
      size: "16 × 32 × 2 m",
      concrete: 1,
      use: "The floor under a miner and its belt. The orange square shows where the node has to be, and the belt bends to the middle on the last 8 m.",
      facts: [
        ["Off your grid by", "Up to 4 m, in any direction"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "Keep it as low as you can, because a miner only goes through foundations that are close to its node. You can move the floor by 8 m at a time, so the orange square reaches any node. One foundation is left out, because you can't aim at a node below a floor. Close the gap when the miner is there.",
      parts: ["7 foundations of 1 m, in the Concrete material and the FICSIT Foundation Swatch", "Painted Beams in orange, sunk into the floor, for the square"],
      p: [
        // Without the one at x 0 to 8 and z 8 to 16.
        ...tiles(0, 0, 16, 8, 1),
        ...tiles(8, 8, 16, 16, 1),
        ...tiles(0, 16, 16, 32, 1),
        ...[5, 14].map((z) => ["b", 3, 1, z, 13, 1.1, z + 1, "or"]),
        ...[3, 12].map((x) => ["b", x, 1, 6, x + 1, 1.1, 14, "or"]),
      ],
      l: [
        ["The middle of the node", "goes in here", 8, 1.2, 10],
        ["Gap", "to build the miner through", 2, 1.2, 12],
      ],
      t: [["Ore Out, in the middle", 8, 1.4, 31.6]],
    },
    mframe: {
      n: "Mine Frame",
      azimuth: 0.72,
      elevation: 0.3,
      distance: 66,
      target: [8, 8, 12],
      size: "16 × 24 × 16 m",
      use: "An open steel frame around the miner, square to your grid, with the sign for the ore at the front, and with light and power for the miner.",
      facts: [
        ["Power", "1 MW, for the lamp"],
        ["Room inside", "14 m wide, for every miner up to Mk.3, at every place it can be"],
        ["Way out for the belt", "14 m wide and 9 m high"],
        [SHOP, "Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "It stands on the edges of the Mine Floor, open at the top, because every miner is taller. You can walk in from all sides. Put the name of the ore on the sign. A miner that is more than 2 m off toward the lamp touches it, so delete the lamp there. If a cliff is in the way, leave it out.",
      base: 0,
      heights: [
        ["Posts", 0, 15, 15.5, 23.5],
        ["Middle beams", 7.5, 8.5, 15.5, 6, 8],
        ["Beam below the sign", 9.5, 10.5, 8, 23.5, 10],
        ["Top beams", 14.5, 15.5, 8, 23.5, 15],
      ],
      parts: [
        "4 metal beams, 15 m high, at the corners",
        "2 metal beams, 15 m high, in the middle of the long sides",
        "4 metal beams across the long sides, and 4 angled ones above them",
        "3 metal beams around the sign, below it and on its sides",
        "4 Painted Beams in orange around the top",
        "18 Beam Connectors, where the beams meet",
        "Sign",
        "Street lamp, beside the miner",
        "2 wall outlets at the top, sunk into both sides of the beam above the lamp, with power lines to each other and to the lamp",
      ],
      p: FRAME,
      l: [],
      t: [],
    },
    mine: mine(1, -3),
  });
}
