const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { formatAi } = require('../aiformat.js');

// Load the vendored browser build, which sets window.tex2typst.
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../vendor/tex2typst.min.js'), 'utf8'), ctx);
const tex2typst = ctx.window.tex2typst;

const fixture = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8');

test('sample AI output becomes the expected Typst', () => {
  assert.equal(formatAi(fixture('ai-output.md'), 'typst', tex2typst), fixture('ai-output.typ').trim());
});

test('markdown is the model output, trimmed', () => {
  assert.equal(formatAi('\n**Input**\n\n$n$ items\n\n', 'markdown', tex2typst), '**Input**\n\n$n$ items');
});

test('plain drops bold and dollar markers but keeps the math source', () => {
  assert.equal(formatAi('**Input** with $1 \\le n$ and $$x^2$$', 'plain', tex2typst),
    'Input with 1 \\le n and x^2');
});

test('math inside bold', () => {
  assert.equal(formatAi('**Case $k = 1$**', 'typst', tex2typst), '*Case $k = 1$*');
});

test('display math becomes Typst block math', () => {
  assert.equal(formatAi('Sum:\n\n$$\\sum_{i=1}^n i$$', 'typst', tex2typst), 'Sum:\n\n$ sum_(i = 1)^n i $');
});

test('markup characters in text are escaped for Typst, but not inside math', () => {
  assert.equal(formatAi('a #tag @me *x* _y_ and $a_i * b$', 'typst', tex2typst),
    'a \\#tag \\@me \\*x\\* \\_y\\_ and $a_i * b$');
});

test('escaped dollar is a literal dollar', () => {
  const md = 'costs \\$5 for $n$';
  assert.equal(formatAi(md, 'typst', tex2typst), 'costs \\$5 for $n$');
  assert.equal(formatAi(md, 'plain', tex2typst), 'costs $5 for n');
  assert.equal(formatAi(md, 'markdown', tex2typst), md);
});

test('line-start escaping only applies at real line starts', () => {
  assert.equal(formatAi('the $n$-th term', 'typst', tex2typst), 'the $n$-th term');
  assert.equal(formatAi('- not a list', 'typst', tex2typst), '\\- not a list');
});

test('a formula tex2typst cannot parse is kept as LaTeX', () => {
  assert.equal(formatAi('bad $\\frac{$ here', 'typst', tex2typst), 'bad $\\frac{$ here');
});

test('an unpaired ** is kept as literal text', () => {
  assert.equal(formatAi('**a** and 2**3', 'typst', tex2typst), '*a* and 2\\*\\*3');
});

test('a code fence around the whole answer is removed', () => {
  assert.equal(formatAi('```markdown\n**Hi** $n$\n```', 'markdown', tex2typst), '**Hi** $n$');
});
