# Rules for the guide

Read this before you change the guide. These are the decisions that the owner of the guide made, the facts about the game that the designs use, and the things that nobody has tested.

## What the owner wants

### Blueprints
- Use the smallest blueprint that makes sense. The sizes are Mk.1 (32 m, Tier 4), Mk.2 (40 m, Tier 6) and Mk.3 (48 m, Tier 9).
- A factory blueprint is as small as it can be (the owner, 2026-12-28, after stamping the Smelter in the game). `compact` in `src/guide/data/1-blueprints.js` makes the smelter, foundry, constructor and assembler rows: one deck, 16 m deep for smelters and constructors, 20 m for foundries and 24 m for assemblers. A foundry and an assembler take 10 m of a row. The product leaves on the floor at the back. The splitters and mergers are as near to the machines as in 30 blueprints that players shared: 4 m between two of them, 6 m from the middle of a constructor or a smelter to the middle of its splitter, 10 m from an assembler to its splitter and 8 m to its merger. The game permits lifts from 4 m.
- A blueprint must never give free parts (the owner, 2026-12-30: "we're making cheat blueprints", after building and deleting Mine Frames gave Steel Beams). The game charges the cost in the file, but gives back the real cost. The library counts the cost, so fix it there, never in a file.
- Tell the owner before you use a larger one. A larger one is acceptable if it unlocks at the same tier as the item. Do not make the owner rebuild items from an earlier tier.
- Make modules that go together in different ways. Do not make a blueprint for one simple part, such as a stair.
- Use only two words. A **blueprint** is one thing that you save and stamp. A **design** is more than one blueprint put together, with the parts that you build by hand. Keep the two apart in each list. Orange is for a blueprint and blue is for a design. All accents of a panel use that color: the bar, the selected buttons, the tabs, the tag and the large numbers (`--kind`, `--big`). All blueprint badges are orange. Do not show this with colors in the 3D view.
- Write a rate as 30/min or 30 m³/min on the number itself, not as "30 a minute" (the owner). Say what the numbers of a size are, such as "Size (width × depth × height)". `rowsOut` adds this.
- The ground that a design takes is in foundations, such as 45 × 32 foundations, because a person builds a site from them (the owner, 2026-12-29). So are the other lengths along the grid of a design. `inFoundations` in `src/guide/data/1-blueprints.js` writes them. The size of one blueprint stays in meters, because it can be smaller than a foundation, and so do heights and what is not on the grid, such as a bend or the length of a tube.
- Each design lists its blueprints, and each name there is a link that opens the blueprint in the chapter where it is introduced (`HOME` in `src/guide/js/3-app.js`).
- Show each part of a design as a blueprint, also if it is plain. The owner wants to decorate the blueprints later, here or in the game.
- Each tab is one word (Blueprints, Designs, Phases), and the heading of a chapter starts with the word on its tab. Keep all names short and simple. Do not give a small subject its own chapter. Put it in the chapter where the reader uses it.
- The order teaches. Only the intro at the top looks ahead, to show what the guide builds towards. After it, no chapter uses, names or links to something that comes later, because the owner found things such as the utility line in General before they were explained. General has only building blocks. If two things belong together, the later one says so and links back. The orange band of a part can list the chapters of that part, but not of a later one. `checks/check.mjs` looks at the links, the names and some subjects, on each card too. Add a new subject to `SUBJECTS` there.
- The guide has five parts between the intro and Organizing. Later is the last part. Organizing was the first part before, but its list of folders names every blueprint. General has the pieces that all others use. Factory is all that happens inside one site, with the belts. Power has the plants. Transport is all that goes from one site to another. Sites has the places that a person builds from the pieces of the other parts: Mines, Storage, Hub and Phases. The owner asked for this, because General had logistics and transport in it. Each part starts with an orange band that says what it is for.
- A blueprint comes before each design that uses it, and it is in a place where a person looks for it. The Leg and the pillars are in Foundations, because walkways, hypertubes, utility lines and track use them. `CHAPTERS` in `src/guide/data/98-chapters.js` has the place of each piece, and `checks/check.mjs` looks at the order.
- Call a blueprint a blueprint. Do not use the word "cube", because the game does not have it. The code uses the same two words as the page: `BLUEPRINTS` and `DESIGNS`, and a stamp is one blueprint in a design. A row is counted in blueprints, not in machines.
- The Phases chapter has all five phases of the Space Elevator (`PHASES` in `src/guide/data/3-items.js`). The owner wants the parts of a phase to take about the same time. The part that takes the longest with one full blueprint sets the time, and the other parts get the smallest number of machines that is not slower (`balanced` in `src/guide/js/1-ui.js`). Speed makes that time shorter. One machine is the minimum, thus the automated wiring of Phase 2 is still early.
- Phase 2 has a whole factory (`src/guide/data/97-phase2.js`). It is inside the Phases chapter, in the same band with the same color, because the owner did not want it to look like a different section. It only shows if that phase is open. The owner wants it well organized, in more than one building, and not massive, because it is from before the trains. But the owner will keep it for a long time.
- Improvements to an old design go in the Upgrades chapter.
- In the list, a row has the name of the machine that makes the product. If there are different versions, a word is in front (Screw and Cable Constructor).
- The bar above a blueprint has its name and, if it is different, the name of the blueprint in the game, without words in front of it (the owner, 2026-12-28).
- A number that the reader can change has a - and a + button. Columns × rows × floors, in this order, can also be typed (the owner, 2026-12-28). A choice between words is a row of buttons.
- Each factory blueprint has "Columns", the number of copies in a row. The owner could not see how the refineries chain, because a single blueprint leaves out the belts to the next copy. The row shows them, and each lane has the slowest belt that is fast enough at each copy: the inputs are fastest at the start and the output at the end. A row ends where a lane needs more than a Mk.6 belt or a Mk.2 pipe (`longest` and `rowOf` in `src/guide/data/4-lanes.js`), or at 50 copies, because some items are very slow. The strips on the card show the belt for each length. The output end stays in place, because a row grows toward its inputs.
- A blueprint card has its parts in this order (the owner, 2026-12-29, who found that the facts were lost): the note with In and Out, One blueprint with all its facts, Columns, Rows and floors, and Save it as. The number below each belt in Columns replaced the table "Blueprints per belt", because both said the same. What a lane needs is next to its map, and the steps for lines by hand are folded.
- The facts of a card have short names (the owner, 2026-12-29): "4 Iron Rod Constructors", "Input" and "Logistics" (the fastest belt or lift inside). Every machine shows its clock speed, also 100%. Power is only the power at these speeds.
- Next to "Columns" are "Rows" and "Floors" (the owner, 2026-12-27). `Stack` in the library has the places and the lines, as in Composer, and `stackOf` in `src/guide/data/4-lanes.js` uses it. The rows stand side by side without an aisle. One line in front takes a lane to all rows and floors. If a Mk.6 belt or a Mk.2 pipe cannot carry that, the lane has as many belts or pipes as it needs, each for some of the rows and floors. Pipes work like belts here, and a lane only splits when it needs more (the owner, 2026-12-28). A pipe has no line outside if it can go through the blueprints (the owner, 2026-12-28): `throughOf` in the library finds the free arms of junctions in line, and the places where a pipe can go up through a floor hole. Thus keep a pipe that runs along z free at both ends, as the two in the Belt and Pipe Refinery: no pole is in line with them. A floor is 16 m or 32 m high. With more than one floor, "Decks apart" is off. The guide draws at most 100 copies. `checks/check.mjs` looks at this.
- Belts part only on level ground, where a splitter fits. Two lifts never share a column, because a split on a vertical is hard to line up in the game (the owner, 2026-12-28). `clashes` in the library finds this, and `npm run check` runs it on every item with rows and floors.
- Lines outside the blueprints are fine, as long as it is clear how to build them (the owner, 2026-12-28). The card of a blueprint with rows or floors has the steps and what each lane needs. The words come from `wiringSteps` and `wiringOf` in the library, and Composer has them too. These lines carry more than one row, so their belts are faster than those of the row. The card shows them as a map with the rows and floors where they are in the model (`frontOf` in `src/guide/data/4-lanes.js`), because the owner saw Mk.5 belts in the model that the card did not name (2026-12-28). One strip along the whole line was not clear to the owner. Each floor has its own line, also if two are the same, so that the maps line up (the owner). A lane that needs more than one belt or pipe has a tag with the number, a gap between the lines and an arrow where each comes in or goes out (`gatesOf`), because lines side by side looked like one (the owner, 2026-12-28).
- The Constructor has four sizes (x1 to x4) and the Assembler has two (x1 and x2), so that a small line has no idle machines. They are one design at different lengths, and one entry in the list with a choice on the card. All other blueprints have one size. The owner does not want more sizes without a good reason.
- Each factory design goes from one machine at its end to eight (four for the computer, three for the aluminum). `PLAN` in `src/guide/data/5-designs.js` makes each step from the flow, thus do not write the steps by hand. The strips below the model show the belt that each lane needs at each step.
- A factory design uses the size that fits.
- No machine is idle. If a blueprint has more machines than it needs, they all have a recipe and share the work at a lower clock speed. The card and the model show that speed (`clock` in `src/guide/data/3-items.js`). Underclocking needs research in the MAM, thus the page also says that 100% works.
- Show clearly which blueprints are Mk.2 or Mk.3, and which belts are faster than Mk.1.
- Station bays and ports show the fastest belt (Mk.6, `TOP`). The owner upgrades the belts in the game. Factory blueprints and designs show the slowest belt that is fast enough, because the recipe sets the flow.

