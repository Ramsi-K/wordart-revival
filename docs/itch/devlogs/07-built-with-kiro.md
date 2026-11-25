# How I built it with Kiro

*Type: Devlog · Thumbnail: `../images/gallery.png`*

---

WordArt Revival was built with **Kiro** for the Kiroween Hackathon 2026. The app itself has no
AI in it. Kiro was my partner in building it, and these are the parts that made the difference.

**Specs before code**

Each feature started as a spec: requirements, a design and a task list, which I read and
approved before anything was built. There were five: the font engine, the style engine, the
effects pack, the Studio, and lowercase and digits. When something was a design call, like how
thickness should work on lowercase letters, Kiro showed me pictures of the options and I picked.

**A coder and a separate reviewer for every task**

Kiro ran each task as a workflow: one agent wrote the code and tests, a second agent reviewed it
against the spec, and only then was it committed. The reviews are all public in the repo, 48 of
them. Some of their catches:

- A font named `Ab ril` slipped past the check for the reserved name "Abril" and would have
  shipped as `Abril-Regular`. The reviewer found it.
- Seventeen Effects menu items looked fine but opened nothing. The reviewer refused to approve
  them.
- A change would have made one script overwrite my approved reference fonts. The reviewer sent
  it back before it ran.

**Tests that check thousands of fonts**

Over 870 tests, many of them property tests that build hundreds of random styles on all six
fonts and check the rules every time: every letter present, no strokes turned inside out, ink
inside the font's lines, the same style always giving the same font. Ten reference fonts, which I
approved by eye, make sure nothing changes without me noticing.

**Tools I didn't expect to need**

- The **FontForge MCP** let Kiro open and validate the actual font files, like a type designer
  would.
- The **Playwright MCP** let it click through the real app and take screenshots. That is how it
  tracked down why typing in the text box silently did nothing.

**What went wrong**

My Windows machine kept running out of terminals because agents left shells open. Kiro wrote a
hook that warns and blocks before it happens, and the full story is on my blog. The IDE also
crashed from memory a few times, so we capped the test runs.

[link to blog: "Bringing WordArt back from the dead with Kiro"]

*Ramsi K*
