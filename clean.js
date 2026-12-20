// Text cleanup for OCR output. Works as a browser global (window.Clean)
// and as a CommonJS module for `node --test`.
(function (root) {
  'use strict';

  // Join wrapped lines into paragraphs, straighten quotes, tidy spacing.
  function cleanText(raw) {
    const text = raw
      .replace(/\r\n?/g, '\n')
      .replace(/[‘’‚‛′]/g, "'")
      .replace(/[“”„‟″]/g, '"');

    return text
      .split(/\n\s*\n/) // paragraphs
      .map((para) =>
        para
          .trim()
          // "hand-\nshaking" -> "handshaking"; "COVID-\n19" -> "COVID-19"
          .replace(/(\w)-\n(?=[a-z])/g, '$1')
          .replace(/-\n/g, '-')
          .replace(/\s*\n\s*/g, ' ')
          .replace(/[ \t]+/g, ' ')
      )
      .filter(Boolean)
      .join('\n\n');
  }

  // Escape characters the target format would otherwise read as markup.
  function escapeFor(format, text) {
    if (format === 'typst') {
      return text
        .replace(/[\\$#*_@<>\[\]`~]/g, '\\$&')
        // "//" starts a comment (but keep URLs); "/*" is safe once "*" is escaped
        .replace(/(?<!:)\/\//g, '/\\/')
        .replace(/^([=\-+])/gm, '\\$1')
        .replace(/^(\d+)\./gm, '$1\\.');
    }
    if (format === 'markdown') {
      return text
        .replace(/[\\$*_\[\]`<]/g, '\\$&')
        .replace(/^([#\->+])/gm, '\\$1')
        .replace(/^(\d+)\./gm, '$1\\.');
    }
    return text;
  }

  function formatText(raw, format) {
    return escapeFor(format, cleanText(raw));
  }

  const api = { cleanText, escapeFor, formatText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Clean = api;
})(this);
