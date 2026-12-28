# The full test of the guide in a browser. Build the site first, then run it.
#!/usr/bin/env python3
"""Build the page, then test it in a browser.

python3 test.py                      the quick test
python3 test.py --full               also open each item, design and piece, and turn the models by touch
python3 test.py --shot NAME ...      only take pictures. NAME is a chapter (rows), an item (computer), a design (design:computer)
                                     or a hypertube, power or train piece (platform, coal, port)
python3 test.py --look               only take pictures of the whole page
python3 test.py --text               only print all the words of the page, without the panels

With --shot and --look there is one picture for each of: light, dark and phone. They go in the folder shots.
"""
import os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import TimeoutError, sync_playwright


ROOT, args, start = os.path.dirname(os.path.abspath(__file__)), sys.argv[1:], time.time()
bad = []


def say(what):
    bad.append(what)
    print("PROBLEM:", what)


# Two plates that overlap, a plate outside the picture, or a legend that the panel cuts off.
PLATES = """id => { const b = document.getElementById(id), B = b.getBoundingClientRect(), end = b.closest('.stage').getBoundingClientRect().bottom;
  if ([...b.parentElement.querySelectorAll('.key')].some(e => e.offsetHeight && e.getBoundingClientRect().bottom > end + 1)) return ['the legend is cut off'];
  const q = [...b.querySelectorAll('.lb')].filter(e => e.style.visibility !== 'hidden').map(e => [e.getBoundingClientRect(), e.innerText.replace('\\n', ' ')]);
  return q.flatMap(([a, t], i) => [
    ...(a.left < B.left - 1 || a.top < B.top - 1 || a.right > B.right + 1 || a.bottom > B.bottom + 1 ? [t + ' is outside'] : []),
    ...q.slice(i + 1).filter(([c]) => a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1).map(c => t + ' overlaps ' + c[1])]) }"""


# Open each design, then each link to a blueprint on its card. The title of the panel must be the name on the link.
LINKS = """() => { const bad = [], done = new Set(), $ = q => document.querySelector(q);
  const list = [...document.querySelectorAll('#designs-pick button, .pieces button[data-t]')].map(b => [b.closest('.wd'), b]);
  for (const [wd, b] of list) { b.click(); if (wd.dataset.kind !== 'design') continue;
    const at = wd.closest('section').id, name = $(`#${at}-name h2`).textContent;
    const rows = [...wd.querySelectorAll('.info h3')].find(h => h.textContent === 'Blueprints to stamp')?.nextElementSibling;
    if (!rows || !rows.children.length) { bad.push(name + ' has no list of blueprints'); continue; }
    const links = [...rows.children].map(li => { const a = li.querySelector('a'); return a ? [a.dataset.go, a.getAttribute('href'), a.textContent] : (bad.push(name + ' has no link for ' + li.textContent), null); }).filter(Boolean);
    for (const [go, href, text] of links) { if (!$(href)) bad.push(`${name}: ${href} does not exist`);
      if (!go || done.has(go + text)) continue; done.add(go + text);
      b.click(); [...wd.querySelectorAll('a[data-go]')].find(a => a.dataset.go === go).click();
      const q = $(`#${go.split(' ')[0]}-name h2`).textContent;
      if (q !== text) bad.push(`${name}: the link ${text} opens ${q}`); } }
  return bad; }"""


def page(browser, width, height=900, **kw):
    # With reduced motion, the models do not move. Thus the page is ready at once.
    ctx = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce", **kw)
    p = ctx.new_page()
    p.on("pageerror", lambda e: say(f"page error at {width}: {e}"))

    def route(r):
        url = r.request.url
        if "guide.test" in url:
            file = url.split("guide.test/")[1].split("?")[0].split("#")[0] or "index.html"
            r.fulfill(path=f"{ROOT}/../dist/{file}")
        else:
            r.abort()

    p.route("**/*", route)
    p.goto("http://guide.test/")
    p.wait_for_timeout(300)
    # The factory for Phase 2 only shows in that phase.
    p.eval_on_selector("#phase-pick [data-g='2']", "e => e.click()")
    return p


