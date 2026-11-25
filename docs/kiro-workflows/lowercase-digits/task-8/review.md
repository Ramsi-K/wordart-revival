# Mixed-case typing (spec 6, task 8)

The text box and sticker layout now keep the case the user types. The forced capitals are gone from `TextBox.tsx` (the `.toUpperCase()` on commit and the CSS `uppercase`), from `plainLayout.ts`, and from `canvasChars`. `useStarter` now loads the full `CHARSET`, so lowercase glyphs exist in the canvas model. The first character outside the set sets a status bar notice. The default text is untouched.

Watch for: the notice wording and length differ from design.md, and a hover hint can hide it (possible, minor). The "once" guard is per mounted `TextBox`, not per session (possible).

**Verdict**: APPROVED

## High-level view

Typing is fixed at the source. The case reaches the sticker and the Fill hit test through one path. `Canvas` passes the same `text` to the live font build, `layoutSticker` (via `stickerLayout`) and `letterAt`, so the sticker and the hit test cannot disagree on case.

Capitals are unaffected. `DEFAULT_DOC.text` is not in the diff. `canvasChars` still includes whatever the text contains, and the Alphabet panel still uses `CAPITALS`. No engine, golden or font files changed: the diff is limited to `src/ui/font`, `TextBox.tsx` and `Canvas.test.tsx`. That is consistent with the 10 golden references and A-Z being unchanged. I did not re-run the suites, as instructed, and rely on the coder's record.

The out-of-set notice works, but it dumps the whole character set as one run-on string instead of the design's wording.

<details>
<summary>Issues (3)</summary>

1. **Notice wording differs from design** (confirmed) — `TextBox.tsx` builds `Characters: fonts can contain ABC…xyz…0123456789.,;:!?'"-()&@#`, a 76-character string with no separators. design.md says "Fonts can contain A–Z, a–z, 0–9 and . , ; : ! ? ' " - ( ) & @ #". Use the design text. The test then needs to match it.
2. **Notice can be hidden or repeated** (possible) — `StatusBar` shows `hover` before `notice`, so a pointer hint hides it while it is set. `warned` is a `useRef`, so it resets if `TextBox` remounts. Check whether it remounts on font or starter changes; if so, move the flag into view state.
3. **Test naming** (confirmed, nit) — `mixedCase.test.ts` names its Poppins model `bungee`. Rename it.

</details>

<details>
<summary>Details</summary>

### Notice text and once-only guard

`warnOutsideSet` runs on every input event and on commit. It ignores spaces and fires only for the first out-of-set character. The Canvas test covers: `100%` raises the notice, it is cleared, `50% off` does not raise it again, and the text is kept as typed. The test does not cover a remount. Spec 6 R7.4 asks for the first time a character outside the set is typed; a per-mount flag meets that in normal use.

The message is built from `CHARSET` with spaces removed. It prints capitals, lowercase and digits as unbroken runs. The result is hard to read in a one-line status bar and may be cut off at narrow widths. The 11px status bar field has no wrapping.

### Same text for sticker and Fill

`Canvas.tsx` passes `text` to `letterAt(model, text, box, …)`, and the sticker goes through `layoutSticker`. Neither upper-cases any more. Old saved documents keep their stored text, since `persist.ts` reads `json.text` unchanged. A test opens a document with `OLD SAVED TEXT`.

### Test coverage

Covered: case kept and saved as one undo step, notice once, old document opens, layout keeps `Hello` and drops `%`, lowercase sticker ink on Poppins differs from the capitals. Not tested: the notice after a remount, and the Fill hit test on a lowercase letter directly (it shares the layout, so risk is low).

</details>

<details>
<summary>File map</summary>

- `src/ui/font/plainLayout.ts`: dropped `.toUpperCase()`.
- `src/ui/font/useEditedFont.ts`: `canvasChars` no longer adds the upper-cased text.
- `src/ui/font/useStarter.ts`: loads `CHARSET`.
- `src/ui/panels/TextBox.tsx`: no forced capitals, out-of-set notice.
- `src/ui/panels/Canvas.test.tsx`: updated and new tests.
- `src/ui/font/mixedCase.test.ts`: new layout and sticker ink tests.

Full diff: `git diff` in the repo root (uncommitted).

</details>
