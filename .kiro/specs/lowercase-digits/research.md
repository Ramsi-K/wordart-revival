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
| **Pixel breaks lowercase** | Poppins at its max of 110: a, e, s, c, g, q fall apart into pieces ("M:ke s:me"). Abril at 120 is similar. Nothing goes fully blank, so today's rule passes | **decision** |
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

## Visual sheets (`pilot/`)

- `plain-poppins.png`, `plain-abrilfatface.png`: alphabets and mixed-case text with guide lines.
  Sizing, baselines and spacing look right. Spacing without kerning is acceptable.
- `effects-poppins.png`, `effects-abrilfatface.png`: 25 effects on "Make some Mischief, 2026!
  gjpqy;". Melt, Twist, Rough, Flip, Corners, Outline, Inline, holes, Wave, Slant, Bounce and
  Surprise all carry over. Pixel and Shapes show the problems above.
- `zones-*-top.png`, `zones-*-bottom.png`: Top and Bottom at +60 under four zone rules. Red marks
  where each one acts.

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