def pick(p, name):
    """Open an item, a design (design:NAME), or a hypertube, power or train piece. Return the id of its viewer."""
    if name.startswith("design:"):
        p.click(f"#designs-pick [data-l={name[7:]}]")
        box = "designs-view"
    elif p.locator(f".pieces [data-t={name}]").count():
        box = p.eval_on_selector(f".pieces [data-t={name}]", "e => (e.click(), e.closest('.wd').querySelector('.v').id)")
    else:
        p.click('#phase-filter [data-p="0"]')
        # The list shows the standard recipes or the alternate ones.
        for kind in "01":
            if not p.locator(f"#blueprints-pick [data-i={name}]").count():
                p.click(f'#phase-filter [data-r="{kind}"]')
        p.click(f"#blueprints-pick [data-i={name}]")
        box = "blueprints-view"
    p.locator(f"#{box}").scroll_into_view_if_needed()
    p.wait_for_timeout(120)
    return box


def press(p, button):
    """Press a button at once. A real click waits until the page is still, and that is slow for a large model."""
    p.eval_on_selector(button, "e => e.click()")
    p.wait_for_timeout(80)


def plates(p, name):
    for t in p.evaluate(PLATES, pick(p, name)):
        say(f"{name}: {t}")


STYLES = {"light": (1280, "light"), "dark": (1280, "dark"), "phone": (390, "light")}


def shots(browser, names):
    """Take pictures. Without names, take the whole page."""
    os.makedirs(f"{ROOT}/shots", exist_ok=True)
    for style, (width, scheme) in STYLES.items():
        p = page(browser, width, color_scheme=scheme)
        # The menu stays at the top of the window. In a picture it would be in the way.
        p.add_style_tag(content="nav{position:static!important}")
        for name in names or ["page"]:
            out = f"{ROOT}/shots/{name.replace(':', '-')}-{style}.png"
            if not names:
                # A model is drawn when it comes on the screen.
                for box in p.locator(".v").all():
                    box.scroll_into_view_if_needed()
                    p.wait_for_timeout(150)
                p.screenshot(path=out, full_page=True)
            elif ":" not in name and p.locator(f"body > #{name}").count():
                p.locator(f"body > #{name}").screenshot(path=out)
            else:
                p.locator(f".wd:has(#{pick(p, name)})").screenshot(path=out)
            print(out)
        p.context.close()


def text(browser):
    p = page(browser, 1280)
    p.evaluate("document.querySelectorAll('.wd, nav').forEach(e => e.remove())")
    print("\n".join(l for l in p.inner_text("body").split("\n") if l.strip()))


def marked(p, href, part, width):
    """Wait until the chapter bar marks this link and its part. On a slow computer, that takes a while."""
    try:
        p.wait_for_function("([h, part]) => document.querySelector('nav a[aria-current]')?.getAttribute('href') === h && document.querySelector('nav .top a.on')?.getAttribute('href') === part", arg=[href, part])
    except TimeoutError:
        say(f"the chapter bar does not mark {href} at {width}")


