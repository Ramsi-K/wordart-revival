# 13 shapes, 12 presets: the WordArt half

*Type: Devlog · Thumbnail: `screenshot-4.png`*

---

A font alone isn't WordArt. WordArt was always the whole line of text bending into a rainbow
arch, with a gradient and a chunky 3D side. So the app has a second half: the WordArt row.

[IMAGE: screenshot-4.png]

**What's in it**

- **13 shapes,** named after the classic ones: straight, arch up, arch down, circle, wave,
  double wave, slant, chevron, cascade, inflate, deflate, fade and can. The shape bends the whole
  text box, so a sentence that wraps onto two lines bends as one block.
- **Fill:** one colour, or a two-colour gradient running down, across or diagonally. Pick colours
  from the 28-colour palette, or grab the paint can and pour a colour onto the letters or the
  background.
- **Outline, 3D depth and shadow,** each with its own colour and size.
- **Surprise WordArt** for a random look, and **Reset WordArt** to go back to plain letters.

**The gallery**

The **WordArt Gallery** has 12 ready-made looks, each a font style plus a WordArt look: Future
Racer Arcade, Cathedral, The Hollow, Cosmic Candy, MARSH MELT, MIDNIGHT MARQUEE, PHANTOM WIRE,
INKSTORM, LICORICE TWIST, ARCADE AFTERLIFE, MIRROR REALM and LOVE POTION. Ten of them are also
the reference fonts the tests check against, so they can't quietly break.

[IMAGE: gif-gallery.gif]

**Things that went wrong on the way**

- Circle first drew one tiny ring per line of text. Now the whole text sits on one ring, with a
  gap at the bottom so nothing is upside down.
- Wave tilted every letter to the slope, and short words crashed into themselves. Now letters
  ride the wave upright, like the 1990s version.
- For a while, the downloaded sticker had an orange outline that the canvas never showed. It
  came from an old border setting. It's gone: the PNG is exactly what's on the canvas.

**Download sticker** saves a PNG with a see-through background, or your background colour if
you poured one.

*Made for the Kiroween Hackathon 2026.*
