import { Belt, Extractor, Generator, Item, Pipe, Machine } from "satisfactory-engine/factory";
import { MW, wide } from "./1-blueprints.js";
import { RC, itemClass } from "./2-recipes.js";
import { itemOf } from "./35-alternates.js";
import { faster, laneZ, speedWith } from "./4-lanes.js";
import { floorOf, floorUnder } from "./5-designs.js";
import { tiles } from "./7-hypertubes.js";

// Power blueprints and designs. They use the same format as 7-hypertubes.js, but x goes along the belts and z goes from front to back, as in the blueprints.
// The sizes and the ports of the generators come from the clearance data of the game, in the public modding project.
// One generator, for each minute.
const generator = (type, fuel) => {
    const g = new Generator(type, { fuel: Item.of(itemClass(fuel)) }),
      [[, burn], [, water] = []] = g.rates.in;
    return { mw: g.production, burn, ...(water && { water }) };
  },
  // What one takes at 100% from a normal node.
  extractor = (type, item) => {
    const e = new Extractor(type, { item: Item.of(itemClass(item)) });
    return { out: e.rates.out[0][1], mw: e.consumption };
  };
const GEN = { coal: generator("GeneratorCoal", "Coal"), fuel: generator("GeneratorFuel", "Fuel"), turbo: generator("GeneratorFuel", "Turbofuel") },
  EXT = { water: extractor("WaterPump", "Water"), oil: extractor("OilPump", "Crude Oil"), miner: extractor("MinerMk2", "Coal") };
// Each generator burns and makes more with its clock speed, evenly. The power of all other machines grows faster than their speed. (wiki)
// A machine of a blueprint that runs part of the time counts for that part. An extractor or a miner always counts in full.
const supply = (name, n, mw, clock, always = false) => ({ name, n, mw, clock, always });
// The power of a supply: its name on the card, how many machines, the power of one at 100% in MW, their clock speed, and if they count in full.
const drawOf = ({ n, mw, clock, always }) => n * (clock > 1 ? mw * Machine.powerFactor(clock) : always ? mw : mw * clock),
  sum = (l, f) => l.reduce((a, q) => a + f(q), 0),
  // The Power Shards of the generators and of the supplies.
  shardsOf = (n, shards, supplies) => n * shards + sum(supplies, (q) => q.n * Machine.powerShardsFor(q.clock));
const round = (v) => +v.toFixed(2),
  percent = (clock) => Math.round(clock * 100) + "%",
  // How many machines give v, if one gives one at 100% and can be as fast as k.
  count = (v, one, k) => Math.ceil(v / (one * k) - 1e-9),
  WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"],
  word = (n) => WORDS[n] ?? String(n),
  some = (n, name) => `${n} ${name}${n > 1 ? "s" : ""}`,
  low = (n) => word(n).toLowerCase(),
  // The end of a text about machines that are faster or slower than normal.
  speedText = (clock) => (Math.abs(clock - 1) < 0.005 ? "" : ` at ${percent(clock)}`),
  // The same for extractors and miners, which can stay at 100% if they have less to do.
  at = (clock) => (clock > 1.005 ? ` at ${percent(clock)}` : "");
const mwText = (v) => Math.round(v).toLocaleString("en-US") + " MW";
// What a full plant makes, what it uses, and what is left for the factory, with up to this number of Power Shards in each machine.
const net = (k, shards = 0) => {
  const { gens, supplies, speed } = shards ? POWER[k].withShards(shards) : POWER[k],
    made = gens[1] * GEN[gens[0]].mw * speed,
    used = sum(supplies, drawOf);
  return { made, used, left: made - used, shards: shardsOf(gens[1], shards, supplies) };
};
// The mark of the belt or the pipe for a flow.
const mkb = (n) => `<span class="mk mk${n}">Mk.${n}</span>`,
  pip = '<span class="mk mkp">Pipe</span>',
  beltFor = (v) => mkb(Belt.markFor(v)),
  pipeFor = (v) => (Pipe.markFor(v) > 1 ? '<span class="mk mkp mkp2">Mk.2 pipe</span>' : pip),
  solid = (v) => `${round(v)}/min ${beltFor(v)}`,
  fluid = (v) => `${round(v)} m³/min ${pipeFor(v)}`;
