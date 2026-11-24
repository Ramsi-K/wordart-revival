# DRAFT: "The words are doing nothing for me": prototype first, spec second

*Written as part of the Kiroween Hackathon 2026. Draft by Kiro from the
project's DevLog. This one is most Ramsi's story: rewrite it in your own
voice, especially the opinions.*

---

I went into this hackathon planning to do everything "properly" with Kiro's
spec-driven development: requirements, then design, then tasks, then code.
For the first feature, the font engine, that worked beautifully.

For the second, it nearly went wrong, and the fix was me admitting I couldn't
follow what was happening.

## A report I couldn't use

The second feature was the heart of the app: sliders that thicken or thin
matching parts of every letter at once. Before designing it, Kiro ran a risk
check. It built a throwaway prototype, exported 126 test fonts, and had
FontForge validate them all. The result came back as tables: "1641 of 3276
letter-settings had new problems", "midpoint rule", "miter limit".

I told it straight: these words were doing nothing for me. I didn't know what
the tool was actually doing. I wanted something on localhost I could see and
play with.

## An hour later: a playground

Kiro built a live playground: sliders on the left, all 26 letters on the
right, updating as I dragged, a typing box that used the real exported font,
and a download button. It was outside the spec process, on purpose, and the
DevLog says so.

Seeing it changed everything. I pushed back on three of Kiro's conclusions,
and I was right on all three:

1. **A hole closing up is a choice, not a bug.** Kiro had counted overlapping
   ink as "broken". But fonts fill overlaps as solid ink, so an R's leg
   growing into its stem just looks bold.
2. **WordArt was supposed to distort things into nonsense.** The proposed
   slider range was far too timid for "make a new font". It went from -40..+80
   to -150..+200.
3. **Thickness should taper, not jump.** The prototype moved whole edges, so
   "Bottom edges" made a hard step halfway up a letter. I wanted a
   thin-to-thick transition. Now every point moves by its own amount, fading
   smoothly up the letter.

Then I asked for more: wavy, angled, curved, stretch, gap. Then base shapes:
squeeze every letter into a heart, or make its holes into stars. My reaction
in the chat log is literally "omg so cooooooool" and "hehehahahaha this is so fun".

## Then back to specs, properly

The playground was a prototype, not the product. So the next spec was written
**after** the prototype, and that turned out to be a great way to use specs:
the prototype answered "what should it feel like", and the spec pinned down
"exactly how should it behave" so it could be built and reviewed properly.

The risk was losing what I liked in a cleaner rebuild. So I made four styles
I loved and saved them as **golden examples**: Future Racer Arcade, Cathedral,
The Hollow and Cosmic Candy. The rebuilt engine has to reproduce each one
within 2 font units, and no agent may change a reference without my
approval. When a later fix did change three of them, the workflow stopped and
showed me before-and-after images. I approved the new looks myself.

## What I'd do again

- **For anything visual, ask for something to look at, early.** A screen beats
  a table.
- **Prototype, then spec.** Let play answer the taste questions; let the spec
  make it reliable.
- **Protect what you love with examples, not adjectives.** "As in the
  prototype" is vague. A saved style with a reference image is a test.
- **Say when you're lost.** "The words are doing nothing for me" was the most
  useful thing I said all week.

---

*Notes for Ramsi: this is your post. Change anything that doesn't sound like you.
Add a playground screenshot and one golden example image. Links and the
Kiroween Hackathon 2026 mention at the end.*
