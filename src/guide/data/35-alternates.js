import { RC } from "./2-recipes.js";
import { BLUEPRINTS } from "./1-blueprints.js";
import { ITEMS } from "./3-items.js";

// Alternate recipes. They are not in ITEMS, because the standard designs and the Inputs table do not use them.
// The key is the blueprint that makes it. All its machines use the same recipe, at 100%.
// [name, what it makes, inputs, output, what you need first, second product]. All rates are for one machine, for each minute.
// What you need first is the tier, and then the research in the MAM. 0 is no tier.
// Recipes that need a packager, a converter or a particle accelerator are not here, because there is no blueprint for those machines.
const ALT = {
  smelt: [["Pure Aluminum Ingot", "Aluminum Ingot", { "Aluminum Scrap": 60 }, 30, [7]]],
  found: [
    ["Basic Iron Ingot", "Iron Ingot", { "Iron Ore": 25, Limestone: 40 }, 50, [3]],
    ["Coke Steel Ingot", "Steel Ingot", { "Iron Ore": 75, "Petroleum Coke": 75 }, 100, [5]],
    ["Compacted Steel Ingot", "Steel Ingot", { "Iron Ore": 5, "Compacted Coal": 2.5 }, 10, [3, "sulfur"]],
    ["Copper Alloy Ingot", "Copper Ingot", { "Copper Ore": 50, "Iron Ore": 50 }, 100, [3]],
    ["Fused Quartz Crystal", "Quartz Crystal", { "Raw Quartz": 75, Coal: 36 }, 54, [3, "quartz"]],
    ["Iron Alloy Ingot", "Iron Ingot", { "Iron Ore": 40, "Copper Ore": 10 }, 75, [3]],
    ["Molded Beam", "Steel Beam", { "Steel Ingot": 120, Concrete: 80 }, 45, [3]],
    ["Molded Steel Pipe", "Steel Pipe", { "Steel Ingot": 50, Concrete: 30 }, 50, [3]],
    ["Solid Steel Ingot", "Steel Ingot", { "Iron Ingot": 40, Coal: 40 }, 60, [3]],
    ["Steel Cast Plate", "Iron Plate", { "Iron Ingot": 15, "Steel Ingot": 15 }, 45, [3]],
    ["Tempered Caterium Ingot", "Caterium Ingot", { "Caterium Ore": 45, "Petroleum Coke": 15 }, 22.5, [5]],
    ["Tempered Copper Ingot", "Copper Ingot", { "Copper Ore": 25, "Petroleum Coke": 40 }, 60, [5]],
  ],
  one: [
    ["Aluminum Beam", "Steel Beam", { "Aluminum Ingot": 22.5 }, 22.5, [7]],
    ["Aluminum Rod", "Iron Rod", { "Aluminum Ingot": 7.5 }, 52.5, [7]],
    ["Biocoal", "Coal", { Biomass: 37.5 }, 45, [3]],
    ["Cast Screws", "Screws", { "Iron Ingot": 12.5 }, 50, [0]],
    ["Caterium Wire", "Wire", { "Caterium Ingot": 15 }, 120, [0, "caterium"]],
    ["Charcoal", "Coal", { Wood: 15 }, 150, [3]],
    ["Iron Pipe", "Steel Pipe", { "Iron Ingot": 100 }, 25, [3]],
    ["Iron Wire", "Wire", { "Iron Ingot": 12.5 }, 22.5, [0]],
    ["Steel Canister", "Empty Canister", { "Steel Ingot": 40 }, 40, [5]],
    ["Steel Rod", "Iron Rod", { "Steel Ingot": 12 }, 48, [3]],
    ["Steel Screws", "Screws", { "Steel Beam": 5 }, 260, [3]],
  ],
  parts: [
    ["Adhered Iron Plate", "Reinforced Plate", { "Iron Plate": 11.25, Rubber: 3.75 }, 3.75, [5]],
    ["Alclad Casing", "Aluminum Casing", { "Aluminum Ingot": 150, "Copper Ingot": 75 }, 112.5, [7]],
    ["Automated Miner", "Portable Miner", { "Steel Pipe": 4, "Iron Plate": 4 }, 1, [3]],
    ["Bolted Frame", "Modular Frame", { "Reinforced Plate": 7.5, Screws: 140 }, 5, [2]],
    ["Bolted Iron Plate", "Reinforced Plate", { "Iron Plate": 90, Screws: 250 }, 15, [2]],
    ["Caterium Circuit Board", "Circuit Board", { Plastic: 12.5, Quickwire: 37.5 }, 8.75, [5, "caterium"]],
    ["Cheap Silica", "Silica", { "Raw Quartz": 22.5, Limestone: 37.5 }, 52.5, [0, "quartz"]],
    ["Coated Iron Canister", "Empty Canister", { "Iron Plate": 30, "Copper Sheet": 15 }, 60, [5]],
    ["Coated Iron Plate", "Iron Plate", { "Iron Ingot": 37.5, Plastic: 7.5 }, 75, [5]],
    ["Copper Rotor", "Rotor", { "Copper Sheet": 22.5, Screws: 195 }, 11.25, [2]],
    ["Crystal Computer", "Computer", { "Circuit Board": 5, "Crystal Oscillator": 1.6667 }, 3.3333, [6, "quartz"]],
    ["Electric Motor", "Motor", { "Electromagnetic Control Rod": 3.75, Rotor: 7.5 }, 7.5, [8]],
    ["Electrode Circuit Board", "Circuit Board", { Rubber: 20, "Petroleum Coke": 40 }, 5, [5]],
    ["Electromagnetic Connection Rod", "Electromagnetic Control Rod", { Stator: 8, "High-Speed Connector": 4 }, 8, [8, "caterium"]],
    ["Encased Industrial Pipe", "Encased Beam", { "Steel Pipe": 24, Concrete: 20 }, 4, [4]],
    ["Fine Black Powder", "Black Powder", { Sulfur: 7.5, "Compacted Coal": 15 }, 45, [0, "sulfur"]],
    ["Fine Concrete", "Concrete", { Silica: 15, Limestone: 60 }, 50, [0, "quartz"]],
    ["Fused Quickwire", "Quickwire", { "Caterium Ingot": 7.5, "Copper Ingot": 37.5 }, 90, [0, "caterium"]],
    ["Fused Wire", "Wire", { "Copper Ingot": 12, "Caterium Ingot": 3 }, 90, [0, "caterium"]],
    ["Heat Exchanger", "Heat Sink", { "Aluminum Casing": 30, Rubber: 30 }, 10, [8]],
    ["Insulated Cable", "Cable", { Wire: 45, Rubber: 30 }, 100, [5]],
    ["OC Supercomputer", "Supercomputer", { "Radio Control Unit": 6, "Cooling System": 6 }, 3, [8]],
    ["Plastic AI Limiter", "AI Limiter", { Quickwire: 120, Plastic: 28 }, 8, [5, "caterium"]],
    ["Plutonium Fuel Unit", "Plutonium Fuel Rod", { "Encased Plutonium Cell": 10, "Pressure Conversion Cube": 0.5 }, 0.5, [8]],
    ["Quickwire Cable", "Cable", { Quickwire: 7.5, Rubber: 5 }, 27.5, [5, "caterium"]],
    ["Quickwire Stator", "Stator", { "Steel Pipe": 16, Quickwire: 60 }, 8, [4, "caterium"]],
    ["Rubber Concrete", "Concrete", { Limestone: 100, Rubber: 20 }, 90, [5]],
    ["Silicon Circuit Board", "Circuit Board", { "Copper Sheet": 27.5, Silica: 27.5 }, 12.5, [5, "quartz"]],
    ["Steel Rotor", "Rotor", { "Steel Pipe": 10, Wire: 30 }, 5, [3]],
    ["Steeled Frame", "Modular Frame", { "Reinforced Plate": 2, "Steel Pipe": 10 }, 3, [3]],
    ["Stitched Iron Plate", "Reinforced Plate", { "Iron Plate": 18.75, Wire: 37.5 }, 5.625, [2]],
  ],
  oil: [
    ["Heavy Oil Residue", "Heavy Oil Residue", { "Crude Oil": 30 }, 40, [5], ["Polymer Resin", 20]],
    ["Polymer Resin", "Polymer Resin", { "Crude Oil": 60 }, 130, [5], ["Heavy Oil Residue", 20]],
  ],
  mixed: [
    ["Coated Cable", "Cable", { Wire: 37.5, "Heavy Oil Residue": 15 }, 67.5, [5]],
    ["Electrode Aluminum Scrap", "Aluminum Scrap", { "Alumina Solution": 180, "Petroleum Coke": 60 }, 300, [7], ["Water", 105]],
    ["Leached Caterium Ingot", "Caterium Ingot", { "Caterium Ore": 54, "Sulfuric Acid": 30 }, 36, [7]],
    ["Leached Copper Ingot", "Copper Ingot", { "Copper Ore": 45, "Sulfuric Acid": 25 }, 110, [7]],
    ["Leached Iron Ingot", "Iron Ingot", { "Iron Ore": 50, "Sulfuric Acid": 10 }, 100, [7]],
    ["Polyester Fabric", "Fabric", { "Polymer Resin": 30, Water: 30 }, 30, [5, "mycelia"]],
    ["Pure Caterium Ingot", "Caterium Ingot", { "Caterium Ore": 24, Water: 24 }, 12, [5, "caterium"]],
    ["Pure Copper Ingot", "Copper Ingot", { "Copper Ore": 15, Water: 10 }, 37.5, [5]],
    ["Pure Iron Ingot", "Iron Ingot", { "Iron Ore": 35, Water: 20 }, 65, [5]],
    ["Pure Quartz Crystal", "Quartz Crystal", { "Raw Quartz": 67.5, Water: 37.5 }, 52.5, [5, "quartz"]],
    ["Quartz Purification", "Quartz Crystal", { "Raw Quartz": 120, "Nitric Acid": 10 }, 75, [7], ["Dissolved Silica", 60]],
    ["Recycled Plastic", "Plastic", { Rubber: 30, Fuel: 30 }, 60, [5]],
    ["Recycled Rubber", "Rubber", { Plastic: 30, Fuel: 30 }, 60, [5]],
    ["Sloppy Alumina", "Alumina Solution", { Bauxite: 200, Water: 200 }, 240, [7]],
    ["Steamed Copper Sheet", "Copper Sheet", { "Copper Ingot": 22.5, Water: 22.5 }, 22.5, [3]],
    ["Turbo Heavy Fuel", "Turbofuel", { "Heavy Oil Residue": 37.5, "Compacted Coal": 30 }, 30, [5, "sulfur"]],
    ["Wet Concrete", "Concrete", { Limestone: 120, Water: 100 }, 80, [3]],
  ],
  maker: [
    ["Automated Speed Wiring", "Automated Wiring", { Stator: 3.75, Wire: 75, "High-Speed Connector": 1.875 }, 7.5, [4, "caterium"]],
    ["Caterium Computer", "Computer", { "Circuit Board": 15, Quickwire: 52.5, Rubber: 22.5 }, 3.75, [6, "caterium"]],
    ["Classic Battery", "Battery", { Sulfur: 45, "Alclad Aluminum Sheet": 52.5, Plastic: 60, Wire: 90 }, 30, [7]],
    ["Flexible Framework", "Versatile Framework", { "Modular Frame": 3.75, "Steel Beam": 22.5, Rubber: 30 }, 7.5, [5]],
    ["Heavy Encased Frame", "Heavy Modular Frame", { "Modular Frame": 7.5, "Encased Beam": 9.375, "Steel Pipe": 33.75, Concrete: 20.625 }, 2.8125, [6]],
    ["Heavy Flexible Frame", "Heavy Modular Frame", { "Modular Frame": 18.75, "Encased Beam": 11.25, Rubber: 75, Screws: 390 }, 3.75, [6]],
    ["Infused Uranium Cell", "Encased Uranium Cell", { Uranium: 25, Silica: 15, Sulfur: 25, Quickwire: 75 }, 20, [8, "caterium", "quartz", "sulfur"]],
    ["Insulated Crystal Oscillator", "Crystal Oscillator", { "Quartz Crystal": 18.75, Rubber: 13.125, "AI Limiter": 1.875 }, 1.875, [5, "caterium", "quartz"]],
    ["Plastic Smart Plating", "Smart Plating", { "Reinforced Plate": 2.5, Rotor: 2.5, Plastic: 7.5 }, 5, [5]],
    ["Radio Connection Unit", "Radio Control Unit", { "Heat Sink": 15, "High-Speed Connector": 7.5, "Quartz Crystal": 45 }, 3.75, [8, "caterium"]],
    ["Radio Control System", "Radio Control Unit", { "Crystal Oscillator": 1.5, "Circuit Board": 15, "Aluminum Casing": 90, Rubber: 45 }, 4.5, [7]],
    ["Rigor Motor", "Motor", { Rotor: 3.75, Stator: 3.75, "Crystal Oscillator": 1.25 }, 7.5, [4, "quartz"]],
    ["Silicon High-Speed Connector", "High-Speed Connector", { Quickwire: 90, Silica: 37.5, "Circuit Board": 3 }, 3, [5, "caterium", "quartz"]],
    ["Super-State Computer", "Supercomputer", { Computer: 7.2, "Electromagnetic Control Rod": 2.4, Battery: 24, Wire: 60 }, 2.4, [8]],
    ["Turbo Electric Motor", "Turbo Motor", { Motor: 6.5625, "Radio Control Unit": 8.4375, "Electromagnetic Control Rod": 4.6875, Rotor: 6.5625 }, 2.8125, [8]],
    ["Uranium Fuel Unit", "Uranium Fuel Rod", { "Encased Uranium Cell": 20, "Electromagnetic Control Rod": 2, "Crystal Oscillator": 0.6, Rotor: 2 }, 0.6, [8, "quartz"]],
  ],
  blend: [
    ["Cooling Device", "Cooling System", { "Heat Sink": 10, Motor: 2.5, "Nitrogen Gas": 60 }, 5, [8]],
    ["Diluted Fuel", "Fuel", { "Heavy Oil Residue": 50, Water: 100 }, 100, [7]],
    ["Distilled Silica", "Silica", { "Dissolved Silica": 120, Limestone: 50, Water: 100 }, 270, [7], ["Water", 80]],
    ["Fertile Uranium", "Non-Fissile Uranium", { Uranium: 25, "Uranium Waste": 25, "Nitric Acid": 15, "Sulfuric Acid": 25 }, 100, [8], ["Water", 40]],
    ["Heat-Fused Frame", "Fused Modular Frame", { "Heavy Modular Frame": 3, "Aluminum Ingot": 150, "Nitric Acid": 24, Fuel: 30 }, 3, [8]],
    ["Instant Scrap", "Aluminum Scrap", { Bauxite: 150, Coal: 100, "Sulfuric Acid": 50, Water: 60 }, 300, [7], ["Water", 50]],
    ["Nitro Rocket Fuel", "Rocket Fuel", { Fuel: 100, "Nitrogen Gas": 75, Sulfur: 100, Coal: 50 }, 150, [7, "sulfur"], ["Compacted Coal", 25]],
    ["Turbo Blend Fuel", "Turbofuel", { Fuel: 15, "Heavy Oil Residue": 30, Sulfur: 22.5, "Petroleum Coke": 22.5 }, 45, [7]],
  ],
};
// The item that a recipe makes, and the item that a blueprint makes. An alternate recipe has a name of its own.
const product = (it) => it.of || it.n;
const ALTS = Object.entries(ALT).flatMap(([c, list]) =>
  list.map(([n, of, inp, out, [tier, ...mam], by]) => {
    RC[n] = [inp, out, of];
    const ids = BLUEPRINTS[c].m.filter((m) => m.id).map((m) => m.id),
      need = [tier && "Tier " + tier, mam.length && mam.join(" and ") + " research"].filter(Boolean).join(" and ");
    return {
      id: n.toLowerCase().replaceAll(" ", "-"),
      n,
      of,
      alt: 1,
      ph: tier > 8 ? 5 : tier > 6 ? 4 : tier > 4 ? 3 : tier > 2 || mam.length ? 2 : 1,
      u: "Hard drive" + (need ? ", after " + need : ""),
      c,
      s: Object.fromEntries(ids.map((i) => [i, [n, out]])),
      o: ids.length * out,
      by: by && [by[0], by[1] * ids.length],
    };
  }),
);
const itemOf = (id) => ITEMS.find((i) => i.id === id) || ALTS.find((i) => i.id === id);

export { product, ALTS, itemOf };