- The lanes of a factory blueprint go from edge to edge, so the belts and the pipes of two copies side by side meet at exactly the same point (the owner, 2026-12-28, after stamping two Foundries). Before that, an input stopped at the last machine and an output started at the first one, and Auto Connect or the player had to fill the gap. In the game, that left loose ends between the copies. At the two ends of a row, a short piece of each lane now leads nowhere, and the model shows no items on it (`tails` in `src/guide/data/99-files.js`). No other belt or pipe leads nowhere. `checks/check.mjs` looks at this in the files of both sets.
- A factory blueprint has no foundations below its machines, because they go on a floor that is already there (the owner, 2026-12-28). In a file, the machines stand at height 0. The upper decks stay, because machines and belts stand on them. A model of one blueprint shows no floor. Designs, halls, rows behind each other and floors show the floor that a player builds first, and their lists count it (`floorUnder`, `floorOf` and `floorTiles` in `src/guide/data/5-designs.js`). The General blueprints keep their foundations.
- A pipe turns with a pipeline junction, for exact corners of 90 degrees (the owner asked for this). A model draws one at each corner and at each place where one pipe meets a different one. The library finds these places (`Model.pipes`, which the viewer page and Composer use too), thus two pipes that meet must have exactly the same point in the data. Do not put a pipe on a curve, also not on the corner of a Pipe Deck. Belts have round corners.
- A model only has the parts that its recipe uses (`partsOf` in `src/guide/data/4-lanes.js`). A general blueprint has a lane for each possible output, and the owner saw a pipe on the Pure Iron Ingot Refinery that led nowhere. A recipe with two outputs shows both, each on its own lane to the end of the row. A recipe with nothing on the upper deck, such as Turbofuel, has no floor there, and the buttons for the decks go away. Pipes have arrows for the way of the fluid and a box at each junction, because the owner could not see where the fluids go and come together. `checks/check.mjs` looks at each recipe.
- The same is true for a design: do not show a belt with items on it if nothing brings or takes them. A rack stops at the last lane that it feeds.

