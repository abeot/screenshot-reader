# Screenshot Reader — design

## Intent
Drop (or paste) a screenshot that contains a block of text and get that text back,
ready to copy into a Markdown or Typst file. Must be free: no paid APIs or keys.

## Goals
- Drag-and-drop, paste (Cmd/Ctrl+V) or file-picker input.
- Extracted text shown in an editable box with a Copy button.
- Output cleaned for Markdown/Typst: wrapped lines joined into paragraphs,
  curly quotes made straight, end-of-line hyphenation undone.
- Optional escaping of characters that Markdown or Typst would treat as markup
  (e.g. `$` starts math in Typst).
- Looks consistent with the user's existing site style (Pico CSS, blue primary,
  800px content width, bordered "card" elements).

## Non-goals
- Layout reconstruction (tables, columns, headings).
- Handwriting or non-English text.

## Approaches
- **Tesseract.js in the browser (chosen).** Static page, OCR runs locally in
  the browser, no server or key. Accurate on clean screenshot text (verified on
  the sample: exact match).
- Local server using macOS Vision / native Tesseract: more accurate on hard
  images, but needs a running backend and ties it to one machine.
- Hosted OCR APIs: rejected, need keys and can cost money.

## Design
- `index.html` + `style.css` + `app.js` (UI) + `clean.js` (pure text cleanup,
  unit-tested with `node --test`).
- Pico CSS and Tesseract.js loaded from jsDelivr; the English model is fetched
  once and cached by the browser.
- Output format selector (Plain / Markdown / Typst) is remembered in localStorage.

## Builder's calls
- Line-end hyphen followed by a lowercase letter is treated as hyphenation and
  removed ("hand-\nshaking" → "handshaking").
