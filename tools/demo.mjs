// Makes the blueprint that the viewer page shows first: public/blueprints/Demo.sbp and .sbpcfg.
//
//   node tools/demo.mjs
//
// It is in the file format of the game, but nobody built it there. It is a small iron factory with correct rates:
// 60 ore/min become 5 Reinforced Iron Plates/min. All places are in meters, y is up, and the items go along z.
import fs from "node:fs";
import path from "node:path";
import { Parser, SaveEntity } from "@etothepii/satisfactory-file-parser";

const OUT = path.join(import.meta.dirname, "../public/blueprints/Demo");
const objects = [];

// The game counts in centimeters, and its z is up.
const point = ([x, y, z]) => ({ x: x * 100, y: z * 100, z: y * 100 });
const property = (type, value) => ({ type, name: "", propertyTagType: { name: type, children: [] }, value });
const reference = (pathName, levelName = "") => ({ levelName, pathName });
const struct = (name, properties) => ({
  ...property("StructProperty", { type: name, properties }),
  propertyTagType: { name: "StructProperty", children: [{ name, children: [] }] },
});
const vector = (p) => ({ ...property("StructProperty", point(p)), propertyTagType: { name: "StructProperty", children: [{ name: "Vector", children: [] }] } });
const named = (properties) => Object.fromEntries(Object.entries(properties).map(([name, p]) => [name, { ...p, name }]));

/** Put a building at a place. turns are quarter turns around the vertical axis. */
function build(type, at, properties = {}, { turns = 0, rotation } = {}) {
  const id = `Persistent_Level:PersistentLevel.Build_${type}_C_${objects.length + 1}`,
    o = new SaveEntity(`/Game/FactoryGame/Buildable/Factory/${type}/Build_${type}.Build_${type}_C`, "Persistent_Level", id),
    half = (turns * Math.PI) / 4;
  o.flags = 8;
  o.needTransform = true;
  o.parentObject = reference("Persistent_Level:PersistentLevel.BuildableSubsystem", "Persistent_Level");
  o.transform = { translation: point(at), rotation: rotation ?? { x: 0, y: 0, z: -Math.sin(half), w: Math.cos(half) }, scale3d: { x: 1, y: 1, z: 1 } };
  o.properties = named(properties);
  o.specialProperties = { type: /^Conveyor(Belt|Lift)/.test(type) ? "ConveyorSpecialProperties" : "EmptySpecialProperties" };
  o.saveCustomVersion = 0;
  objects.push(o);
  return o;
}

const paint = (name) => ({
  mCustomizationData: struct(
    "FactoryCustomizationData",
    named({ SwatchDesc: property("ObjectProperty", reference(`/Game/FactoryGame/Buildable/-Shared/Customization/Swatches/SwatchDesc_${name}.SwatchDesc_${name}_C`)) }),
  ),
});
const machine = (type, recipe, at, clock = 1, turns = 0) =>
  build(
    type,
    at,
    {
      mCurrentRecipe: property("ObjectProperty", reference(`/Game/FactoryGame/Recipes/Recipe_${recipe}.Recipe_${recipe}_C`)),
      mCurrentPotential: property("FloatProperty", clock),
      mPendingPotential: property("FloatProperty", clock),
    },
    { turns },
  );

const splineType = { name: "StructProperty", children: [{ name: "SplinePointData", children: [] }] };
/** A belt or a tube along straight lines, with round corners. */
function line(type, points, radius = 2) {
  const minus = (a, b) => a.map((v, i) => v - b[i]),
    length = (v) => Math.hypot(...v),
    times = (v, k) => v.map((n) => n * k),
    unit = (v) => times(v, 1 / length(v)),
    spline = [{ at: points[0], leave: [0, 0, 0], arrive: [0, 0, 0] }];
  const straightTo = (at) => {
    const last = spline.at(-1),
      way = minus(at, last.at);
    last.leave = way;
    spline.push({ at, arrive: way, leave: way });
  };
  for (let i = 1; i < points.length - 1; i++) {
    const into = unit(minus(points[i], points[i - 1])),
      out = unit(minus(points[i + 1], points[i])),
      r = Math.min(radius, length(minus(points[i], points[i - 1])) / (i > 1 ? 2 : 1), length(minus(points[i + 1], points[i])) / (i < points.length - 2 ? 2 : 1)),
      start = minus(points[i], times(into, r));
    if (length(minus(start, spline.at(-1).at)) > 0.01) straightTo(start);
    // With this factor, the curve is a quarter of a circle.
    spline.at(-1).leave = times(into, r * 1.657);
    spline.push({ at: minus(points[i], times(out, -r)), arrive: times(out, r * 1.657), leave: out });
  }
  if (length(minus(points.at(-1), spline.at(-1).at)) > 0.01) straightTo(points.at(-1));
  const [origin] = points,
    entry = ({ at, arrive, leave }) => ({
      type: "SplinePointData",
      properties: named({ Location: vector(minus(at, origin)), ArriveTangent: vector(arrive), LeaveTangent: vector(leave) }),
    });
  return build(type, origin, {
    mSplineData: {
      type: "ArrayProperty",
      name: "",
      propertyTagType: { name: "ArrayProperty", children: [splineType] },
      structTag: {
        propertyName: "mSplineData",
        binarySize: 0,
        propertyTagType: splineType,
        propertyType: "StructProperty",
        index: 0,
        subtype: "SplinePointData",
        structGuid: [0, 0, 0, 0],
      },
      values: spline.map(entry),
    },
  });
}
const belt = (...points) => line("ConveyorBeltMk1", points);
const lift = (x, z, from, to) => build("ConveyorLiftMk1", [x, from, z], { mTopTransform: struct("Transform", named({ Translation: vector([0, to - from, 0]) })) });
const splitter = (x, y, z) => build("ConveyorAttachmentSplitter", [x, y, z]);
const merger = (x, y, z) => build("ConveyorAttachmentMerger", [x, y, z]);

