# Help dialogs, README and DevLog list the 76-character set

Task 10 adds a `CharacterList` paragraph to the How to use and Install your font dialogs. It is built from `CAPITALS`, `LOWERCASE`, `DIGITS` and `SYMBOLS` in `src/engine/charset.ts`. The README's Download font bullet now states the 76 characters and says `%` is not included. A new test covers both dialogs, and the DevLog has a task 10 entry. No engine, golden or capitals code is touched, so capitals A-Z and the 10 golden references are unchanged.

Watch for: DevLog entry is flat against the devlog rule's enthusiasm requirement (confirmed, minor); the README screenshot alt text still says "the A-Z of the downloadable font" (confirmed, minor).

**Verdict**: APPROVED

## High-level view

The dialog text is derived from the engine constants rather than typed by hand. It therefore matches the real set: 26 capitals, 26 lowercase letters, 10 digits and 14 symbols (`. , ; : ! ? ' " - ( ) & @ #`), 76 in total. The README hand-writes the same list, and it matches `charset.ts` today. The change is confined to `HelpDialogs.tsx`, its test, `README.md` and `DEVLOG.md`.

<details>
<summary>Issues (3)</summary>

1. **DevLog tone** (confirmed, non-blocking) — the entry reads flat ("Nothing broke"). The devlog rule asks for energetic, concrete praise of the Kiro features used. Add one concrete example, such as the spec task naming the files, or the test that ties the dialogs to `CHARSET`.
2. **README screenshot alt text** (confirmed, non-blocking) — it still says "the A-Z of the downloadable font in the Alphabet panel". Update it when the screenshot is next refreshed.
3. **README list hand-typed** (possible, non-blocking) — the symbol list in the README can drift from `CHARSET`. Nothing checks it. The dialogs are covered by a test, the README is not.

</details>

<details>
<summary>Details</summary>

## Character list derived from CHARSET

`CharacterList` shows counts through `.length` and the characters through the constants. The test imports the same constants and asserts both dialogs contain each group, plus "26 capitals", "26 lowercase letters" and "10 digits". The symbols are spaced out in the UI, and the test applies the same join, so punctuation stays legible. The "14 symbols" count is not asserted, but the symbol characters are. The text also never mentions that characters outside the set are left out (R7.4 concerns the canvas, so this is not required for R7.3). The README does mention it.

## DevLog entry

The entry has date, what was done, Kiro features, a surprise and next steps, and it names no other AI tool. A blank line is missing between the intro line and the new heading. The previous entry has the same gap, so it matches existing style.

</details>

<details>
<summary>File map</summary>

- `src/ui/chrome/HelpDialogs.tsx`: new `CharacterList`, used in two dialogs.
- `src/ui/chrome/HelpDialogs.test.tsx`: new test for both dialogs.
- `README.md`: Download font bullet lists the 76 characters.
- `DEVLOG.md`: task 10 entry.

Full diff: `git diff` in the repo root.

</details>
