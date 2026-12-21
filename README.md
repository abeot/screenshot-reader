# screader

A screenshot reader. Drop, paste (⌘V) or pick a screenshot and get its text
back, ready to copy into a Markdown or Typst file. OCR runs in the browser with
[Tesseract.js](https://github.com/naptha/tesseract.js): free, no API key, and
images never leave your computer.

## Use

```sh
npm start          # serves on http://localhost:8000
```

Then open http://localhost:8000. (Opening `index.html` directly also works.)
The first read downloads the English model (a few MB), which the browser caches.

Output modes:

- **Plain**: wrapped lines joined into paragraphs, curly quotes straightened.
- **Markdown** / **Typst**: same, plus characters that would be read as
  markup (`$`, `*`, `_`, `#`, …) are escaped.

## Test

```sh
npm test
```
