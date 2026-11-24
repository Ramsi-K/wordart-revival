# Task 6: Export names (`resolveFamilyName`, `NameError`)

Adds `src/engine/naming.ts` and `naming.test.ts` (both untracked). `resolveFamilyName` trims the typed name, generates a fallback when it is empty, and rejects reserved names, the starter's own name, control characters and names over 31 characters. It also derives a PostScript name. Nothing tracked changed, so no existing test was weakened or deleted, and `requirements.md`, `design.md` and `tasks.md` are untouched.

Watch for: (1) the PostScript name is not checked for reserved names, so "Ab ril" passes and yields `Abril-Regular` (likely, non-blocking); (2) two deliberate deviations from `design.md` are recorded only in the scratch notes (confirmed, non-blocking).

**Verdict**: APPROVED

## High-level view

The behavior matches R3.3, R3.4 and R3.6. Fallbacks are `<displayName> Remix` or `WordArt Revival Custom`. Reserved-name matching is a case-insensitive substring check that reports the matched name in `NameError.reservedName` and in the message.

The task's listed tests exist and test the requirement. They cover fallbacks with and without reserved names (Poppins and Abril), the rejection message naming the reserved word, PostScript rules, and P5 as two properties (targeted strings with random case and padding, plus arbitrary `fc.string()`).

The coder chose a discriminated `{ok, names | error}` result rather than throwing, and cut the PostScript base to 55 characters so `-Regular` survives. Both are sensible and recorded in `task6-notes.md`, but `design.md` still says otherwise.

<details>
<summary>Issues (3)</summary>

1. **PostScript name not checked for reserved names** (likely) — `makePostScriptName` strips spaces, so "Ab ril" gives `Abril-Regular`, which contains the reserved name `Abril` even though the family name passed. Either also check the PostScript name against `reservedNames`, or accept it and note it. Non-blocking.
2. **Design drift not written into the spec** (confirmed) — `design.md` says `Result<Names, NameError>` and "append -Regular, cut to 63". The code uses a discriminated result and cuts the base to 55 so the suffix survives. Update `design.md` (or the task notes in the spec) so the deviation is not only in scratch.
3. **P5 property does not cover the starter-name rule** (confirmed) — the properties assert only the reserved-name and PostScript invariants. The "never equals starter family name" rule has one example test only. Optionally add it to the property.

</details>

<details>
<summary>Details</summary>

### PostScript name can reintroduce a reserved name

The reserved check runs on the family name only. The PostScript name is built by deleting spaces and other characters, so a family name that splits a reserved word with spaces or brackets, such as "Ab ril" or "Cree(pster", passes the check and the PostScript name then contains the reserved word. R3.4 says "a name (typed or generated)". The family name is the user-visible name, so this is a narrow gap. The `never accepts` property asserts the invariant only on `familyName`, which is why it is not caught.

### Deviations from design.md

The result type and the 55-character base cut are both better than the literal design text, since cutting the whole string to 63 would drop `-Regular`. The coder did not edit the spec, which is correct, but the reasoning lives only in `scratch/` (gitignored). The design should be amended by the owner.

### Test coverage

Covered: both fallbacks, trimming, case-insensitive rejection with the named word ("Abril" for "my ABRIL fancy", "Source" for "Source Serif"), starter-name rejection, 31 vs 32 length, control characters, PostScript stripping, the empty fallback, the 63 limit with suffix, and P5.

Not tested: reserved-name matching on the generated fallback (it cannot match by construction), multi-match ordering ("Abril Fatface" reports "Abril", noted in the coder's notes), and non-BMP characters against the 31 limit, which is counted in UTF-16 units.

</details>

<details>
<summary>File map</summary>

- `src/engine/naming.ts`: new, name resolution, `NameError`, PostScript name.
- `src/engine/naming.test.ts`: new, example and property tests.

Full diff: `git status` (both files untracked).

</details>
