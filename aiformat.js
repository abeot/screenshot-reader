// Output formats for AI results: the model answers in Markdown with LaTeX
// math. Works as a browser global (window.AiFormat) and as a CommonJS module.
(function (root) {
  'use strict';

  const Clean = typeof module !== 'undefined' && module.exports ? require('./clean.js') : root.Clean;

  // \$ (literal dollar), $$display$$, $inline$, or a ** bold marker.
  const TOKEN = /\\\$|\$\$([\s\S]+?)\$\$|\$((?:\\.|[^$\\])+?)\$|\*\*/g;

  function tokenize(text) {
    const tokens = [];
    let last = 0;
    for (const m of text.matchAll(TOKEN)) {
      if (m.index > last) tokens.push({ type: 'text', value: text.slice(last, m.index) });
      if (m[0] === '\\$') tokens.push({ type: 'text', value: '$' });
      else if (m[0] === '**') tokens.push({ type: 'bold' });
      else if (m[1] !== undefined) tokens.push({ type: 'display', value: m[1].trim() });
      else tokens.push({ type: 'math', value: m[2].trim() });
      last = m.index + m[0].length;
    }
    if (last < text.length) tokens.push({ type: 'text', value: text.slice(last) });

    // An unpaired ** is literal text.
    const bolds = tokens.filter((t) => t.type === 'bold');
    if (bolds.length % 2) Object.assign(bolds[bolds.length - 1], { type: 'text', value: '**' });
    return tokens;
  }

  // Drop a code fence the model may have wrapped the whole answer in.
  function unfence(text) {
    const m = text.trim().match(/^```[\w-]*\n([\s\S]*?)\n?```$/);
    return (m ? m[1] : text).trim();
  }

  function toTypstMath(tex, tex2typst) {
    try {
      return tex2typst(tex);
    } catch {
      return tex; // keep the LaTeX rather than lose the formula
    }
  }

  // Escape the text as a whole (so line-start rules see real line starts),
  // with math and bold markers swapped out for private-use placeholders.
  function toTypst(tokens, tex2typst) {
    const BOLD = '\uE000';
    const MATH = '\uE001';
    const maths = [];
    let s = '';
    for (const t of tokens) {
      if (t.type === 'text') s += t.value;
      else if (t.type === 'bold') s += BOLD;
      else {
        const body = toTypstMath(t.value, tex2typst);
        maths.push(t.type === 'display' ? `$ ${body} $` : `$${body}$`);
        s += MATH;
      }
    }
    let i = 0;
    return Clean.escapeFor('typst', s)
      .replaceAll(BOLD, '*')
      .replace(/\uE001/g, () => maths[i++]);
  }

  function toPlain(tokens) {
    return tokens.map((t) => (t.type === 'bold' ? '' : t.value)).join('');
  }

  function formatAi(text, format, tex2typst) {
    const md = unfence(text);
    if (format === 'markdown') return md;
    const tokens = tokenize(md);
    return format === 'typst' ? toTypst(tokens, tex2typst) : toPlain(tokens);
  }

  const api = { formatAi };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AiFormat = api;
})(this);
