# DRAFT: When the property test was wrong (and other things fast-check taught me)

*Written as part of the Kiroween Hackathon 2026. Draft by Kiro from the
project's DevLog, for Ramsi to rewrite in her own voice.*

---

WordArt Revival turns sliders into real fonts. With 30-odd controls, nobody
can test every combination by hand, so Kiro wrote **property-based tests**
with fast-check: instead of "this input gives that output", you state a rule
("any style exports a valid font"), and the library throws hundreds of random
inputs at it. When one fails, it shrinks it to the smallest failing example.

Here are four things those tests found, including one time the test itself
was the bug.

## 1. A guess that would have shipped broken letters

When you thin a letter, strokes can get so thin they turn inside out. The
plan was to stop each point at 40% of the stroke's thickness. That was a
guess, and when I asked what "the 40% question" meant, it was obvious nobody
had measured it.

So Kiro measured. With every thickness slider at maximum thinning, it counted
letters that turned inside out:

| Font | No limit | 40% | 30% | 20% |
|---|---|---|---|---|
| Poppins | 22 | 14 | 7 | **0** |
| Abril Fatface | 22 | 2 | 0 | **0** |
| Zilla Slab | 23 | 15 | 5 | **0** |

The guess would have broken letters in every font. 20% is the default now,
and a test enforces zero.

## 2. "Thinned strokes keep their width": the property that caught a near-vanishing stroke

The next property was stricter: a thinned stroke must keep a minimum width,
not just "not flip". The first engine failed it: a stroke in Poppins' B, 69
units thick, kept **2 units**. Nothing flipped, so the earlier measurement
had missed it completely. The fix capped the final move of every point,
corners included.

## 3. The time the test was wrong

Later, a random run failed on a Creepster **F** with the "Top" slider at -65:
a point kept 45.1 units where 46.9 were required.

The coder agent did the textbook thing first: kept the shrunk counterexample
as a permanent named test, then dug in. The engine was within its limit. The
F's ear is a **rounded corner**: thinning from both sides makes it sharper
(radius 60 to 15), while the actual stroke underneath, 235 units, is fine.
The test measured the corner's size and called it the stroke's width.

Four attempts to fix the measurement failed: each either still failed the F on
another random seed, or quietly switched off real checks in other fonts. So
we made an honest choice: rounded convex corners get a weaker rule (keep 10%
of the corner size), and the design document says exactly how much weaker it
is per font: 0% of points in three fonts, 1.4% in Abril, 27% in Creepster,
50% in Bungee. Not hiding that number was the point.

## 4. Random fonts that became unreadable

The **Surprise me** button invents a whole font from a seed. Its test rolls
200 seeds and checks that every letter is visible and no two letters look the
same. Seed **601845** failed: at envelope strength 76%, two letters became
near-identical. The random range is now 30 to 70%.

## 5. The gap hiding in the generator

Much later, while making the test suite faster, Kiro noticed that the random
style generator for the most important property ("any style exports a valid
font") had never turned on **Pixel** or **Corner rounding**. A comment said
each new effect would be added as it landed. Two weren't. The property's name
promised more than it tested. Now it covers every effect.

## What I'd tell someone starting with property tests

- Name each property after the requirement it checks, so a failure explains itself.
- **Keep every shrunk counterexample as a normal test.** It's free regression coverage.
- When a property fails, check whether the property is right before you "fix" the code.
- Read your generators. A property is only as strong as the inputs it can produce.
- Replace guesses with measurements. A five-minute script beat my 40% guess.

---

*Notes for Ramsi: links, Kiroween Hackathon 2026 mention, maybe your own
reaction to the "40%" moment.*
