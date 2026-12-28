import { BLUEPRINTS, SIZES } from "./1-blueprints.js";
import { late } from "../late.js";
import VERSIONS from "./versions.json" with { type: "json" };

// How to save each blueprint in the game: its folder, name, description, icon and color. The cards and the Folders chapter use this.
// [category, icon color, color code, { subcategory: blueprints }]. The categories are the parts of the guide.
// A list has keys of BLUEPRINTS. The name and the description come from the layout, and the icon is its machine.
// In the other ones, each blueprint has [icon, what it does]. The key is the key of the piece, and the name is n of the piece. check.js finds a blueprint that is not here.
const FOLDERS = [
  [
    "General",
    "Blue",
    "#6db0ff",
    {
      Foundations: {
        leg: ["Big Metal Pillar", "Holds up anything one foundation wide, 16 m."],
        fpillar: ["Big Metal Pillar", "Holds up four foundations of a floor. Goes on Pillar Middles and a Pillar Bottom."],
        middle: ["Big Metal Pillar", "Makes a pillar 8 m taller."],
        bottom: ["Big Pillar Support", "The foot of a pillar."],
        ftruss: ["Metal Beam", "The edge of a raised floor between two pillars, 16 m."],
        fbase: ["Concrete Wall", "The edge of a floor down to the ground, 16 m."],
        yedge: ["Road Barrier", "The edge of an open floor, 16 m, with a lamp."],
        ycorner: ["Road Barrier", "The corner of an open floor."],
      },
      Walkways: {
        walk: ["Straight Walkway", "A straight walkway, 16 m, with a lamp."],
        wturn: ["Walkway Turn", "A corner for a walkway."],
        wcross: ["Walkway Crossing", "Joins up to four walkways."],
        wramp: ["Walkway Ramp", "Follows uneven ground, 4 m up."],
        stairs: ["Catwalk Stairs", "Goes up one floor, 16 m."],
      },
      Lighting: {
        lamppost: ["Street Light", "One street lamp on a foundation."],
        floodmast: ["Wall Mounted Flood Light", "Two flood lights on a mast, 19 m up."],
        tower: ["Small Billboard", "Names a site and lights it up."],
      },
    },
  ],
  [
    "Factory",
    "Orange",
    "#fa9549",
    {
      Smelting: ["smelt", "found"],
      Constructors: ["one", "two"],
      Assemblers: ["parts", "screw", "frame", "rotor2"],
      Manufacturers: ["maker"],
      Fluids: ["oil", "mixed", "blend"],
      Logistics: {
        brack: ["Conveyor Belt", "Carries one belt, 16 m. Stacks every 6 m."],
        bshort: ["Conveyor Belt", "Carries one belt, 8 m. Stacks every 6 m."],
        bsplit: ["Conveyor Splitter", "Takes items off the belt of a rack, on either side."],
        bmerge: ["Conveyor Merger", "Puts items onto the belt of a rack, on either side."],
        bturn: ["Conveyor Belt", "Takes the belt of a rack around a corner."],
        bridge: ["Conveyor Belt", "Takes one belt over a gap, 32 m."],
        bridge2: ["Conveyor Belt", "Takes two belts over a gap, 32 m."],
        bridge3: ["Conveyor Belt", "Takes three belts over a gap, 32 m."],
        spill: ["Smart Splitter", "Feeds the next row first and sends the rest to storage."],
        sink: ["AWESOME Sink", "Sits in a belt line and sinks what backs up."],
      },
      Balancers: Object.fromEntries([2, 3, 4].flatMap((n) => [2, 3, 4].map((m) => ["bal" + n + m, ["Conveyor Splitter", `${n} belts in, ${m} equal belts out.`]]))),
      Buildings: {
        fwall: ["Frame Window", "One bay of a factory building, 16 m."],
        fcorner: ["Small Metal Pillar", "The corner of a factory building."],
        fgate: ["Sign", "Lets you and the belts into a factory building."],
        froof: ["FICSIT Roof", "Covers four foundations of a factory building."],
      },
    },
  ],
  [
    "Power",
    "Yellow",
    "#f2d24b",
    {
      Generators: {
        coal: ["Coal-Powered Generator", "Two coal generators, 150 MW."],
        gas: ["Fuel-Powered Generator", "One fuel generator, 250 MW."],
      },
    },
  ],
  [
    "Transport",
    "Green",
    "#5fb56b",
    {
      Hypertubes: {
        pylon: ["Hypertube Support", "Carries the tube and the power line. Goes on a leg."],
        junction: ["Hypertube Junction", "Splits the tube. Goes on a leg."],
        booster: ["Power Shard", "Speeds you up along a line. Goes on a leg."],
        platform: ["Hypertube Entrance", "A stop along a line."],
        endstop: ["Hypertube Entrance", "A stop at the end of a line, with stairs down."],
        deck: ["Modern Railing", "Makes a stop wider."],
      },
      Skyways: {
        skyway: ["Hypertube Support", "Carries 3 belts, a hypertube and power over 32 m."],
        skyshort: ["Hypertube Support", "Carries 3 belts, a hypertube and power over 8 m, for gaps and corners."],
        skyup: ["Hypertube Support", "Goes up 8 m."],
        skydown: ["Hypertube Support", "Goes down 8 m."],
        skycorner: ["Hypertube Support", "Turns by 90°."],
        skyentry: ["Conveyor Lift", "Takes 3 belts from the ground up to the deck."],
        skyexit: ["Conveyor Lift", "Takes 3 belts from the deck down to the ground."],
        skyentry2: ["Conveyor Lift", "Takes 6 belts up to a Skyway on top of a Belt Deck."],
        skyexit2: ["Conveyor Lift", "Takes 6 belts down from a Skyway on top of a Belt Deck."],
      },
      "Two-Way Skyways": {
        twsky: ["Hypertube Support", "Carries 2 belts one way and 1 back, a hypertube and power over 32 m."],
        twshort: ["Hypertube Support", "Carries 2 belts one way and 1 back, a hypertube and power over 8 m, for gaps and corners."],
        twup: ["Hypertube Support", "Goes up 8 m the way the outer belts run."],
        twdown: ["Hypertube Support", "Goes down 8 m the way the outer belts run."],
        twcorner: ["Hypertube Support", "Turns by 90°."],
        twentry: ["Conveyor Lift", "Takes 2 belts up to the deck and 1 down."],
        twexit: ["Conveyor Lift", "Takes 2 belts down from the deck and 1 up."],
      },
      "Belt Decks": {
        bdeck: ["Conveyor Belt", "Carries 3 belts over 32 m."],
        bdshort: ["Conveyor Belt", "Carries 3 belts over 8 m, for gaps and corners."],
        bdup: ["Conveyor Belt", "Goes up 8 m."],
        bddown: ["Conveyor Belt", "Goes down 8 m."],
        bdcorner: ["Conveyor Belt", "Turns by 90°."],
        bdentry: ["Conveyor Lift", "Takes 3 belts from the ground up to the deck."],
        bdexit: ["Conveyor Lift", "Takes 3 belts from the deck down to the ground."],
      },
      "Pipe Decks": {
        pdeck: ["Pipeline", "Carries 3 pipes over 32 m."],
        pdshort: ["Pipeline", "Carries 3 pipes over 8 m, for gaps and corners."],
        pdup: ["Pipeline", "Goes up 8 m."],
        pdcorner: ["Pipeline", "Turns by 90°."],
        pdexit: ["Pipeline", "Takes 3 pipes between the deck and the ground."],
      },
      Track: {
        double: ["Railway", "Straight double track, 40 m, with the tube above it."],
        dcurve: ["Railway", "Double track, turns 90°."],
        dwide: ["Railway", "Double track, turns 90° with more room."],
        dstep: ["Railway", "Double track, moves over by one foundation."],
        ddiag: ["Railway", "Double track, turns 45°."],
        tubeexit: ["Hypertube Junction", "Double track with a way out of the tube."],
        lsignals: ["Block Signal", "Double track, 40 m, with a signal on each track."],
        jsignals: ["Path Signal", "Double track with the signals for one side of a junction."],
        straight: ["Railway", "Single track, 16 m."],
        curve: ["Railway", "Single track, turns 90°."],
        switch: ["Railroad Switch Control", "Splits single track in two at 90°."],
      },
      Junctions: {
        quarter: ["Railroad Switch Control", "A quarter of the ring, with a way in and a way out."],
        qone: ["Railroad Switch Control", "A quarter of the ring, with one connection."],
        qring: ["Railway", "A quarter of the ring, with no way in or out."],
        crossing: ["Railway", "Two double tracks that cross."],
        hub4: ["Hypertube Junction", "Joins four tubes inside a roundabout."],
        hub3: ["Hypertube Junction", "Joins three tubes inside a roundabout."],
      },
      Elevation: {
        flat: ["Railway", "The top of a pillar, for level track."],
        slopeup: ["Ramp", "The top of a pillar, for the bottom of a climb."],
        slopedown: ["Ramp", "The top of a pillar, for the top of a climb."],
      },
      Stations: {
        start: ["Train Station", "The train station and its first freight platform."],
        startf: ["Train Station", "The train station and its first fluid freight platform."],
        extra: ["Freight Platform", "One more car for a station."],
        extraf: ["Fluid Freight Platform", "One more fluid car for a station."],
        hall: ["Power Pole", "The way in to a station, with its power."],
        load: ["Industrial Storage Container", "Feeds one freight platform."],
        unload: ["Industrial Storage Container", "Empties one freight platform."],
        fluid: ["Industrial Fluid Buffer", "Loads or unloads one fluid freight platform."],
      },
      Ports: {
        branchoff: ["Railroad Switch Control", "Where trains leave the main line for a port."],
        branchon: ["Railroad Switch Control", "Where trains from a port join the main line."],
        portstop: ["Hypertube Entrance", "The hypertube stop of a port."],
        walkway: ["Modern Railing", "Goes over the track of one line."],
        walkstairs: ["Stairs", "Goes from the walkway down to one station."],
      },
    },
  ],
  [
    "Sites",
    "Purple",
    "#b48ae0",
    {
      Mines: {
        mfloor: ["Miner Mk.1", "The floor under a miner. The node goes in the orange square."],
        mframe: ["Metal Beam", "The frame around a miner. Goes on the Mine Floor."],
        mgate: ["Large Fan", "Where the belt of a miner bends onto the grid."],
      },
      Storage: {
        bay: ["Industrial Storage Container", "Stores one item and sends some of it to the Dimensional Depot."],
        door: ["Glass Wall", "The front of a storage hub."],
        roof: ["Glass Roof", "Covers the hall of a storage hub."],
      },
      Hub: {
        court: ["The HUB", "The floor for the HUB, 14 × 26 m."],
        shop: ["Equipment Workshop", "Equipment Workshop, MAM and AWESOME Shop under one roof."],
        deckup: ["Modern Railing", "The second floor around the HUB."],
        gate: ["Sign", "The front of the Hub Home."],
      },
    },
  ],
];
// The name of a copy that makes an item: the item, the machine that makes it, and the size. A second version for the Mk.2 designer has that in its name.
const blueprintName = (it) => {
  const c = BLUEPRINTS[it.c],
    machine = c.name.replace(/ x\d$/, "").split(" ").at(-1);
  return `${it.n} ${machine[0].toUpperCase()}${machine.slice(1)}${(c.name.match(/ x\d$/) || [""])[0]}${c.size === 40 ? " Mk.2" : ""}`;
};
// The name of a factory blueprint in the game. One is for all of its items, because a player sets the recipes in the copy.
const layoutName = (c) => BLUEPRINTS[c].name + (BLUEPRINTS[c].size === 40 ? " Mk.2" : "");
const MACHINES = { e: "Smelter", f: "Foundry", c: "Constructor", a: "Assembler", n: "Manufacturer", r: "Refinery", b: "Blender" };
// All that you fill in when you save. b is a piece, or has the layout of a factory blueprint in c, as an item does. side is Left, Right or nothing.
const saveAs = (b, side) => {
  const made = b.c && BLUEPRINTS[b.c],
    base = made && (Object.keys(SIZES).find((k) => SIZES[k].includes(b.c)) || b.c);
  for (const [part, color, code, subs] of FOLDERS)
    for (const [sub, list] of Object.entries(subs)) {
      const k = Array.isArray(list)
        ? made && list.includes(base) && base
        : !made && Object.keys(list).find((q) => late.PIECES[q].n === b.n || (b.of && late.PIECES[q].of === b.of));
      if (!k) continue;
      const mk = made ? (made.size === 40 ? 2 : 1) : Math.max(...b.size.match(/\d+/g)) > 32 ? 2 : 1,
        lanes = made ? [] : b.facts.filter((q) => q[0].startsWith("Lane ")).map(([lane, v]) => `${lane}, ${v.replace(/ ?<.*/, "")}`);
      return {
        name: made ? layoutName(b.c) : b.n + (side ? " " + side : ""),
        text: [made ? made.note : list[k][1], ...lanes, `Designer: Mk.${mk}`, `Version: ${VERSIONS[made ? layoutName(b.c) : b.n] || 1}`],
        folder: `${part} / ${sub}`,
        icon: made ? MACHINES[made.m.filter((m) => m.id).at(-1).k] : list[k][0],
        color,
        code,
      };
    }
};

export { FOLDERS, blueprintName, layoutName, saveAs };