### Utility Bridges
- The owner asked for one blueprint with a hypertube, power and a belt, and later for many belts at once: three miners, each with a belt of its own that can be a full Mk.6, each to its own freight platform. The owner had a line with 8 belts and 8 pipes in a different save.
- A deck has up to three belts and pipes, 2 m apart, because that is the most that fits between the posts, and a line of a port has three cars. The types are Utility Bridge (with the tube and the pole), Two-Way Utility Bridge, Belt Deck, Pipe Deck and Mixed Deck. One utility line needs only one tube, thus the other decks do not have one.
- One card for each shape shows every piece of that shape (the owner, 2026-12-28): 0 to 3 belts and 0 to 3 pipes, three in all, with or without the hypertube, and a direction for each belt. Each choice is still a blueprint of its own, because one stamp is faster than two. The names say what a piece carries: Utility Bridge has the hypertube, and Belt Deck, Pipe Deck and Mixed Deck do not. Before that, each type had a row of its own in the list, and that was too long.
- On a deck with both, the belts have the first lanes and the pipes have the last ones. In a corner with a pipe on the inner side, the belts bend around the corner of the pipe with a radius of 2 m or more, which is the smallest one in the game (wiki).
- Left and Right corners have the same lanes at both ends as a straight piece, thus a corner with a belt and a pipe, or with belts in both directions, is not always an exact reflection. For belts that all run away from a station, the pieces are turned around. With pipes beside them that is not possible, thus it is the version with the belts back.
- Each belt or pipe that goes over a gap uses these decks, also a short one (the owner asked for one system, with pipes, 2026-12-28). It has no design of its own, because it is the same as any other utility line (the owner refused a Gap Crossing).
- The versions x1, x2 and x3 are there so that a person builds faster and does not remove belts (the owner, 2026-12-28). A design uses the version that fits. Belts and pipes have the same places (the owner, 2026-12-28): one is in the middle, two are at the sides, and three fill the deck. An aisle and a balancer have the same lanes. Thus a piece can be turned by half: its exit is also its entry.
- Decks go on top of each other (4 m apart, four decks are one floor) or next to each other. The owner wants both to be easy. The Entry and the Exit of an upper deck are one foundation further out than those of the deck below, and stand on a short piece of it. Thus the normal pieces are enough for each mix (the owner did not want one piece for each combination of two decks, 2026-12-28). In the guide, a stack is two decks high. A third one works the same way, one more foundation further out.
- The shapes are the straight piece, the short piece, the slopes, the corner, the Entry and the Exit. There are no double pieces. The short piece is there because the outer deck has a longer way around a corner, and for the ends of a stack.
- The Entry and the Exit work at any height (the owner, 2026-12-28), because a utility line comes from far away and does not match the height of the place where it ends. They are frames without a floor on the ground, so that they can go into it. The belts end at the top, on a half foundation, and the owner pulls the lifts down by hand inside the frame. There are no lifts in the blueprint, because a lift in a blueprint has one height. The sides toward the line and away from it have no beams below the top, thus the belts can leave the frame at each height. Above 16 m, a person makes the four posts longer. An Entry and an Exit take the place of the first and the last Leg. The lifts are at 2, 4 and 6 m on the ground too, thus they fit an aisle of 8 m. The design Utility Line End (`ubend`) shows this at eight heights. For a few hours there was no Entry or Exit at all, and the owner wanted the frame back.
- The Utility Line Stop is a hypertube stop for the end of a utility line, level with its tube, with an elevator to get down (the owner, 2026-12-30, whose tube ended in line with the belt lifts, so that it had to bend). The Personnel Elevator is in the blueprint, because the stop always stands beside an Entry or an Exit, thus its height is always the same (the owner's idea, 2026-12-30). Its two stops, their doors, names and icons are as in the save of the owner. If the frame is in the ground or on longer posts, only the lower stop changes. The game takes an elevator in a blueprint: a crash with it was fixed in version 1.2.4.0 (patch notes). The bottom of the stop is level with the bottom of the frame of the Entry or the Exit. Its floor is at 20 m, because elevators and foundations go in whole meters, and its first hypertube support stands on a beam that is half in the floor, because the lowest support is 1.75 m high. The support of the entrance stands right on the floor, and the tube goes down 0.5 m to it (the owner, 2026-12-30). The place of the entrance in the door, the frame of beams around the roof and the beam connectors are from the save of the owner, who changed them by hand. Its room is one foundation with walls of the game around it, and the elevator is the fourth wall (the owner, 2026-12-30, from the game: the space around the elevator was open, its power line went through a wall, and beams are not good walls). The side of the tube is an open door frame, so that nothing is in the way of who comes out. Two wall outlets back to back take the power in, as on the Mine Frame. The walls are the kinds that the owner's save had unlocked then: FICSIT Wall and Full Frame Window, and no Concrete Walls or gates. The stop has no power pole, because the owner wants the poles in line with those of the utility line, and that side is not the same for an Entry and an Exit. It has posts only at the far end, thus the belts can turn to both sides right after the frame, as in the yard of the owner. The elevator is beside the far half. In the yard of the owner, it fits between the belts and a Mine Frame.
- Workflow of the owner: keep the utility line level, with one Leg at each second joint, and put more Legs below them at the end, where the ground is lower. A deck at the side of a different one has no Legs, because they only take time. Utility Line shows this over a valley.
- The tube and the pole are as high above the deck as on a Pylon. Thus a Utility Bridge on a Leg can go on over Pylons, or into a Junction.
- The tube ends at its supports, 4 m before the edge, so that two supports are never in one place. Only the wire is by hand.
- A Leg is only pillars and beams (the owner, 2026-12-29, who did not like the look of its two foundations). The Pylon, the Junction and the Booster have a foundation of their own instead, at the height of the floor of a deck. Two pillars of a stack never overlap and never stand a few centimeters apart, because the owner saw both in the game. A ladder is on the outer side of each pillar stack (the owner, 2026-12-29). It goes from 1 m to 17 m, which is the floor of a deck, thus the ladders of stacked Legs join.
- A Leg is below each second joint, 64 m apart, and below each corner. A slope is 8 m, thus two slopes are one Leg.
- The name is Utility Bridge (the owner, 2026-12-28), because it must say that people, items and fluids move on it. The name was Skyway before, and Lines before that.
- A utility line is the whole way between two places, such as from a miner to a factory (the owner, 2026-12-28). In general, each utility line has one hypertube. This is also true for a line of a port with only fluids: a Utility Bridge with three pipes (the owner, 2026-12-28).
- Do not split a belt between the cars of a train. The owner wants one belt for each car. For uneven belts there are the Balancers, and they are a choice, not the standard.
- In an aisle, the bay that is nearest to the lifts takes the belt that is nearest to the bays, and so on. Thus no belt crosses a different one. The smelters at a station use the same order.
- The Mines chapter only has what goes around a miner, and the design Far Mine, which shows the start of a utility line for one to three miners.
- In a port, each line has a utility line of its own if utility lines are on (the owner asked for this). It goes over the tracks. The cargo Mixed shows belts and a pipe on one Utility Bridge (the owner asked for this, 2026-12-28).
- A station and a port can use a utility line for cars that load, that unload, or both (the owner asked for this, and said that a utility line can reverse some belts). If all belts run away from the station, the Utility Bridge pieces are turned around, with a Utility Bridge Entry at the station.
- The Two-Way Utility Bridge has two belts one way and the middle one back. It is the middle belt, because then one set of pieces is enough: turned around it has one belt out and two back, and Left is the reflection of Right. It has blueprints of its own, because no way to reverse a built belt was found.
- Only the Utility Bridge of a station has belts in the two directions. The Belt Deck beside it has only one, thus it needs no Two-Way version. `carOrder` in `src/guide/data/9-trains.js` puts the cars in the correct order. Each three cars have a deck, and belts and pipes can share one. With only fluids, the pipes are on the Utility Bridge itself, with its hypertube.
- A tube comes down slowly to its stop, thus it must not be low where the belt or the pipe of the last bay crosses the aisle (the owner found this, 2026-12-28). At a station, the Hypertube Stop is across the aisle from the entrance. At a line of a port there is no room for that, thus the stop is in the aisle, 8 m past the last bay, and its front meets the foot of the Port Stairs. `checks/check.mjs` measures the gap. The walkway goes over the tracks, so that nobody crosses a track on the ground.
- `src/guide/data/956-bridges.js` has the pieces, and `src/guide/data/957-supply.js` has the parts behind a station and beside a port.

### Balancers
- The owner asked for a full section with more types (3-2, 2-3, 4-4 and so on), each with the smallest footprint. There are all types from 2 to 4 belts in and 2 to 4 belts out. One belt in or out needs only a splitter or a merger.
- Each In is split in equal parts, and each Out merges one part of each In. A 4-4 has two rounds of 2-2 balancers. A 3-4 splits each In in two halves first, and then it is two 3-2 balancers. No type has a loop, because a loop takes room on a belt.
- Splitters and mergers stack 2 m apart. A lift is 4 m to 48 m high, it takes 2 x 2 m, and it touches a splitter or a merger without a belt between them. From 1.1, a splitter or a merger can also go on the end of a lift. (wiki)
- A search program in C++ found the layouts. It moved the parts at random, and slowly permitted fewer mistakes (simulated annealing). It is not in the source, because the table in `src/guide/data/952-balancers.js` is all that the page needs. `checks/check.mjs` proves each layout: no part touches a different one, all links are correct, and the flow is equal.
- The search found nothing smaller: no layout one foundation wide for more than two belts, no 2-2 on one foundation, and no 3-4, 4-3 or 4-4 on four foundations.
- The height is 15 m, thus a balancer fits below the next floor of a building.
- The lanes at both ends are those of a Belt Deck, thus a balancer can go straight after the lifts of a Utility Bridge. A Station with 2, 3 or 4 cars has a button that adds one.

### Alternate recipes
- The guide has all the alternates that a blueprint in the guide can make. An alternate is an entry of its own, because it frequently uses a different machine. Its name is the name of the recipe and the machine: Pure Iron Ingot Refinery.
- The list shows the standard recipes or the alternates. The card of a standard item has links to its alternates, and an alternate has a link back.
- The standard designs, the Inputs table and the Phases do not use alternates. The aluminum design and the Diluted Fuel Plant do.
- All rates are from the data of SatisfactoryTools (1.0), and most of them were compared with the wiki in December 2026, with no difference. Not compared: Caterium Wire, Caterium Circuit Board, Coated Iron Plate, Coated Iron Canister, Charcoal, Electrode Circuit Board, Electromagnetic Connection Rod, Fine Black Powder, Fused Quickwire, Fused Quartz Crystal, Heavy Flexible Frame, Heat-Fused Frame, Infused Uranium Cell, Insulated Crystal Oscillator, Plutonium Fuel Unit, Polyester Fabric, Quartz Purification and Automated Miner.

### Layout
- Label the lanes `Lane N: Item In` or `Lane N: Item Out`. A lane number always means the same place: 1 to 3 are on the floor from the front to the back, 4 and 5 are 5 m above lanes 1 and 3, and 6 is on the upper deck (the owner, 2026-12-28, instead of odd and even numbers). Lanes 1 and 4 are 2 m from the front, and lanes 3, 5 and 6 are 2 m from the back, thus their distance from the front depends on the depth of the blueprint (`deepOf`).
- The product is on lane 3, on the floor. It is on lane 6, on the upper deck, only in the Refinery, the Belt and Pipe Refinery, the Blender and the Manufacturer, because lane 3 has something else there. The second item of an assembler or a foundry is on lane 4.
- The lanes confused the owner (2026-12-28), because the text gave each lane a job. A number is only a place. The kind of machine, and solid or fluid, decide the lane, and not product or byproduct: a refinery sends a solid out on lane 6 and a fluid on lane 3, also if the fluid is the product (Fuel). A blender uses lanes 6 and 2. No recipe of the game has two solid or two fluid outputs. A table with all of this was too much for the owner: the Lanes chapter says only why the lanes exist, and one short line for each lane.
- Fluids are always on the floor, because that needs the least head lift. The owner asked for this in each blueprint with a fluid (2026-12-27): no belt is on the floor there. The belts come in above the pipes, and each lift is right on the opening of its machine. `checks/check.mjs` looks at this. In the factory blueprints, the only pipe that rises is in the Blender: lane 3 has to cross the pipe of lane 2, because a row has three pipes that go all the way through. It goes up 2 m for that. In the aluminum design, the fresh water comes in from above the junction, so that the used water goes first. A Pipe Deck is as high as the other utility lines, because it goes from one site to another.
- Use the real parts of the game, with their real sizes. Do not guess the shape of a part. Look it up.
- Curves stay inside a blueprint. The connection between two blueprints is straight.

### Shared code
- The guide, the viewer page and Composer use the same code for the same thing, and it is in the library `satisfactory-blueprint-viewer` (the owner). Do not write a number or a shape again that the library has: recipes, rates, fluids and the power of machines (`RECIPES`, `machinePower`, `powerAt`), the speeds of belts and pipes (`BELTS`, `PIPES`, `markFor`), the colors (`MAT`, `MACHINE_COLORS`), and the drawing of belts, lifts, pipes, junctions and machines.
- `src/guide/data/2-recipes.js` only gives the recipes of the library the shorter names of the guide. An alternate in `src/guide/data/35-alternates.js` has only its name, its blueprint and what a person needs first.

### General
- The part has three chapters: Foundations, Walkways and Lighting. Lighting has the lights that stand alone (`src/guide/data/93-lighting.js`). The owner asked for it, and removed the Power Yard, because it was only the Fuel Plant with the Yard Edge around it. In Walkways, the stairs and the ramp have a row of their own, because the owner did not find them.
- One piece does one job in the whole guide. The Walkway replaced the Bridge of the hypertubes, and the Stairs replaced the Storage Stairs.
- One floor is 16 m, everywhere (`FLOOR` in `src/guide/data/91-storage.js`). The Stairs, the Leg and a floor of the Storage Hub all have this height. The owner refused a ramp to a floor at a different height. The Walkway Ramp is only for uneven ground, thus do not use it between two floors of a design.
- All floors are 1 m above the bottom of a piece. Thus a walkway joins a Hypertube Stop, a Storage Entrance and the pieces of the Hub Home.
- The Sink is one blueprint for all parts of the guide: after a factory row, at an Unload Bay and at the end of the storage. It goes in a belt line, and only the overflow goes into the sink. It is in the Logistics chapter, next to the Overflow Splitter, because the storage comes later.
- The pieces that go over the trains of a port are the Port Walkway and the Port Stairs. They are 9 m up on pillars of their own.
- The Hub Home has two floors. The HUB is in the middle, with the Hub Entrance in front, the Hub Workshop at the end of the shuttle and the Storage Hub at the back. The way up is the Stairs of the Storage Hub. The owner removed the Stairs next to the generators of the HUB, thus do not add other stairs. The Hub Deck goes around three sides at 16 m and joins the second floor of the storage. The owner wants the shuttle to look good, thus keep the sky open above it. `checks/check.mjs` looks at this.
- The Buildings chapter gives the guide its style. The owner does not want a style that is too much, but also not a boring one. Thus each piece also has a job, and all of them use the same parts: concrete, dark metal, glass and one orange beam. The other chapters use the same mix.
- The Foundations chapter has all supports, and the edge of an open floor. The Raised Floor has no walls. The Raised Hall in Buildings is the same floor with a Factory Hall on it. The ones for a floor above uneven ground are in `src/guide/data/945-foundations.js`. The owner asked for supports that look good. The game does not need them. The Floor Pillar stands on the Pillar Middle and the Pillar Bottom of the raised track, thus there is only one kind of pillar.
- Pillars of 16 m and gaps of 16 m fit a hall if each side is a multiple of 32 m, and 16 m for the ring. Thus the Raised Hall has two or four rows of 16 m. All supports go below the floor, thus the factory blueprints do not change.
- A hall is a ring of foundations around the rows, thus the factory blueprints do not change. A wall is one floor high (15 m of room). A gate is 8 m wide, because the lanes are always above the first and the last foundation of a row. A row that is 16 m deep has only gates at its ends. `checks/check.mjs` looks at all the sizes of the hall.
- Do not put a person in a piece that a design repeats many times.
- A mine is on the grid of the owner, and only the miner is not. The Mine Floor and the Mine Frame have room for a miner that is up to 4 m off in each direction, because the floor can move in steps of 8 m. The belt bends to the middle on the last 8 m of the Mine Floor. `checks/check.mjs` looks at each miner, up to Mk.3, at the corners of the orange square. The lamp of the Mine Frame is 1 m from the inside of the frame, right beside the orange square (the owner, 2026-12-30: one step closer to the miner). It leaves room for 2 m on its side, and the card says to delete it for more.
- A mine is in the open, with no walls, doors or roof (the owner, 2026-12-29): a miner is dirty, so being outside makes sense. Before that it had a Mine Gate, a small building with two Large Fans in front of the open frame. The owner built it and saw no point in it: an entrance needs an enclosed building. The sign for the ore is on the frame now.
- The Mine Floor is in the Concrete material with the FICSIT Foundation Swatch (`concrete` in `95-mines.js`; the owner, 2026-12-29). The Yard Edge and the Yard Corner keep the Concrete Structure Swatch: the owner built them and said that they are right.
- The owner built three mines side by side and made them one yard (2026-12-29, read from the save). In all three they took out one foundation of the Mine Floor beside the node and put a new one there, took out the power pole, put a Street Light beside the miner with its arm toward the belt, and put two wall outlets back to back on the top beam of the frame, 2 m from its back, for the miner, the lamp and the lines between the mines. Thus the blueprints have this now, with both outlets, 2 m from the back on the beam above the lamp. They are sunk into the beam (the idea of the owner), because an outlet that sticks out makes the blueprint too big for 2 x 3 foundations. The owner refused both outlets on the front beam and on the back beam, and a beam that is not in line with the posts (2026-12-30). The owner also wants a Beam Connector where beams touch, as on its corners, and a frame around the sign, with nothing open beside it. The foundation was in the way of aiming at the node (the owner).
- The Mine does not mention the purity of a node or the rate of a miner. The owner asked for this. It shows the fastest belt, the same as a station.
- A floor in a model shows only what the game can paint. A color covers a whole foundation. A pattern is one for each foundation, in its middle. The Factory Zone patterns are striped, and they cover a whole foundation, half of it, a quarter, or a line along the edge. Patterns do not show on glass foundations. (wiki, and a picture of the owner) Thus a path is made of whole light foundations, and never a strip. `checks/check.mjs` looks at this.
- HUB in capital letters is the building of the game. Hub is a part of the name of a blueprint.
- The large parts of the HUB in the model are at the places of the solid boxes in the game file. The shuttle is a simple shape. The machines in the Hub Workshop are blocks with their real sizes.
- The owner wants to see the heights of the beams, and if a foundation is 1 m or 2 m. Thus a frame uses real beams: 1 m thick, with the line through the middle at a whole meter, at the end of a post. The card has a list Heights, the viewer has a button Show heights, and each list of parts gives the thickness of the foundations.
- Do not draw a thin beam. For an angled beam, 0.8 m is the smallest width, because that is the narrow side of a Metal Beam. A rail and a bench are different parts.

### Storage
- The Storage chapter is in the Sites part. The hub is a design that grows from 2 to 48 items on 1 to 4 floors, with a hall between two rows of bays. The owner refused a hub that only grows longer.
- A floor is 16 m high. Each floor has the same length, and only the last one can be shorter.
- A shared belt goes around one floor, up one lift, and around the next floor in the other direction. Thus floors 1 and 3 have the right version of the bay, and floors 2 and 4 have the left one.
- Each bay has a Dimensional Depot Uploader on the deck above its container, with a lift from the upper opening. The owner wants it to be always there, thus do not make it a choice.
- The Smart Splitter is in the bay. The owner did not want a separate blueprint for it. All items come on one shared belt.
- One Smart Splitter is enough for each item: the item toward the bay, and Overflow straight on. Overflow also takes each item that has no rule. (wiki)

### Overflow
- The owner wants rows that are larger than necessary, with the overflow in the aisle going to the storage hub. The Overflow Splitter is one blueprint for all rows, because the product leaves on the floor of the last foundation. After a row that ends on lane 6, a lift brings the product down first. It is in the Logistics chapter, next to the Sink.
- The next row comes first: Any straight on, and Overflow to the side. The overflow goes up to a belt along the aisle, 11 m above the floor (level 1), so that a person and the belts to the next row go below it. All aisles join one belt along the front.
- The overflow is a mix of items on one belt. The storage hub sorts it, thus it needs one bay for each item and a Sink at the end.
- `Extra for storage` on a factory design adds that number of machines to each row before the last one (`withStorage` in `src/guide/data/5-designs.js`). A blueprint without sizes comes as a whole. All machines then run at 100%, and the rows before them make enough for that. 0 is the design without the storage.
- The aluminum design has no extra machines (`even`), because its water goes around and must stay in balance.
- Factory to Storage (`src/guide/data/96-feed.js`) shows the whole way: the rows, the storage belt, the Belt Deck and the hub.

### Logistics
- The unit is one belt, not a lane. Before, a rack had one belt and a place for the storage belt, and a version for each lane. The owner refused that, because it was not flexible: not each connection has storage. Do not make a piece for one use of a belt.
- A rack (`src/guide/data/955-racks.js`) carries one belt for anything. Racks stack, 6 m apart, because the lanes have the same steps: rack 1 is at the height of lanes 4 and 5, and rack 2 is at the height of lane 6. A product on the floor goes up to rack 1 with a lift of 5 m. A lift is 4 m at the least, thus each rack can feed each lane.
- A stack is 8 m wide. The belt and the splitters are the 4 m in the middle, and a lift fits in the 2 m on each side. The posts are in the middle of each foundation, thus a lift at z = 2 or z = 6 never touches one.
- The Rack Splitter and the Rack Merger have two parts, one behind the other. Thus the piece is the same if a person turns it by half, and it needs no versions for the direction or the lane. Only the Rack Corner has a Right and a Left version.
- The lift from a rack to a lane is by hand, because its length depends on the two. If a lane 4 or 5 is above a lane 1 or 3, the lift for the low lane goes on the other side, and its belt goes below the racks.
- In the Full Row, the items for lanes 1 and 4 are on the lower racks, because those lanes are at the far end. Thus the upper racks are only at the near end. If there is a lane 4, it is on rack 1, which has the same height. Then a belt joins the two, and that lane needs no lift. Lane 4 of an assembler or a foundry is 2 m further back than the splitter of the rack, so the row starts 4 m after the racks, and the belt has room to change its lane.
- The lift from a rack to a lane is not in a blueprint. Such a piece needs a version for each side, for each of the two places of a lane and for each height.
- To send a belt both ways, or to join two belts that meet, a splitter or a merger goes on a Short Belt Rack without a belt, turned sideways.
- There is no Belt Bridge. It did the same job as a Belt Deck, and the owner took one for the other (2026-12-28). Racks are for belts along rows and buildings, and the decks of the Utility Bridges chapter go over a gap.
- `checks/check.mjs` follows the belts of the Rack Line, of the Full Row with 1 to 4 lanes, and of the Phase 2 factory from end to end.

### Belt Elevators
- The owner asked for a blueprint that stacks and takes belts up, for 1, 2 and 3 belts (2026-12-28). It is one card with a choice, and each choice is a file. The belts have the same places as on a Utility Bridge.
- One elevator is one floor, 16 m, up or down. It has no foundations, and its frame is that of the Entry and the Exit of a utility line (the owner, 2026-12-29), thus elevators go on below those. `crossed` in `src/guide/data/956-bridges.js` has a side of that frame for both. The frame of the Entry or the Exit can also go down over the top elevator, by up to 12 m, because a lift has at least 4 m. Thus elevators work at any height too. The belts at the bottom are on the side below the utility line, because the upper lift looks at the lift in the Exit.
- An elevator down has the same places as one up, and all runs the other way. The file of the one up is still Belt Elevator, because the owner has it in the game.
- All elevators in a stack are the same and none turns. Each belt changes its column on the way, thus the way out is level with the next way in and looks at it, 4 m apart. Auto Connect can put a belt there. Do not make one straight lift through the joint: Auto Connect does not join lifts (see below).
- `ELEVATOR` in `src/guide/data/958-elevator.js` has the places for the model and for the files. `checks/check.mjs` stacks two of each file and looks at the ends.

### Phase 2 factory
- One hall for the smelters and one for each part, plus one for the basic parts (iron plates, rods and screws), because those never leave the other blueprints. All parts go to one Storage Hub.
- All rows run at 100%, and the overflow is what is left. Only the steel beams and the steel pipes have one machine more, because a person builds with them. Thus the factory is small: 22 factory blueprints and 80 machines.
- Each iron smelter blueprint is for one hall. The steel is in balance without a tool: one half of the second foundry blueprint goes to the pipes, and the rest joins the first one. No belt is faster than Mk.3.
- The left halls are the right halls, turned by half. A stack of two racks is between the Smelting Hall and the other halls. The storage belt is on rack 1, the ingots are on rack 2, and the ground is free. The ingots leave the smelters on the floor, and lifts take them up. The ore belts turn off one after the other, thus they do not cross. The coal is 5 m up, the same as lane 4 of the foundries.
- Each hall is a multiple of 16 m, because of the walls. `gatesAt` puts the gates where belts go through.
- A hall with blueprints that have machines on the upper deck needs two floors. The Smelting Hall needs one.
- Two buildings are optional (the owner, 2026-12-29): the Motor Hall for motors and copper sheets, from the ore processing that is there, and the Concrete Hall for concrete and encased beams, from limestone. With both, the factory makes all parts of Phase 2 from limestone, iron, copper and coal. Each one is a choice on the card of the factory, and off at the start. The rest does not change without them.
- The Motor Hall uses only what is left: 24 iron ingots/min from the smelter of the versatile frameworks and 20 copper ingots/min, thus both smelters are almost at 100%, and the stators that go to storage. That gives about one motor/min. A Smart Splitter in the storage belt takes the stators.
- The Concrete Hall takes 9 of the 15 steel beams/min that go to storage, also with a Smart Splitter. Its assembler runs at 50%, because a person builds with steel beams. It has three constructors for concrete and not four, because the storage belt must not need more than a Mk.3 (267 of 270/min with both buildings).
- They stand in front of the halls, one on each side of the Storage Hub, because the storage belt with the stators and the steel beams ends there. The copper is on a third rack. The stators run on the ground below the racks, because the storage belt has their height.
- The card of the factory lists every item that goes to storage, with its rate, and not only those of the optional buildings (the owner, 2026-12-29). `stored` has them.
- With one of them, the Storage Hub still has 16 bays. With both, it has 18.
- Each phase has a link that opens its factory in Composer, with the same blueprints, places and rates (the owner, 2026-12-29). `composerPlan` in `src/guide/data/975-composer.js` makes it from the model, thus nobody writes it by hand, and the options and the Power Shards of the card count too. Composer has no walls, racks and floors, and one Storage Container is there for the Storage Hub.
- `checks/check.mjs` follows each belt from end to end. Only the five ore belts and the limestone can have an open end. It also looks if a belt, a lift or a splitter stands in a different one or in a post of a rack.

### Organizing
- The part has three short chapters: Folders, Updating and Sharing. The owner does not want general information about the game there, such as which characters a name can have.
- Each blueprint has the part "Save it as" on its card: the name, the description, the folder, the icon and the color. `saveAs` in `src/guide/data/93-folders.js` makes it, thus all of them have the same form.
- Names are in Title Case, in the guide and in the game, and they are the same in both. This is for blueprints, designs and items. In a sentence, an item stays in small letters.
- A factory blueprint in the game is for all items of its layout, and has the name of the layout: Constructor x4. The owner does not want hundreds of files that are almost the same, and sets the recipes in the game (2026-12-28). It has all belts and pipes, all of the slowest type, so that it can be built early. The guide still calls a copy that makes an item by the item, the machine and the size: Iron Plate Constructor x4. A version for the Mk.2 designer has Mk.2 at the end.
- A blueprint with two sides has Right or Left at the end of its name.
- The description has these lines: what it does, the lanes (not for a factory blueprint), the designer and the version. The owner does not want the folder in it.
- The color of the icon is the category, because the color is in the file and the category is not.

### Hypertubes
- A hypertube entrance is always on a support, never on the floor (the owner, 2026-12-30). The support is right below its opening, as in the owner's saves, thus the entrance is 0.75 m above the floor and its tube stays level. In a stop, the opening is level with the back of the door frame, so that the power line does not go through the beam above the door.
- A stop is in the middle of the entrance or the deck that it joins. If the entrance is two foundations wide, the stop moves 4 m to the side. Only the card of the Hypertube Stop says how, and the other cards have a link to it. The Port Hypertube Stop has its own arm of 8 m, thus it stays on the grid.
- One tube in both directions, and one door for each stop. The Hypertube Stop is for a stop along a line, and the End Stop is for the end of a line. The owner plays alone and uses the Hypertube Stations mod and the Hypertube Regulator mod.

### Trains
- Double Track everywhere. Single track is only for a port or a station.
- Junctions are made of pieces that each fit a Mk.2 blueprint, with the signals in them. They must be symmetric.
- Do not show a track that nothing uses.
- Call the signals Block Signal and Path Signal. The game adds the Railroad Switch Control by itself, so do not list it.
- Raised track has a top, a middle and a bottom, with angled beams. The idea is from the Route 66 blueprint set.

### Power Shards
- The owner wants Power Shards in the numbers and the layouts of all sections (2026-12-29). A stepper, Shards per machine, goes from 0 to 3. It starts at 0, and the browser remembers it.
- There are three settings, because a person does not have shards for everything: `factory` for all factory machines, `power` for the plants, and `mines`. A panel gets the stepper with `data-shards` (`src/guide/js/0-panel.js`).
- In a blueprint, all machines get faster by the same part, so the ratios stay right. The fastest belt or pipe can stop this before the shards do, and the card then says so (`speedWith`, `roomOf` and `faster` in `src/guide/data/4-lanes.js`). A machine that runs below the others needs fewer shards.
- A design works out its steps again: fewer blueprints for the same rate, and no step that needs more than the fastest belt or pipe.
- A plant also has a stepper for the number of generators. The extractors and the machines for its fuel get only the shards that they need, and the pipes and the model follow. Without shards, each plant starts at the size that it always had.
- The Factory for Phase 2 keeps its layout. Its rates, belts and power change.
- Each bar of net power is one line, stacked: the part without shards is dark, and what the shards add is the light blue of a Power Shard. The scale has room for three shards and never changes, so that you see the bars grow. No text explains the colors, and a bar never goes on in a second line (the owner, 2026-12-29).
- Power is in whole MW, without the word "about" (the owner, 2026-12-29).
- A blueprint file has no shards in it. A person puts them in the machines in the game.
- These stay at 100% on purpose: the line from a factory to the storage, the smelters at a station, and the numbers in the Belts chapter.
- The Mine shows only the power and the clock speed of the miner, because it does not mention the rate (see General).
- `checks/check.mjs` looks at every item, every step of a design, every size of a plant and the Factory for Phase 2, with 0 to 3 shards.

### The page
- The guide is a reference. Each chapter has one or two sentences, then the panel, then short notes. The heading of a note is a few words that name its subject. The last note is "Test first".
- Each fact has one place, and other places only have a link to it. Examples: the overflow is in Storage, the clock speed is in Blueprints, the sizes of the designers are in Planning, the tube above a railway is in Track, and the labels, the colors and the controls of a model are in the help of the 3D view.
- On a card, the first text says what the thing is, and the last one only has what a person needs to know to build it.
- Plain words. It must not sound like AI. Use the colors of the game.
- Lines in a drawing have one width and one color: black, or white in dark mode.
- Each design shows a thin white box around each blueprint in it. The viewer draws them, also for a new design. Do not draw a box around the design, because the game does not have one.
- Name plates must be aligned. Each object that is not obvious needs a label or an entry in the legend.
- The plates in a model have three colors. White is a blueprint, orange is what goes in or out, and dark is all the rest. The help of the 3D view says this one time.
- Each blueprint in a design has a plate with its exact name, the same as on the card. The viewer makes them from the model (`nameStamps` in `src/guide/js/2-viewer.js`), thus do not write them in `l`.
- Each name shows at least one time if there is room, and the rare ones go first. The other blueprints get their plate when they are large enough on the screen, thus zooming in shows more. A plate does not show if the place that it points to is outside the view. The owner asked for both.
- A legend shows only the parts that are in the open model. The viewer makes it, thus do not write one by hand.
- The intro says what the guide is, explains the words that it uses, and has numbered steps for how to use it. The owner does not want tiers there.
- Say one time, in the intro, that nothing was built in the game yet. Each chapter only says what to test first.
- Each chapter that is about blueprints has its own panel with them. Do not put the blueprints in one chapter and the notes in a different one.
- If a blueprint only works together with other parts, show it only as a design, and say on that card how to build it. Do not make a second entry for the blueprint (see the Spacer).
- Each model is one panel (`.wd`, made by `src/guide/js/0-panel.js`): the list to pick from, a bar with the name and all the settings that change the model, the model with its view buttons, and the details at the side. Put a new setting in the bar, not in the details. On a wide screen the panel must fit in the window.
- Each 3D viewer has a button to show its labels. They are hidden at first, because the owner found them cluttered. The belts always move, and there is no button to stop them. They stay still if the device asks for less motion.
- The lists of buttons must stay small. Use tabs if there are too many.
- On a phone, a drag on a model must not scroll the page.
- A drag turns a model. A drag with the right button, with the middle button, with Shift or with two fingers moves it, and it stays below the pointer. The wheel of the mouse scrolls the page, because the page is long, until the person presses the model. Then it zooms, until the mouse leaves the model. A pinch, or Ctrl and the wheel, always zooms. The owner asked for the wheel, and for no + and - buttons. The button Reset view brings the model back. The help of the 3D view says this one time. It opens with the ? button below each model (`src/guide/js/0-panel.js`). The owner does not want it in the intro, because the intro is about the blueprints: how they are designed, and how to build and use them.
- When a model changes its size or a choice on its card, the camera keeps its angle, so that the change is easy to see. A different model starts with its own angle.
- One renderer draws all the models (`PAINT` in `src/guide/js/2-viewer.js`). A browser keeps only 16 of them, and the page has more viewers.
- Keep the build simple, so that edits are fast.

## Facts about the game

The names of the sources are in brackets. The files are those of the public modding project.

### Auto Connect
- It is a build mode for a blueprint (R), from version 1.1. It joins belts, pipes and tracks to free ends up to 16 m away, and shows them first. It prefers the end that is in line, not the nearest one. (wiki) The game director said that it also joins hypertubes. (questions.satisfactorygame.com)
- It looks for connections that have nothing on them, on each building of the blueprint, not only on belts. If two ends are at the same place, it joins them directly. If not, it builds a belt, a pipe or a track, and only if the game permits that piece. It does not build lifts. One end joins only one other end. (files: `FGBlueprintOpenConnectionManager.h`)
- It does not join a lift to a lift or to a floor hole above it. Players say so (Steam, 2025), and there are mods for only this, for version 1.2 (ConveyorLiftAutoConnect, VerticalConveyorAutoConnect).
- The build mode Blueprint snaps a blueprint to a different blueprint, by the middle of all its buildings. The default mode snaps to foundations. (wiki)
- It does not join power lines. (questions.satisfactorygame.com, and there is nothing for them in the files)
- A belt can be 56 m long and as steep as 35 degrees. (wiki) Thus Auto Connect cannot join lanes at different heights across an aisle of 8 m.

### The home for the HUB
- The HUB is 14 m wide, 26 m long and 28 m high. It cannot be in a blueprint. To dismantle it keeps the milestones, and the items in its storage box go to the inventory. (wiki)
- The door is on a long side. The burners are at one end and the shuttle is at the other end. The outline is not in the middle of the origin: it is 8 m to the side of the door and 6 m to the other side. (files)
- The roof of the living quarters is 5.5 m up. A platform of 8.4 x 4.8 m is above the burners, 8.4 m up, with a ladder. The two arms for the shuttle go up to 15.5 m. (files)
- The shuttle can fly through a building. (wiki)
- The Equipment Workshop is 10 m wide, 6 m deep and 5.5 m high. The MAM is 9 m wide, 6 m deep and 5 m high. The AWESOME Shop is 6 m wide, 4 m deep and 5 m high. (files) The wiki has the width and the length of these the other way around, and one of its numbers for the MAM is different. They are not in the list of buildings that the designer refuses. (wiki)
- A miner is 6 m wide. From the middle of its node it goes 5 m back and 9 m forward. Its belt starts 8 m forward and 1 m up. The three miners have the same length and width. The plug is on the top, 18 m up. (files)
- A miner, an oil extractor and a water extractor cannot be in a blueprint. (wiki) You can build a miner on a node that is fully below foundations, if they are not too high above it. (wiki) An old post says 3 m at most.
- A miner is always on the middle of its node, but it turns to match a foundation over the node. (players)
- A miner at 100% on a normal node makes 60, 120 or 240/min, for Mk.1, Mk.2 and Mk.3. An impure node gives half, and a pure node gives double. It uses 5, 15 or 45 MW. (wiki)
- A Large Fan is 4 x 4 x 2 m. (files)
- A big pillar is 4 x 4 x 4 m, and a Big Pillar Support is 8 x 8 x 4 m. (wiki) A small metal pillar is 2 x 2 x 4 m. A beam is 1 m wide and up to 40 m long. A FICSIT Roof of 4 m is 8 x 8 m and goes up 4 m. A Flood Light Tower is 32 m high, thus it does not fit in the Mk.1 designer on a foundation. (files) The wiki has 34 m.
- From the game files: a Painted Beam is 1.0 x 1.0 m and a Metal Beam is 0.8 x 1.0 m. A flat FICSIT Roof is 0.5 m thick. A foundation is 1, 2 or 4 m thick, and all floors here are 1 m, but the Yard Edge and the Yard Corner are 4 m.
- A Street Light is 10.9 m high. Its arm goes 6.4 m to one side, 10 m above the floor, and 1.7 m to the other side. Thus it does not fit below a roof that is lower than 11 m. (files)
- The head of a Wall Mounted Flood Light is 7.8 x 3.5 m, and it goes 5.1 m away from its wall. (files) It attaches to walls and foundations. (wiki)
- A Street Light uses 1 MW, a Ceiling Light 2 MW, and each flood light 6 MW. Each light has two power connections. In night mode, a light uses no power during the day. Only a Lights Control Panel can set a flood light on a wall or a Ceiling Light. (wiki) A sign has no power connection. The MAM, the Equipment Workshop, the AWESOME Shop, the HUB and the Dimensional Depot Uploader do not have one either. (files) Thus put a power pole in a piece only if something in it needs power, and say on the card what it is for. The Hub Entrance has no pole and no lamps, because the lamps of the Hub Floor are next to it. The owner puts the power in the floor.
- A Small Billboard is 8 x 4 m and needs a crystal oscillator. Walls with windows need silica. (wiki)
- A Personnel Elevator is 8 x 8 m and goes up to 196 m. It unlocks with Tier 4 and quartz research. (wiki) It has sections of 4 m, its stops can be at any whole meter, each stop can look to a different side, and the floor of a stop is level with the foundation beside it. (saves of the owner) Its middle is on the grid of the foundations. The plug of a stop is beside its door: 1.85 m to the side of the middle, 3.22 m above the floor, and the door side sticks out 0.2 m. (saves of the owner)

### The blueprints that the owner built
- The Hub Entrance, Hub Floor, Hub Workshop and Hub Deck in the guide are the same as the files of December 26, 2026. The build in the game is right, not the model. Version 0 in a description means that the owner did not finish it: the card then has a list "Still to build" (`todo`), and `ver` gives the number.
- The files are on the computer of the owner, in `AppData/Local/FactoryGame/Saved/SaveGames/blueprints/Carioa`. Ask for the folder with read access only.
- The npm package `@etothepii/satisfactory-file-parser` reads them: `Parser.ParseBlueprintFiles(name, sbp, sbpcfg)`. Each object has a position in centimeters and a rotation. The x, y and z of the game are the x, z and y of the models, without a reflection. The bottom of the designer is 0.
- Never show the end of a beam, unless it is on purpose (the owner, 2026-12-30, from the game). It ends in another part, or a Beam Connector goes over it. The end must not come through the connector on the other side. The Utility Line Stop does this and `checks/check.mjs` looks at it; the older pieces still have open ends.
- The end of an angled beam goes into the pillar, the beam or the floor that it meets, with all four corners (the owner, 2026-12-29, who saw the cut ends beside the pillars of the Leg). It is only open on the ground, at the edge of a piece, and at the ends of a level beam on a mast. An angled beam does not turn around itself: two of its sides stay upright, as in all angled beams of a save of the owner. `checks/check.mjs` looks at both.
- The line of a beam goes through its middle, and it snaps to the end of a post. Thus a beam on a post of 10 m goes from 9.5 to 10.5 m, and a beam on a floor is half sunk. All frames of the guide use this. A beam at the top of a wall or a bay is half in the floor above it, as in the Hub Deck of the owner. Three pieces are different, because their beams are sunk into a floor: the Straight Track, the Yard Edge and the Mine Floor.
- A Beam Connector is 1.1 m wide. A Half Foundation has the name QuarterPipeMiddle in the files, and the Full Frame Window has the name Wall_Window_Thin_8x4_01.
- The Concrete Structure swatch is white, and the FICSIT Foundation swatch is dark grey. The second color of both is orange, and a pattern uses the second color. (files, wiki)
- A yard has an edge of 16 m and a corner, each with and without a lamp, and an opening of 8 m. There is no piece for the inner corner where two yards meet: the owner had it removed, because it is a special case, and a foundation should not be outside the barriers (2026-12-29). The owner asked for a good general yard, with alternates for the lamps and a single lamp in a corner (2026-12-29). At an edge the arm goes straight in, and in a corner at 45 degrees, thus all pieces are the same when they are reflected and need no left and right version. The arm at an edge ends 0.6 m before the floor in the yard. The owner saw in the game that this is too close to the Mine Frame, thus a mine has lamps only in its corners. Arms along the edge looked to different directions, and two lamps in a corner overlapped: the owner refused both.
- Two faces in the same plane that look the same way flicker in the game (z-fighting), because it draws both. The owner saw this on the orange beam of the Yard Edge and does not want it in any blueprint (2026-12-29). `tools/faces.mjs` finds such faces and moves a beam or a pillar by 3 to 10 cm in the files of the General part. The models stay on whole numbers. `checks/check.mjs` looks at each file. Two beams of the same kind can overlap without a flicker (the owner tried it, 2026-12-29). Thus beams go all the way around a corner, and where the end of a beam is level with a floor, the beam gets longer, not shorter: a shorter one left a gap in the Yard Corner.
- The cable of a Street Light is at the short end of its arm, 1.7 m from the post and 9.5 m up.
- The gap in the Hub Deck is on the storage side. With the door side from the game files, the door of the HUB then looks at the storage. The owner can change the side.

### Blueprint files
- The game puts a blueprint on the grid by the box around all its parts, not by its designer: a save has this box for each one that was built, with whole even meters, and with the middle of the box as the origin. The sides of the box go on the grid (Coal Generator, 20 m wide, and Constructor Row, 18 m deep, in two saves). Thus a single part that sticks out moves the whole blueprint off the grid. The Mine Frame had a wall outlet outside its beam, and the owner could not place it (2026-12-30). It was also only 23 m long, so that one side was 1 m from the edge of 2 x 3 foundations, and its middle posts were not in the middle. It is 24 m now. A few centimeters do no harm. `checks/check.mjs` looks at the wall outlets and the ends of their power lines.
- A category has subcategories, and a blueprint is always in a subcategory. The save game has the categories. It keeps the names of the blueprints in each subcategory, thus a blueprint with a new name has no category. (files, wiki)
- `.sbp` has the build. `.sbpcfg` has the description, the icon and the color. They are in a folder with the name of the session. (files, wiki)
- A copied file shows after the save is loaded again, in the Undefined category. (wiki)
- A blueprint can only be edited in the designer of the size that made it. (wiki)
- A name cannot have an apostrophe or `< > : " / \ | ? *`, and cannot start or end with a space or a period. The order is by letter, thus 10 is before 2. (wiki)
- To remove a blueprint removes its files. An older save does not bring them back. (wiki)
- E changes to a different blueprint in the same subcategory. (wiki)
- Some players said in 2024 that the designer sets the directory back to Undefined after a save. Thus the guide says to look at it each time. (Steam)

### Storage
- An industrial storage container is 5 m wide, 11 m long and 8 m high. It has two inputs at one end and two outputs at the other end, 1 m and 5 m up. It unlocks at Tier 4. (files, wiki)
- A Dimensional Depot Uploader is 5 m wide, 9 m long and 4.5 m high, with one input at one end. It is good for one item. It sends 15 items/min at first and 240/min with all upgrades. (files, wiki)
- A Straight Catwalk is 4 m by 4 m. A Catwalk Ramp is the same and goes up 2 m, and Catwalk Stairs go up 4 m. They come from the AWESOME Shop, Modern Catwalks. (files, wiki)
- A conveyor lift is 4 m to 48 m high. (wiki)
- An AWESOME Sink is 16 m wide, 14 m deep and 24 m high. It has one input, 1 m up, 5 m from its middle and 6 m from a corner. (files, and the wiki for the height) It takes as much as the belt brings, and uses 30 MW. (wiki)
- Smart Splitters unlock with caterium research in the MAM. (wiki)

### Trains
- A station or a platform is 16 m along the track, 34 m across and 20 m high. Thus it needs five foundations across, and a bay starts on the sixth. (files)
- The openings of a freight platform are on one side, 16 m from the track. The inputs are at -3 m and the outputs are at +3 m, at heights of 1 m and 5 m. An industrial storage container has the same heights. (files)
- A train station uses 50 MW, and each platform uses 50 MW more while a train is there. The belts of a platform stop for about 27 seconds. (wiki)
- A track is 12 m to 100 m long. The smallest radius is 17 m. The box of a track is 6 m wide. (wiki)
- A maximum of three tracks can start at one point. A switch cannot touch a station or a platform. (wiki)
- An engine is 6 m high. A track can be on a ramp of 1 m or 2 m, but not on a ramp of 4 m. (wiki)
- The slope at the end of a track is the slope of the floor below it. (wiki)

### Signals
- A signal goes on a joint between two tracks. A signal without a partner makes the track one-way. (wiki)
- Path Signal on each way into a junction, Block Signal on each way out. All the signals into one block must be of one type. (wiki)
- A station cannot be in a block with a Path Signal. (wiki)
- Tracks that touch or cross are one block, also if they are not joined. (wiki)
- Leave one piece of track between a signal and a switch.

### Ports
- A train station and platforms fit a Mk.2 blueprint, but not a Mk.1 (wiki). The Station and First Platform holds the train station and one platform. Each other car is one Freight Platform. The owner wants each part of a station in a blueprint, thus do not leave platforms to build by hand.
- A piece for items and the same piece for fluid share one button, with a choice on the card (`itemOrFluid`).
- There is one Station design, which grows from 1 to 5 cars. The numbers of cars to load, to unload and for fluid each have a - and a + button. It has a Hypertube Stop at its Station Entrance.
- Each bay has its own belt or pipe, straight out of the back. The belt of a Load Bay or an Unload Bay leaves in the middle of a foundation, so that a utility line or a rack is in line with it. The 1 m to the container is inside the bay. Do not let bays share a belt: the owner wants a different item in each car, and a full belt for each platform. In a port, the belts go along the aisle behind the bays.
- The Port is a plan: the reader picks the number of lines (1 to 4) and the cargo, and the model and the lists change. `checks/check.mjs` tests each choice.
- All lines have the same size: an engine and 3 cars, 72 m from one line to the next. The open ends are 136 m apart, the same as on the Port Entrance.
- A port has one central hypertube stop (Port Hypertube Stop), not one for each line. Only a utility line adds a stop to its line. The tube comes from the Tube Exit in the middle of the Port Entrance, between the way in and the way out. A walkway 9 m up goes over the track of each line, and stairs go down to each Station Entrance. Nobody crosses a track on the ground.

### The hypertube on a railway
- Each double track piece carries a hypertube, also the raised tops and the junctions. The owner wants the same rules as for the other hypertubes: one tube in both directions, and no tube longer than 100 m.
- Do not let a tube end in the air. A line of hypertubes ends at an End Stop. At a turnaround, the tube turns around too, and does not end (the owner, 2026-12-28): the Tube Loop inside the ring has one hypertube junction, and its two other openings are the two ends of one loop. To get out there, use a Tube Exit before the turnaround.
- A junction sends a person to the left if nobody chose a different way, and it remembers the way for each opening. (wiki) At a Tube Loop, left leads into the loop and then back to the line.
- The tube is 9.3 m above the track, in the middle. An engine is 6 m high. One post stands between the two tracks.
- A hypertube junction has three openings, 120 degrees apart. Thus four ways need two junctions.
- A tube reaches 100 m from support to support.

### Raised track
- Pillars must be far apart, and always at the same distance. But the owner must be able to connect two pillars with one drag, for each track and for the tube. Thus a gap is as long as one piece can cross. Do not join pieces in mid-air: the owner refused that.
- One track or tube reaches 100 m. The gap is 12 foundations (96 m), and the distance is 14 foundations (112 m) from center to center. On a slope the tube is then almost 99 m.
- The owner refused gaps of 2, 3 and 10 foundations as too small.
- The row and the two squares of the Spacer are all foundations of 2 m, so that either square is level with the row. Three foundations of 4 m between the squares give the step: 12 m, and 2 m for the high square.
- A row of 12 foundations measures the gap. A zoop makes 10. The Infinite Zoop mod makes more.
- One Spacer sets the height. It has one entry, a design, which shows it at the end of the row of 12 foundations, with the two tops. The owner asked for this, because the Spacer has no use at a different distance. The card has a choice for the next top (higher, level or lower), and says how to build it.
- Only two parts change the height: Slope Up and Slope Down. The bend is inside the part. The track between two parts is straight.
- The slope is 1 to 8. One step is 14 m up or down. Do not use ramps of 2 m: the tube is then too long and too low for an engine.
- A raised curve of 90 degrees is one track between two tops, 7 foundations forward and 6 to the side.

### Power
- Show the net power of a plant: what the generators make, minus what the plant uses to run itself (`supplies` in `src/guide/data/8-power.js`). Show the two other numbers next to it.
- A Mk.2 miner uses 15 MW, a water extractor 20 MW and an oil extractor 40 MW. (wiki)
- Three water extractors supply eight coal generators.
- A blueprint takes only the room that its parts need, and not the whole designer (the owner, 2026-12-29). Its lanes end where its machines end, so that close copies join. A blueprint with an upper floor has whole foundations, because its floor is in the file, and the floors of two copies cannot be in each other.
- A lift hangs right on its splitter or merger, 1 m from the middle, in all factory blueprints and in the Overflow Splitter (the owner, 2026-12-29: that is easier to change in the game). For this, lane 4 of the Assembler and the Foundry is at 4 m from the front, and not at 2 m: a lift right in front of lane 1 would stand in its belt. `checks/check.mjs` looks at this. Two exceptions: in the Belt and Pipe Refinery, a lift cannot be right on the splitter and right on the machine, and there is no room for a belt on the floor. The Balancers are packed by a search in which a lift is 3 m from both of its ends, and nobody changes them by hand.
- A factory design keeps its aisles on whole foundations, because an Overflow Splitter has a floor. If a row does not fill its last foundation, the room is at its start (`gap` in `src/guide/data/5-designs.js`).
- The Fuel Generator blueprint is 20 m wide, as the generator.
- The Coal Generator blueprint is as narrow as it can be: 20 m, with one generator each 10 m, also from copy to copy (the owner, 2026-12-29, who places blueprints closer than whole foundations). At 24 m, the belts and pipes of close copies did not meet.
- In the Coal Generator, each lift hangs right on its splitter, 1 m from the middle of the splitter, and the pipe runs 1 m in front of the belt (the owner, 2026-12-29, as in their own plant). That is easier to change in the game, and it makes the blueprint short enough for the Mk.1 designer.
- Copies of the Coal Generator join their belts and pipes at 20 m. (save of the owner, four in a row)
- The coal comes in at the side where the owner needed it in their own plant. They had turned the belt of the older file around by hand.
- The power line joins a coal generator at the back, 9.4 m up and 13.1 m behind the middle, and a fuel generator behind the middle. (saves of the owner) Thus the pole stands behind the generators. There, it is 14 m behind the middle. Between generators that touch there is no place for a pole.

- Chained power is one setting for the whole guide, and it starts off (the owner, 2026-12-28). It needs Upgraded Power Connectors, a Caterium research of game version 1.2 that gives each building two power connections in place of one. (wiki) The poles go away and nothing else changes. One line joins all machines of a blueprint, and both of its ends are free for the next copy. The standalone viewer has no such setting, because it shows what is in a file.

### Files for the game
- The owner wants to test the blueprints in the game as files, and later to use the files themselves as the reference of the guide, without code for each blueprint.
- The owner does not want a blueprint to change by accident, and wants an easy way to bring back the ones that they fix. Thus the files are in the repository, a check compares them, and `npm run blueprints` takes fixed files (see the README).
- `tools/to-blueprint.mjs` makes a file from a layout. The connectors are measured in blueprints from the game. If the connectors of a machine do not fit a layout, change the layout.
- The models of the factory blueprints come from the files in `blueprints/factory` (the owner), and not from the layouts. Thus a fix from the game changes the download and the model together. `src/guide/data/99-files.js` reads them, and `drawCopy`, `lanesOf` and `flowsOf` in the library draw them. The power lines of the files are drawn too, but not one from copy to copy: a player joins those by hand.
- One file of a layout makes the models of all its items (`tools/variant.mjs`). The Rotor Assembler Mk.2 in Upgrades is also a file in the download.
- The foundations, walkways and lights of the General part are files too, because the owner expected them. `tools/pieces.mjs` has them. The places and directions of their buildings are measured in a save of the owner. These are guesses: the railings follow the slope of the Walkway Ramp, and the flood lights have their usual angle. Signs have no text yet.
- Every blueprint of the guide must be a real file (the owner, 2026-12-28, who looked for the Utility Bridges in the game). `tools/from-model.mjs` makes a file from the parts of its model, thus the two can't be different. A part without a rule there is an error. The Utility Bridges have files with the hypertube and 1, 2 or 3 belts. The card has many more versions, and a file for each one would make the menu of the game too long.
- All other pieces have files in the same way, except the four of the Hub (`NO_FILE` in `tools/pieces.mjs`): the owner built those in the game, and a file from here would replace a better one. Designs have no files, because they are several blueprints. Miners, extractors and the Hypertube Regulator (a mod) are not in the files: a player places them.
- `tools/model-lines.mjs` joins the belts, lifts and pipes of a model to the connectors, and gives each splitter the direction that its belts need. `tools/model-tubes.mjs` does the hypertubes and the railways.
- The Coal Generator and the Fuel Generator have no floor in the file, as the factory blueprints. The model shows it (`yourFloor`).
- Signs in the models have the sizes of real signs, because each one is a sign in the file. The files have no text on them.
- A belt that changes its lane by 2 m needs 4 m for that (`laneChange` in `952-balancers.js`). Before 2026-12-28, six balancers had two bends 2 m apart, which the game does not permit.
- The belt and the pipe of a coal generator go into its low end. (save of the owner) The model had it the other way around.
- A hypertube ends 1.75 m above the bottom of its support. (save of the owner) The game makes no lower support.
- A belt, a pipe or a tube on a slope starts and ends level, so that it joins the next one. The models show a straight line.
- A building has the paint that the game gives a new one: concrete, the dark grey of FICSIT Foundation, and the color of pipes. (save) Before 2026-12-28, the files had floors and pipes in orange.
- The intro has a menu of downloads (the owner, 2026-12-28): the base set, and one with chained power. The owner expects more sets later, and `DOWNLOADS` in `tools/folders.mjs` has them. All sets have the same names, thus a player picks one. The build makes each zip from `blueprints`. When the files work in the game, take the warning away there.
- A lift that goes through a floor needs a Conveyor Lift Floor Hole, in the models and in the files (the owner). It comes from the AWESOME Shop. In the game, a lift stops at the hole, in the middle of the floor, and a second lift goes on from there. (blueprints saved by the game) `addHoles` in `src/guide/js/2-viewer.js` draws the holes, and `problemsOf` in `tools/to-blueprint.mjs` finds a lift without one.
- Each factory file has the icon of its machine, each General file has the icon of a building, and the color of its category. The category itself is only in the save file, so files that a player copies always start in the category Undefined. The owner decided to send people to satisfactory-tools, a tool of somebody else, to sort them (see the README).
- The Refinery: seen from its input side, the pipes are on the left and the belts on the right, thus on opposite sides of the back too. The guide had it as a mirror image before 2026-12-27.
- A lift that joins a machine stands 3 m from its opening, measured to the middle of the lift. The game puts it there. (save of the owner: Assembler, Foundry, Miner, Coal Generator, Storage Container) Closer, it stands inside the machine, as in the Assembler before 2026-12-28 (the owner saw it on the AI Limiter).
- A bend of a belt has a radius of at least 2 m, so two bends in a row need 4 m between them.
- Two junctions need more than 2 m between them. The pipe that crosses a different one goes up 3 m.

## Not tested in the game

- TODO: verify the guessed costs in the blueprint files. Build and delete the blueprint, and see if you have the same parts as before: the Leg (ladder: 2 Iron Rods for each 2 m), the Tube Hub (hypertube: 1 set for each 4 m), the Refinery (pipe: the same) and the Utility Line Stop (Personnel Elevator: 1 set for each 4 m, and beams a few cm over a multiple of 4 m). Each guess has a TODO at `units` in `src/blueprint/write.ts` of the library.
- The files of the factory blueprints (`tools/blueprints.mjs`): the game lists them (the owner, 2026-12-28), but not if one can be built, and if the belts, the pipes and the power work at once.
- The factory blueprints without a floor and with whole lanes: if each one snaps to a floor on the grid, runs, and if two ends at the same place join, with Auto Connect and without it. The owner built the old, bigger Smelter once.
- The lines in front of rows and floors ("Lines to build by hand"): if a splitter snaps to the end of a lift and to the lift behind it, and if a pipe goes up through its floor hole.
- If the power lines between fuel generators touch the low arms of the generators.
- The files of the racks, balancers, buildings, power, transport and sites: if each one can be built. Most to look at: if the switch works where two tracks start at the edge of a blueprint (Switch, Port Merge, Roundabout Quarter), if signals work at once, if a second platform joins the first one, and if the belts of a bay join a freight platform.
- If a support snaps to a floor from below.
- The Utility Bridge Entry and the Utility Bridge Exit: if three lifts fit side by side in the frame, 2 m apart, on the ends of the belts, if the half foundation snaps to the deck, and if the game permits the posts in the ground and in a foundation.
- The bend of 1 m in the Load Bay and the Unload Bay.
- The Utility Line Stop: if the wall outlet inside is clear of the elevator, and if the elevator fills the open side. The first version stood level with the Entry in the game, and its tube joined. Also: if the elevator of the blueprint builds with its cabin, runs, has power at both stops, and keeps the names of its stops; if it can get longer at its bottom; and if a new stop snaps to its shaft. The files have no cabin, because the game makes it.
- The Belt Elevator: if the next one snaps on top without a foundation, exactly 16 m up, if Auto Connect puts a belt between two lifts that look at each other, and if three lifts fit side by side. Also if an Exit snaps on top of one.
- If a rack stands on the posts of the rack below it.
- Auto Connect: if the free side of a splitter or a merger counts as an end, which mark of belt it uses, and if it joins the tubes and the tracks of two blueprints. Also how frequently it joins a wrong side. In the Belt and Pipe Refinery (1 m) and the Blender (9 m), a free arm of a junction of the pipe that goes out faces one of the pipe that comes in, in the next copy.
- The Leg: if it snaps below a deck and below a second Leg without a foundation of its own.
- The files of the Utility Bridges: if the tube snaps to its two supports, and if Auto Connect closes the 8 m to the tube of the next piece.
- The Utility Bridge pieces: if three belts fit side by side 2 m apart, if two pieces snap level, if a deck stands on the top beams of the one below it, if a slope of ramps snaps to a deck, and if the items go below the beams for the tube.
- The first belt of lane 4 in the Belt and Pipe Refinery, which is only 1 m long. The shortest belt in the save of the owner is 2 m.
- The Balancers: if a lift snaps straight onto a splitter and a merger, if a belt of 1 m between two parts is possible, if a splitter stays in the air at the end of a lift, and if the belts come out equal.
- If a blueprint that is saved again with the same name stays in its folder. The files of the game say that it does.
- A blueprint folder that is a git repository.
- The junction that uses the old water before the fresh water, in the aluminum design. Players say that it works, together with a valve.
- If the game has each icon that a card names, and if the description keeps its lines.
- Switches and signals that are saved in a blueprint.
- Two tracks that are 8 m apart, as two different blocks. All the double track uses this.
- The bays, next to the platforms.
- A train station and a platform in a blueprint. Also if a Freight Platform joins the platform of a different blueprint. The card says what to do if it does not.
- The lift from the upper opening of a container to an Uploader. The height of the opening of the Uploader is not known.
- The Stairs: if the landings join the entrance and the next Stairs.
- The Sink: if Overflow works when the belt after it is full, and the place of the input.
- The Factory Wall, Corner, Gate and Roof: if the walls can stand 1 m behind the edge, and if the roof snaps to the pieces below it.
- The Mine Floor: if the miner goes on through it, if it turns with the floor, and how high the floor can be. Also if the default belt mode makes a good bend at the front of the Mine Floor, and if an oil extractor goes through foundations too.
- The Phase 2 Factory: if the ingot belts and the storage belt fit through the same gate, and if three gates side by side are wide enough for the ore.
- The Motor Hall and the Concrete Hall: if a lift can go in and out on the same side, and if a merger fits in place of the belt of a Rack Corner.
- The Overflow Splitter: if the lift between the Smart Splitter and the merger fits, and if the storage belt snaps to the merger of the next one.
- The frames with beams of 1 m: if the beams snap to the posts at the heights on the cards.
- The Quarter Factory Zone on the Hub Entrance: which quarter it covers. The model does not show it.
- The Yard Edge: if a blueprint with 4 m foundations snaps level with a floor of 1 m foundations.
- The Sign Tower and the Flood Light: if the walls stand on the pillar, and if the billboards and the flood light attach to the walls.
- The HUB on the Hub Floor: if it fits on the dark part, and which way its door is. (The MAM, the Equipment Workshop and the AWESOME Shop can be in a blueprint: the owner has one with them.)
- The posts between the two tracks, and the tubes above the trains.
- The Tube Loop: if the four pieces of the loop bend smoothly, if the junction leads back to the line by itself, and what the Hypertube Stations mod does with a loop.
- The walkway of a port above the trains. The floor is 9 m up, and the bottom of the floor is 7 m above the track.
- The spacers for raised track, and the bend of the track between two tops.
- The direction of a Regulator when its blueprint is rotated.

When the owner tests one of these, change this list and the text in the guide.

## Ideas for later

These are in the [issues](https://github.com/nixpulvis/satisfactory-guide/issues). The owner puts the power for the Hub Entrance inside the floor.
