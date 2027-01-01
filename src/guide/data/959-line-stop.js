import { GENERAL } from "./92-general.js";
import { PAINTED, tiles } from "./7-hypertubes.js";
import { TOP, flip, named } from "./9-trains.js";
import { bridgeChain, bridgeHand, deckLanes } from "./956-bridges.js";

// The Utility Line Stop: a hypertube stop in front of the Entry or the Exit of a utility line (the owner, 2026-12-30). The tube of a line ends right above the lifts, so a stop on the ground needs a bend in the tube.
// This one is as high as the tube, thus the tube goes straight in. A Personnel Elevator beside it goes down. It is in the blueprint, because the stop always stands beside an Entry or an
// Exit, and thus its height is always the same (the owner, 2026-12-30). On other ground, a person changes only its lower stop.
// The bottom of the piece is level with the bottom of the frame of the Entry or the Exit, thus the two go into the ground together.
// The floor is at 20 m, a whole number, because an elevator and foundations go in whole meters. The tube is 2.25 m above it in the game. The lowest support is 1.75 m, thus the first one stands on a beam that is half in the floor.
// The support of the entrance stands on the floor itself, and the tube goes down 0.5 m to it (the owner, 2026-12-30).
// The room is one foundation with walls of the game around it, 4 m high like a stop of the elevator (the owner, 2026-12-30: the open space around the elevator looked wrong, and beams are not
// walls). The elevator is the fourth wall. The room has the size and the place of a foundation, because an elevator snaps to the grid of the foundations.
// The side of the tube is a door frame, thus nothing is in the way of who comes out. The walls are those that the save of the owner has: the Concrete Walls and the Gate Hole Wall are not unlocked there.
// Two wall outlets back to back on a post of the door take the power in, as on the Mine Frame. The stop has no power pole: the last pole of the line is near enough, and thus all poles are in one line.
// There are only two posts, at the far end. Between them and the frame are 15 m for the belts, which turn to the side there. The elevator is beside the far half, thus it does not stand on those belts.
const STOPUP = 20, // The floor.
  FRAME = 16, // The floor of the deck, from the bottom of the frame.
  LONG = 16;
{
  const TUBE = STOPUP + 1.8,
    // The entrance is on the floor, 0.5 m lower than the line.
    LOW = STOPUP + 1.3,
    ROOF = STOPUP + 4,
    // The end of the tube is in the door, where the owner moved it in the game.
    MOUTH = 7,
    // The outlets are on the post at the side of the elevator, and this is the middle of the post.
    PLUG = [7.5, STOPUP + 3, 7.5],
    // The bottom of the elevator, the height of its lower stop, and its middle. The door of the upper stop looks into the room, and the lower one looks away from the line, as the owner has them.
    // The numbers are those of the icons on the buttons, from the save of the owner.
    elevator = (low, ground) => [
      ["elev", 12, low, 12, STOPUP + 4 - low],
      ["estop", 12, ground, 12, 0, "Ground", 342],
      ["estop", 12, STOPUP, 12, 1, "Hypertube", 346],
    ],
    parts = [
      ...tiles(0, 0, 8, 8, STOPUP),
      ...tiles(8, 0, LONG, 8, STOPUP, "path"),
      // The door frame, the wall with the sign, the window and the roof.
      ...[0, 7].map((z) => ["b", 7, STOPUP, z, 8, ROOF, z + 1, "or"]),
      ["b", 7, ROOF - 0.5, 1, 8, ROOF + 0.5, 7, "or"],
      ["b", LONG - 0.15, STOPUP, 0, LONG + 0.15, ROOF, 8, "or"],
      ["b", 8, STOPUP, 0.25, LONG, ROOF, 0.55, "glass"],
      // The owner added these in the game (2026-12-30): the beams along the two sides of the roof, and connectors at its four corners.
      ...[0, 7].map((z) => ["b", 7.5, ROOF - 0.5, z, LONG - 0.5, ROOF + 0.5, z + 1, "or"]),
      ...[0.5, 7.5].map((z) => ["joint", [7.5, ROOF, z], [0, 0, -1]]),
      ...[0.5, 7.5].map((z) => ["joint", [LONG - 0.1, ROOF, z], [1, 0, 0]]),
      ["b", 8, ROOF, 0, LONG, ROOF + 0.5, 8, "glass"],
      ["use", [["sign", 0, 0, 0, 4, 0.5, "STOP NAME"]], LONG - 0.5, ROOF - 1, 4, 2],
      ...[-1, 1].map((side) => ["outlet", PLUG[0] + side / 2, PLUG[1], PLUG[2], "x", side]),
      // The beam under the first support. The connectors cover its ends (the owner, 2026-12-30: never show the end of a beam).
      ["b", 0.5, STOPUP - 0.5, 1, 1.5, STOPUP + 0.5, 7, "slate"],
      ...[1, 7].map((z) => ["joint", [1, STOPUP, z], [0, 0, z === 1 ? -1 : 1]]),
      ["ring", 1, TUBE, 4, "slate"],
      [
        "path",
        [
          [1, TUBE, 4],
          [MOUTH, LOW, 4],
        ],
      ],
      ["reg", 4.6, TUBE - 0.25, 4, "x"],
      ["ring", MOUTH, LOW, 4, "or"],
      // The posts, and the frame below the floor.
      ...[0, 7].flatMap((z) => [
        ["b", LONG - 1, 0, z, LONG, STOPUP - 1, z + 1, "slate"],
        ["b", 0, STOPUP - 1.5, z, LONG, STOPUP - 0.5, z + 1, "or"],
        ["beam", [LONG - 0.5, 12.5, z + 0.5], [9, STOPUP - 1, z + 0.5], 0.8, "or"],
        // Connectors where the angled beam and the beam below the floor meet the post, because their ends come out of it (the owner added them in the game, 2026-12-30).
        ["joint", [LONG - 0.5, 12.4, z + 0.5], [0, 1, 0]],
        ["joint", [LONG - 0.43, STOPUP - 1, z + 0.5], [1, 0, 0]],
        // This one is at the post of the Entry or the Exit.
        ["joint", [0.45, STOPUP - 1, z + 0.5], [1, 0, 0]],
      ]),
      ["b", LONG - 1, STOPUP - 1.5, 1, LONG, STOPUP - 0.5, 7, "slate"],
      ["rail", 0, 0.3, 8, 0.3, STOPUP],
      ["rail", 0, 7.7, 8, 7.7, STOPUP],
      ["man", 12, STOPUP, 3],
      ...elevator(0, 0),
    ];
  GENERAL.ubstop = {
    n: "Utility Line Stop",
    flip: 1,
    azimuth: 0.95,
    elevation: 0.22,
    distance: 66,
    target: [8, 14, 8],
    size: "16 × 16 × 25 m",
    use: "A hypertube stop at the end of a utility line, with its elevator. It's as high as the tube, so you ride straight in, and take the elevator down.",
    facts: [
      ["The floor is", "3 m above the deck"],
      ["Works", "At any height"],
      ["Coming in", "At most 60 km/h"],
      ["Going out", "At least 150 km/h"],
      ["Power", "30 MW, and 20 MW while the elevator moves"],
      ["Unlocks at", "Tier 4, and Quartz Research in the MAM for the elevator"],
    ],
    how: `It goes right in front of a <a href="#bridges" data-go="bridges ubexit ">Utility Bridge Exit</a> or Entry, with its two posts as deep in the ground as the frame. Your belts turn off or go straight on below it. Right and Left say on which side the elevator is, as you step out of the tube. If the frame is in the ground or on longer posts, <a href="#bridges" data-go="bridges ubride ">change the lower stop of the elevator</a>.`,
    parts: [
      "1 hypertube entrance",
      "Hypertube Regulator (mod)",
      "2 hypertube supports: the first on a metal beam across the floor, and the one of the entrance right on the floor",
      `2 foundations of 1 m, one of them ${PAINTED}`,
      "2 metal beams, 19 m high, for the posts",
      "4 Painted Beams in orange, and 1 metal beam, below the floor",
      "FICSIT Wall, 4 m, with a sign",
      "Full Frame Window, and a glass roof",
      "5 Painted Beams in orange, for the door frame and around the roof",
      "12 beam connectors, over the ends of the beams",
      "2 wall outlets on the door frame, back to back, with power lines to each other and to the entrance",
      "Personnel Elevator, 20 m between its two stops, with a power line to the upper one",
      "Modern railings",
    ],
    base: STOPUP,
    heights: [
      ["Floor", -1, 0, 12, 4],
      ["Posts", -STOPUP, -1, LONG - 0.5, 7.5],
      ["Walls", 0, 4, LONG, 4],
      ["Wall outlets", 2.7, 3.3, 7, 7.5, 3],
    ],
    p: parts,
    l: [["Regulator", "brakes in, boosts out", 4.6, TUBE + 1.5, 4]],
    t: [
      ["Tube comes in", 0, TUBE, 4],
      ["Elevator", 12, STOPUP + 5, 12],
    ],
  };

  // The shaft and the two stops of the elevator. low is its bottom, and ground is the height of its lower stop. The door of the upper stop looks into the room.
  // The power joins the upper stop, and the elevator takes it to all others.
  // go is Down if the belts come in. high is how high the deck is above the ground, as in the Utility Line End.
  const ride = (go, high, n, side) => {
    const down = go === "Down",
      load = { belts: n, pipes: 0, tube: true, back: "", high },
      C = down
        ? bridgeChain(
            [
              ["straight", load],
              ["exit", load],
            ],
            [-32, high, 4],
            0,
          )
        : bridgeChain(
            [
              ["entry", load],
              ["straight", load],
            ],
            [-8, 0, 4],
            0,
          ),
      // The stop starts at the side of the frame that is away from the line. An Entry has it on the side of -x, thus the stop is turned by half there.
      base = high - FRAME,
      floor = base + STOPUP,
      // The elevator goes to the ground: longer than in the blueprint, or with its lower stop higher up in the shaft.
      stop = { ...GENERAL.ubstop, p: [...GENERAL.ubstop.p.filter(([kind]) => !["elev", "estop"].includes(kind)), ...elevator(Math.min(0, -base), -base)] },
      list = named((side === "Right" ? stop : flip(stop)).p, `Utility Line Stop ${side}`),
      to = (x, y, z) => (down ? [8 + x, y, z] : [-8 - x, y, 8 - z]),
      // In a left version, the room is behind the elevator.
      aside = side === "Right" ? 0 : -8,
      end = down ? C.tube.at(-1).at(-1) : C.tube[0][0],
      mouth = to(MOUTH, base + LOW, 4),
      poles = down ? C.poles : [...C.poles].reverse(),
      plug = (way) => to(PLUG[0] + way, base + PLUG[1], side === "Right" ? PLUG[2] : 8 - PLUG[2]),
      wires = [...poles.slice(1).map((w, i) => [poles[i], w]), [poles.at(-1), plug(-1)]],
      [x0, x1] = down ? [-40, 60] : [-60, 40],
      // The belts on the ground: the first and the last one turn off below the stop, and one in the middle goes straight on.
      ground = deckLanes(n, 0).map((l) => {
        const out = l === 4 ? [[8, 4], [44, 4]] : [[8, l], [11, l], [11, l < 4 ? -28 : 36]]; // prettier-ignore
        const path = out.map(([x, v]) => (down ? [x, v] : [-x, v]));
        return ["belt", 0, down ? path : path.reverse(), TOP];
      });
    return {
      n: "Stop with Elevator",
      ex: 1,
      open: 0,
      routes: 0,
      azimuth: down ? 0.75 : -0.75,
      elevation: 0.24,
      distance: 92 + high,
      target: [down ? 10 : -10, floor / 2 + 2, 4],
      opts: [
        ["Belts go", ["Down", "Up"], go],
        ["Height", [4, 7, 10, 13, 16, 22, 30, 41], high, 1],
        ["Belts", [1, 2, 3], n, 1],
        ["Elevator", ["Left", "Right"], side],
      ],
      make: (g, h, b, s) => ride(g, +h, +b, s),
      use: "Ride the tube to the end of a utility line, step out at the top, and take the elevator down. The lifts stay right below the tube, and the belts have the ground to themselves.",
      uses: [...C.names.map((q) => [1, q]), [1, `Utility Line Stop ${side}`]],
      hand: [
        ...(base < 0 ? [[1, "Elevator Floor Stop, on the ground"]] : []),
        [1, "Hypertube, 2 m, from the utility line to the stop"],
        [wires.length, "Power line, to the stop"],
        ...(base > 0 ? [[2, `Metal beam, ${base} m, below the posts of the stop`]] : []),
        ...bridgeHand([load], 1, high),
      ],
      facts: [
        ["You step out", `${floor} m above the ground`],
        ["Elevator", "1 × 1 foundation, up to 196 m high"],
        ["Unlocks at", "Tier 4, and Quartz Research in the MAM for the elevator"],
      ],
      steps: [
        `Put the stop right in front of the ${down ? "Exit" : "Entry"}, on the same level. ${base < 0 ? "Its posts go into the ground too." : base > 0 ? "Make its posts longer with metal beams." : "Here both stand on the ground."}`,
        "Draw the tube from the last support of the utility line to the stop, if Auto Connect didn't.",
        ...(base < 0
          ? ["Take away the lower stop of the elevator, which is in the ground. Put an Elevator Floor Stop on the shaft at the height of the ground."]
          : base > 0
            ? ["Make the elevator longer at its bottom, down to the ground, and check that its lower stop is there."]
            : []),
        "Pull a wire from the last pole of the utility line to the outlet on the outside of the door frame. The entrance and the elevator are already on it.",
        `<a href="#bridges" data-go="bridges ubend ${go},${high},${n},0">Pull a lift ${down ? "down" : "up"}</a> for each belt. A belt that turns off does it right after the frame, before the elevator.`,
      ],
      how: "You name the stops and choose their icons in the elevator. A stop that you add can face any side.",
      p: [
        ["b", x0, Math.min(-2, base - 1), -32, x1, 0, 40, "soil"],
        ...C.p,
        ["use", list, ...(down ? [8, base, aside, 0] : [-8, base, 8 - aside, 2])],
        ...(base > 0 ? [0, 7].map((v) => { const [a, b] = [to(15, 0, v), to(16, 0, v + 1)]; return ["b", Math.min(a[0], b[0]), 0, Math.min(a[2], b[2]), Math.max(a[0], b[0]), base, Math.max(a[2], b[2]), "slate"]; }) : []), // prettier-ignore
        ...ground,
        ...C.tube.map((t) => ["path", t]),
        ["path", [end, to(1, base + TUBE, 4)]],
        ["ride", [...(down ? C.tube.flat() : [...C.tube].reverse().flatMap((t) => [...t].reverse())), to(1, base + TUBE, 4), mouth]],
        ...wires.map((w) => ["wire", ...w]),
      ],
      l: [],
      t: [],
    };
  };
  GENERAL.ubride = ride("Down", 16, 3, "Right");
}
