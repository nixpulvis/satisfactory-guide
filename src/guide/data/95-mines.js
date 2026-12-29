import { around } from "./94-buildings.js";
import { TOP, TOPT, flip } from "./9-trains.js";
import { GENERAL } from "./92-general.js";
import { tiles } from "./7-hypertubes.js";

// The pieces for a mine. They are a part of GENERAL.
// A miner is always on the middle of its node, thus it is not on the grid. It only turns with the foundations below it. Thus the pieces have room for a miner that is up to 4 m off, in each direction.
// x goes across, and the belt goes toward +z. The middle of the node must be in the orange square: x 4 to 12, z 6 to 14.
// A miner is 6 m wide. From the middle of its node it goes 5 m back and 9 m forward, and its belt starts 8 m forward. These values come from the game files.
{
  const MID = [8, 10],
    ROOM = 4,
    POWER_MW = { 1: 5, 2: 15, 3: 45 },
    SHOP = "From the AWESOME Shop",
    SWATCH = "in the Concrete material and the FICSIT Foundation Swatch",
    // The front of the Mine Gate has two walls of 8 m: one with a hole for the belt, and one with a door. These are their middles.
    WALLS = [4, 12],
    // The gate comes in two sides, because the hole is never in the middle. out is the wall with the hole.
    gate = (out) => ({
      p: [
        ...tiles(0, 0, 16, 8, 1),
        ...[0, 15].flatMap((x) => [0, 7].map((z) => ["b", x, 1, z, x + 1, 9, z + 1, "slate"])),
        ...[0.25, 15.25].flatMap((x) => [
          ["b", x, 1, 1, x + 0.5, 5, 7, "conc"],
          ["b", x + 0.15, 5, 1, x + 0.35, 9, 7, "glass"],
        ]),
        ["b", 1, 5, 7, 15, 9, 7.5, "conc"],
        ...WALLS.map((x) => ["wallz", x, 1, 7.25, x < 8 ? 1 : 8, x < 8 ? 8 : 15, x === out ? "belt" : "door"]),
        ...[0, 7].map((z) => ["b", 0, 8.5, z, 16, 9.5, z + 1, "or"]),
        ["b", 0, 9, 1, 16, 9.5, 7, "roof"],
        ["signz", 8, 7, 8.13, 8, 4, "ORE NAME"],
      ],
      t: [
        ["Ore In, anywhere here", 8, 3, 0],
        ["Ore Out", out, 2.4, 8],
        ["Door", 16 - out, 2.4, 8],
      ],
    });
  const MGATE = {
    n: "Mine Gate",
    concrete: 1,
    flip: 1,
    // The text on the sign must stay, thus the piece makes its left version itself.
    mirror: () => gate(WALLS[0]),
    az: 0.6,
    el: 0.24,
    dist: 46,
    cx: 8,
    cy: 4.5,
    cz: 4,
    size: "16 × 8 × 10 m",
    use: "Where the belt of the miner bends onto your grid. The ore comes in anywhere on the wide side and leaves through a hole in the front wall. The door next to it is your way in.",
    facts: [
      ["Moves the belt by", "Up to 4 m"],
      ["Way in", "14 m wide"],
      ["Way out", "4 m to the side of the middle"],
      [SHOP, "Conveyor Walls, Door Walls, Windowed Walls and Structural Beam Pack"],
      ["Unlocks at", "Tier 4"],
    ],
    how: "Take the side where the node is, seen from the front. If the node is right in the middle, both work. You draw the belt by hand, because the bend is different for each node. Put the name of the ore on the sign.",
    heights: [
      ["Posts", 0, 8, 15.5, 7.5],
      ["Roof beams", 7.5, 8.5, 13, 7.5, 8],
    ],
    parts: [
      `2 foundations of 1 m, ${SWATCH}`,
      "Conveyor Wall x1, for the belt",
      "Center Door Wall",
      "2 Concrete Walls, 4 m, above them",
      "2 Concrete Walls and 2 Frame Windows, for the sides",
      "4 metal beams at the corners",
      "2 Painted Beams in orange",
      "2 flat FICSIT Roofs in dark metal",
      "Sign",
    ],
    l: [],
    ...gate(WALLS[1]),
  };
  // The mine. m is the mark of the miner, and off is how far the node is from the middle of the square, to the side. along is the same toward the belt, and only check.js uses it.
  const mine = (m, off, along = 0) => {
    const x = MID[0] + off,
      z = MID[1] + along,
      q = around(16, 32, -3),
      left = off < 0,
      out = WALLS[left ? 0 : 1],
      // The bend in the Mine Gate: from the place of the miner to the hole. No belt turns with a radius of less than 2 m.
      bend = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        return [x + (out - x) * t * t * (3 - 2 * t), 22.8 + 7.4 * t];
      });
    return {
      n: "Mine",
      ex: 1,
      open: 0,
      routes: 0,
      az: 0.72,
      el: 0.34,
      dist: 90,
      cx: 8,
      cy: 6,
      cz: 17,
      opts: [
        ["Miner Mk.", [1, 2, 3], m, 1],
        ["Off center", [-4, -3, -2, -1, 0, 1, 2, 3, 4], off, 1],
      ],
      make: (...a) => mine(...a),
      use: "A miner whose floor, frame and belt are all on your grid. The bend that makes up for the miner is hidden in the Mine Gate.",
      uses: [
        [1, "Mine Floor"],
        [1, "Mine Frame"],
        [1, `Mine Gate ${left ? "Left" : "Right"}`],
        [5, "Yard Edge"],
        [4, "Yard Corner"],
      ],
      hand: [
        [1, `Miner Mk.${m}`],
        [1, "Conveyor belt, from the miner through the gate"],
        [2, "Foundation, 4 m high, where the belt leaves"],
      ],
      facts: [
        ["The belt", TOPT],
        ["Power", `${POWER_MW[m]} MW, plus lights`],
        ["This node is", off ? `${Math.abs(off)} m to the ${off > 0 ? "right" : "left"} of the middle, seen from the gate` : "right in the middle"],
        ["Ground you need", "32 × 48 m"],
        ["Unlocks at", "Tier 4"],
      ],
      steps: [
        "Clear the rock off the node, if there is one.",
        "Bring your grid to the node with a few foundations, and snap the Mine Floor to them. The middle of the node has to be inside the orange square. If it isn't, move the floor over by one foundation.",
        "Build the miner through the floor: aim at the node, and turn it so the belt comes out toward the gate.",
        "Snap a Mine Gate to the front, and put the Mine Frame on top of the floor. Take the gate with its hole on the same side as the node.",
        "Run a belt from the miner through the hole in the gate. The default belt mode makes the bend for you.",
        "Connect the power pole to the plug on top of the miner.",
        "Put the Yard Edge and the Yard Corner around it if the ground isn't flat.",
      ],
      how: "Off center shows how it looks when the node isn't in the middle. All three miners are the same size on the ground, so you can upgrade later without moving anything.",
      p: [
        ["use", "mfloor", 0, 0, 0],
        ["use", "mframe", 0, 1, 0],
        ["use", left ? flip(MGATE).p : "mgate", 0, 0, 24],
        ["miner", x, 1, z, m],
        ["belt", 0, [[x, z + 8.6], ...bend, [out, 40]], TOP],
        ["wire", [0.6, 8, 23.5], [x + 1.3, 19, z + 0.2]],
        ...q.corners("ycorner"),
        q.front("yedge", 0),
        ...[0, 16].flatMap((s) => [q.left("yedge", s, 16), q.right("yedge", s)]),
        ...[0, 8].map((s) => ["b", s, -3, 32, s + 8, 1, 40, "conc"]),
        ["man", 16 - out, 1, 34],
      ],
      l: [["Miner", "built by hand", x, 19, z]],
      t: [["Ore Out", out, 3, 39.5]],
    };
  };
  Object.assign(GENERAL, {
    mfloor: {
      n: "Mine Floor",
      concrete: 1,
      az: 0.72,
      el: 0.6,
      dist: 56,
      cx: 8,
      cy: 1,
      cz: 12,
      size: "16 × 24 × 8 m",
      use: "The floor under a miner. The orange square shows where the node has to be.",
      facts: [
        ["Off your grid by", "Up to 4 m, in any direction"],
        ["Power pole for", "The miner"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "Keep it as low as you can, because a miner only goes through foundations that are close to its node. You can move the floor by 8 m at a time, so the orange square reaches any node.",
      parts: [`6 foundations of 1 m, ${SWATCH}`, "Painted Beams in orange, sunk into the floor, for the square", "Power pole"],
      p: [
        ...tiles(0, 0, 16, 24, 1),
        ...[5, 14].map((z) => ["b", 3, 1, z, 13, 1.1, z + 1, "or"]),
        ...[3, 12].map((x) => ["b", x, 1, 6, x + 1, 1.1, 14, "or"]),
        ["pole", 0.6, 1, 23.5, 7],
      ],
      l: [
        ["The middle of the node", "goes in here", 8, 1.2, 10],
        ["Power pole", "", 0.6, 8, 23.5],
      ],
      t: [["To the gate", 8, 1.4, 23.6]],
    },
    mframe: {
      n: "Mine Frame",
      az: 0.72,
      el: 0.3,
      dist: 66,
      cx: 8,
      cy: 8,
      cz: 11.5,
      size: "16 × 23 × 16 m",
      use: "A steel frame around the miner, square to your grid.",
      facts: [
        ["Room inside", "14 m wide, for every place the miner can be"],
        [SHOP, "Structural Beam Pack"],
        ["Unlocks at", "Tier 4"],
      ],
      how: "It stands on the edges of the Mine Floor, open at the top. If a cliff is in the way, leave it out.",
      base: 0,
      heights: [
        ["Posts", 0, 15, 15.5, 22.5],
        ["Middle beams", 7.5, 8.5, 15.5, 6, 8],
        ["Top beams", 14.5, 15.5, 8, 22.5, 15],
      ],
      parts: [
        "4 metal beams, 15 m high, at the corners",
        "2 metal beams, 15 m high, in the middle of the long sides",
        "4 metal beams across the long sides, and 4 angled ones above them",
        "4 Painted Beams in orange around the top",
      ],
      p: [
        ...[0, 15].flatMap((x) => [
          ...[0, 11, 22].map((z) => ["b", x, 0, z, x + 1, 15, z + 1, "slate"]),
          ["b", x, 14.5, 0, x + 1, 15.5, 23, "or"],
          ...[1, 12].map((z) => ["b", x, 7.5, z, x + 1, 8.5, z + 10, "slate"]),
          // The diagonals are only above the head of a person, thus you can walk in from the sides.
          ["beam", [x + 0.5, 8.9, 1], [x + 0.5, 14.1, 11], 0.8, "slate"],
          ["beam", [x + 0.5, 14.1, 12], [x + 0.5, 8.9, 22], 0.8, "slate"],
        ]),
        ...[0, 22].map((z) => ["b", 1, 14.5, z, 15, 15.5, z + 1, "or"]),
      ],
      l: [],
      t: [],
    },
    mgate: MGATE,
    mine: mine(1, 3),
  });
}
