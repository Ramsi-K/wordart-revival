---
inclusion: fileMatch
fileMatchPattern: "**/*.test.ts"
---

# Testing conventions

- Vitest for all tests. Run `npm test`.
- Use `fast-check` for any rule that should hold for all inputs, not just examples.
  Name the property after the requirement it checks, for example
  `"thickness 0 leaves every glyph unchanged"`.
- Generate realistic inputs: valid contours, slider values inside their documented
  ranges, and group selections drawn from groups that actually exist.
- When a property fails, keep the shrunk counterexample as a plain example test too.
- Compare geometry with a small tolerance (for example 0.5 font units), not exact equality,
  except where the requirement says "unchanged".
- Test exports by parsing the output with `opentype.js` again, not by inspecting bytes.
- Do not mock the geometry engine. Mock only file and network access.
