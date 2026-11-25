# Spec 6 research: lowercase, digits and punctuation pilot (Day 5)

These are research results. The working app is unchanged: everything ran from throwaway scripts
in `scratch/lc/`, which are not committed. The sheets and the full failure lists are in `pilot/`.

**Characters tested:** A–Z, a–z, 0–9 and `. , ; : ! ? ' " - ( ) & @ #`. That's 76 characters plus space, compared with 26 today.

**Pilot fonts:** Poppins (likely easy) and Abril Fatface (likely hard).

## Step 0: what the six starter fonts contain

| Font | Missing | x-height (% of cap) | Note |
|---|---|---|---|
| Poppins | none | 79% | |
| Bungee | none | 100% | **lowercase = exact copies of the capitals** (26/26 identical) |
| Abril Fatface | none | 68% | |
| Creepster | none | 98% | lowercase differs from capitals but is almost as tall |
| Source Sans 3 | none | 74% | |
| Zilla Slab | none | 68% | |

All six fonts carry kerning. Our exporter writes no kerning today, for capitals either, because
opentype.js 2.0 cannot write a kerning table (no GPOS or kern writer). Abril loses AV −144,
To −60 and r. −80, for example.

## Failure summary (160 styles per font)

The styles were each effect at 3 strengths, every thickness group at −150 and +200, every shape
and hole, every Arrange control at its extremes, 30 Surprise styles and 60 random in-range
styles. The same rules ran on capitals in the same run, so new problems stand out from old ones.

**Problems that hit the new characters but not the capitals:**

| Problem | Where | Severity |
|---|---|---|
| **Shapes squeeze descenders and small punctuation** | Circle, Triangle, Funnel, Diamond: the g j p q y descenders shrink to hairlines, and `' "` (triangle) or `. ,` (funnel) shrink to under 15% of their ink | **must fix** (the Shapes effect measures height against the capital H only) |
| **Pixel breaks lowercase** | Poppins at its max of 110: a, e, s, c, g, q fall apart into pieces ("M:ke s:me"). Abril at 120 is similar. On the two pilot fonts nothing goes fully blank, so today's rule passes there. **Zilla Slab does lose characters, see "The other four starter fonts"** | **decision** |
| Counters close and flip under heavy thickening | Curves +200 or Vertical +200 on a b d g o p q (small lowercase counters) | allowed (closed holes are allowed by our rules), looks like the capitals do at higher values |
| A hole pokes out | Abril g with Horizontal/Curves/Bottom +200; Poppins e with Curves +200; two Surprise styles | low, check in the spec's tests |
| Hyphen vanishes | Abril `-` in one Surprise style | low |

**Problems the capitals have too** (not new): letters vanishing or nearly vanishing under extreme
random combinations, holes poking out under Pixel and Wave, and FontForge self-intersection and
missing-extrema warnings. These are the allowed overlaps.

**FontForge** (14 exported fonts with all 76 characters): **no open contours and no
wrong-direction contours.**

**Export:** every style exported, re-loaded and contained all 76 characters. All ink stayed
inside the font's line metrics. Nothing threw, and no coordinates were broken.

**Speed** (the real risk):

- On average, styles take 2.5–2.9× longer with 76 characters (all 160 styles for Poppins: 81 s vs
  28 s).
- **Outline** dominates. Combined with point-adding effects (Melt, Rough, Shapes), one heavy
  style went from 1.0 s to 9.9 s on Poppins and from 4.4 s to 16 s on Abril. Every other effect
  stays at a few milliseconds.
- The full test suite will be roughly 2.5× slower, about 6 minutes instead of 2.5.

## Visual sheets (`pilot/`, Poppins and Abril Fatface)

- `plain-poppins.png`, `plain-abrilfatface.png`: alphabets and mixed-case text with guide lines.
  Sizing, baselines and spacing look right. Spacing without kerning is acceptable.
- `effects-poppins.png`, `effects-abrilfatface.png`: 25 effects on "Make some Mischief, 2026!
  gjpqy;". Melt, Twist, Rough, Flip, Corners, Outline, Inline, holes, Wave, Slant, Bounce and
  Surprise all carry over. Pixel and Shapes show the problems above.
- `zones-*-top.png`, `zones-*-bottom.png`: Top and Bottom at +60 under four zone rules. Red marks
  where each one acts.