// Two coal generators. v is the coal that comes in on lane 4, and k is the clock speed. The top is 32 m above the floor, thus this blueprint has no foundations.
// The generators touch, and so do two copies side by side: one generator each 10 m. The coal comes in at x = 20, and what is left over goes out at x = 0.
// The power line joins a generator at its back. The pole stands there, so that no wire goes through a generator.
const coalP = (v, k = 1) =>
  Object.assign(
    [
      ["belt", 2, [[20, 2], [15, 2]], v], // prettier-ignore
      ["belt", 2, [[11, 2], [5, 2]], v - 15 * k], // prettier-ignore
      ["belt", 2, [[1, 2], [0, 2]], v - 30 * k], // prettier-ignore
      ["pipe", 0, [[0, 1], [20, 1]]], // prettier-ignore
      ...[5, 15].flatMap((x) => [
        ["coal", x, 1, 17, 2],
        ["split4", x - 2, 6, 2],
        ["lift", x - 2, 3, 2, 0, 15],
        ["pipe", 0, [[x + 2, 1], [x + 2, 5.5]]], // prettier-ignore
        ["wire", [10, 8, 31], [x + 2.65, 10.4, 30.1]],
      ]),
      ["pole", 10, 1, 31, 7],
    ],
    { nm: "Coal Generator", box: [20, 32, 32] },
  );
const fuelP = [
  ...tiles(0, 0, 24, 24, 1),
  ["fuel", 10, 1, 14],
  [
    "pipe",
    0,
    [
      [0, 2],
      [20, 2],
    ],
  ],
  [
    "pipe",
    0,
    [
      [10, 2],
      [10, 6],
    ],
  ],
  ["pole", 0.7, 1, 23.2, 7],
  ["wire", [0.7, 8, 23.2], [10, 10.2, 19.4]],
];
const pcam = (distance, x, y, z, azimuth = -2.45, elevation = 0.5) => ({ azimuth, elevation, distance, target: [x, y, z] });
// The lines for a line of generators on a card: how many blueprints one belt or pipe feeds, for the two slowest ones that feed any.
const feeds = (one, speeds, mark) =>
  speeds
    .map((v, i) => [Math.floor(v / one + 1e-9), mark(i)])
    .filter(([n], i, l) => n && n !== l[i - 1]?.[0])
    .slice(0, 2)
    .map((q) => q.join(" on "))
    .join(", ");
const shardFact = (n) => (n ? [["Power Shards", String(n)]] : []);

