(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const drop = $('drop');
  const fileInput = $('file');
  const status = $('status');
  const statusText = $('status-text');
  const progress = $('progress');
  const result = $('result');
  const output = $('output');
  const preview = $('preview');
  const copyBtn = $('copy');
  const formatButtons = document.querySelectorAll('[data-format]');

  let format = localStorage.getItem('format') || 'markdown';
  let rawText = '';
  let workerPromise = null;
  let busy = false;

  // One OCR worker, created on first use and reused afterwards.
  function getWorker() {
    if (!workerPromise) {
      workerPromise = Tesseract.createWorker('eng', 1, {
        logger: ({ status: s, progress: p }) => {
          if (s === 'recognizing text') {
            statusText.textContent = `Reading text… ${Math.round(p * 100)}%`;
            progress.value = p;
          } else {
            statusText.textContent = 'Loading the text reader (first time only)…';
            progress.removeAttribute('value');
          }
        },
      });
      workerPromise.catch(() => { workerPromise = null; });
    }
    return workerPromise;
  }

  async function readImage(file) {
    if (!file || !file.type.startsWith('image/') || busy) return;
    busy = true;

    if (preview.src) URL.revokeObjectURL(preview.src);
    preview.src = URL.createObjectURL(file);

    status.hidden = false;
    statusText.textContent = 'Reading text…';
    progress.removeAttribute('value');
    drop.setAttribute('aria-busy', 'true');

    try {
      const worker = await getWorker();
      const { data } = await worker.recognize(file);
      rawText = data.text;
      result.hidden = false;
      status.hidden = true;
      drop.classList.add('compact');
      render();
      output.focus();
      output.setSelectionRange(0, 0);
    } catch (err) {
      console.error(err);
      statusText.textContent = 'Could not read that image. Check your connection (the reader downloads once) and try again.';
      progress.value = 0;
    } finally {
      busy = false;
      drop.removeAttribute('aria-busy');
    }
  }

  function render() {
    output.value = Clean.formatText(rawText, format);
    fitOutput();
  }

  // Grow the text box to fit its text (CSS caps it at 60vh).
  function fitOutput() {
    output.style.height = 'auto';
    output.style.height = `${output.scrollHeight + 2}px`;
  }

  function setFormat(next) {
    format = next;
    localStorage.setItem('format', format);
    formatButtons.forEach((b) => {
      const on = b.dataset.format === format;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on);
    });
    if (rawText) render();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(output.value);
    } catch {
      output.select();
      document.execCommand('copy');
    }
    copyBtn.textContent = 'Copied ✓';
    clearTimeout(copy.timer);
    copy.timer = setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
  }

  // Drag and drop anywhere on the page.
  let dragDepth = 0;
  document.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    drop.classList.add('dragging');
  });
  document.addEventListener('dragleave', () => {
    if (--dragDepth <= 0) { dragDepth = 0; drop.classList.remove('dragging'); }
  });
  document.addEventListener('dragover', (e) => e.preventDefault());
  document.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    drop.classList.remove('dragging');
    readImage(e.dataTransfer.files[0]);
  });

  // Paste an image from the clipboard.
  document.addEventListener('paste', (e) => {
    const item = [...e.clipboardData.items].find((i) => i.type.startsWith('image/'));
    if (item) {
      e.preventDefault();
      readImage(item.getAsFile());
    }
  });

  fileInput.addEventListener('change', () => {
    readImage(fileInput.files[0]);
    fileInput.value = '';
  });

  formatButtons.forEach((b) => b.addEventListener('click', () => setFormat(b.dataset.format)));
  copyBtn.addEventListener('click', copy);

  setFormat(format);
})();
