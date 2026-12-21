// AI reading through OpenRouter. Works as a browser global (window.AI) and as
// a CommonJS module (for a smoke test with Node's fetch).
(function (root) {
  'use strict';

  const MODEL = 'qwen/qwen3.5-9b';
  const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
  const TIMEOUT_MS = 60000;

  const PROMPT = `Transcribe all the text in this screenshot as Markdown.

Rules:
- Keep the wording exactly; do not summarize, fix, or add anything.
- Write every mathematical expression, including single variables like n, as LaTeX inline math between single $ signs (e.g. $1 \\le n \\le 10^{18}$). Use $$...$$ only for equations shown on their own line.
- Write bold text as **bold**. A heading on its own line becomes **Heading** on its own line.
- Join lines that were only wrapped by the layout into one paragraph; keep a blank line between paragraphs.
- Output only the Markdown, with no code fence and no commentary.`;

  // A short reason, shown in the note "AI reading failed (…)".
  class AiError extends Error {}

  function reasonFor(status, message) {
    if (status === 401 || status === 403) return 'bad key';
    if (status === 402) return 'out of credit';
    if (status === 429) return 'rate limited, try again shortly';
    if (status === 404 && /endpoint|provider/i.test(message || '')) return 'no private provider available';
    return `error ${status}`;
  }

  function buildBody(dataUrl) {
    return {
      model: MODEL,
      provider: { zdr: true, data_collection: 'deny' }, // no-retention providers only
      reasoning: { enabled: false },
      temperature: 0,
      max_tokens: 4000,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: PROMPT },
          { type: 'image_url', image_url: { url: dataUrl } },
        ],
      }],
    };
  }

  // Send an image (as a data: URL) and return the model's Markdown.
  async function readDataUrl(dataUrl, key) {
    let res;
    try {
      res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          'X-Title': 'screader',
        },
        body: JSON.stringify(buildBody(dataUrl)),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (err) {
      throw new AiError(err.name === 'TimeoutError' ? 'timed out' : 'no connection');
    }

    let json = null;
    try { json = await res.json(); } catch { /* handled below */ }
    const apiError = json && json.error;
    if (!res.ok || apiError) {
      const status = (apiError && apiError.code) || res.status;
      throw new AiError(reasonFor(Number(status), apiError && apiError.message));
    }

    const text = json && json.choices && json.choices[0] && json.choices[0].message
      && json.choices[0].message.content;
    if (!text || !text.trim()) throw new AiError('empty answer');
    return text;
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  }

  async function read(file, key) {
    return readDataUrl(await fileToDataUrl(file), key);
  }

  const api = { MODEL, PROMPT, AiError, read, readDataUrl, buildBody, reasonFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AI = api;
})(this);
