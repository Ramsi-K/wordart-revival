# A real font, made in your browser

*Type: Devlog · Thumbnail: `screenshot-1.png`*

---

The part of WordArt Revival I care about most is the **Download font** button. It doesn't give
you a picture of letters. It gives you an installable font file.

[IMAGE: screenshot-1.png]

**How it works**

Everything happens in your browser. There's no server, and nothing is uploaded.

1. The app loads one of six open-licensed starter fonts: Poppins, Bungee, Abril Fatface,
   Creepster, Source Sans 3 and Zilla Slab.
2. Every letter is turned into outlines the app can edit.
3. Your effects change those outlines: thicker strokes, a slant, a wave, drips, twists, pixels.
   There are 17 font effects in the Font row.
4. **Download font** writes a new OpenType file (`.otf`) with your outlines and your font's name.

**The rules I kept**

- **It always starts from the original.** Your style is a list of settings, applied fresh each
  time, so nothing piles up or degrades as you play.
- **Credit stays in the file.** All six starter fonts use the SIL Open Font License. Your font
  keeps the original copyright and licence, and it gets a new name, because the licence says a
  changed font can't use the original's reserved name. Try naming yours "Abril Remix" and the
  app will explain why it can't be called that.
- **What you see is what you get.** The canvas text uses the real font built from your settings,
  the same file you download.

[IMAGE: gif-melt.gif]

**Installing it**

- Windows: right-click the `.otf` and choose **Install**.
- macOS: double-click it and click **Install Font**.

Then it's in every app's font list. The first time I typed in Word with a font I'd melted five
minutes earlier was the best moment of this whole hackathon.

*Made for the Kiroween Hackathon 2026.*
