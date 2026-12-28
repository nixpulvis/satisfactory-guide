import { FLOOR } from "./91-storage.js";
import { GENERAL } from "./92-general.js";
import { tiles } from "./7-hypertubes.js";
import { TOP, TOPT } from "./9-trains.js";

// The Belt Elevator of the Logistics chapter: one to three belts, up one floor. The pieces are a part of GENERAL, thus they use the same format, and tools/pieces.mjs makes their files with the places from here.
// Players say that Auto Connect joins no lift to a lift above it, and it never builds a lift. It only makes level belts. Thus a belt changes its column on the way: the first lift is at x = IN and goes up half a floor, a belt takes the items back to x = OUT, and the second lift goes on through the floor on top.
// The way out is then level with the way in of the next elevator, and the two look at each other, 4 m apart. All elevators in a stack are the same, and none has to turn.
// There is no foundation at the bottom, because the piece stands on a floor or on the elevator below it. The one on top is the floor of the next elevator. A belt is 1 m above its floor, the same as at a machine.
const ELEVATOR = { IN: 6, OUT: 2, MIDDLE: FLOOR / 2 + 1, lanes: { 1: [4], 2: [2, 6], 3: [2, 4, 6] } };
{
  const { IN, OUT, MIDDLE, lanes } = ELEVATOR,
    many = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`,
    // A belt along x, over a floor at the height y.
    level = (y, x0, x1, z) => [
      "use",
      [
        [
          "belt",
          0,
          [
            [x0, z],
            [x1, z],
          ],
          TOP,
        ],
      ],
      0,
      y - 1,
      0,
    ],
    parts = (n) => [
      ...[0, 7].flatMap((x) => [0, 7].map((z) => ["b", x, 0, z, x + 1, FLOOR - 1, z + 1, "slate"])),
      ...[0, 7].map((z) => ["b", 1, MIDDLE - 1.5, z, 7, MIDDLE - 0.5, z + 1, "or"]),
      ["b", 3.5, MIDDLE - 1.5, 1, 4.5, MIDDLE - 0.5, 7, "or"],
      ...tiles(0, 0, 8, 8, FLOOR),
      ...lanes[n].flatMap((z) => [["riser", IN, z, 0.6, MIDDLE + 0.6], level(MIDDLE - 1, IN - 1, OUT + 1, z), ["riser", OUT, z, MIDDLE - 0.4, FLOOR + 1.6]]),
    ],
    piece = (n) => ({
      n: `Belt Elevator x${n}`,
      of: "Belt Elevator",
      label: "Belt Elevator",
      carries: many(n, "belt"),
      opts: [["Belts", [1, 2, 3], n, 1]],
      versions: [1, 2, 3].map((k) => [`Belt Elevator x${k}`, [k]]),
      version: [n],
      make: (k) => piece(+k),
      az: -0.55,
      el: 0.25,
      dist: 42,
      cx: 4,
      cy: 8,
      cz: 4,
      base: 0,
      size: "8 × 8 × 18 m",
      use: `Takes ${many(n, "belt")} up one floor. Stack them for more floors.`,
      facts: [
        ["Up", `${FLOOR} m, one floor`],
        [n > 1 ? "Each belt" : "The belt", TOPT],
        ["From the AWESOME Shop", "Structural Beam Pack, Conveyor Lift Floor Hole"],
        ["Unlocks at", "Tier 4"],
      ],
      heights: [["Orange beams", MIDDLE - 1.5, MIDDLE - 0.5, 4, 0.5, MIDDLE - 1]],
      how: "It has no floor of its own at the bottom, so put it on a foundation. Its top is a foundation, level with the next floor, and the next elevator goes on that. In a building, leave one foundation out of each floor for it.",
      parts: [
        "1 foundation of 1 m, on top",
        `${2 * n} conveyor lifts, 2 for each belt`,
        `${many(n, "Conveyor Lift Floor Hole")}, in the foundation`,
        `${many(n, "short belt")}, halfway up`,
        `4 metal beams, ${FLOOR - 1} m high, at the corners`,
        "3 Painted Beams in orange, halfway up",
      ],
      p: parts(n),
      l: [],
      t: [
        ["In", IN - 1.5, 2.6, 4],
        ["Out", OUT + 1.5, FLOOR + 2.6, 4],
      ],
    }),
    stack = (n, floors) => {
      const list = Object.assign(parts(n), { nm: `Belt Elevator x${n}`, box: [8, FLOOR, 8] }),
        up = Array.from({ length: floors }, (_, i) => FLOOR * i),
        top = FLOOR * floors;
      return {
        n: "Elevator Stack",
        ex: 1,
        open: 0,
        routes: 0,
        az: -0.55,
        el: 0.2,
        dist: 40 + 20 * floors,
        cx: 4,
        cy: top / 2,
        cz: 4,
        opts: [
          ["Belts", [1, 2, 3], n, 1],
          ["Floors up", [1, 2, 3, 4], floors, 1],
        ],
        make: (k, f) => stack(+k, +f),
        use: "The same elevator on top of itself, as high as you need.",
        uses: [[floors, `Belt Elevator x${n}`]],
        hand: [
          [n, "Conveyor belt, to the lifts at the bottom"],
          [n, "Conveyor belt, from the lifts at the top"],
          [4, "Foundation, 1 m, for the floors at the bottom and the top"],
        ],
        facts: [
          ["Up", `${top} m`],
          [n > 1 ? "Each belt" : "The belt", TOPT],
          ["Unlocks at", "Tier 4"],
        ],
        steps: [
          "Put the first elevator on your floor, with the lifts that start at the bottom on the far side from your belts.",
          'Turn on <a href="#auto-connect">Auto Connect</a>, and put the next one on the foundation on top. Turn it the same way as the first one.',
          `Look for the ${n > 1 ? "short belts" : "short belt"} between the two before you click. If ${n > 1 ? "they aren't" : "it isn't"} there, draw ${n > 1 ? "them" : "it"} by hand, from lift to lift.`,
        ],
        how: "Your belts come in under the upper lifts. At the top, they go on in the same direction.",
        p: [
          ...tiles(-8, 0, 16, 8, 0),
          ...tiles(8, 0, 16, 8, top),
          ...up.flatMap((y) => [["use", list, 0, y, 0], ...lanes[n].map((z) => level(y, y ? OUT + 1 : -8, IN - 1, z))]),
          ...lanes[n].map((z) => level(top, OUT + 1, 16, z)),
        ],
        l: [],
        t: [
          ["In", -8, 2.6, 4],
          ["Out", 16, top + 2.6, 4],
        ],
      };
    };
  GENERAL.elevator = piece(1);
  GENERAL.elevators = stack(3, 3);
}

export { ELEVATOR };
