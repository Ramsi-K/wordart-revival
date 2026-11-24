# DRAFT: Bringing WordArt back from the dead with Kiro

*Main post for the Bonus Blog Prize. Written as part of the Kiroween Hackathon
2026. Draft by Kiro from the project's DevLog, for Ramsi to rewrite in her own
voice.*

---

Remember WordArt? You typed a word, clicked a rainbow-coloured preset, and it
came out curved, stretched, three-dimensional and slightly ridiculous. It was
the most fun button in Office. Then it quietly turned into "text effects" and
nobody thought about it again.

For Kiroween 2026's **Resurrection** category, I wanted to bring it back, but
with one twist: **instead of a picture of a word, you get a real font.** You
style an alphabet with sliders, and you download an installable `.otf` that
works in Word, Photoshop, Canva or your own website.

That's **WordArt Revival**: an old-school Windows 98 paint program where
every button works, every effect is an icon, and the Download font button is
always visible.

## What you can do with it

- Start from one of six open-licensed fonts (Poppins, Source Sans 3, Zilla
  Slab, Abril Fatface, Bungee and, for Halloween, Creepster).
- Squeeze every letter into a **circle, heart, arch or shield**, or replace its
  holes with **stars and hearts**.
- Thicken or thin parts of every letter at once: just the horizontal strokes,
  just the bottoms, just the holes, with smooth tapers.
- Warp it: stretch, slant, wave, arch, bounce.
- Add effects: **Melt**, Twist, Rough, Pixel, Flip, Outline, Inline, rounded
  corners.
- Or press **Surprise me** and get a completely new font from a random seed.
- Then download it, or share a link to your exact design.

## I didn't write the code. I directed it.

I'm not a font engineer, and I had 13 days. So I used Kiro the way I'd use a
small team: I made the product decisions, and Kiro planned, built, tested and
reviewed.

### Specs first, but research before the design

Every feature started as a Kiro spec: requirements, then design, then tasks.
But before each design, Kiro ran a **risk check**: a throwaway experiment to
find out what would break. The first one, before a single line of app code,
found that exported fonts were broken in a way the font library itself could
never notice. I tell that story in another post. Every risk check turned a
guess into a measured requirement.

### Overnight workflows with a reviewer that can say no

The big specs ran as **Kiro workflows**: for every task, a coder agent builds
it, an independent reviewer agent checks it against the spec (without seeing
the coder's reasoning), and only an approved task gets committed. Spec 1's
last five tasks ran overnight while I slept, and all five passed review on
the first try. Across the project the reviewers caught a font-license
loophole, overlapping holes, weak tests that only *looked* thorough, and 17
menu items that silently did nothing.

### Steering, hooks and MCP

- **Steering docs** told every agent the project's rules: font-engine
  conventions, the Windows 98 design direction, test conventions, and how to
  write this very DevLog.
- **Hooks** ran tests on every engine save, made sure `.kiro/` was never
  gitignored, logged every finished spec task, and, when Windows started
  running out of terminals, became a circuit breaker that paused the
  workflow before anything broke (that one gets its own post).
- **The FontForge MCP** gave Kiro a way to *look* at font files: validate
  them, inspect them, render them. **Playwright MCP** let it click through the
  real app in a browser.
- **Property-based tests** with fast-check checked rules like "any slider
  combination exports a valid font" across thousands of random styles.

## The moment it went right: when I said "show me"

My favourite turning point wasn't technical. After one risk check, Kiro gave
me a report full of tables. I told it honestly that the words were doing
nothing for me: I wanted to *see* it. An hour later I had a live playground
on localhost with sliders, all 26 letters updating as I dragged, and a
download button. That changed the project. I could finally say "that looks
broken" or "that's amazing" instead of reading about it, and three of Kiro's
assumptions turned out to be wrong.

Then I saved my four favourite styles (Future Racer Arcade, Cathedral, The
Hollow, Cosmic Candy) as **golden examples**: fonts the engine must
reproduce, which no agent is allowed to change without my approval. When the
engine was rebuilt properly, those four were the test.

## By the numbers

- 5 specs, written before the code they describe
- 6 starter fonts, 8 base shapes, 6 hole shapes, 7 thickness groups,
  8 warp controls, 8 effects
- 600+ automated tests, including property tests over hundreds of random fonts
- 23 real problems caught before they reached me (listed in
  `docs/caught-and-fixed.md`)

## Try it

*(itch.io link)* · *(GitHub repo link)* · *(demo video)*

Make something wicked, download it, and type your name in it.

---

*Notes for Ramsi:*
- *Replace the "Remember WordArt?" intro with your own memory of it.*
- *The "I didn't write the code. I directed it." section is the heart of the
  Kiro story: say it your way, including what surprised you.*
- *Update "By the numbers" at the end (test count, final feature list).*
- *Mention "Kiroween Hackathon 2026" (required) and add the links.*
- *Add 2-3 images: the Windows 98 app, a golden example sheet, a Melt
  before/after (`docs/images/melt-before-after.png`).*