def quick(browser, width):
    p = page(browser, width)
    if p.evaluate("document.documentElement.scrollWidth") > width:
        say(f"the page is wider than {width}")
    rows = p.evaluate("[...document.querySelectorAll('#inputs-table tbody tr')].map(r => r.cells[0].textContent)")
    if len(rows) != len(set(rows)):
        say(f"the Inputs table lists an item twice at {width}")
    # The numbers in the intro are words in the text. They must match the data.
    p.click('#phase-filter [data-p="0"]')
    count = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen".split()[p.locator("#blueprints-pick .bp:has(button)").count()]
    for part in ("#summary", "#factory"):
        words = p.inner_text(part)
        if f"{len(rows)} items" not in words or f"{count.capitalize()} blueprints" not in words:
            say(f"{part} does not say {count} blueprints and {len(rows)} items")
    # The alternates are in the same list, behind a button.
    p.click('#phase-filter [data-r="1"]')
    other = p.locator("#blueprints-pick [data-i]").count()
    for part in ("#summary", "#factory", "#blueprints"):
        if f"{other} " not in p.inner_text(part):
            say(f"{part} does not say {other} alternates")
    pick(p, "pure-iron-ingot")
    p.click("#blueprints-info a >> text=Iron Ingot")
    if p.inner_text("#blueprints-name h2") != "Iron Ingot Smelter" or p.get_attribute('#phase-filter [data-r="0"]', "aria-pressed") != "true":
        say(f"an alternate does not open its standard recipe at {width}")
    p.click('#phase-filter [data-p="1"]')
    # The game has no cubes, only an item with that name.
    words = p.inner_text("body")
    if "cube" in words.lower().replace("pressure conversion cube", ""):
        say(f"the page says cube at {width}")
    for tab in p.eval_on_selector_all("nav a, .tabs button", "l => l.map(x => x.textContent.trim())"):
        if " " in tab:
            say(f"the tab {tab} is more than one word at {width}")
    for a in p.evaluate("[...document.querySelectorAll('nav .sub a')].filter((a) => !document.querySelector(a.hash + ' h2').textContent.startsWith(a.textContent)).map((a) => a.textContent)"):
        say(f"the heading of {a} does not start with its tab at {width}")
    for part in p.locator("nav .top a").all():
        part.click()
        here = part.get_attribute("href")
        # The page scrolls to the chapter first, and then the bar changes.
        marked(p, here, here, width)
        for link in [part, *p.locator(f'nav .sub[data-p="{here}"] a').all()]:
            href = link.get_attribute("href")
            link.click()
            marked(p, href, here, width)
    # The phases: more speed adds machines, and a name opens the design with that number.
    press(p, "#phase-pick [data-g='2']")
    if "3 h 20 min" not in p.inner_text("#phase-bars") or "2 assemblers" not in p.inner_text("#phase-bars"):
        say(f"Phase 2 is not balanced at {width}: {p.inner_text('#phase-bars')}")
    press(p, "#phase-speed button >> nth=1")
    p.click("#phase-bars [data-l=smart-plating]")
    if "4 assemblers, 8/min" not in p.inner_text("#designs-set"):
        say(f"a phase does not open the design with its machines at {width}: {p.inner_text('#designs-set')}")
    press(p, "#phase-speed button >> nth=0")
    p.click("#phase-bars [data-l=smart-plating]")
    # In an example, the walls and the roofs are a choice.
    pick(p, "platingb")
    press(p, "#phase2-set [data-v=Roofs]")
    if "hidden now" in p.inner_text("#phase2-info"):
        say(f"the roofs do not show at {width}")
    press(p, "#phase2-set [data-v=Machines]")
    # The factory for Phase 2 only shows in that phase, so it is hidden in a different one.
    press(p, "#phase-pick [data-g='3']")
    if p.is_visible("#phase2"):
        say(f"the factory for Phase 2 shows in a different phase at {width}")
    press(p, "#phase-pick [data-g='2']")
    if not p.is_visible("#phase2"):
        say(f"the factory for Phase 2 does not show in its phase at {width}")
    # Each blueprint of a design has a plate with its name. If a person zooms in, more of the blueprints show their plate, and the plates of all that is outside the view go away.
    pick(p, "rackline")
    seen = lambda: p.evaluate("[...document.querySelectorAll('#logistics-view .lb')].filter(e => e.style.visibility === 'visible').map(e => e.textContent)")
    names = lambda: p.evaluate("[...document.querySelectorAll('#logistics-view .lb:not(.lane):not(.part)')].map(e => e.textContent)")
    want = p.evaluate("[...document.querySelectorAll('#logistics-info li')].map(e => [e.children[0]?.textContent, +e.children[1]?.textContent]).filter(q => q[1])")
    if sorted(names()) != sorted(n for n, k in want for _ in range(int(k)) if n in names()) or len(names()) != 21:
        say(f"the plates of the Rack Line are not its blueprints at {width}: {names()}")
    if width > 900 and len(set(seen()) & set(names())) != len(set(names())):
        say(f"a blueprint of the Rack Line has no plate at {width}: {set(names()) - set(seen())}")
    # Ctrl and the wheel always zoom.
    p.eval_on_selector("#logistics-view canvas", """c => { const b = c.getBoundingClientRect();
        for (let i = 0; i < 7; i++) c.dispatchEvent(new WheelEvent("wheel", { deltaY: -100, ctrlKey: true, cancelable: true, clientX: b.x + b.width / 2, clientY: b.y + b.height / 2 })) }""")
    p.wait_for_timeout(200)
    if "Iron Ore In" in seen() or not seen():
        say(f"a plate shows for a place outside the view at {width}: {seen()}")
    for t in p.evaluate(PLATES, "logistics-view"):
        say(f"zoomed in: {t} at {width}")
    press(p, "div:has(> #logistics-view) [data-a=reset]")
    # A bar at the start of the power part opens that plant.
    p.click("#power-bars [data-t=fuelplant]")
    if p.inner_text("#plants-name h2") != "Fuel Plant":
        say(f"the power bars do not open a plant at {width}")
    for name in ("rotor", "computer", "steel-ingot", "design:computer", "platform", "junction", "upper", "coal", "turboplant", "load", "port", "roundabout", "quarter", "spacer", "valley", "spill", "feed", "rfloor", "phase2", "smeltb", "wiringb", "bsplit", "fullrow", "bridgeline", "rackline"):
        plates(p, name)
    # Each button under each model must work.
    if p.locator(".v:not(.bare)").count():
        say(f"the labels show before a person asks for them at {width}")
    for box in p.eval_on_selector_all(".v", "l => l.map(x => x.id)"):
        for b in p.locator(f"div:has(> #{box}) .ctl button").all():
            if b.is_visible() and b.is_enabled():
                b.click()
    # Each viewer can hide its labels.
    for box in p.eval_on_selector_all(".v", "l => l.map(x => x.id)"):
        shown = lambda: p.eval_on_selector(f"#{box} .lb", "e => getComputedStyle(e).opacity") == "1"
        button = f"div:has(> #{box}) [data-a=labels]"
        start = shown()
        press(p, button)
        if shown() == start:
            say(f"the labels button of {box} does not work at {width}")
        press(p, button)
        if shown() != start:
            say(f"the labels of {box} do not come back at {width}")
    # The button Show heights must be there for each piece that has heights, and its plates must fit.
    for name in p.eval_on_selector_all(".pieces [data-t]", "l => l.map(e => e.dataset.t)"):
        # The number of rows below the heading Heights on the card.
        rows = p.evaluate("""k => { const e = document.querySelector(`.pieces [data-t="${k}"]`); e.click();
            return [...e.closest('.wd').querySelectorAll('.info h3')].find(h => h.textContent === 'Heights')?.nextElementSibling.nextElementSibling.children.length }""", name)
        if not rows:
            continue
        box = pick(p, name)
        button = f"div:has(> #{box}) [data-a=heights]"
        if p.inner_text(button) == "Show heights":
            press(p, button)
        shown = p.evaluate("b => [...document.querySelectorAll('#' + b + ' .lb')].filter(e => e.style.visibility !== 'hidden').length", box)
        if shown != rows:
            say(f"{name}: {shown} height plates, not {rows}, at {width}")
        for t in p.evaluate(PLATES, box):
            say(f"{name} heights: {t} at {width}")
        press(p, button)
    # Each blueprint on the card of a design is a link that opens that blueprint in its own chapter.
    for t in p.evaluate(LINKS):
        say(f"{t} at {width}")
    p.click("#designs-pick [data-l=computer]")
    p.click("#designs-build .stamp a >> nth=0")
    p.wait_for_timeout(300)
    if not p.evaluate("(r => r.top > 0 && r.top < 200)(document.querySelector('#blueprints h2').getBoundingClientRect())"):
        say(f"a link to a blueprint does not go to its chapter at {width}")
    if p.evaluate("document.activeElement.dataset.i") != "copper-sheet":
        say(f"a link to a blueprint does not move the focus to it at {width}")
    # Each name in the Folders chapter opens that blueprint.
    # The names in it are closed at first. Thus read them from the text of the page.
    for a in p.locator("#folder-list a[data-go]").all():
        name, chapter = a.text_content(), a.get_attribute("href")
        a.evaluate("e => e.click()")
        # A factory blueprint in a folder is for all items of its layout, and the name to save on the card is its name.
        shown = p.inner_text("#blueprints-info .save dd >> nth=0") if chapter == "#blueprints" else p.inner_text(f"{chapter}-name h2")
        if not shown.startswith(name):
            say(f"the folder link {name} opens something else at {width}")
    # The details to save a blueprint: the name is the title of the panel, or the layout of a factory blueprint, and the buttons copy.
    for name, box in (("cable", "blueprints"), ("bay", "storage"), ("coal", "plants"), ("load", "stations")):
        pick(p, name)
        if p.inner_text(f"#{box}-info .save dd >> nth=0") != ("Screw and Cable Constructor" if name == "cable" else p.inner_text(f"#{box}-name h2")):
            say(f"the name to save {name} is not its title at {width}")
        p.click(f"#{box}-info [data-copy] >> nth=1")
        p.wait_for_timeout(60)
        if p.inner_text(f"#{box}-info [data-copy] >> nth=1") != "Copied":
            say(f"the copy button of {name} does not work at {width}")
    # The legend has only the parts of the open model, and it follows the choices and the deck buttons.
    def legend(box):
        return p.eval_on_selector(f"#{box}-view", "e => [...e.closest('.wd').querySelectorAll('.key span')].map(x => x.textContent)")

    for name, box, want in (
        ("court", "hub", ["Street lamp"]),
        ("wramp", "walkways", []),
        ("bay", "storage", ["Mk.6 belt", "Smart Splitter", "Industrial storage container", "Dimensional Depot Uploader"]),
        ("coal", "plants", ["Mk.1 belt", "Pipe", "Splitter", "Power pole", "Coal generator"]),
        ("fhall", "buildings", ["8 constructors", "Mk.1 belt", "Mk.2 belt", "Mk.3 belt", "Splitter or merger", "Power pole", "One blueprint"]),
    ):
        pick(p, name)
        if legend(box) != want:
            say(f"the legend of {name} is wrong at {width}: {legend(box)}")
    pick(p, "screws")
    press(p, "#blueprints-decks [data-v=split]")
    both = legend("blueprints")
    press(p, "#blueprints-decks [data-v=up]")
    if both[0] != "6 constructors" or "Splitter or merger" not in both or legend("blueprints")[0] != "2 constructors" or "Merger" not in legend("blueprints"):
        say(f"the legend does not follow the deck at {width}: {both} {legend('blueprints')}")
    press(p, "#blueprints-decks [data-v=split]")
    # The left version of a piece, and the two tabs.
    pick(p, "dstep")
    before = p.locator("#track-view").screenshot()
    p.click("#track-set [data-h='1']")
    p.wait_for_timeout(120)
    if p.locator("#track-view").screenshot() == before or p.get_attribute("#track-set [data-h='1']", "aria-pressed") != "true":
        say(f"the left version does not show at {width}")
    p.click("#track-pick [data-tab='1']")
    if p.is_visible("#track-pick [data-t=dstep]") or not p.is_visible("#track-pick [data-t=quarter]"):
        say(f"the tabs do not work at {width}")
    # The sizes of a blueprint.
    for name, sizes in (("wire", 4), ("stator", 2), ("copper-powder", 2), ("rotor", 0)):
        pick(p, name)
        if p.locator("#blueprints-set [data-n]").count() != sizes:
            say(f"{name} does not have {sizes} sizes at {width}")
        for i in range(sizes):
            press(p, f"#blueprints-set [data-n='{i + 1}']")
            if not p.inner_text("#blueprints-name h2").endswith(f" x{i + 1}"):
                say(f"size {i + 1} of {name} does not show at {width}")
            for t in p.evaluate(PLATES, "blueprints-view"):
                say(f"{name} x{i + 1} at {width}: {t}")
    # The steps of a design: the buttons above the model and a click on a strip.
    pick(p, "design:automated-wiring")
    # On a wide screen the panel of a design fits in the window.
    h = p.evaluate("document.querySelector('#designs .wd').offsetHeight + document.querySelector('nav').offsetHeight")
    if width > 900 and h > p.viewport_size["height"]:
        say(f"the panel is higher than the window at {width}: {h}")
    # The loop above also pressed the buttons for the storage. Set it back to 0.
    while p.locator("#extra button").first.is_enabled():
        press(p, "#extra button >> nth=0")
    p.click("#designs-set .step:first-child button:last-child")
    p.click("#designs-set .step:first-child button:last-child")
    if "3 assemblers, 7.5/min" not in p.inner_text("#designs-set"):
        say(f"the + button does not add a machine at {width}")
    p.click("#designs-tabs [data-b=belts]")
    p.locator("#feed .bar:not(.no)").first.click(position={"x": 4, "y": 6})
    if "1 assembler, 2.5/min" not in p.inner_text("#designs-set") or not p.locator("#designs-set button").first.is_disabled():
        say(f"a click on a strip does not set the size at {width}")
    # Extra machines for the storage: the splitters, the list on the card and the plates. The aluminum design does not have them.
    p.click("#designs-tabs [data-b=build]")
    for name in ("smart-plating", "automated-wiring", "computer", "crystal-oscillator"):
        pick(p, "design:" + name)
        press(p, "#extra button >> nth=1")
        words = p.inner_text("#designs-build")
        if "To the storage" not in words or "Overflow Splitter" not in words:
            say(f"{name} does not send anything to the storage at {width}")
        lines = p.eval_on_selector_all("#designs-build ul:not(.stamp) li span:first-child", "l => l.map(e => e.textContent)")
        if len(lines) != len(set(lines)):
            say(f"{name} lists an item twice at {width}: {lines}")
        for t in p.evaluate(PLATES, "designs-view"):
            say(f"{name} with extra machines: {t} at {width}")
        press(p, "#extra button >> nth=0")
    pick(p, "design:pure-aluminum-ingot")
    if p.locator("#extra").count():
        say(f"the aluminum design has extra machines at {width}")
    # A new size keeps the angle. A different model starts again.
    cam = lambda box: [float(x) for x in p.get_attribute(f"#{box} canvas", "data-cam").split(",")]
    for box, name, button, other in (
        ("designs-view", "design:automated-wiring", "#designs-set .step:first-child button:last-child", "design:smart-plating"),
        ("blueprints-view", "wire", "#blueprints-set [data-n='2']", "stator"),
        ("stations-view", "port", "#stations-set [data-o='0'][data-d='1']", "load"),
    ):
        pick(p, other)
        pick(p, name)
        start = cam(box)
        q = p.locator(f"#{box} canvas").bounding_box()
        p.mouse.move(q["x"] + 60, q["y"] + 60)
        p.mouse.down()
        p.mouse.move(q["x"] + 130, q["y"] + 90)
        p.mouse.up()
        p.wait_for_timeout(120)
        turned = cam(box)
        p.click(button)
        p.wait_for_timeout(200)
        if turned[:2] == start[:2] or cam(box)[:2] != turned[:2]:
            say(f"{name} does not keep its angle at {width}: {start} {turned} {cam(box)}")
        pick(p, other)
        pick(p, name)
        if cam(box) != start:
            say(f"{name} does not start again at {width}")
    # The right button and Shift move the model and do not turn it. The button Reset view brings it back.
    for box, name, key in (("phase2-view", "phase2", None), ("storage-view", "bay", "Shift"), ("blueprints-view", "wire", None)):
        pick(p, name)
        start = cam(box)
        q = p.locator(f"#{box} canvas").bounding_box()
        p.mouse.move(q["x"] + 150, q["y"] + 150)
        if key:
            p.keyboard.down(key)
        p.mouse.down(button="left" if key else "right")
        p.mouse.move(q["x"] + 190, q["y"] + 120, steps=4)
        p.mouse.up(button="left" if key else "right")
        if key:
            p.keyboard.up(key)
        p.wait_for_timeout(120)
        now = cam(box)
        if now[:3] != start[:3] or now[3:] == start[3:]:
            say(f"{box} does not move at {width}: {start} {now}")
        press(p, f"div:has(> #{box}) [data-a=reset]")
        if cam(box) != start:
            say(f"Reset view does not bring {box} back at {width}")
    # A station piece for fluid.
    pick(p, "extra")
    p.click('#stations-set [data-v="Fluid"]')
    if "fluid" not in p.inner_text("#stations-name h2").lower():
        say(f"the fluid platform does not show at {width}")
    # A piece with choices: each choice must draw a model with good plates. A word is a button, and + and - change a number.
    def choose(name, box, steps):
        pick(p, name)
        for o, d in steps:
            press(p, f"#{box}-set [data-o='{o}'][data-{'d' if d in '+-' else 'v'}='{ {'+': 1, '-': -1}.get(d, d) }']")
            for t in p.evaluate(PLATES, f"{box}-view"):
                say(f"{name} after {o} {d} at {width}: {t}")

    choose("store", "storage", [(0, "+"), (1, "+"), (1, "+"), (0, "-"), (1, "-"), (1, "-"), (1, "-"), (0, "+"), (0, "+")])
    choose("mine", "mines", [(1, "+"), (0, "+"), (0, "+"), (1, "-"), (1, "-")])
    choose("spacer", "elevation", [(0, "Level"), (0, "Lower"), (0, "Higher")])
    choose("port", "stations", [(1, "Load"), (1, "Unload"), (1, "Fluid"), (0, "+"), (0, "+"), (1, "Both"), (0, "-"), (0, "-"), (0, "-")])
    choose("station", "stations", [(1, "+"), (2, "+"), (0, "+"), (1, "+"), (0, "-"), (0, "-"), (1, "-"), (1, "-"), (2, "+")])
    # Now there are 2 fluid cars. Three more fill the station, and then all + buttons are off.
    for _ in range(3):
        press(p, "#stations-set [data-o='0'][data-d='1']")
    if "5 of 5" not in p.inner_text("#stations-info") or p.locator("#stations-set [data-d='1']:enabled").count():
        say(f"the station does not stop at 5 cars at {width}")
    p.fill("#find", "frame")
    if p.locator("#blueprints-pick [data-i]").count() != 10:
        say("a search for frame does not find 4 items and 6 alternates")
    p.fill("#find", "zzz")
    if not p.is_visible("#no-match"):
        say("an empty search has no message")
    p.context.close()


