# screader

A screenshot reader. Drop, paste (⌘V) or pick a screenshot and get its text
back, ready to copy into a Markdown or Typst file.

Two ways to read, chosen with the switch under the drop box:

- **AI reading** (switch on): the screenshot goes to `qwen/qwen3.5-9b` on
  [OpenRouter](https://openrouter.ai), routed only to providers with zero data
  retention. Reads math and bold: math comes out as `$...$` (LaTeX in Markdown,
  Typst in Typst). Costs about $0.0001 a screenshot.
- **On this computer** (switch off): OCR runs in the browser with
  [Tesseract.js](https://github.com/naptha/tesseract.js). Free and private,
  but no math. Also used whenever AI reading fails, with a note saying why.

## OpenRouter key

Click **Key ▸**, paste a key and Save. It's kept in this browser's local
storage and sent only to OpenRouter. Make a separate key for screader at
[openrouter.ai/keys](https://openrouter.ai/keys) with a small spending limit
(say $1), so a leaked key can't cost much and can be revoked on its own.

## Use

```sh
npm start          # serves on http://localhost:8000
```

Then open http://localhost:8000. (Opening `index.html` directly also works.)
The first Tesseract read downloads the English model (a few MB), which the
browser caches.

Output modes:

- **Plain**: wrapped lines joined into paragraphs, curly quotes straightened.
  For AI results, bold markers and `$` signs are removed (math stays as LaTeX).
- **Markdown** / **Typst**: same, plus characters that would be read as
  markup (`$`, `*`, `_`, `#`, …) are escaped. For AI results, bold and math
  are kept and math is converted with the vendored
  [tex2typst](https://github.com/qwinsi/tex2typst) for Typst.

## Test

```sh
npm test
```
