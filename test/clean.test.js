const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { cleanText, escapeFor, formatText } = require('../clean.js');

test('joins wrapped lines into one paragraph', () => {
  assert.equal(cleanText('one two\nthree four\nfive\n'), 'one two three four five');
});

test('keeps blank-line paragraph breaks', () => {
  assert.equal(cleanText('a\nb\n\n\nc\nd'), 'a b\n\nc d');
});

test('straightens curly quotes', () => {
  assert.equal(cleanText('haven’t ‘x’ “y”'), 'haven\'t \'x\' "y"');
});

test('undoes end-of-line hyphenation', () => {
  assert.equal(cleanText('hand-\nshaking'), 'handshaking');
  assert.equal(cleanText('COVID-\n19'), 'COVID-19');
});

test('collapses runs of spaces', () => {
  assert.equal(cleanText('a   b \t c'), 'a b c');
});

test('typst escaping', () => {
  assert.equal(escapeFor('typst', 'costs $5 #1 *a* _b_ @x <y> [z] `c` ~ \\'),
    'costs \\$5 \\#1 \\*a\\* \\_b\\_ \\@x \\<y\\> \\[z\\] \\`c\\` \\~ \\\\');
  assert.equal(escapeFor('typst', 'a // b /* c'), 'a /\\/ b /\\* c');
  assert.equal(escapeFor('typst', 'see https://typst.app'), 'see https://typst.app');
  assert.equal(escapeFor('typst', '= Title\n\n- item\n\n+ item\n\n1. x'),
    '\\= Title\n\n\\- item\n\n\\+ item\n\n1\\. x');
});

test('markdown escaping', () => {
  assert.equal(escapeFor('markdown', 'costs $5 *a* _b_ [z] `c` <y> \\'),
    'costs \\$5 \\*a\\* \\_b\\_ \\[z\\] \\`c\\` \\<y> \\\\');
  assert.equal(escapeFor('markdown', '# Title\n\n- item\n\n> q\n\n12. x'),
    '\\# Title\n\n\\- item\n\n\\> q\n\n12\\. x');
});

test('plain mode does not escape', () => {
  assert.equal(escapeFor('plain', '$5 *a*'), '$5 *a*');
});

test('sample screenshot OCR output becomes the expected paragraph', () => {
  const ocr = 'You are invited to a welcome party with 25 fellow team members. Each of the fellow\nmembers shakes hands with you to welcome you. Since a number of people in the room\nhaven’t met each other, there\'s a lot of random handshaking among others as well. If you\ndon’t know the total number of handshakes, can you say with certainty that there are at\nleast two people present who shook hands with exactly the same number of people?\n';
  const expected = 'You are invited to a welcome party with 25 fellow team members. Each of the fellow members shakes hands with you to welcome you. Since a number of people in the room haven\'t met each other, there\'s a lot of random handshaking among others as well. If you don\'t know the total number of handshakes, can you say with certainty that there are at least two people present who shook hands with exactly the same number of people?';
  assert.equal(formatText(ocr, 'markdown'), expected);
  assert.equal(formatText(ocr, 'typst'), expected);
});
