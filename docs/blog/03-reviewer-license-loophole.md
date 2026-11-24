# DRAFT: My AI reviewer caught a font license loophole I didn't know existed

*Written as part of the Kiroween Hackathon 2026. Draft by Kiro from the
project's DevLog, for Ramsi to rewrite in her own voice.*

---

My hackathon project, WordArt Revival, lets you start from an open-source
font, change it with sliders, and download your own version. All six starter
fonts use the **SIL Open Font License**, which allows exactly that, with one
important rule: some fonts declare a **Reserved Font Name**, and a modified
version must not use it. Abril Fatface reserves "Abril". Creepster reserves
"Creepster". Source Sans 3 reserves "Source".

So the app checks the name you type. Type "Abril Remix" and it refuses,
politely, and tells you which word is reserved. A property test with
fast-check proved it: for any random string containing a reserved name, in
any mix of upper and lower case, the check rejects it.

It still had a hole.

## How it was found

Kiro built this part overnight with a **workflow**: for each task, a coder
agent writes the code and tests, then a separate **reviewer agent** checks the
result against the spec. The reviewer only sees the code and the spec, not
the coder's reasoning, so it reads the change like a stranger would.

The reviewer approved the task, but left a note: typing **`Ab ril`** passes
the name check, and the font then ships as **`Abril-Regular`**.

Why? A font has several names. The family name ("Ab ril") is what you see in
a font menu. The **PostScript name** is an internal identifier that can't
contain spaces, so the exporter strips them. The check only looked at the
family name. Split a reserved name with a space, a bracket, a percent sign or
an accented letter, and it slid through, then reassembled itself inside the
file.

## How it was fixed

1. The check now also tests the name *after* it's been turned into a
   PostScript name.
2. A new property test builds names by splitting every reserved name with
   spaces, brackets, `%`, `é` and non-breaking spaces, in random case.
3. **The new test was run against the old code first.** It failed, which
   proves it actually tests the bug. Then it passed with the fix.

That third step matters. A test that passes on both the broken and the fixed
code proves nothing.

## Why the original property test missed it

The first property test used random strings plus strings *built around* each
reserved name. Random strings almost never contain "Ab ril" by chance, and
the targeted strings kept the name in one piece. It was a property test that
looked thorough and wasn't. The lesson I took: **a property test is only as
good as the inputs it can generate.** If you know the dangerous shape of an
input, generate that shape on purpose.

## What this taught me about AI reviewers

I'd assumed an AI reviewing AI code would mostly agree with itself. It didn't.
Over the project, independent reviewer agents:

- caught this license loophole,
- flagged that design decisions in the code weren't written into the spec,
- caught a "flipped contours are dropped" test that never tested a flipped contour,
- caught a 200-font test that never checked whether letters were clipped,
- and blocked a menu task because 17 menu items did nothing at all.

What makes it work is that the reviewer is **independent and has a hard
gate**: in a Kiro workflow, a task doesn't get committed until the reviewer
writes "APPROVED" to a file. A tired human can wave a change through at 3 am.
This setup couldn't.

---

*Notes for Ramsi:*
- *Add whether you knew about Reserved Font Names before this (most people don't).*
- *The project: (repo link), itch.io link. Mention Kiroween Hackathon 2026.*
