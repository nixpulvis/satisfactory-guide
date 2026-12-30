import { GENERAL } from "./92-general.js";
import { PAINTED, PLATFORM, tiles } from "./7-hypertubes.js";
import { TOP, flip, named } from "./9-trains.js";
import { bridgeChain, bridgeHand, deckLanes } from "./956-bridges.js";

// The Utility Line Stop: a hypertube stop in front of the Entry or the Exit of a utility line (the owner, 2026-12-30). The tube of a line ends right above the lifts, so a stop on the ground needs a bend in the tube.
// This one is as high as the tube, thus the tube goes straight in. A Personnel Elevator beside it goes down. It is by hand, as the lifts are, because its height depends on the ground.
// The bottom of the piece is level with the bottom of the frame of the Entry or the Exit, thus the two go into the ground together.
// The floor is at 20 m, a whole number, because an elevator and foundations go in whole meters. The tube is 2.25 m above it in the game. The lowest support is 1.75 m, thus each one stands on a beam that is half in the floor.
// There are only two posts, at the far end. Between them and the frame are 15 m for the belts, which turn to the side there. The elevator is beside the far half, thus it does not stand on those belts.
const STOPUP = 20, // The floor.
  FRAME = 16, // The floor of the deck, from the bottom of the frame.
  LONG = 16;
{
  // The parts of a Hypertube Stop that stand on its floor, at the height of this floor. They are parts of this list and not a "use", because the left version does not reflect what is inside a "use".
  // The tube, its supports and the regulator are 0.5 m higher here. The pole is not on the beam at the side.
  const lift = STOPUP - 1,
    // The heights in an entry are its second number, and the fifth one of a block too.
    raise = ([t, ...a]) => [t, ...a.map((v, i) => (i === 1 || (t === "b" && i === 4) ? v + lift + (t === "reg" ? 0.5 : 0) : v))],
    upper = PLATFORM.filter(([t]) => ["b", "reg", "sign"].includes(t)).map(raise),
    TUBE = STOPUP + 1.8,
    parts = [
      ...tiles(0, 0, 8, 8, STOPUP),
      ...tiles(8, 0, LONG, 8, STOPUP, "path"),
      ...upper,
      // The beams under the two supports.
      ["b", 0.5, STOPUP - 0.5, 1, 1.5, STOPUP + 0.5, 7, "slate"],
      ["b", 4.5, STOPUP - 0.5, 2, 5.5, STOPUP + 0.5, 6, "or"],
      ["ring", 1, TUBE, 4, "slate"],
      [
        "path",
        [
          [1, TUBE, 4],
          [5, TUBE, 4],
        ],
      ],
      ["ring", 5, TUBE, 4, "or"],
      ["pole", 2.6, STOPUP, 1.5, 7],
      // The posts, and the frame below the floor.
      ...[0, 7].flatMap((z) => [
        ["b", LONG - 1, 0, z, LONG, STOPUP - 1, z + 1, "slate"],
        ["b", 0, STOPUP - 1.5, z, LONG, STOPUP - 0.5, z + 1, "or"],
        ["beam", [LONG - 0.5, 12.5, z + 0.5], [9, STOPUP - 1, z + 0.5], 0.8, "or"],
      ]),
      ["b", LONG - 1, STOPUP - 1.5, 1, LONG, STOPUP - 0.5, 7, "slate"],
      // Railings on all sides, but not where the elevator is.
      ["rail", 0, 0.3, LONG, 0.3, STOPUP],
      ["rail", 0, 7.7, 8, 7.7, STOPUP],
      ["rail", LONG - 0.3, 0, LONG - 0.3, 8, STOPUP],
      ["man", 11, STOPUP, 3],
    ];
  GENERAL.ubstop = {
    n: "Utility Line Stop",
    flip: 1,
    az: 0.95,
    el: 0.22,
    dist: 66,
    cx: 8,
    cy: 14,
    cz: 4,
    size: "16 × 8 × 29 m",
    use: "A hypertube stop at the end of a utility line. It's as high as the tube, so you ride straight in, and an elevator takes you down.",
    facts: [
      ["The floor is", "3 m above the deck"],
      ["Works", "At any height"],
      ["Coming in", "At most 60 km/h"],
      ["Going out", "At least 150 km/h"],
      ["Power", "30 MW, and 20 MW while the elevator moves"],
      ["Unlocks at", "Tier 4, and Quartz Research in the MAM for the elevator"],
    ],
    how: `It goes right in front of a <a href="#bridges" data-go="bridges ubexit ">Utility Bridge Exit</a> or Entry, with its two posts as deep in the ground as the frame. Your belts turn off or go straight on below it. <a href="#bridges" data-go="bridges ubride ">Build the elevator</a> on the side without a railing: Right and Left say which one that is, as you step out of the tube.`,
    parts: [
      "1 hypertube entrance",
      "Hypertube Regulator (mod)",
      "2 hypertube supports, one under the entrance, each on a beam across the floor",
      `2 foundations of 1 m, one of them ${PAINTED}`,
      "2 metal beams, 19 m high, for the posts",
      "4 Painted Beams in orange, and 1 metal beam, below the floor",
      "The door frame and the roof of a Hypertube Stop",
      "Modern railings",
      "Power pole",
      "Sign",
    ],
    base: STOPUP,
    heights: [
      ["Floor", -1, 0, 12, 4],
      ["Posts", -STOPUP, -1, LONG - 0.5, 7.5],
      ["Door beam", 3.5, 4.5, 5.5, 4, 4],
      ["Roof beams", 6.5, 7.5, 10, 7.5, 7],
    ],
    p: parts,
    l: [["Regulator", "brakes in, boosts out", 2.7, TUBE + 1.5, 4]],
    t: [
      ["Tube comes in", 0, TUBE, 4],
      ["Elevator", 12, STOPUP + 1, 9],
    ],
  };

  // The elevator, 8 x 8 m, from the ground up to the roof of its top stop. It has a stop of 4 m at each end, and its sides are open between them.
  const elevator = (top) => [
      ...[0, 7.4].flatMap((x) => [0, 7.4].map((z) => ["b", x, 0, z, x + 0.6, top + 4, z + 0.6, "slate"])),
      ...[4, ...Array.from({ length: Math.max(0, Math.ceil((top - 4) / 4) - 1) }, (_, i) => 8 + 4 * i), top, top + 4].flatMap((y) => [
        ...[0, 7.4].map((z) => ["b", 0.6, y - 0.4, z, 7.4, y, z + 0.6, "slate"]),
        ...[0, 7.4].map((x) => ["b", x, y - 0.4, 0.6, x + 0.6, y, 7.4, "slate"]),
      ]),
      // The cabin waits at the bottom.
      ["b", 1.2, 0.05, 1.2, 6.8, 0.3, 6.8, "or"],
      ["b", 1.2, 3, 1.2, 6.8, 3.3, 6.8, "or"],
      ...[1.2, 6.5].flatMap((x) => [1.2, 6.5].map((z) => ["b", x, 0.3, z, x + 0.3, 3, z + 0.3, "or"])),
    ],
    // go is Down if the belts come in. high is how high the deck is above the ground, as in the Utility Line End.
    ride = (go, high, n, side) => {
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
        list = named((side === "Right" ? GENERAL.ubstop : flip(GENERAL.ubstop)).p, `Utility Line Stop ${side}`),
        to = (x, y, z) => (down ? [8 + x, y, z] : [-8 - x, y, 8 - z]),
        z = side === "Right" ? 8 : -8,
        lift = [to(8, 0, z), to(16, 0, z + 8)].reduce((a, b) => a.map((v, i) => Math.min(v, b[i]))),
        end = down ? C.tube.at(-1).at(-1) : C.tube[0][0],
        mouth = to(5, base + TUBE, 4),
        poles = down ? C.poles : [...C.poles].reverse(),
        pole = to(2.6, floor + 7, side === "Right" ? 1.5 : 6.5),
        chain = [...poles, pole, [lift[0] + 4, floor + 3.6, z > 0 === down ? lift[2] + 0.3 : lift[2] + 7.7]],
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
        az: down ? 0.75 : -0.75,
        el: 0.24,
        dist: 92 + high,
        cx: down ? 10 : -10,
        cy: floor / 2 + 2,
        cz: 4,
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
          [1, `Personnel Elevator, ${floor} m from its lower stop to its upper one`],
          [1, "Hypertube, 2 m, from the utility line to the stop"],
          [chain.length - 1, "Power line, to the stop and to the elevator"],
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
          "Place the elevator on the ground, right against the side without a railing, and pull it up until its upper stop is level with the floor. Turn that stop's door to the platform.",
          "Pull a wire from the utility line to the pole of the stop, and from there to the elevator.",
          `<a href="#bridges" data-go="bridges ubend ${go},${high},${n},0">Pull a lift ${down ? "down" : "up"}</a> for each belt. A belt that turns off does it right after the frame, before the elevator.`,
        ],
        how: "The door at the bottom can face any side. If your ground isn't level with the deck to the meter, the elevator can end a little inside it.",
        p: [
          ["b", x0, Math.min(-2, base - 1), -32, x1, 0, 40, "soil"],
          ...C.p,
          ["use", list, ...(down ? [8, base, 0, 0] : [-8, base, 8, 2])],
          ...(base > 0 ? [0, 7].map((v) => { const [a, b] = [to(15, 0, v), to(16, 0, v + 1)]; return ["b", Math.min(a[0], b[0]), 0, Math.min(a[2], b[2]), Math.max(a[0], b[0]), base, Math.max(a[2], b[2]), "slate"]; }) : []), // prettier-ignore
          ["use", elevator(floor), ...lift, 0],
          ...ground,
          ...C.tube.map((t) => ["path", t]),
          ["path", [end, to(1, base + TUBE, 4)]],
          ["ride", [...(down ? C.tube.flat() : [...C.tube].reverse().flatMap((t) => [...t].reverse())), mouth]],
          ...chain.slice(1).map((w, i) => ["wire", chain[i], w]),
        ],
        l: [],
        t: [],
      };
    };
  GENERAL.ubride = ride("Down", 16, 3, "Right");
}
