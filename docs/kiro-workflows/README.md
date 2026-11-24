# Kiro workflow records

These are the working notes from the Kiro workflows that built WordArt Revival. Most spec tasks
ran as a workflow loop with three steps. A coder agent implemented the task, a separate reviewer
agent checked it against the spec, and a commit step ticked the task and committed it.

Each task folder holds:

- `coder-notes.md`: what the coder built, which spec questions it had to settle, the tests it
  ran, and what failed along the way.
- `review.md`: the reviewer's written review.
- `review.json`: the reviewer's verdict and findings. The workflow reads this file to decide
  whether to commit or to send the task back to the coder.

| Spec | Tasks with records | Final verdicts |
|---|---|---|
| [glyph-model](glyph-model/) (spec 1) | 4 to 8 | 5 approved, with 12 non-blocking findings |
| [style-engine](style-engine/) (spec 3) | 1 to 8 | 7 approved; task 8 had changes requested and was finished by hand |
| [effects-pack](effects-pack/) (spec 4) | 1 to 10 | 10 approved, with 24 non-blocking findings |
| [studio-ui](studio-ui/) (spec 5) | 1 to 13 | 13 approved |

Gaps and limits:

- Spec 1 tasks 1 to 3 ran in the Kiro IDE task view, and task 9 was done by hand, so they have
  no workflow notes. Spec 2 (edge-groups) was replaced by spec 3 before it was built.
- `review.json` holds the last review round only. When a reviewer sent a task back (for example
  studio-ui tasks 3 and 4), the first verdict was overwritten by the second. The DevLog records
  what those first rounds caught.
- Local machine paths were replaced with paths relative to the repo. Folder names in the notes
  were updated to this folder.

The specs these tasks implement are in [`.kiro/specs/`](../../.kiro/specs/). The story of each day
is in [`DEVLOG.md`](../../DEVLOG.md).
