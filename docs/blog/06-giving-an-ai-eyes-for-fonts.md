# DRAFT: Giving an AI eyes for font files (FontForge MCP)

*Written as part of the Kiroween Hackathon 2026. Draft by Kiro from the
project's DevLog, for Ramsi to rewrite in her own voice.*

---

An AI coding assistant can read code all day, but a font file is a binary
blob. It can't "see" whether a letter is drawn correctly. For WordArt
Revival, an app that exports real fonts, that was a problem from day one.

The fix was an **MCP server**: a community-built FontForge MCP
(LHxis/fontforge-mcp, MIT licensed, built and tested on Windows) that
exposes FontForge, the open-source font editor, as tools Kiro can call:
open a font, validate it, inspect it, run FontForge Python, and render PNG
previews. I installed FontForge, registered the server in Kiro, and asked
Kiro to call `ff_status`. It answered with the FontForge version, and from
then on Kiro could look at fonts.

## The bug found before any app code existed

Before building anything, Kiro ran a risk check: copy a few letters from a
real font into a new font with the JavaScript library the app uses
(`opentype.js`), export it, and open it in FontForge.

**FontForge flagged every letter as self-intersecting**, even a plain O. The
same letters in the original font validated clean.

The cause: the TrueType parser creates zero-length line segments (move to a
point, then "draw" a line to the same point), and the exporter copies them.
Arial's O had 8 of them. Here's the important part: **re-reading the file
with the same library would never have caught it**, because a library reads
its own output consistently. It took an independent tool.

That check became a requirement before the loader was written: drop
zero-length segments on load. The same session also proved, with FontForge
plus Adobe's Source Sans 3 as a reference, that the library writes contours in
whatever direction it gets, so the exporter must reverse them.

## Things FontForge found that nothing else would have

- **A font with "no capital letters"**: Zilla Slab names its glyphs `uni0041`
  instead of `A`, so lookups by name found nothing. The loader looks up by
  Unicode.
- **126 test fonts in two calls**: validating a prototype of the thickness
  sliders, then testing whether merging overlaps would fix the problems
  (it fixed thickening, and proved thinning needed a different solution).
- **Letters that could be cut off in Windows**: one approved font had a
  Windows ascent of 699 while its letters reached 944.
- **Every effect, validated**: 31 exported fonts (each effect on three starter
  fonts, plus random "Surprise me" fonts), with zero open or wrong-direction
  contours.

## Making it render

Validation tells you *whether* something is wrong. You still want to see it.
The MCP's Python environment includes Pillow with FreeType, so Kiro rendered
proof sheets from the **real exported files**, not from the app's on-screen
preview. Those images settled questions fast: whether the four golden fonts
still matched, whether Outline letters were really hollow, and whether Melt
drips looked like drips (at first they looked like spikes).

## What I learned about MCP

The most valuable tool was the independent one. Kiro's own code and tests
agreed with each other perfectly, right up until FontForge disagreed. If your
project produces files, find an MCP that can open them with someone else's
code.

---

*Notes for Ramsi: add the setup moment from your side (you installed FontForge and
the MCP yourself). Links, Kiroween Hackathon 2026 mention. Image idea: the
FontForge-rendered "WORDART REVIVAL" in Creepster from Day 2.*
