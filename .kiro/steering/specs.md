---
inclusion: auto
name: spec-writing
description: Conventions for writing Kiro specs (requirements, design, tasks). Use when creating or editing anything under .kiro/specs.
---

# Spec conventions

- One spec per feature, under `.kiro/specs/<feature>/`.
- Requirements use EARS-style sentences ("When X, the system shall Y") and each one
  must be testable.
- For every requirement that describes a rule over many inputs, add a
  property-based test idea to the design (name the property and its generator).
- Reference the invariants in `.kiro/steering/font-engine.md` instead of repeating them.
- Tasks are small and ordered. Each task lists its tests. Group tasks so each
  group leaves the app working.
- Out-of-scope items are listed explicitly, so scope stays at capital letters
  until the MVP is done.