def every(browser):
    """Open each item, design and piece, and look at its plates."""
    p = page(browser, 1052)
    p.click('#phase-filter [data-p="0"]')
    for kind in "01":
        p.click(f'#phase-filter [data-r="{kind}"]')
        for name in p.eval_on_selector_all("#blueprints-pick [data-i]", "l => l.map(x => x.dataset.i)"):
            plates(p, name)
    for name in p.eval_on_selector_all(".pieces [data-t]", "l => l.map(x => x.dataset.t)"):
        plates(p, name)
    p.click("#designs-tabs [data-b=belts]")
    for name in p.eval_on_selector_all("#designs-pick button", "l => l.map(x => x.dataset.l)"):
        pick(p, f"design:{name}")
        for i in range(p.locator("#feed button").count()):
            press(p, f"#feed [data-s='{i}']")
            for t in p.evaluate(PLATES, "designs-view"):
                say(f"{name} size {i + 1}: {t}")
    p.context.close()


def touch(browser):
    """A drag on a model turns it and does not scroll the page."""
    p = page(browser, 390, 800, has_touch=True, is_mobile=True)
    cdp = p.context.new_cdp_session(p)
    for box in p.eval_on_selector_all(".v", "l => l.map(x => x.id)"):
        p.locator(f"#{box}").scroll_into_view_if_needed()
        p.wait_for_timeout(150)
        b, y0, before = p.locator(f"#{box}").bounding_box(), p.evaluate("scrollY"), p.locator(f"#{box}").screenshot()
        x, y = b["x"] + b["width"] / 2, max(60, b["y"]) + 120
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
        for i in range(1, 7):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x + i * 9, "y": y + i * 12}]})
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        p.wait_for_timeout(150)
        if p.evaluate("scrollY") != y0:
            say(f"a drag on {box} scrolls the page")
        if p.locator(f"#{box}").screenshot() == before:
            say(f"a drag on {box} does not turn the model")
        # Two fingers side by side move the model. They do not turn it, zoom it or scroll the page.
        cam = lambda: [float(n) for n in p.get_attribute(f"#{box} canvas", "data-cam").split(",")]
        start = cam()
        two = lambda i: [{"x": x - 40 + i * 6, "y": y + i * 8, "id": 0}, {"x": x + 40 + i * 6, "y": y + i * 8, "id": 1}]
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": two(0)})
        for i in range(1, 7):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": two(i)})
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        p.wait_for_timeout(150)
        end = cam()
        if end[:2] != start[:2] or abs(end[2] - start[2]) > 0.02 * start[2] or end[3:] == start[3:] or p.evaluate("scrollY") != y0:
            say(f"two fingers on {box} do not move the model: {start} {end}")


def run(job, *args):
    """Do one job in its own browser."""
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        job(browser, *args)
        browser.close()


if __name__ == "__main__":
    if "--shot" in args:
        run(shots, args[args.index("--shot") + 1 :])
    elif "--look" in args:
        run(shots, [])
    elif "--text" in args:
        run(text)
    else:
        if subprocess.run(["node", f"{ROOT}/check.mjs"]).returncode:
            say("the data check failed")
        # Two jobs at a time, because each one uses one processor core.
        jobs = [(quick, 1200), (quick, 390), *([(every,), (touch,)] if "--full" in args else [])]
        with ThreadPoolExecutor(2) as pool:
            for job in [pool.submit(run, *j) for j in jobs]:
                job.result()
    print(f"{'FAILED, ' + str(len(bad)) + ' problems' if bad else 'OK'} in {time.time() - start:.0f} s")
    sys.exit(bool(bad))
