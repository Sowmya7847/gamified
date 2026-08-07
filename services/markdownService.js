/**
 * Markdown Service
 * Safe custom regex parser converting Markdown blocks to sanitized HTML.
 */

/**
 * Render Markdown formatting as safe HTML.
 * @param {string} mdText - Raw markdown text.
 * @returns {string} Sanitized HTML output.
 */
const renderHtml = (mdText) => {
  if (!mdText) return '';

  let html = mdText
    // Escape HTML tags to prevent XSS injections
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  // Render code blocks: ```code``` -> <pre><code>code</code></pre>
  html = html.replace(/```([\s\S]*?)```/g, (match, code) => {
    return `<pre class="bg-dark text-light p-3 rounded-3 my-3"><code>${code.trim()}</code></pre>`;
  });

  // Render inline code: `code` -> <code>code</code>
  html = html.replace(/`([^`]+)`/g, '<code class="bg-light text-danger px-1.5 py-0.5 rounded small font-mono">$1</code>');

  // Render bold: **bold** -> <strong>bold</strong>
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Render headers: ### H3 -> <h5>H3</h5>
  html = html.replace(/^### (.*$)/gim, '<h5 class="fw-bold mt-4 mb-2 text-success-emphasis">$1</h5>');
  html = html.replace(/^#### (.*$)/gim, '<h6 class="fw-semibold mt-3 mb-1.5 text-secondary">$1</h6>');

  // Render bullet lists: * List -> <ul><li>List</li></ul>
  // First identify items and swap to <li>
  html = html.replace(/^\*\s(.*$)/gim, '<li>$1</li>');
  
  // Wrap sequential <li> tags in <ul>
  html = html.replace(/(<li>[\s\S]*?<\/li>)/g, '<ul class="mb-3 ps-3 text-secondary">$1</ul>');
  // Clean up duplicate overlapping ul lists
  html = html.replace(/<\/ul>\s*<ul class="mb-3 ps-3 text-secondary">/g, '');

  // Line breaks to <br>
  html = html.replace(/\n/g, '<br>');

  return html;
};

module.exports = {
  renderHtml
};
