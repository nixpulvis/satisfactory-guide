import { GENERAL } from "./92-general.js";
import { tiles } from "./7-hypertubes.js";

// The Lighting chapter: lights that stand alone. The lamps in a walkway or a yard are in those pieces. The pieces are a part of GENERAL.
// A Street Light uses quickwire, and a flood light uses quickwire and encased industrial beams. The billboards of the Sign Tower need crystal oscillators, thus it comes later.
// The mast of the Flood Light and the Sign Tower: a pillar of 16 m with a beam on it.
const MAST = [...tiles(0, 0, 8, 8, 1), ["b", 2, 1, 2, 6, 2, 6, "conc"], ["b", 3, 1, 3, 5, 17, 5, "slate"], ["b", 0, 16.5, 3.5, 8, 17.5, 4.5, "or"]],
  MAST_HEIGHTS = [
    ["Pillar", 0, 16, 5, 4],
    ["Lower beam", 15.5, 16.5, 7, 4, 16],
  ],
  MAST_PARTS = ["1 foundation of 1 m", "Small Pillar Support", "4 Small Metal Pillars, one on top of the other"];
Object.assign(GENERAL, {
  lamppost: {
    n: "Lamp Post",
    azimuth: 0.8,
    elevation: 0.3,
    distance: 42,
    target: [4, 5, 4],
    size: "8 × 8 × 12 m",
    use: "A street lamp on one foundation, for a path, a road or an open floor.",
    facts: [
      ["Light is at", "10 m"],
      ["Power", "1 MW"],
      ["From the AWESOME Shop", "Street Light"],
      ["Unlocks at", "Tier 4, and caterium research in the MAM"],
    ],
    how: "The arm reaches 6.4 m, almost to the other side of the foundation. Keep it out from under anything lower than 11 m.",
    parts: ["1 foundation of 1 m", "Street lamp"],
    p: [...tiles(0, 0, 8, 8, 1), ["lamp", 4, 1, 1, 1]],
    l: [["Street lamp", "", 4, 11.4, 7]],
    t: [],
  },
  floodmast: {
    n: "Flood Light",
    azimuth: -0.6,
    elevation: 0.2,
    distance: 58,
    target: [4, 11, 4],
    size: "8 × 11 × 22 m",
    use: "Two flood lights on a tall mast, one on each side, to light up a whole yard.",
    facts: [
      ["Lights are at", "19 m"],
      ["Power", "12 MW"],
      ["From the AWESOME Shop", "Flood Lights and Metal Pillar Set"],
      ["Unlocks at", "Tier 4, and caterium research in the MAM"],
    ],
    how: "The lights stick out 5 m on both sides, so leave room next to the mast. At the edge of a site, build only the one that faces in.",
    heights: [...MAST_HEIGHTS, ["Wall", 16, 20, 1, 4], ["Upper beam", 19.5, 20.5, 7, 4, 20]],
    parts: [...MAST_PARTS, "1 Concrete Wall, 4 m", "2 Wall Mounted Flood Lights, straight down, one on each side of the wall", "2 Painted Beams in orange", "Power pole"],
    p: [
      ...MAST,
      ["b", 0, 17, 3.75, 8, 21, 4.25, "conc"],
      ["b", 0, 20.5, 3.5, 8, 21.5, 4.5, "or"],
      ["flood", 4, 20.2, 4.25],
      ["use", [["flood", 0, 0, 0]], 4, 20.2, 3.75, 2],
      ["pole", 7, 1, 7, 7],
    ],
    l: [
      ["Flood light", "one on each side", 4, 20.2, 8],
      ["Power pole", "", 7, 8, 7],
    ],
    t: [],
  },
  tower: {
    n: "Sign Tower",
    azimuth: -0.6,
    elevation: 0.2,
    distance: 62,
    target: [4, 12, 4],
    size: "8 × 10 × 24 m",
    use: "Names a site and lights it up, so you can find it from far away.",
    facts: [
      ["Power", "6 MW, for the flood light"],
      ["From the AWESOME Shop", "Billboard Set, Flood Lights and Metal Pillar Set"],
      ["Unlocks at", "Tier 7, or earlier in the MAM"],
    ],
    how: "Put the name and the icon on the billboards, which glow without power. The flood light sticks out 5 m, so turn it toward the site. To light both sides, add a second one on the back.",
    heights: [...MAST_HEIGHTS, ["Wall", 16, 22, 1, 4], ["Upper beam", 21.5, 22.5, 7, 4, 22]],
    parts: [
      ...MAST_PARTS,
      "2 Small Billboards, one on each side",
      "1 Concrete Wall, 4 m, between the billboards",
      "2 Concrete Walls, 1 m, above it",
      "1 Wall Mounted Flood Light, straight down",
      "2 Painted Beams in orange",
      "Power pole",
    ],
    p: [
      ...MAST,
      ["b", 0, 17, 3.75, 8, 23, 4.25, "conc"],
      ["b", 0, 22.5, 3.5, 8, 23.5, 4.5, "or"],
      ["signz", 4, 19, 4.45, 8, 4, "SITE NAME"],
      ["use", [["signz", 0, 0, 0, 8, 4, "SITE NAME"]], 4, 19, 3.55, 2],
      ["flood", 4, 22.2, 4.25],
      ["pole", 7, 1, 7, 7],
    ],
    l: [
      ["Flood light", "8 m wide", 4, 22.2, 8],
      ["Power pole", "", 7, 8, 7],
    ],
    t: [],
  },
});
