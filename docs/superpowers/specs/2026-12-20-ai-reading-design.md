# AI reading (OpenRouter) with Tesseract fallback — design

## Intent
Tesseract reads plain text well but can't read math (`1 ≤ n ≤ 10^18`) or bold.
Send the screenshot to a cheap vision model on OpenRouter instead, so math comes
out as real `$...$` math (LaTeX for Markdown, Typst for Typst) and bold survives.
Keep Tesseract for when AI reading is off or fails.

Tested on the sample screenshot (2026-12-20): `qwen/qwen3.5-9b`, ZDR providers
only, thinking off: every word and formula correct, 2 s, about $0.0001. With
thinking on it spent all 4,000 tokens thinking and answered nothing. Asked for
Typst math, it wrote LaTeX anyway; `tex2typst` converted that perfectly.

## Goals
- A visible switch showing whether AI reading is on, remembered between visits.
- The OpenRouter key is pasted once and remembered by the browser.
- If AI reading is off, has no key, or fails, Tesseract reads the image and a
  note says why.
- Plain / Markdown / Typst output all work for AI results.

## Non-goals
- Choosing between models in the UI (the model id is a constant).
- Italic prose, tables, layout.

## Anti-goals
- The key ending up anywhere but the user's browser and OpenRouter.
- Screenshots going to a provider that keeps data (ZDR is always required).

## Approaches
- **Everything in the page (chosen).** The browser calls OpenRouter directly
  with a key stored in `localStorage`. The site stays static (GitHub Pages and
  `npm start` both keep working).
- Relay server (e.g. Cloudflare Worker) holding the key: the key never touches
  the browser, but anyone who finds the relay can spend the credit unless a
  login is added, and it's another service to run. Rejected.
- Local server reading `~/.config/openrouter/key`: also keeps the key out of
  the browser, but AI reading would only work on the one Mac and the Pages site
  would lose it. Rejected.

## Design
- **Switch** under the drop box (`localStorage.aiOn`). On: "AI reading:
  qwen3.5-9b, private". Off: "Reading on this computer (no math)". Turning it on
  with no key opens the key box.
- **Key box** ("Key ▸"): password input, Save, Remove, link to
  openrouter.ai/keys, hint to use a separate key with a spending limit. Stored
  in `localStorage.openrouterKey` (not a cookie, which would be sent to GitHub).
- **Request:** `qwen/qwen3.5-9b`, `provider: { zdr: true, data_collection:
  'deny' }`, `reasoning: { enabled: false }`, `temperature: 0`,
  `max_tokens: 4000`, image as a data URL, 60 s timeout. The prompt asks for
  Markdown with LaTeX math.
- **Fallback:** no key, HTTP error (401 bad key, 402 out of credit, 429 rate
  limit), network error, timeout or empty answer → Tesseract, with a note.
- **Formats for AI results:** Markdown = model output trimmed. Typst = `**x**`
  → `*x*`, `$tex$` → `$` + tex2typst(tex) + `$`, `$$tex$$` → `$ tex $`, plain
  text escaped with `Clean.escapeFor('typst')`. Plain = `**` and `$` removed,
  math source kept.
- **Security:** `tex2typst` vendored (`vendor/`), not loaded from a CDN. Pico and
  Tesseract pinned with SRI hashes. (Tesseract's worker and language data still
  come from the CDN but run in a Web Worker, which can't read `localStorage`.)
- **Footer** explains both modes.

## Builder's calls
- `aiformat.js` takes the tex2typst function as a parameter so tests can load
  the vendored browser build through `node:vm`.
- If tex2typst throws on a formula, that formula is kept as LaTeX rather than
  failing the whole result.