/** A power line between two places on two buildings. The game saves a line at the place where it joins the second one. */
function wire([from], [to, place]) {
  const o = build("PowerLine", place),
    end = (e) => reference(`${e.instanceName}.PowerConnection`, "Persistent_Level");
  o.specialProperties = { type: "PowerLineSpecialProperties", source: end(from), target: end(to) };
}
const joins = (o, x, y, z) => [o, [x, y, z]];

// The two floors. The top of the lower one is at 1 m, and the top of the upper one is at 13 m.
const LOW = 1,
  HIGH = 13,
  BELT = 1; // The top of a belt is 1 m above its floor.
// They fill the whole designer, which is 6 × 6 foundations (Mk.3).
for (let x = -20; x <= 20; x += 8)
  for (let z = -20; z <= 20; z += 8) {
    build("Foundation_8x1_01", [x, 0.5, z], paint("Concrete"));
    if (z > -8) build("Foundation_8x1_01", [x, HIGH - 0.5, z]);
  }
// They stand in the lower floor and end below the upper one, a little inside the edges, so that no two faces are at the same place.
for (const x of [-22.5, 22.5]) for (const z of [-6.5, 22.5]) for (let y = 2; y < 12; y += 4) build("Pillar_Small_Metal", [x, y, z]);

// Lower floor: 60 ore a minute become 60 ingots, and those become 30 plates and 15 rods.
const y = LOW + BELT;
splitter(-4, y, -22);
belt([-6, y, -22], [-10, y, -22], [-10, y, -19]);
belt([-2, y, -22], [2, y, -22], [2, y, -19]);
const smelters = [-10, 2].map((x) => machine("SmelterMk1", "IngotIron", [x, LOW, -14]));
merger(-4, y, -7);
belt([-10, y, -9], [-10, y, -7], [-6, y, -7]);
belt([2, y, -9], [2, y, -7], [-2, y, -7]);
belt([-4, y, -5], [-4, y, -3]);
splitter(-4, y, -1);
belt([-6, y, -1], [-13, y, -1], [-13, y, 3]);
belt([-4, y, 1], [-4, y, 3]);
belt([-2, y, -1], [8, y, -1], [8, y, 3]);
const low = [
  machine("ConstructorMk1", "IronPlate", [-13, LOW, 8], 0.75),
  machine("ConstructorMk1", "IronPlate", [-4, LOW, 8], 0.75),
  machine("ConstructorMk1", "IronRod", [8, LOW, 8]),
];
belt([-13, y, 13], [-13, y, 14]);
merger(-13, y, 16);
belt([-4, y, 13], [-4, y, 16], [-11, y, 16]);
belt([-13, y, 18], [-13, y, 21]);
belt([8, y, 13], [8, y, 21]);

