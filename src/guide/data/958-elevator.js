import { FLOOR } from "./91-storage.js";
import { GENERAL } from "./92-general.js";
import { tiles } from "./7-hypertubes.js";
import { TOP, TOPT } from "./9-trains.js";
import { BRIDGE, crossed, deckLanes } from "./956-bridges.js";

// The Belt Elevator of the Logistics chapter: one to three belts, up or down one floor. The pieces are a part of GENERAL, thus they use the same format, and tools/pieces.mjs makes their files with the places from here.
// Players say that Auto Connect joins no lift to a lift above it, and it never builds a lift. It only makes level belts. Thus a belt changes its column halfway: one lift is at x = LOW in the lower half, the other one is at x = HIGH in the upper half, and a short belt joins them.
// The upper end is then level with the lower end of the next elevator, and the two look at each other, 4 m apart. All elevators in a stack are the same, and none has to turn. An elevator down has the same places, and all runs the other way.
// The frame is that of the Entry and the Exit of a utility line, without foundations (the owner, 2026-12-29). Thus elevators go below those to make them longer. A belt is 1 m above the bottom, the same as at a machine.
const ELEVATOR = {
  LOW: 6,
  HIGH: 2,
  MIDDLE: FLOOR / 2 + 1,
  lanes: (n) => deckLanes(n, 0),
  frame: [
    ...[0, 7].flatMap((x) => [0, 7].map((z) => ["b", x, 0, z, x + 1, FLOOR, z + 1, "slate"])),
    ...[0, 7].flatMap(crossed),
    ["b", 3.5, FLOOR - 1, 1, 4.5, FLOOR, 7, "slate"],
    ["b", 3.5, FLOOR / 2 - 0.5, 1, 4.5, FLOOR / 2 + 0.5, 7, "or"],
  ],
};
{
  const { LOW, HIGH, MIDDLE, lanes, frame } = ELEVATOR,
    many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`,
    // What goes from a to b on the way up goes from b to a on the way down.
    way = (down, a, b) => (down ? [b, a] : [a, b]),
    // A belt along x, over a floor at the height y.
    level = (y, z, xs) => ["use", [["belt", 0, xs.map((x) => [x, z]), TOP]], 0, y - 1, 0],
    // A lift between two belts at the heights low and high.
    lift = (down, x, z, low, high) => ["riser", x, z, ...way(down, low - 0.4, high + 0.6)],
    parts = (n, down) => [
      ...frame,
      ...lanes(n).flatMap((z) => [lift(down, LOW, z, 1, MIDDLE), level(MIDDLE - 1, z, way(down, LOW - 1, HIGH + 1)), lift(down, HIGH, z, MIDDLE, FLOOR + 1)]),
    ],
    nameOf = (n, down) => `Belt Elevator ${down ? "Down " : ""}x${n}`,
    WAYS = ["Up", "Down"],
    piece = (n, go) => {
      const down = go === "Down";
      return {
        n: nameOf(n, down),
        of: "Belt Elevator",
        label: "Belt Elevator",
        carries: many(n, "belt"),
        goes: go.toLowerCase(),
        opts: [
          ["Belts", [1, 2, 3], n, 1],
          ["Belts go", WAYS, go],
        ],
        versions: WAYS.flatMap((w) => [1, 2, 3].map((k) => [nameOf(k, w === "Down"), [k, w]])),
        version: [n, go],
        make: (k, w) => piece(+k, w),
        azimuth: -0.55,
        elevation: 0.25,
        distance: 42,
        target: [4, 8, 4],
        base: 0,
        size: "8 × 8 × 18 m",
        use: `Takes ${many(n, "belt")} ${go.toLowerCase()} one floor. Stack them for more floors.`,
        facts: [
          [go, `${FLOOR} m, one floor`],
          [n > 1 ? "Each belt" : "The belt", TOPT],
          ["From the AWESOME Shop", "Structural Beam Pack"],
          ["Unlocks at", "Tier 4"],
        ],
        heights: [
          ["Frame", 0, FLOOR, 7.5, 7.5],
          ["Middle beam", FLOOR / 2 - 0.5, FLOOR / 2 + 0.5, 4, 4, FLOOR / 2],
        ],
        how: `Put it on your floor, and the next one exactly on top, turned the same way. A <a href="#logistics" data-go="logistics elevators ">short belt</a> joins the two. In a building, leave one foundation out of each floor for it.`,
        parts: [
          `${2 * n} conveyor lifts, 2 for each belt`,
          `${many(n, "short belt")}, halfway up`,
          `4 metal beams, ${FLOOR} m high, at the corners`,
          "3 metal beams, 6 m long, at the top",
          "5 Painted Beams in orange, 4 crossed and one halfway up",
          "8 Double Beam Connectors",
        ],
        p: parts(n, down),
        l: [],
        t: [
          [down ? "Out" : "In", LOW - 1.5, 2.6, 4],
          [down ? "In" : "Out", HIGH + 1.5, FLOOR + 2.6, 4],
        ],
      };
    },
    // Elevators on top of each other, with the belts between them. The belts at the bottom are on the side of -x.
    tower = (n, floors, down) => {
      const list = Object.assign(parts(n, down), { nm: nameOf(n, down), box: [8, FLOOR, 8] });
      return Array.from({ length: floors }, (_, i) => FLOOR * i).flatMap((y) => [
        ["use", list, 0, y, 0],
        ...lanes(n).map((z) => level(y, z, way(down, y ? HIGH + 1 : -8, LOW - 1))),
      ]);
    },
    stackSteps = (n) => [
      "Put the first elevator on your floor. Your belts join its low lifts, on the far side.",
      'Turn on <a href="#auto-connect">Auto Connect</a>, and put the next one exactly on top, turned the same way.',
      `Look for the ${n > 1 ? "short belts" : "short belt"} between the two. If ${n > 1 ? "they aren't" : "it isn't"} there, draw ${n > 1 ? "them" : "it"} by hand.`,
    ],
    design = { ex: 1, open: 0, routes: 0, azimuth: -0.55, elevation: 0.2, l: [] },
    options = (n, floors, go) => [
      ["Belts", [1, 2, 3], n, 1],
      ["Elevators", [1, 2, 3, 4], floors, 1],
      ["Belts go", WAYS, go],
    ],
    stack = (n, floors, go) => {
      const down = go === "Down",
        top = FLOOR * floors;
      return {
        ...design,
        n: "Elevator Stack",
        distance: 40 + 20 * floors,
        target: [4, top / 2, 4],
        opts: options(n, floors, go),
        make: (k, f, w) => stack(+k, +f, w),
        use: "The same elevator on top of itself, as high as you need.",
        uses: [[floors, nameOf(n, down)]],
        hand: [
          [n, `Conveyor belt, ${down ? "from" : "to"} the lifts at the bottom`],
          [n, `Conveyor belt, ${down ? "to" : "from"} the lifts at the top`],
          [4, "Foundation, 1 m, for the floors at the bottom and the top"],
        ],
        facts: [
          [go, `${top} m`],
          [n > 1 ? "Each belt" : "The belt", TOPT],
          ["Unlocks at", "Tier 4"],
        ],
        steps: stackSteps(n),
        how: `Your belts ${down ? "leave" : "come in"} under the upper lifts. At the top, they ${down ? "came in" : "go on"} in the same direction.`,
        p: [...tiles(-8, 0, 16, 8, 0), ...tiles(8, 0, 16, 8, top), ...tower(n, floors, down), ...lanes(n).map((z) => level(top, z, way(down, HIGH + 1, 16)))],
        t: [
          [down ? "Out" : "In", -8, 2.6, 4],
          [down ? "In" : "Out", 16, top + 2.6, 4],
        ],
      };
    },
    // The end of a utility line that is high up: elevators below its Entry or Exit. It is a design of the Utility Bridges chapter. In the frame at the top, a person builds the lifts.
    // The utility line is on the side of -x. An Entry and its deck look the other way, thus they are turned by half.
    high = (n, floors, go) => {
      const down = go === "Down",
        end = down ? "Exit" : "Entry",
        top = FLOOR * floors,
        deck = top + FLOOR,
        [frameOn, line] = [end.toLowerCase(), "straight"].map((shape) => BRIDGE(shape, "Full", n)),
        put = ({ list, len }, x, y) => ["use", list, ...(down ? [x, y, 0, 0] : [x + len, y, 8, 2])];
      return {
        ...design,
        n: "High Utility Line End",
        distance: 70 + 20 * floors,
        target: [-4, deck / 2, 4],
        opts: options(n, floors, go),
        make: (k, f, w) => high(+k, +f, w),
        use: `Belt Elevators below the ${end} of a utility line that's high up.`,
        uses: [
          [1, line.nm],
          [1, frameOn.nm],
          [floors, nameOf(n, down)],
        ],
        hand: [
          [n, `Conveyor lift, ${deck + 2 - top - 1} m, in the frame of the ${end}`],
          [n, "Short belt, between that lift and the top elevator"],
          [n, `Conveyor belt, ${down ? "from" : "to"} the lifts at the bottom`],
          [3, "Foundation, 1 m, for the floor at the bottom"],
        ],
        facts: [
          [go, `${deck + 1} m`],
          [n > 1 ? "Each belt" : "The belt", TOPT],
          ["Unlocks at", "Tier 4"],
        ],
        steps: [
          `Snap the <a href="#bridges" data-go="${down ? "bridges ubexit " : "bridges ubentry "}">${end}</a> to the ${down ? "end" : "start"} of the utility line.`,
          `<a href="#logistics" data-go="logistics elevators ">Stack elevators</a> on the floor below it, with their high lifts on the side of the deck. Stop when the top one reaches the frame of the ${end}. The two can overlap by up to 12 m.`,
          `Pull a lift from each belt of the ${end} down to 1 m above the top elevator's frame, and draw a short belt between the two lifts.`,
        ],
        how: `The belts at the bottom ${down ? "leave" : "come in"} on the side below the utility line. <a href="#bridges" data-go="bridges ubend ">Utility Line End</a> has the hypertube and the wire.`,
        p: [
          ...tiles(-8, 0, 16, 8, 0),
          ...tower(n, floors, down),
          put(frameOn, 0, top),
          put(line, -32, deck),
          ["path", [-28, 7].map((x) => [x, deck + 5.8, 4])],
          ...lanes(n).flatMap((z) => [lift(down, 5, z, top + 1, deck + 2), level(top, z, way(down, HIGH + 1, 4))]),
        ],
        t: [
          [down ? "In" : "Out", -32, deck + 3, 4],
          [down ? "Out" : "In", -8, 2.6, 4],
        ],
      };
    };
  GENERAL.elevator = piece(1, "Up");
  GENERAL.elevators = stack(3, 3, "Up");
  GENERAL.ubhigh = high(3, 1, "Down");
}

export { ELEVATOR };