// Each blueprint and each plant is a function of its Power Shards, up to 3 in each machine. A plant is also a function of its number of generators, up to the
// number that it has at the start. The supply is as fast as it needs to be, and not faster than the shards permit.
const coal = (shards = 0) => {
  const k = speedWith(shards);
  return {
    n: "Coal Generator",
    ...pcam(96, 10, 14, 16),
    size: "20 × 32 × 32 m",
    gens: ["coal", 2],
    speed: k,
    withShards: coal,
    use: "Two generators side by side, with the water pipe on the floor in front and the coal belt above it. Four of these run on three water extractors.",
    facts: [
      ["Makes", `${150 * k} MW`],
      ...shardFact(2 * shards),
      ["Lane 1: Water In", fluid(90 * k)],
      ["Lane 4: Coal In", solid(30 * k)],
      ["Blueprints per belt", feeds(30 * k, Belt.speeds, (i) => mkb(i + 1))],
      ["Unlocks at", "Tier 3"],
    ],
    how: "Stamp one every 20 m on foundations you've already placed, and the belts and pipes join. The poles stand behind the generators. Connect them from copy to copy. If it doesn't work, make a blueprint of just the belt, splitters, lifts and pipe, and place the generators by hand.",
    yourFloor: true,
    parts: ["2 coal-powered generators", "2 splitters", "2 conveyor lifts", "2 pipeline junctions", "1 power pole"],
    p: [...tiles(0, 0, 24, 32, 1), ...coalP(30 * k, k)],
    l: [
      ["Coal Generator", `${75 * k} MW`, 5, 10, 12],
      ["Coal Generator", `${75 * k} MW`, 15, 10, 12],
      ["Your floor", "not in the blueprint", 23, 1, 28],
    ],
    t: [
      ["Lane 1: Water In", 1, 3, 1],
      ["Lane 4: Coal In", 19, 8.5, 2],
    ],
  };
};
const gas = (shards = 0) => {
  const k = speedWith(shards);
  return {
    n: "Fuel Generator",
    ...pcam(84, 10, 11, 12),
    size: "20 × 24 × 28 m",
    gens: ["fuel", 1],
    speed: k,
    withShards: gas,
    use: "One generator with a fuel pipe past its front. Stamp as many as you need in a row, one every 20 m, on foundations you've already placed.",
    facts: [
      ["Makes", `${250 * k} MW`],
      ...shardFact(shards),
      ["Lane 1: Fuel In", fluid(20 * k)],
      ["Blueprints per pipe", String(Math.floor(Pipe.speeds[0] / (20 * k)))],
      ["Unlocks at", "Tier 5"],
    ],
    how: `Turn a second row around so the two pipes run next to each other. The same blueprint burns turbofuel, at ${round(7.5 * k)} m³/min.`,
    yourFloor: true,
    parts: ["1 fuel-powered generator", "1 pipeline junction", "1 power pole"],
    p: fuelP,
    l: [
      ["Fuel Generator", `${250 * k} MW`, 10, 17, 14],
      ["Your floor", "not in the blueprint", 23.5, 1, 23],
      ["Power pole", "", 0.7, 8, 23.2],
    ],
    t: [["Lane 1: Fuel In", 1, 3, 2]],
  };
};
// What all plants have: the choice of the number of generators, and the lines about power on the card. supplies lists the machines that bring the fuel and the water.
const plant = (make, max, [kind, n], shards, { supplies, step = 1, facts, ...b }) => {
  const speed = speedWith(shards),
    made = n * GEN[kind].mw * speed,
    total = shardsOf(n, shards, supplies);
  return {
    ex: 1,
    gens: [kind, n],
    speed,
    supplies,
    opts: [["Generators", Array.from({ length: max / step }, (_, i) => (i + 1) * step), n, 1]],
    make: (m) => make(m, shards),
    withShards: (s) => make(n, s),
    ...b,
    facts: [
      ["Net power", `<b>${mwText(made - sum(supplies, drawOf))}</b>`],
      ["Generators make", mwText(made)],
      // Supplies with the same name are one line.
      ...[...new Set(supplies.map((q) => q.name))].map((name) => {
        const l = supplies.filter((q) => q.name === name);
        return [`${name}${l.length > 1 ? "" : l[0].always ? at(l[0].clock) : speedText(l[0].clock)} ${l.length === 1 && l[0].n === 1 ? "uses" : "use"}`, mwText(sum(l, drawOf))];
      }),
      ...shardFact(total),
      ...facts,
    ],
  };
};
// The oil extractors on normal nodes for this much crude oil. One on a pure node takes twice as much.
const oilFor = (crude, k) => {
  const n = count(crude, EXT.oil.out, k),
    clock = crude / n / EXT.oil.out,
    pure = n === 2;
  return { supplies: supply(some(n, "oil extractor"), n, EXT.oil.mw, clock, true), hand: [pure ? "1 or 2" : n, "Oil extractor" + at(clock)] };
};
// The camera of a plant that is this much shorter than the full one.
const closer = ([distance, x, ...q], less, full) => pcam(distance * (1 - (0.6 * less) / full), x - less / 2, ...q);
// Two rows of fuel generators that face each other. The first one has a generator more if the number is odd. ends has the lengths of the rows.
const facing = (n) => {
  const rows = [Math.ceil(n / 2), Math.floor(n / 2)],
    list = (m, f) => Array.from({ length: m }, (_, i) => f(20 * i));
  return {
    ends: rows.map((m) => 20 * m),
    parts: [...list(rows[0], (x) => ["use", "gas", x, 0, 24]), ...list(rows[1], (x) => ["use", "gas", x + 20, 0, 24, 2])],
    wires: [
      ...list(rows[0] - 1, (x) => ["wire", [x + 0.7, 8, 47.2], [x + 20.7, 8, 47.2]]),
      ...list(Math.max(0, rows[1] - 1), (x) => ["wire", [x + 19.3, 8, 0.8], [x + 39.3, 8, 0.8]]),
    ],
  };
};
// The way of the resin from the refineries, and the way of the crude oil to them.
const resinOut = (v) => ["belt", 1, [[-8, 24], [-5, 24], [-5, 44]], v], // prettier-ignore
  crudeIn = ["pipe", 0, [[-54, -5], [-40, -5]]]; // prettier-ignore
