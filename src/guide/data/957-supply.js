import { deepOf, wide } from "./1-blueprints.js";
import { itemOf } from "./35-alternates.js";
import { TYPES, bridgeChain, bridgeHand, deckLanes } from "./956-bridges.js";
import { BALANCERS } from "./952-balancers.js";
import { OUT, RAIL, TOP, port, station } from "./9-trains.js";
import { noodle, tiles } from "./7-hypertubes.js";
import { laneMap, lanesOf } from "./4-lanes.js";
import { blueprintName } from "./93-folders.js";
import { floorUnder } from "./5-designs.js";
import { late } from "../late.js";

// How a utility line connects to the bays: the parts that go behind a station or beside a port. The functions station and port in 9-trains.js use them.
// Each car has a belt of its own, all the way. The owner does not want to split one belt between cars.
// A Utility Bridge Exit has its three belts at 2, 4 and 6 m in an aisle of 8 m. In the aisle, the bay that is nearest to the exit takes the belt that is nearest to the bays, and so on. Thus no belt crosses a different one.
// Each function gives the parts (p), the open ends of the tube (tubes), and the lines for the card.
const SUPPLY = (() => {
  const ORE = "iron-ingot",
    TY = 5.8,
    LEG = 16,
    V = () => itemOf(ORE).o,
    // The smelters, from x to x, and how deep their blueprint is.
    SMELT = [8 - wide(itemOf(ORE).c), 8],
    ROW = deepOf(itemOf(ORE).c),
    ways = (tubes) => [...tubes.map((t) => ["path", t]), ["ride", tubes.flatMap((t, i) => (i ? t.slice(1) : t))]],
    wires = (l) => l.slice(1).map((w, i) => ["wire", l[i], w]),
    count = (names) => Object.entries(names.reduce((o, n) => ({ ...o, [n]: (o[n] || 0) + 1 }), {})).map(([n, q]) => [q, n]);
  // A tube comes down slowly to its stop, thus right behind the last bay it would go through the belt or the pipe that crosses the aisle there (the owner found this, 2026-12-28).
  // At a station, the stop is behind the aisles, and the tube goes to the side before it is low. A port has no room there, thus the stop is 8 m further along the aisle, past the first foundation of the entrance.
  const PAST = 8;
  // The cargo of the cars in words, for a label.
  const both = (l) => {
    const [a, b, c] = ["Load", "Unload", "Fluid"].map((K) => l.filter((k) => k === K).length),
      belts = (n) => `${n} belt${n > 1 ? "s" : ""}`,
      ways = a && b ? `${belts(a)} in, ${b} out` : a || b ? belts(a || b) + (a ? " in" : " out") : "";
    return [ways, c && `${c} pipe${c > 1 ? "s" : ""}`].filter(Boolean).join(", ");
  };
  // The lanes of the cars on their deck.
  const lanesFor = (cars) => {
    const pipes = cars.filter((k) => k === "Fluid").length;
    return deckLanes(cars.length - pipes, pipes);
  };
  // The last part of a utility line, 64 m, and the piece with the lifts at x = E. cars has the cargo of the one to three cars that it is for, and the first one takes the first lane. z is the middle of the deck.
  // The utility line runs in the direction of most of its belts. If they bring something in, it ends with an exit. If they take something away, it starts with an entry, and all its pieces are turned around.
  // main is false for a deck beside the first one, which has no tube.
  const deck = (cars, E, z, main = true) => {
    const items = cars.filter((k) => k !== "Fluid"),
      ins = items.filter((k) => k === "Load").length,
      outs = items.length - ins,
      out = outs > ins,
      type = items.length ? (ins && outs ? "Two" : main ? "Full" : "Belts") : main ? "Fluids" : "Pipes",
      // A deck with only belts is the same from both sides, thus the pieces can be turned around. With a pipe beside them, the belts that go out are the ones that run back.
      turned = out && items.length === cars.length,
      load = {
        belts: items.length,
        pipes: cars.length - items.length,
        tube: main,
        back: turned ? (ins ? "2" : "") : items.map((k, i) => (k === "Unload" ? i + 1 : "")).join(""),
      },
      two = [
        ["straight", load],
        ["straight", load],
      ],
      C = turned ? bridgeChain([["entry", load], ...two], [E + 8, 0, z], 2) : bridgeChain([...two, ["exit", load]], [E - 64, LEG, z], 0);
    // The tube and the wires, from the far end.
    return { ...C, load, type, out, turned, tube: turned ? C.tube.map((t) => [...t].reverse()).reverse() : C.tube, poles: turned ? [...C.poles].reverse() : C.poles };
  };
  return {
    // Behind a station. cars has the cargo of each car, in the order of carOrder (9-trains.js). S is the place of the train station. The bays are from x = 16 to S, and the aisle behind them starts at z = 48.
    // The utility line is in line with the aisle. For more cars there are decks beside it, each with an aisle of its own.
    station(S, cars, from, even) {
      const smelt = from === "Smelters",
        balance = even === "On",
        L = cars.length,
        items = cars.filter((k) => k !== "Fluid"),
        fluids = cars.slice(items.length),
        // Three cars for each deck. Belts and pipes can share one.
        groups = Array.from({ length: Math.ceil(L / 3) }, (_, c) => cars.slice(3 * c, 3 * c + 3)),
        cols = groups.length,
        // The place of the piece with the lifts. The smelters or the balancer go between it and the bays.
        // With one car, it is further away, because the tube needs 30 m to come down.
        B = balance && BALANCERS[`${L}-${L}`],
        E = smelt ? SMELT[0] - 16 : balance ? 8 - B.long : L > 1 ? 8 : -8,
        decks = groups.map((g, c) => deck(g, E, 52 + 8 * c, !c)),
        C = decks[0],
        lanes = groups.flatMap((g, c) => lanesFor(g).map((z) => 8 * c + z)),
        // The lane of car k in the aisle, counted from the exit, and the place of its bay.
        lane = (k) => 48 + (B ? B.side.Out[k] : lanes[k]),
        bay = (k) => 16 + 16 * k + OUT[cars[k]],
        door = [S, 2.3, 52 + 8 * cols],
        last = C.tube.at(-1).at(-1),
        // The Hypertube Stop is across the aisle from the Station Entrance. A tube is 100 m at the most, thus with smelters it needs a Pylon on a Leg on the way.
        mast = smelt ? [12, 44] : 0,
        hook = (p) => noodle(p, [1, 0, 0], door, [1, 0, 0], 0.4),
        top = mast && [mast[0], LEG + TY, mast[1]],
        tube = mast ? [noodle(last, [1, 0, 0], top, [1, 0, 0], 0.4), hook(top)] : [hook(last)],
        floor = [
          ...tiles(balance ? 16 : Math.min(16, E + 8), 48, S, 48 + 8 * cols, 1),
          // From the entrance to the stop.
          ...tiles(S, 48, S + 16, 48 + 8 * cols, 1),
          ...(smelt ? [...tiles(SMELT[0] - 8, 48, SMELT[0], 48 + ROW * L, 1), ...tiles(SMELT[1], 48, 16, 48 + ROW * L, 1)] : []),
        ],
        // With smelters, each belt has a row of its own. The rows touch, and the belts go to them and come back in the same order.
        rows = smelt
          ? cars.flatMap((_, k) => {
              const z = 48 + ROW * k,
                // The place where the belt of a row turns in the aisle before the smelters, and in the aisle behind them.
                [a, c] = [SMELT[0] - 2 - 2 * k, SMELT[1] + 2 + 2 * k],
                start = SMELT[0] - 8,
                belt = (v, ...path) => ["belt", 0, path, v];
              return [
                k ? belt(TOP, [start, lane(k)], [a, lane(k)], [a, z + 2], [SMELT[0], z + 2]) : belt(TOP, [start, z + 2], [SMELT[0], z + 2]),
                ["blueprint", ORE, SMELT[0], z, laneMap(lanesOf(itemOf(ORE))), 14],
                belt(V(), [SMELT[1], z + ROW - 2], [c, z + ROW - 2], [c, lane(k)], [bay(k), lane(k)], [bay(k), 48]),
              ];
            })
          : cars.map((K, k) => {
              const way = [
                [balance ? 16 : E + 8, lane(k)],
                [bay(k), lane(k)],
                [bay(k), 48],
              ];
              return K === "Fluid" ? ["pipe", 0, way] : ["belt", 0, K === "Load" ? way : way.reverse(), TOP];
            });
      const ends = decks.map((d) => d.names.find((n) => /Entry|Exit/.test(n))),
        news = [...new Set(ends)].map((n) => ({ n, q: ends.filter((e) => e === n).length }));
      return {
        tubes: 2,
        // Where the stop starts, across.
        stop: 48 + 8 * cols,
        wide: smelt ? 100 : balance ? 30 : 10 * (cols - 1),
        p: [
          ["use", "leg", E - 64, 0, 48],
          ...decks.flatMap((d) => d.p),
          ...floor,
          ...rows,
          ...(balance ? [["use", "bal" + L + L, 16 - B.long, 0, 48]] : []),
          ...(mast
            ? [
                ["use", "leg", mast[0] - 4, 0, mast[1] - 4],
                ["use", "pylon", mast[0] - 4, LEG, mast[1] - 4, 0, 1],
              ]
            : []),
          ...ways([[[E - 64, LEG + TY, 52], C.tube[0][0]], ...C.tube, ...tube]),
          ...wires([...C.poles, ...(mast ? [[mast[0], 27.5, mast[1] - 3]] : []), [S + 14, 8, 45]]),
        ],
        uses: [
          ...count(decks.flatMap((d) => d.names)),
          [1 + !!mast, "Leg"],
          ...(mast ? [[1, "Pylon"]] : []),
          ...(balance ? [[1, `Balancer ${L}-${L}`]] : []),
          ...(smelt ? [[L, blueprintName(itemOf(ORE))]] : []),
        ],
        hand: [
          ...(items.length
            ? [[smelt ? 2 * L : items.length, `Conveyor belt, one for each car${smelt ? ", before and after the smelters" : fluids.length ? " with items" : ""}`]]
            : []),
          ...(fluids.length ? [[fluids.length, "Pipeline, one for each car with fluid"]] : []),
          ...bridgeHand(
            decks.map((d) => d.load),
            1,
          ),
          [floor.length, "Foundation, 1 m, in the aisles"],
          ...(smelt ? [floorUnder(Array(L).fill([0, 0, ORE]))] : []),
          [tube.length, "Hypertube, from the utility line down to the Hypertube Stop"],
          [C.poles.length + !!mast, "Power line, from the utility line to the Station Entrance"],
        ],
        facts: smelt ? [["Smelted here", `${V()} iron ore/min for each car`]] : [],
        steps: [
          "Build the station first, with a bay for each car.",
          smelt
            ? "Stamp a row of smelters for each belt, next to each other. This shows one blueprint in each row. For more ore, make the rows longer."
            : `Put a ${ends[0]} at the start of the aisle behind the bays, and build the utility line out from there.${
                cols > 1
                  ? ` Beside it, stamp ${news
                      .map(({ n, q }) => [n, q - (n === ends[0])])
                      .filter((v) => v[1])
                      .map(([n, q]) => (q > 1 ? `${q} × ${n}` : `a ${n}`))
                      .join(" and ")}.`
                  : ""
              }`,
          `<a href="#bridges" data-go="bridges ubend ${C.out ? "Up" : "Down"},16,${C.load.belts},${C.load.pipes}">Bring each belt or pipe ${C.out ? "up" : "down"}</a> inside the ${ends[0].match(/Entry|Exit/)[0]}. The utility line can be at any height.`,
          ...(C.type === "Two"
            ? [
                C.out
                  ? "Two belts go out and one comes in, so turn every Two-Way Utility Bridge with its outer belts away from the station."
                  : items.length > 2
                    ? "Turn every Two-Way Utility Bridge with its outer belts toward the station. The middle one goes back."
                    : "One belt comes in, and the other one goes out.",
              ]
            : C.out
              ? [
                  C.turned
                    ? "Turn every Utility Bridge with its belts away from the station."
                    : "All belts run back here, away from the station, so use the versions with Back in their name.",
                ]
              : []),
          ...(balance ? ["Put a Balancer between the exit and the aisle. All cars then fill up at the same speed, even if the miners don't make the same amount."] : []),
          `Run ${fluids.length ? "a belt or a pipe" : "a belt"} along the aisle for each bay. The bay nearest to the utility line takes the lane nearest to the bays, so nothing crosses.`,
          "Put the Hypertube Stop on the far side of the aisle, and draw the tube from the utility line down to it. In line with the aisle, the tube would go through the last bay's line." +
            (mast ? " It's more than 100 m, so it needs a Pylon on the way." : ""),
        ],
        t: groups.map((g, c) => [both(g), E - 63, LEG + 3.5, 52 + 8 * c]),
      };
    },
    // Beside a port: a utility line for each of the n lines of the port. cars has the cargo of the three cars, the same for each line. The aisle behind the bays is at z = 48 to 56 and starts at x = 40. The track where the trains come in is at x = 0 to 8, and the belts go over it.
    // For fluids it has three pipes, and a tube too (the owner, 2026-12-28).
    // The Hypertube Stop of a line is in its aisle, PAST the first foundation of its Station Entrance.
    port(n, cars) {
      const fluids = cars.filter((k) => k === "Fluid").length,
        lines = !fluids ? "belts" : fluids === 3 ? "pipes" : "belts and pipes",
        decks = Array.from({ length: n }, (_, i) => {
          const z = 52 + 72 * i,
            { p, tube, poles, out, type, names, load } = deck(cars, 32, z);
          return {
            z,
            poles,
            out,
            type,
            load,
            end: names.find((n) => /Entry|Exit/.test(n)),
            p: [
              ["use", "leg", -32, 0, z - 4],
              ...p,
              ["use", "platform", 88 + PAST, 0, z - 4, 0, 1],
              ...ways([[[-32, LEG + TY, z], tube[0][0]], ...tube, noodle(tube.at(-1).at(-1), [1, 0, 0], [88 + PAST, 2.3, z], [1, 0, 0], 0.3)]),
              ...wires([...poles, [102, 8, z - 7]]),
            ],
          };
        }),
        { out, type, end, load } = decks[0];
      return {
        tubes: 2 * n,
        p: decks.flatMap((w) => w.p),
        hand: [
          [n, "Hypertube, from each utility line down to its Hypertube Stop"],
          [decks.reduce((s, w) => s + w.poles.length, 0), "Power line, from each utility line to its Station Entrance"],
          ...bridgeHand(
            decks.map((w) => w.load),
            1,
          ),
        ],
        facts: [["Each line", `A ${TYPES[type]}, ${both(cars)}`]],
        steps: [
          `Run a ${TYPES[type]} over the track to each line. Its ${end} goes at the start of the aisle, in line with the three ${lines}, and <a href="#bridges" data-go="bridges ubend ${out ? "Up" : "Down"},16,${load.belts},${load.pipes}">you bring each one ${out ? "up" : "down"}</a> inside it.` +
            (out ? " Turn it with its belts away from the port." : type === "Two" && !fluids ? " Its outer belts come in, and the middle one goes out." : ""),
          "Put a Hypertube Stop in the aisle of each line, 8 m past the last bay, so its front meets the foot of the Port Stairs. Then draw the tube of the utility line down to it. Any closer, and the tube goes through the last bay's line.",
        ],
        t: decks.map((w) => [both(cars), -31, LEG + 3.5, w.z]),
      };
    },
  };
})();
late.SUPPLY = SUPPLY;
// The two designs open with a utility line, because most stations at a mine load ore.
RAIL.station = station(3, 0, 0, "Utility Line", "Off");
RAIL.port = port(2, "Both", "On");
