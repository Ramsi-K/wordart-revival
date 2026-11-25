# From 26 capitals to 76 characters

*Type: Update · Thumbnail: `screenshot-5.png`*

---

For most of the hackathon, the fonts you downloaded had only A to Z. A font with only capitals
is half a font, so the last big feature was lowercase, digits and punctuation:

A–Z, a–z, 0–9 and `. , ; : ! ? ' " - ( ) & @ #`

[IMAGE: screenshot-5.png]

**Checking before building**

Every effect was built and tested on capitals, so before writing any code we ran a pilot: all
76 characters, 160 styles each, on two fonts. Most effects carried over untouched. Four things
didn't:

- **Top and Bottom thickness** measured everything against the height of a capital, so
  lowercase letters got a thin top and an almost fully thickened body. I picked between four
  rules from pictures. Now lowercase letters measure against their own height, and capitals are
  exactly as before.
- **Shapes** squeezed descenders like g, p and y into hairlines and made `, ' "` vanish. Now
  each lowercase letter and mark bends within its own height.
- **Pixel** broke lowercase into pieces at high settings, and made tiny marks disappear. Each font
  now has a lower maximum that I chose from a sheet. If a hyphen or the dot on an i would
  disappear, that character alone uses a finer grid.
- **Speed:** three times the characters meant up to ten times the work for heavy styles. The
  live preview now builds only what's on screen, and the download builds in chunks, with a
  "Building your font…" message if it takes a while.

**Things you might notice**

- **Bungee's lowercase looks like capitals.** That's how the font is designed: all 26 lowercase
  letters are copies of the capitals. The app doesn't invent shapes the font doesn't have.
- **The Alphabet panel has tabs:** ABC, abc and 123 & symbols.
- **Typing keeps your case** now. The default text is still MAKE SOME MISCHIEF.

*Made for the Kiroween Hackathon 2026.*
