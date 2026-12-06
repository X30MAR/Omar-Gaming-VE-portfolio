# Omar — Gaming Video Editor Portfolio

Static website (HTML + CSS + JS). Works on GitHub Pages and when opened directly from disk.

```
Portfolio/
├── index.html                 page markup + the project/contact data (small JSON block)
├── css/style.css              all styles (unchanged from the original)
├── js/script.js               all behavior (unchanged from the original)
└── assets/images/
    ├── hero-portrait.webp     hero photo
    ├── grain-noise.svg        film-grain overlay texture
    ├── thumbnails/            one original, unmodified file per project
    └── previews/              tiny (≈0.5–1 KB) blur-up previews, one per image
tools/make-previews.py         creates the previews (optional helper)
```

## Deploy on GitHub Pages
1. Put the CONTENTS of this folder at the root of your repository (index.html must be at the top level).
2. Settings → Pages → Deploy from a branch → main → / (root).
3. Keep file names exactly as they are (GitHub Pages is case-sensitive).

## Add / edit / remove a project (no dashboard needed)
1. Copy the original thumbnail into `assets/images/thumbnails/` (any name, e.g. `my-video.png`).
   Then run `python3 tools/make-previews.py` (needs `pip install pillow`) to create its blur-up preview in `assets/images/previews/`.
   Without a preview file the image still shows normally, just without the blur-up effect.
2. In `index.html`, find `<script id="data" type="application/json">` and add an entry to `"projects"`:
   `{ "id": "p12", "hidden": false, "title": "My Video", "url": "https://youtu.be/...", "type": "Shooter", "short": false, "thumb": "assets/images/thumbnails/my-video.png" }`
   - `"short": true` = vertical 9:16 short; `"hidden": true` hides it. Order in the list = order on the page.
3. Contact links are in the same block, under `"contacts"`.

## Notes
- The Admin dashboard code is kept exactly as it was. It publishes through Claude's hosting, so on GitHub Pages the footer "Admin" link only shows a "private area" message. Use the steps above (or the planned Supabase setup) to manage content there.
- Fonts (Fraunces, DM Sans) still load from Google Fonts, as in the original.
- The untouched single-file original is kept separately as `portfolio-ORIGINAL-single-file.html`.

## Blur-up image loading
Every project thumbnail and the hero portrait first show a tiny blurred copy of the same image (`assets/images/previews/<same name>.webp`),
then the full-quality original fades in (~550 ms) and the blurred copy is removed. Originals are never modified or recompressed.
A project's preview path is derived from its thumbnail path (`thumbnails/x.png` -> `previews/x.webp`), so the data block needs no extra field.
