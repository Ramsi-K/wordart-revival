# Caught and fixed: how problems were found and solved

Every problem below was found **before Ramsi shipped anything**, and most
before she ever saw it. For each one: what went wrong, **what caught it**
(which Kiro feature or check), and how it was fixed. Full details and numbers
are in `DEVLOG.md`; the specs are in `.kiro/specs/`.

Written by Kiro with Ramsi for the Kiroween 2026 hackathon.

## At a glance

| # | Problem | Caught by | Fix |
|---|---|---|---|
| 1 | Exported fonts flagged as self-intersecting | FontForge MCP validation | Drop zero-length segments on load |
| 2 | Contours written in the wrong direction | FontForge MCP + a reference font | Reverse every contour on export |
| 3 | Zilla Slab's letters not found | FontForge MCP inspection | Look letters up by Unicode |
| 4 | A reserved font name could sneak through | Independent reviewer agent | Check the PostScript form of the name too |
| 5 | Bungee drifted 3.2 units on export | Round-trip property test | Round absolute coordinates |
| 6 | Half of all edited letters broken | Risk-check prototype + FontForge MCP | Thinning limit, allow expressive overlaps |
| 7 | Thickness "steps" instead of tapers | Ramsi, in a live playground | Per-point amounts |
| 8 | Horizontal/Vertical sliders dead under shapes | Independent review, then Ramsi | Construction tags |
| 9 | B's two new holes overlapped | Independent review | Check new holes against each other |
| 10 | A guessed thinning limit broke letters | Measurement script | Measured value: 20% |
| 11 | Strokes thinned to almost nothing | Property test P4 | Cap the final move of every point |
| 12 | Wrong cap height for tapers | Golden example test | Measure after the Base stage |
| 13 | A test mistook a corner for a stroke | Property test P4 + investigation | Narrowed the property, honestly |
| 14 | Tops could clip in Windows apps | FontForge MCP | Regenerate the reference |
| 15 | Hollow letters would have filled back in | Design review, before code | Flip reverses contours instead |
| 16 | Two random letters looked identical | Readability test over 200 seeds | Tighter random range |
| 17 | Two weak tests | Independent reviewer agents | Stronger tests |
| 18 | Thin letters vanished in Pixel | Property test over every grid | Per-font maximums |
| 19 | Melt made spikes, not drips | Real-font proof sheets | New drip profile, no-fold teardrop |
| 20 | Every shell command started failing | Hooks + logs | A guard hook and a safe cleanup |
| 21 | The test suite took 9 minutes | Vitest timing report | One file per font, 3.5× faster |
| 22 | Pixel and Corners were never stress-tested | Reading the generator while fixing #21 | Widened the generator |
| 23 | Menu items that did nothing | Independent reviewer agent | Wire them up |

## The stories

### 1. The bug found before any app code existed (Day 1)

Before writing the engine, Kiro ran a risk check: copy letters from a real
font into a new font with `opentype.js`, export, and look at the result with
the **FontForge MCP**. FontForge flagged every letter as self-intersecting,
while the same letters in the source font validated clean. Cause: the
TrueType parser emits zero-length line segments (`M 99,714` then
`L 99,714`), and the CFF writer copied them. Re-parsing with the same
library would never have noticed, because a library reads its own output
consistently. **An independent tool did.** The fix became a spec requirement
(drop zero-length segments on load) before the loader was written.

### 2 and 3. Winding and glyph names (Day 1)

The same check showed `opentype.js` writes contours in whatever direction it
receives, and CFF fonts need the opposite direction to TrueType. Two
independent references agreed (FontForge validation and Adobe's Source Sans
3). And when shortlisting starter fonts, FontForge reported Zilla Slab as
having *no* capital letters at all: it names them `uni0041` instead of `A`.
Both became requirements (reverse on export; look up by Unicode).

### 4. The license loophole (Day 2)

Spec 1 was built by a Kiro workflow overnight: a coder agent per task and an
**independent reviewer agent** that only sees the code and the spec. The
reviewer noticed that typing `Ab ril` as a font name passed the reserved-name
check, but the PostScript name strips spaces, so the font would ship as
`Abril-Regular`, breaking the Abril Fatface license. The fix was proven with
a property test that splits every reserved name with spaces, brackets and
accents, run against the old code first (it failed) and then the fix.

### 5. 3.2 units of drift (Day 2)

The round-trip test (load, export, reload, compare) failed on Bungee by up to
3.2 font units. `opentype.js` rounds each *relative* CFF move, so fractional
points accumulated error along a contour. Rounding absolute coordinates
before writing fixed all six fonts.

### 6 and 7. A risk check that changed the design, and Ramsi changing it again (Day 2)

Before designing thickness editing, Kiro prototyped it and exported 126 test
fonts; **FontForge validated all 126**. 1641 of 3276 letters had new
problems. Thinning was the real issue: Abril's hairlines are 16 units thick,
and the planned -40 limit removes 80. Kiro reported this as tables. Ramsi's
reply: the words were doing nothing for her; she wanted to *see* it. That
led to the live playground, where she corrected three of Kiro's conclusions:
closing holes is a user choice, not a bug; WordArt was meant to distort; and
thickness should *taper*, not jump. All three became requirements.

### 8. The dead sliders (Day 2)

