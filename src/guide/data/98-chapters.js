import { GENERAL } from "./92-general.js";
import { STOPS } from "./7-hypertubes.js";
import { POWER } from "./8-power.js";
import { RAIL } from "./9-trains.js";
import { STORE } from "./91-storage.js";
import { PHASE2 } from "./97-phase2.js";
import { BALANCERS } from "./952-balancers.js";
// These add their pieces to the lists above.
import "./93-lighting.js";
import "./94-buildings.js";
import "./945-foundations.js";
import "./95-mines.js";
import "./955-racks.js";
import "./956-skyways.js";
import "./957-supply.js";
import "./96-feed.js";
import { late } from "../late.js";

// Where each piece is in the guide. The order here is the order of the lists. It does not depend on the data file that has the piece.
// A chapter has groups: [the name of the group, the keys of its pieces]. If a chapter has tabs, each tab has its own groups. first is the piece that is open at the start.
// Rule: a design comes after all the blueprints that it uses, in the same chapter or in an earlier one. check.js looks at this, with the order of the chapters in the menu.
const PIECES = { ...GENERAL, ...STOPS, ...POWER, ...RAIL, ...STORE, ...PHASE2 };
late.PIECES = PIECES;
const CHAPTERS = {
  foundations: {
    first: "leg",
    groups: [
      ["Support blueprints", ["leg", "fpillar", "middle", "bottom", "ftruss", "fbase"]],
      ["Edge blueprints", ["yedge", "ycorner"]],
      ["Designs", ["rfloor"]],
    ],
  },
  walkways: {
    first: "walk",
    groups: [
      ["Path blueprints", ["walk", "wturn", "wcross"]],
      ["Stairs and ramps", ["stairs", "wramp"]],
      ["Designs", ["raised"]],
    ],
  },
  lighting: {
    first: "lamppost",
    groups: [["Blueprints", ["lamppost", "floodmast", "tower"]]],
  },
  logistics: {
    first: "fullrow",
    groups: [
      ["Rack blueprints", ["brack", "bshort", "bsplit", "bmerge", "bturn"]],
      ["Belt Bridges", ["bridge", "bridge2", "bridge3"]],
      ["Extra blueprints", ["spill", "sink"]],
      ["Designs", ["fullrow", "rackline", "bridgeline"]],
    ],
  },
  balancers: {
    first: "bal33",
    groups: [["Blueprints", Object.keys(BALANCERS).map((id) => "bal" + id.replace("-", ""))]],
  },
  buildings: {
    first: "fhall",
    groups: [
      ["Blueprints", ["fwall", "fcorner", "fgate", "froof"]],
      ["Designs", ["fhall", "rhall"]],
    ],
  },
  plants: {
    first: "coal",
    groups: [
      ["Blueprints", ["coal", "gas"]],
      ["Designs", ["coalplant", "fuelplant", "turboplant", "dilutedplant"]],
    ],
  },
  hypertubes: {
    first: "platform",
    groups: [
      ["Blueprints", ["pylon", "junction", "booster", "platform", "endstop", "deck"]],
      ["Designs", ["ground", "upper", "outpost"]],
    ],
  },
  skyways: {
    first: "longsky",
    groups: [
      ["Skyway blueprints", ["skyway", "skyshort", "skyup", "skydown", "skycorner", "skyentry", "skyexit", "skyentry2", "skyexit2"]],
      ["Two-Way blueprints", ["twsky", "twshort", "twup", "twdown", "twcorner", "twentry", "twexit"]],
      ["Belt Deck blueprints", ["bdeck", "bdshort", "bdup", "bddown", "bdcorner", "bdentry", "bdexit"]],
      ["Pipe Deck blueprints", ["pdeck", "pdshort", "pdup", "pdcorner", "pdexit"]],
      ["Designs", ["longsky"]],
    ],
  },
  track: {
    first: "double",
    tabs: {
      Track: [
        ["Double blueprints", ["double", "dcurve", "dwide", "dstep", "ddiag", "tubeexit", "lsignals", "jsignals"]],
        ["Single blueprints", ["straight", "curve", "switch"]],
      ],
      Junctions: [
        ["Blueprints", ["quarter", "qone", "qring", "crossing", "hub4", "hub3"]],
        ["Designs", ["roundabout", "round3", "turnaround", "crossroads"]],
      ],
    },
  },
  elevation: {
    first: "slopeup",
    groups: [
      ["Blueprints", ["flat", "slopeup", "slopedown"]],
      ["Designs", ["spacer", "climb", "valley", "rcurve"]],
    ],
  },
  stations: {
    first: "start",
    groups: [
      ["Station blueprints", ["start", "extra", "hall", "load", "unload", "fluid"]],
      ["Port blueprints", ["branchoff", "branchon", "portstop", "walkway", "walkstairs"]],
      ["Designs", ["station", "entrance", "port"]],
    ],
  },
  mines: {
    first: "mine",
    groups: [
      ["Blueprints", ["mfloor", "mframe", "mgate"]],
      ["Designs", ["mine", "farmine"]],
    ],
  },
  storage: {
    first: "store",
    groups: [
      ["Blueprints", ["bay", "door", "roof"]],
      ["Designs", ["store", "feed"]],
    ],
  },
  hub: {
    first: "home",
    groups: [
      ["Blueprints", ["court", "shop", "deckup", "gate"]],
      ["Designs", ["home"]],
    ],
  },
  phase2: {
    first: "phase2",
    groups: [
      ["Factory", ["phase2"]],
      ["Buildings", ["smeltb", "platingb", "frameworkb", "wiringb", "basicb"]],
    ],
  },
};
const groupsOf = (id) => CHAPTERS[id].groups || Object.values(CHAPTERS[id].tabs).flat();

export { PIECES, CHAPTERS, groupsOf };
