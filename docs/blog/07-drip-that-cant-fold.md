# DRAFT: The math of a drip that can't fold (making Melt juicier)

*Written as part of the Kiroween Hackathon 2026. Draft by Kiro from the
project's DevLog, for Ramsi to rewrite in her own voice.*

---

WordArt Revival has a **Melt** effect: the bottoms of the letters ooze down
like wax. It's the Halloween effect, the one I wanted for the demo. The first
version technically worked. Every letter had 1 to 3 drips, every test
passed, FontForge was happy.

Then I saw it rendered big, and it looked like thin little spikes under every
stem. Like extra serifs. Not melting. I asked for it to be JUICIER.

## Why it made spikes

Melt moves points of the letter's outline downward. How far each point moves
depends on how far it is from the middle of the drip, through a "profile"
function. The first profile was a bell curve (`cos²`): full length exactly in
the middle, falling off smoothly to zero at the edges.

That's the problem. Only the exact middle of a stem's bottom goes the full
distance, so every stem gets pulled into a point. A bell curve makes a V.

## Round 1: a flat top

Real drips have a rounded end, a U, not a V. So the profile became **flat
across the middle 45%**, then a smooth shoulder down to zero. The whole
middle of the drip moves down together, and the shoulders round it off.

Better. No spikes. But on wide stems, it looked like the stems had just got
longer.

## Round 2: a teardrop, and white slivers

A drip swells at the tip. So points that had dripped further also moved
**sideways, away from the drip's centre**, a bit like a drop of water bulging
before it falls.

On most fonts it looked great. On Abril Fatface, there were **thin white
slivers inside the serifs**. Something was folding.

Here's why. Across the drip, each point at position `u` moves sideways by
`u × bulge × weight`. For the outline to stay in order, the new position has
to keep increasing as `u` increases. If neighbouring points can overtake
each other, the outline crosses itself, and the crossing shows up as a white
sliver. With a strong bulge (0.6) and a weight that rose very steeply (cubed),
points near the edge of the swell overtook their neighbours on Abril's
narrow, thin serifs.

## Round 3: a drip that provably can't fold

The fix was to choose the numbers so the overtaking **can't** happen, instead
of tuning until it looked fine:

- the sideways move is `u × 0.5 × profile(u)`, with a linear weight;
- because the profile never rises faster than the drip spreads, the mapping
  `u → u × (1 + 0.5 × profile(u))` keeps increasing, so neighbours can never
  swap places and the outline can never fold;
- drips are now about **half a stem wide**, so they hang from the letter
  instead of stretching the whole stem;
- and they're longer: 70-100% of the slider, instead of 40-100%.

Now Bungee has round-ended drips under every stem, Poppins' E and L sag like
warm wax, and Abril keeps its hairline serifs. There's also a new **Drip
width** slider.

## The boring but important part

- FontForge validated the new Melt on four fonts: no open or wrong-direction contours.
- 72 tests passed, including the 200-seed Surprise suite, and every existing
  Surprise seed still gives exactly the same font (the new slider adds no
  random draw).
- My four approved golden fonts didn't change, because none of them uses Melt.
- The before-and-after image is in the repo: `docs/images/melt-before-after.png`.

## What I took from it

"Tune it until it looks right" gave me white slivers. "Work out *why* it
folds, then choose numbers where it can't" gave me a drip that is right on
every font, including ones I haven't tried yet.

---

*Notes for Ramsi: lead with the before/after image. Add your "JUICIERR" moment
in your words. Links, Kiroween Hackathon 2026 mention.*