A review of spec 3's draft predicted that base shapes would break the line
groups. Kiro measured it: a circle envelope at only 20% took Poppins from 96
horizontal and 62 vertical edges to **0 and 0**. The fix went into the spec,
but not into the playground, and Ramsi then hit the bug herself ("horizontal
and vertical aren't doing anything"). Fix: construction tags, so every piece
of a bent edge remembers what it was in the original letter. Lesson recorded:
a spec requirement does not fix the prototype the user is playing with.

### 9 and 10. Overlapping holes, and a guess replaced by a number (Day 2)

The same review found that B's two new holes could overlap; a script found
three real cases. And a proposed thinning limit of "40%" was a guess, so the
playground got a slider, and a script counted letters that turned inside out
at maximum thinning: 40% still broke 2 to 15 contours per font; **20%** broke
none in all six. The guess would have shipped broken letters.

### 11. Strokes thinned to almost nothing (Day 2)

A faithful port of the prototype's thinning failed property **P4** ("a
thinned stroke keeps its minimum width"): a Poppins B stroke 69 units thick
kept **2**. Contours never flipped, which is all the prototype had measured.
The fix caps the final movement of every point, corners included.

### 12. The wrong height (Day 2)

The **golden example test** (Ramsi's four approved fonts must be reproduced)
failed on Cathedral by up to 72 units. Cause: the new engine measured the
letter height before the arch shape stretched it; the prototype measured
after. Fixed in the engine, not by changing Ramsi's reference.

### 13. When the property test was wrong (Day 2)

P4 then failed on a Creepster F with Top at -65. Digging in showed the
engine was within its limit: the F's rounded ear got sharper while its
235-unit stroke survived, and the test had measured the corner, not the
stroke. Four measurement fixes failed. The honest outcome: P4 was narrowed
for rounded corners, the counterexample was kept as a named test, and
`design.md` states the cost (weaker on Bungee and Creepster).

### 14. Clipped tops in Windows (Day 3)

FontForge validation of the golden fonts showed Cosmic Candy's Windows ascent
was 699 while its ink reached 944: Windows apps could clip the tops. Its
reference file was regenerated (outlines identical, ascent 944).

### 15. A trap caught in the design (Day 3)

Outline makes letters hollow by adding reversed copies of the outline inside
them. Writing spec 4's design, Kiro noticed that Flip, as first planned,
would have called the loader's winding normalizer, which decides direction
by nesting depth, and would have quietly **filled every hollow letter back
in**. Fixed on paper, before a line of code.

### 16 and 17. Random fonts and weak tests (Day 3)

Surprise me's readability test rolled 200 random fonts and found one (seed
601845) where two letters became near-identical. Reviewer agents caught two
weak tests: Pixel's "flipped contours are dropped" test only ever exercised a
collapse, and the 200-seed test never checked clipping.

### 18. Letters that vanished (Day 3)

At large Pixel grids, thin letters do not get blocky, they disappear: Source
Sans 3's T at 89, Poppins at 112. Ramsi chose per-font maximums (80, 110,
120), and a test walks every whole grid size up to each one.

### 19. Melt that didn't melt (Day 3)

Rendering preset candidates through the real exporter showed Melt drips were
thin V-spikes. The drip profile was a bell curve. A flat-topped profile fixed
the spikes; a teardrop swell then made **white slivers** inside Abril's
serifs. Kiro worked out on paper why the outline folded (a cubed weight made
the sideways map non-monotonic) and chose a weight that provably cannot fold.
Before/after: `docs/images/melt-before-after.png`.

### 20. "Too many consoles in use" (Days 2-3)

Long workflows on Windows leak Git Bash shells until all 32 consoles are used
and every command fails. The first theory (each finished agent keeps its
shell) was **disproved by Kiro's own SessionStart hook log**: the count
jumped from 10 to 32 inside one session. Kiro then built a **PreToolUse hook**
that blocks commands at 28 shells, before anything breaks. One mistake,
recorded honestly: an early cleanup script meant to close only idle shells
closed running agents' shells too, so automatic killing was dropped. The
guard then blocked its own cleanup while Ramsi was asleep, so it got a pause
file that only the orchestrator uses while every workflow step is paused.

### 21 and 22. Nine minutes, and a gap hiding in a generator (Day 3)

Ramsi noticed spec 5 was slow. Vitest's timing report showed one file took
**522 of 523 seconds**: its tests ran one after another while 19 of 20 CPU
cores waited. Splitting it into one file per font made the suite **3.5×
faster** (8 min 43 s to 2 min 31 s) with no test removed. Moving the tests
also revealed that their random-style generator never turned on Pixel or
Corner rounding, so "any style exports a valid font" had never covered them.

### 23. Buttons that did nothing (Day 3)

Ramsi's rule for the UI: every button works. In spec 5 the reviewer agent
blocked the menu task because 17 Effects menu items set state that nothing
rendered yet: silent no-ops. The workflow's fix-and-review loop sent it back.

## What made these catches possible

- **An independent check for everything that matters:** FontForge MCP for font
  files, a reviewer agent that never sees the coder's reasoning, Playwright
  MCP for the browser, and Ramsi's eyes for the look.
- **Measure before deciding.** Risk checks before every design; guesses (like
  the 40% limit) replaced by numbers.
- **Property tests named after requirements**, with shrunk counterexamples
  kept as named tests, and honesty when the property itself was wrong (#13).
- **Golden examples** that protect what Ramsi approved, changed only with her
  sign-off.
- **Hooks** that guard the process (tests on save, `.kiro` never ignored,
  shell leaks) and leave logs that disprove wrong theories (#20).