## The other four starter fonts (task 1, Day 5)
The same checks as the pilot, run on Bungee, Creepster, Source Sans 3 and Zilla Slab: 160 styles
each with 76 characters, the effect, zone and Shapes sheets, and a FontForge sample of 7 exported
styles per font (plain, Melt 200, Outline 60, Pixel at the font's max, Bottom 60, Surprise 4 and
9). No app or engine code was changed. The full lists are in `pilot/checks-<font>.md`.
**Result: one problem the pilot did not show (Zilla Slab and Pixel). Everything else matches.**
| Font | Pixel max today | x-height (% of cap) | Time, 76 chars vs A-Z | Zones for rule B |
|---|---|---|---|---|
| Bungee | 120 | 100% | 94 s vs 33 s (2.9×) | lowercase = capitals, same zones |
| Creepster | 120 | 98% | 517 s vs 190 s (2.7×) | x-height 750, cap 763, descender only −66 |
| Source Sans 3 | 80 | 74% | 307 s vs 113 s (2.7×) | like Poppins |
| Zilla Slab | 120 | 68% | 105 s vs 43 s (2.4×) | like Abril |
**New: Pixel erases small punctuation on Zilla Slab.** Zilla's Pixel maximum is the default 120.
- Grid 80: the hyphen `-` has under 2% of its ink left.
- Grid 120 (the maximum): `: ! ' -` are all gone (under 2%).
- The same grids also break up lowercase and digits as on Poppins and Abril: holes poke out of
  `a b d e g o p q` (80) and `a b e o p` (120), and of `0 6 8 9`.
- The other five fonts have no vanished character at any Pixel grid. Their Pixel results are
  holes poking out only: Poppins (80, 110), Abril (40, 80, 120), Creepster (`@` at 40, `& @ #` at
  120) and Source Sans 3 (80: `e g o`, `0 8`, `& @`). Bungee shows none.
- Zilla's hyphen, colon dots, `!` and `'` are small thin marks (probably smaller than a grid cell at these sizes; not measured further). The Pixel
  maximum per font that Ramsi picks in task 5 must keep them visible. Requirement R5.2 and the task 5
  test (no character goes blank at any grid up to the maximum) cover this, and the task 5 ladder
  for Zilla must show `- : ! '`.
**Same as the pilot:**
- **Shapes:** the Funnel, Triangle and Circle squeeze punctuation. Under the body-height rule the
  least ink kept is: `.` at 7% (Creepster funnel), `,` at 8% (Source Sans 3 and Zilla funnel),
  `'` at 15–26% (triangle, all four). Descenders shrink on Source Sans 3 and Zilla (g 38–40%,
  j 46%). Bungee has no descenders, so only its punctuation is hit.
- **Thickness:** counters close and flip on `a b d g o p q` at Curves or Inner +200, and on `0 4 8 &
  @ #`. Capitals do the same (Bungee, whose lowercase is its capitals, flips both together).
- **Holes poking out, letters vanishing in extreme random styles:** same counts for the new
  characters as for capitals in each font (for example Zilla 54 capital styles vs 55 lowercase).
- **Speed:** 2.4–2.9× slower on average. Creepster is the heaviest (up to 35 s for one random
  style, 12 s for capitals only). This confirms the design plan to build only the visible
  characters for the live preview.
- **Kerning:** Bungee, Creepster and Zilla carry kerning (Zilla AV −68, To −64; Creepster P. −102,
  y, −72). The export writes none, as before.
- **Effect sheets:** Melt, Twist, Rough, Flip, Corners, Outline, Inline, holes, Wave, Slant,
  Bounce and Surprise carry over on all four. Creepster's lowercase is almost as tall as its
  capitals, which is how the font is drawn.
- **Export:** every style of all four re-loaded with all 76 characters, and nothing threw.
- **FontForge:** 28 exported fonts (7 per font), 77 glyphs each: **no open contours.** One
  wrong-direction flag: the capital M in Source Sans 3 with Surprise 9 (a single self-crossing
  contour, which FontForge cannot give a direction). It is a capital, so it is not new. Self-intersection
  and missing-extrema warnings are the allowed overlaps (every style except plain).

## Top and Bottom zones on lowercase

Today both zones are measured against cap height for every character:

- **Top:** lowercase tops get only about half the strength, while ascender tips get full
  strength. In "Mischief" the capital M gets a thick top and the lowercase letters a thin one.
- **Bottom:** the zone reaches 60% of cap height, which is about 80% of the x-height. Almost the
  whole lowercase body thickens, not just its bottom.

| Rule | What it does | Verdict |
|---|---|---|
| A. Cap height (today) | as above | inconsistent within a word |
| **B. x-height for lowercase, cap height for the rest** | lowercase tops match capital tops. Bottom fades at 60% of x-height. Ascenders and descenders count as the extreme of their zone (full Top or Bottom) | **recommended** |
| C. Each character's own top and bottom | p and g measure their bottom from the descender tip, so their bowls get less Bottom than b's bowl | inconsistent |
| D. Like B, but ascenders and descenders fade out | b d h get no Top at their highest point | looks wrong on b d h |

## Proposed spec 6 scope

1. **Character set:** load, edit and export the 76 characters plus space. The export check
   becomes "all 76 present". Bungee keeps its capital-style lowercase, which is how the font is
   designed.
2. **Font zones:** measure cap height, x-height, ascender and descender per starter. Top and
   Bottom use rule B.
3. **Shapes:** measure the profile in each character's zone and keep descenders and small
   punctuation readable. This needs a design choice in the spec.
4. **Pixel:** keep the per-font max (nothing goes blank) or lower it so lowercase stays readable.
   This is your decision.
5. **Speed:** the live preview builds the characters on the canvas first and the rest in the
   background, so Outline styles don't freeze the sliders. Optimising Outline itself is a stretch
   item.