// Upper floor: the rods become 60 screws a minute, and the assembler takes those and the plates.
const up = HIGH + BELT;
lift(-13, 21, y, up);
lift(8, 21, y, up);
for (const x of [-13, 8]) build("FoundationPassthrough_Lift", [x, HIGH - 0.5, 21], { mSnappedBuildingThickness: property("FloatProperty", 100) });
belt([8, up, 21], [8, up, 19]);
splitter(8, up, 17);
belt([6, up, 17], [3.5, up, 17], [3.5, up, 12]);
belt([10, up, 17], [12.5, up, 17], [12.5, up, 12]);
const screws = [3.5, 12.5].map((x) => machine("ConstructorMk1", "Screw", [x, HIGH, 7], 0.75, 2));
belt([3.5, up, 2], [3.5, up, -1], [6, up, -1]);
belt([12.5, up, 2], [12.5, up, -1], [10, up, -1]);
merger(8, up, -1);
belt([8, up, -3], [8, up, -5], [-8, up, -5], [-8, up, 0]);
belt([-13, up, 21], [-13, up, 18], [-17, up, 18], [-17, up, -5], [-12, up, -5], [-12, up, 0]);
const assembler = machine("AssemblerMk1", "IronPlateReinforced", [-10, HIGH, 8]);
belt([-10, up, 16], [-10, up, 19], [-8, up, 19]);
build("StorageContainerMk1", [-3, HIGH, 19], {}, { turns: 1 });

// Power: a line of poles on each floor, and one cable up.
const pole = (x, floor, z) => joins(build("PowerPoleMk2", [x, floor, z]), x, floor + 7.6, z);
// The connector of each machine, from src/blueprint/power.ts in the library. The two machines for screws have a half turn.
const CONNECTOR = { smelter: [2.2, 4.8, -3.1], constructor: [2.1, 6.85, -4.7], assembler: [4.85, 6.75, 0.75] };
function at(o, kind, x, floor, z, turned = false) {
  const [dx, dy, dz] = CONNECTOR[kind],
    way = turned ? -1 : 1;
  return joins(o, x + way * dx, floor + dy, z + way * dz);
}
const A = pole(-4, LOW, -14),
  B = pole(2, LOW, 8),
  C = pole(21, LOW, 0),
  D = pole(21, HIGH, 0),
  E = pole(-3, HIGH, 8);
smelters.forEach((m, i) => wire(A, at(m, "smelter", [-10, 2][i], LOW, -14)));
low.forEach((m, i) => wire(B, at(m, "constructor", [-13, -4, 8][i], LOW, 8)));
wire(A, B);
wire(B, C);
wire(C, D);
wire(D, E);
screws.forEach((m, i) => wire(E, at(m, "constructor", [3.5, 12.5][i], HIGH, 7, true)));
wire(E, at(assembler, "assembler", -10, HIGH, 8));

// A hypertube along the side, up to the upper floor.
build("PipeHyperStart", [22, 2.5, -20]);
line(
  "PipeHyper",
  [
    [22, 2.5, -20],
    [22, 2.5, -14],
    [22, 15, -14],
    [22, 15, -4],
  ],
  3,
);

// Railings at the open side of the upper floor, windows at the back, and lamps in front.
for (let x = -22; x <= 22; x += 4) build("Railing_01", [x, HIGH, -8], {}, { turns: 1 });
for (let x = -20; x <= 20; x += 8) for (const h of [LOW, LOW + 4, HIGH, HIGH + 4]) build("Wall_Window_8x4_01", [x, h, 24], {}, { turns: 1 });
for (const x of [-22, 16]) build("StreetLight", [x, LOW, -23]);

const FORMAT = { chunkHeaderVersion: 572662306, packageFileTag: 2653586369, maxUncompressedChunkContentSize: 131072, compressionAlgorithm: 3 };
const chunks = [];
const { configFileBinary } = Parser.WriteBlueprintFiles(
  {
    name: "Demo",
    compressionInfo: FORMAT,
    header: { headerVersion: 2, saveVersion: 51, buildVersion: 404994, designerDimension: { x: 6, y: 6, z: 6 }, recipeReferences: [], itemCosts: [] },
    config: {
      configVersion: 4,
      description:
        "A small iron factory: 60 iron ore/min become 5 Reinforced Iron Plates/min.\n\nThis is an example made for this page. Turn it, zoom in, and use the buttons below it to hide a layer.",
      color: { r: 0.95, g: 0.3, b: 0.07, a: 1 },
      iconID: 14,
      referencedIconLibrary: "/Game/FactoryGame/-Shared/Blueprint/IconLibrary",
      iconLibraryType: "IconLibrary",
      lastEditedByLegacy: [],
    },
    objects,
  },
  (header) => chunks.push(header),
  (chunk) => chunks.push(chunk),
);
fs.writeFileSync(OUT + ".sbp", Buffer.concat(chunks));
fs.writeFileSync(OUT + ".sbpcfg", Buffer.from(configFileBinary));
console.log(`Demo.sbp: ${objects.length} buildings, ${fs.statSync(OUT + ".sbp").size} bytes`);
