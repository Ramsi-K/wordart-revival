# Melt, the effect that fought back

*Type: Devlog · Thumbnail: `../images/melt-before-after.png`*

---

For a Halloween hackathon, Melt had to be the star. It took two rounds to get there.

**Round 1: "make melt JUICIERR"**

The first Melt made thin V-shaped spikes under each stem. They looked like extra serifs, not
dripping wax. The cause was the shape of the drip: a bell curve, so only the exact centre of
each stem moved the full length and everything got pulled into a point.

[IMAGE: ../images/melt-before-after.png]

It took three tries, checked side by side on four fonts each time:

1. A flat-topped drip. No more spikes, but the stems just looked longer.
2. A teardrop swell at the tip. That made white slivers inside Abril Fatface's serifs, because
   the outline folded over itself. We worked out on paper why, and which settings can never
   fold.
3. Narrower drips with a safe teardrop and longer reach. Now Bungee has round drips under every
   stem, and Poppins' E and L sag like warm wax. I also got a new **Drip width** slider out of it.

**Round 2: lowercase**

When the font got lowercase letters, MARSH MELT's lowercase **m** looked awful: its middle stem
sank below the line as a solid block.

[IMAGE: ../../.kiro/specs/lowercase-digits/golden-sheets/marsh-melt-m-fix.png]

The cause wasn't what we first guessed. Melt finds each letter's "feet", the bottoms of its
stems, and hangs one drip from each. Abril Fatface's lowercase serifs sit so close together that
the whole m counted as one wide foot, centred on the middle stem. The fix gives every separate
stem its own foot. Capitals came out exactly as before, which the reference-font tests prove.

The full story, with the maths, is on my blog: [link to "The math of a drip that can't fold"].

*Made for the Kiroween Hackathon 2026.*