6. **Tests:** P2, P3 and P7 cover all 76 characters. The suite gets slower but stays under the
   memory cap.
7. **Goldens:** keep the 10 approved A–Z references untouched. Add references for the new
   characters only after you approve them.
8. **UI:**
   - The text box keeps the case you type instead of forcing capitals.
   - The sticker uses mixed case.
   - The Alphabet panel shows all characters, possibly as ABC / abc / 123 tabs to keep its
     compact size.
   - The icons and Help text are updated.
9. **Remaining fonts:** run these same checks on Bungee, Creepster, Source Sans 3 and Zilla Slab
   as task 1. It takes about 10 minutes.
10. **Out of scope:** kerning (needs our own GPOS writer). Other characters (accents, `% $ / +`)
    come later.

Estimated size: about 10 tasks, similar to spec 4. The risky parts are Shapes (3) and speed (5).

## Ramsi's decisions (Day 5)

- **Zones:** rule B (x-height for lowercase, cap height for the rest; ascenders and descenders
  get the full Top or Bottom).
- **Pixel:** lower each font's default maximum so lowercase stays recognisable. The spec will
  show a ladder of grid sizes per font for her to pick from.
- **Alphabet panel:** tabs `ABC`, `abc`, `123 & symbols`.

## Why one heavy style went from 1 s to 10 s

The time to apply a style is roughly the sum of each character's own cost. That cost varies a
lot. Under the heavy test style (7 effects stacked, including Outline), Poppins' slowest
characters are `@` 649 ms, `#` 347 ms, W 337 ms and Q 235 ms. An average capital costs about
40 ms. The new set adds many expensive shapes: `@ # &`, the looped digits 0 6 8 9, and a g.
Measured by group on Poppins:

- capitals: 1.0 s
- lowercase: 2.7 s
- digits: 1.8 s
- punctuation: 1.6 s

So about 3× the characters cost about 7–10× the time for that style. Outline makes up most of the
extra on the new characters. Without effects the time is near zero, and most single effects stay
at a few milliseconds.

Design consequence: the live preview only needs the characters on the canvas plus the open
Alphabet tab. The download builds all 77 characters once and can show a short "building" message.

## Thinning width on the new characters (task 6, Day 5)

- P10 (new hole shapes stay inside and never overlap) passed on all 76 characters in all six
  fonts with no change.
- P4 failed in two Creepster spots only: `b` with every group at -150 kept 19.4 of 76.2 units
  between its counters, and `i` with Top -65 kept 32.4 of 93.2 under its serif (40% needed).
  Nothing turned inside out.
- Fix: a shrinking-ball cap on the thickness, for non-capitals only (design section 8).
- **Candidate for later unification:** using the same cap for capitals passes P4 everywhere,
  but changes capitals slightly in 147 of 215 checked font and style pairs. That needs new
  golden references and Ramsi's approval, so it is left for a later decision.
- The pilot's "hole pokes out" at +200 thickening (Abril `g`, two Surprise styles) is a counter
  closing and flipping under heavy thickening, which R2.3 allows. Capitals do the same today
  (Poppins `A` at Diagonal +200, Creepster `A D Q R` at Inner +200), so it was left alone.
## Final check (task 12, Day 5)
- Full suite (`npm test`): 60 files, 875 tests, all passed, 496 s. `npm run test:perf`: 2 files,
  4 tests passed. The golden test passes on all 76 characters.
- `npm run build` and `npm run zip:itch`: built, `wordart-revival-itch.zip` 26 files, 743 KiB.
  The JS bundle is 617 kB (186.8 kB gzip), which triggers Vite's 500 kB chunk notice only.
- FontForge, one export per starter (Poppins, Bungee, Abril Fatface, Creepster, Source Sans 3,
  Zilla Slab) with Melt 60, Rough 10, Corners 20 and Outline 30 stacked: every font re-opens with
  78 glyphs (76 characters, `.notdef`, `space`), **0 open contours, no wrong-direction flag**.
  Self-intersection is flagged on 72 to 76 glyphs per font. That is expected (Outline and Rough
  overlap ink on purpose). "Too many points (PostScript limit 1500)" is flagged on 7 (Creepster)
  to 45 (Abril Fatface) glyphs, from Melt plus Outline adding points. Open question, not fixed:
  whether to cap point counts for the heaviest stacks.
- FontForge also flags a "bad glyph name" on the 13 punctuation glyphs, because the engine names
  glyphs by the literal character (`,` `@` `#` ...). Not changed here. Naming them `uniXXXX`
  would be a small export change for a later decision.
- Playwright through the Studio on Bungee: typed `Hello World 2026! a@b #1 (x)` (kept as typed
  in the box), switched all three Alphabet tabs, "Download font" opened the name dialog and
  saved `MixedCaseCheck-Regular.otf` in about 0.5 s (76 of 76 characters in the cmap, family and
  PostScript name renamed), "Download sticker (.png)" saved `wordart-style-sticker.png`. No page
  errors. Bungee draws lowercase in capital shapes, so its `abc` tab looks like `ABC`.
