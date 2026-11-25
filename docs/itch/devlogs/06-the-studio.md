# Designing the Windows 98 Studio

*Type: Devlog · Thumbnail: `../images/studio.png`*

---

The look started as my own mockup: an old MS Paint window, a big canvas, an alphabet panel, a
colour palette and a big **Download font** button at the bottom. Every button had to do
something real.

[IMAGE: ../images/studio.png]

**My design pass**

Once it was built, I used it for an evening and sent a list of notes. These are the ones that
changed it most:

- **"Everything is so tiny."** Twice. Every piece of text and every icon got bigger, and there's
  now a written rule in the project that new UI starts big. The Alphabet panel is the one
  exception, because its compact size was perfect.
- **Nothing floating.** The WordArt Gallery and the Alphabet panel are docked next to the
  canvas, so you always see the presets and your whole alphabet.
- **Font stuff and WordArt stuff were mixed up.** Now there are three rows: File (with the zoom
  controls), Font, and WordArt, each with its own Surprise button. Everything in the Font row
  goes into your font file. Nothing in the WordArt row does.
- **White on purple.** The default colours match the Kiro icon.
- **The app icon** is the A from my favourite style, Cathedral, made in the app itself.

[IMAGE: screenshot-2.png]

**Small things that are real**

- The title bar buttons work: music (a little chiptune loop, generated in code), fullscreen,
  and Quit, which ends on "It is now safe to close this tab".
- Undo and redo for every change, and a drag on a slider is one undo step.
- Save and open your styles, and share links that carry your whole look.

*Made for the Kiroween Hackathon 2026.*