const resinText = (v) =>
  v > 120 ? `${word(Math.ceil(v / 120))} Residual Plastic Refineries take up to ${120 * Math.ceil(v / 120)}/min` : "One Residual Plastic Refinery takes up to 120/min";
// The pipe from the last blueprint of a step, at x and z, around the end of the generators to both rows.
const around = (x, z, [front, back]) => {
  const side = Math.max(front, x) + 6;
  return [
    ["pipe", 0, [[x, z], [side, z], [side, 26], [front, 26]]],
    ...(back ? [["pipe", 0, [[side, 22], [back, 22]]]] : []),
  ]; // prettier-ignore
};
// The clock speed of each kind of blueprint: [its item, the speed, the most that its shards permit].
const clocksText = (l) => {
  const [, , last] = l;
  return l[0][2] === 1 && l[0][1] === 1
    ? `The turbofuel blueprints can run at ${percent(last[1])}.`
    : `Run the machines at these speeds: ${l.map(([n, v]) => `${n} at ${percent(v)}`).join(", ")}.`;
};

const coalplant = (n, shards = 0) => {
  const k = speedWith(shards),
    burn = GEN.coal.burn * n * k,
    water = GEN.coal.water * n * k,
    m = n / 2,
    W = 20 * m,
    ext = count(water, EXT.water.out, k),
    each = water / ext,
    // One extractor is at the start of the row, and the others are at its end, or beyond it if the row is short. They are 24 m apart.
    right = Array.from({ length: ext - 1 }, (_, i) => Math.max(W - 10, 24 * ext - 14) - 24 * i).reverse(),
    miner = burn / EXT.miner.out;
  return plant(coalplant, 8, ["coal", n], shards, {
    n: "Coal Plant",
    ...closer([200, 38, 10, 4, -2.62, 0.62], 80 - W, 80),
    step: 2,
    supplies: [supply(some(ext, "water extractor"), ext, EXT.water.mw, each / EXT.water.out, true), supply("The miner", 1, EXT.miner.mw, miner, true)],
    use: `${word(n)} generators on ${ext === 1 ? "one water extractor" : low(ext) + " water extractors"}${n % 8 ? "" : ", with no coal or water left over"}.`,
    uses: [[m, "Coal Generator"]],
    hand: [
      [ext, "Water extractor" + at(each / EXT.water.out)],
      [1, "Mk.2 miner on a normal node" + at(miner).replace(" at", ", at")],
    ],
    facts: [
      ["Coal", solid(burn)],
      ["Water", fluid(water).replace(/<.*/, pipeFor(each * Math.max(1, ext - 1)))],
    ],
    how: `${
      ext === 1
        ? ""
        : `Feed the water pipe from both ends: ${low(ext - 1)} extractor${ext > 2 ? "s" : ""} at one end and one at the other. ${
            water > Pipe.speeds[0] ? `${ext > 2 ? "All three" : "Both"} together are too much for one ${water > Pipe.speeds[1] ? "Mk.2" : "basic"} pipe. ` : ""
          }${each * (ext - 1) > Pipe.speeds[0] ? "The pipe past the generators has to be a Mk.2 too. " : ""}`
    }An extractor only pushes water 10 m up, so a plant on higher ground needs a pump.`,
    p: [
      ...tiles(0, 0, W, 32, 1),
      ...Array.from({ length: m }, (_, i) => ["use", coalP(30 * k * (i + 1), k), 20 * i, 0, 0]),
      ["belt", 0, [[W + 22, 2], [W + 14, 2]], burn], // prettier-ignore
      ["lift", W + 13, 2, 0, 2, burn],
      ["belt", 2, [[W + 12, 2], [W, 2]], burn], // prettier-ignore
      ["b", W + 11, 0, -0.5, W + 22, 1, 4.5, "conc"],
      ...Array.from({ length: m - 1 }, (_, i) => ["wire", [20 * i + 10, 8, 31], [20 * i + 30, 8, 31]]),
      ["b", -8, -0.6, -42, W + 12, -0.2, -12, "water"],
      ...[10, ...right].flatMap((x) => [
        ["ext", x, 0, -18, 2],
        ["pipe", 0, [[x, -14], [x, -7]]], // prettier-ignore
      ]),
      ["pipe", 0, [[10, -7], [-4, -7], [-4, 1], [0, 1]]], // prettier-ignore
      ...(right.length ? [["pipe", 0, [[right[0], -7], [W + 4, -7], [W + 4, 1], [W, 1]]]] : []), // prettier-ignore
    ],
    l: [
      ["Water extractor", `${round(each)} m³`, 10, 12, -19],
      ...(right.length ? [[right.length > 1 ? "Water extractors" : "Water extractor", `${round(each * right.length)} m³`, (right[0] + right.at(-1)) / 2, 12, -19]] : []),
    ],
    t: [["Lane 4: Coal In", W + 20, 3, 2], ["Lane 1: Water In", -4, 3, -5], ...(right.length ? [["Lane 1: Water In", W + 4, 3, -5]] : [])],
  });
};
const fuelplant = (n, shards = 0) => {
  const k = speedWith(shards),
    fuel = GEN.fuel.burn * n * k,
    // The clock speed of the refineries. At 100%, the blueprint makes 120 m³ from 180 m³, and 90 resin.
    r = fuel / itemOf("fuel").o,
    { ends, parts, wires } = facing(n),
    oil = oilFor(180 * r, k),
    resin = 90 * r;
  return plant(fuelplant, 6, ["fuel", n], shards, {
    n: "Fuel Plant",
    ...closer([190, 12, 14, 22, -2.5, 0.6], 60 - ends[0], 116),
    supplies: [supply("3 refineries", 3, MW.r, r), oil.supplies],
    use: `One Fuel blueprint${speedText(r) && `, with its refineries${speedText(r)},`} makes exactly enough for ${n === 1 ? "one generator" : low(n) + " generators"}${at(k)}.${n > 1 ? " The two rows face each other, with both pipes down the middle." : ""}`,
    uses: [
      [1, "Fuel Refinery"],
      [n, "Fuel Generator"],
    ],
    hand: [oil.hand, floorUnder([[0, 0, "fuel"]])],
    facts: [
      ["Crude Oil", fluid(180 * r)],
      ["Fuel", fluid(fuel)],
      ["Polymer resin left over", solid(resin)],
    ],
    how: `Get rid of the polymer resin, or the refineries stop and the power goes with them. ${resinText(resin)}, and a sink works too.`,
    p: [
      ["blueprint", "fuel", -40, -6, 0, 0, undefined, undefined, r],
      ...parts,
      ["b", -8, 0, 18, 0, 1, 30, "conc"],
      ["pipe", 0, [[-8, 24], [-4, 24]]], // prettier-ignore
      ["pipe", 0, [[-4, ends[1] ? 22 : 24], [-4, 26]]], // prettier-ignore
      ...(ends[1] ? [["pipe", 0, [[-4, 22], [0, 22]]]] : []), // prettier-ignore
      ["pipe", 0, [[-4, 26], [0, 26]]], // prettier-ignore
      crudeIn,
      resinOut(resin),
      ...wires,
    ],
    l: [],
    t: [
      ["Crude oil In", -52, 3, -5],
      ["Polymer resin Out", -5, 13.5, 42],
    ],
  });
};
// The fuel plant at the same place, with one pipe moved. The new parts are in front of it and to the right of it.
const turboplant = (n, shards = 0) => {
  const k = speedWith(shards),
    turbo = GEN.turbo.burn * n * k,
    [needs, out] = RC.Turbofuel,
    // How many blueprints there are of the item, and their clock speed.
    row = (id, v) => {
      const it = itemOf(id),
        m = count(v, faster(it, shards).o, 1);
      return { m, clock: v / m / it.o };
    },
    coal = (turbo * needs["Compacted Coal"]) / out,
    T = row("turbofuel", turbo),
    C = row("compacted-coal", coal),
    // 13 generators need a little less than all the fuel, and the full plant runs its refineries at full speed.
    r = n === 13 ? k : (turbo * needs.Fuel) / out / itemOf("fuel").o,
    // The assemblers end at x = -16. Their product leaves in line with lane 4 of the turbofuel blueprints.
    start = -16 - wide("parts") * C.m,
    upper = -76 + laneZ("parts", 4),
    blueprints = [
      ["blueprint", "fuel", -40, -6, 0, 0, undefined, undefined, r],
      ...Array.from({ length: C.m }, (_, i) => ["blueprint", "compacted-coal", start + wide("parts") * i, -76, { L1: coal, L4: coal, O: coal }, 0, undefined, undefined, C.clock]),
      ...Array.from({ length: T.m }, (_, i) => ["blueprint", "turbofuel", 16 + 32 * i, -56, { L4: coal }, 0, undefined, undefined, T.clock]),
    ],
    { ends, parts, wires } = facing(n),
    oil = oilFor(180 * r, k),
    RUN = "Refineries and assemblers",
    miner = coal / EXT.miner.out;
  return plant(turboplant, 13, ["turbo", n], shards, {
    n: "Turbofuel Plant",
    ...closer([390, 34, 4, -24, -2.5, 0.7], Math.min(140 - ends[0], 64), 200),
    supplies: [supply(RUN, 3, MW.r, r), supply(RUN, 2 * T.m, MW.r, T.clock), supply(RUN, 2 * C.m, MW.a, C.clock), oil.supplies, supply("2 miners", 2, EXT.miner.mw, miner, true)],
    use: `The Fuel Plant with a second step added. It runs ${n === 13 ? "13 generators on the same crude oil that ran six" : `${n === 1 ? "one generator" : low(n) + " generators"}, and up to 13`}.`,
    uses: [
      [1, "Fuel Refinery"],
      [C.m, "Compacted Coal Assembler x2"],
      [T.m, "Turbofuel Refinery"],
      [n, "Fuel Generator"],
    ],
    hand: [oil.hand, [2, "Mk.2 miner, on a coal and a sulfur node" + at(miner).replace(" at", ", at")], [floorOf(blueprints).length, floorUnder([])[1]]],
    facts: [
      ["Crude Oil", fluid(180 * r)],
      ["Coal", solid(coal)],
      ["Sulfur", solid(coal)],
      ["Turbofuel", fluid(turbo)],
      ["Polymer resin left over", solid(90 * r)],
    ],
    how: `Keep the whole Fuel Plant. Move the pipe from its Fuel blueprint to the turbofuel blueprint${T.m > 1 ? "s" : ""}, ${n > 6 ? `bring the turbofuel back to the same generators, and add ${low(n - 6)} more` : "and bring the turbofuel back to the generators"}. ${clocksText([["fuel", r, k], ["compacted coal", C.clock, k], ["turbofuel", T.clock, k]])}`, // prettier-ignore
    p: [
      ...blueprints,
      ...parts,
      ["b", -16, 0, -60, 16, 1, -48, "conc"],
      ["belt", 0, [[start - 16, -74], [start, -74]], coal], // prettier-ignore
      ["belt", 2, [[start - 16, upper], [start, upper]], coal], // prettier-ignore
      ["belt", 0, [[-16, -54], [-13, -54]], coal], // prettier-ignore
      ["lift", -12, -54, 0, 2, coal],
      ["belt", 2, [[-11, -54], [16, -54]], coal], // prettier-ignore
      crudeIn,
      ["pipe", 0, [[-8, 24], [-4, 24], [-4, -54], [16, -54]]], // prettier-ignore
      resinOut(90 * r),
      ...around(16 + 32 * T.m, -26, ends),
      ...wires,
    ],
    l: [],
    t: [
      ["Lane 1: Coal In", start - 14, 3, -74],
      ["Lane 4: Sulfur In", start - 14, 8, upper],
      ["Crude oil In", -52, 3, -5],
      ["Polymer resin Out", -5, 13.5, 42],
    ],
  });
};
// The fuel plant at the same place, with one pipe moved, as in the turbofuel plant. The blenders are in front of it.
const dilutedplant = (n, shards = 0) => {
  const k = speedWith(shards),
    fuel = GEN.fuel.burn * n * k,
    [needs, out] = RC["Diluted Fuel"],
    B = count(fuel, faster(itemOf("diluted-fuel"), shards).o, 1),
    blend = fuel / B / out,
    residue = (fuel * needs["Heavy Oil Residue"]) / out,
    water = (fuel * needs.Water) / out,
    // At 100%, the blueprint makes 120 m³ of residue from 90 m³, and 60 resin.
    r = residue / itemOf("heavy-oil-residue").o,
    ext = count(water, EXT.water.out, k),
    { ends, parts, wires } = facing(n),
    oil = oilFor(90 * r, k),
    pump = water / ext / EXT.water.out;
  return plant(dilutedplant, 12, ["fuel", n], shards, {
    n: "Diluted Fuel Plant",
    ...closer([330, 40, 4, -10, -2.5, 0.7], Math.min(120 - ends[0], 64), 190),
    supplies: [supply("3 refineries", 3, MW.r, r), supply(some(B, "blender"), B, MW.b, blend), supply(some(ext, "water extractor"), ext, EXT.water.mw, pump, true), oil.supplies],
    use: `The Fuel Plant with two alternate recipes. It runs ${n === 1 ? "one generator" : `${low(n)} generators`} on half the crude oil that ${n === 12 ? "ran six" : "the Fuel Plant takes for each of them"}.`,
    uses: [
      [1, "Heavy Oil Residue Refinery"],
      [B, "Diluted Fuel Blender"],
      [n, "Fuel Generator"],
    ],
    hand: [oil.hand, [ext, "Water extractor" + at(pump)], floorUnder(["heavy-oil-residue", ...Array(B).fill("diluted-fuel")].map((id) => [0, 0, id]))],
    facts: [
      ["Crude Oil", fluid(90 * r)],
      ["Heavy Oil Residue", fluid(residue)],
      ["Water", fluid(water)],
      ["Fuel", fluid(fuel)],
      ["Polymer resin left over", solid(60 * r)],
      ["Unlocks at", "Tier 7, and 2 hard drives"],
    ],
    how: `Keep the whole Fuel Plant. Set its three refineries to Heavy Oil Residue${speedText(r) && ` and ${percent(r)}`}, move the pipe to the blender${B > 1 ? "s" : ""}, ${n > 6 ? `bring the fuel back to the same generators, and add ${low(n - 6)} more` : "and bring the fuel back to the generators"}. Run the blender${B > 1 ? "s" : ""} at ${percent(blend)}. Get rid of the polymer resin, or everything stops.`,
    p: [
      ["blueprint", "heavy-oil-residue", -40, -6, 0, 0, undefined, undefined, r],
      ...parts,
      ...Array.from({ length: B }, (_, i) => ["blueprint", "diluted-fuel", 16 + 32 * i, -56, 0, 0, undefined, undefined, blend]),
      crudeIn,
      ["pipe", 0, [[-8, 24], [-4, 24], [-4, -54], [16, -54]]], // prettier-ignore
      ["pipe", 0, [[4, -26], [16, -26]]], // prettier-ignore
      ...around(16 + 32 * B, -30, ends),
      resinOut(60 * r),
      ...wires,
    ],
    l: [],
    t: [
      ["Water In", 5, 3, -26],
      ["Crude oil In", -52, 3, -5],
      ["Polymer resin Out", -5, 13.5, 42],
    ],
  });
};
const POWER = { coal: coal(), gas: gas(), coalplant: coalplant(8), fuelplant: fuelplant(6), turboplant: turboplant(13), dilutedplant: dilutedplant(12) };

export { GEN, EXT, mwText, net, pip, POWER };
