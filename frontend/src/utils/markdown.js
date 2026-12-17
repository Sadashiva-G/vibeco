import { Marked } from 'marked';
import DOMPurify from 'dompurify';

const ALLOWED_TAGS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'ul',
  'ol',
  'li',
  'strong',
  'b',
  'em',
  'i',
  'del',
  's',
  'blockquote',
  'pre',
  'code',
  'a',
];

const SAFE_URL_REGEX = /^(https?:|mailto:|#)/i;

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const safeMarkdown = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    // Neutralize any raw HTML blocks/inline HTML typed inside Markdown
    html(token) {
      const raw = typeof token === 'string' ? token : token?.text || '';
      return `<code class="escaped-html">${escapeHtml(raw)}</code>`;
    },
    link(token) {
      const href = token?.href || '';
      const title = token?.title ? ` title="${escapeHtml(token.title)}"` : '';
      const text = this.parser.parseInline(token.tokens || []);
      if (!SAFE_URL_REGEX.test(href.trim())) {
        return `<span>${text}</span>`;
      }
      return `<a href="${escapeHtml(href)}"${title} target="_blank" rel="noopener noreferrer">${text}</a>`;
    },
  },
});

/**
 * Render Markdown safely to sanitized HTML (blocks scripts, event handlers, iframes, javascript: URIs).
 */
export function renderSafeMarkdown(markdownText, sanitizer = DOMPurify) {
  if (!markdownText || typeof markdownText !== 'string') {
    return '';
  }

  const parsedHtml = safeMarkdown.parse(markdownText);
  return sanitizer.sanitize(parsedHtml, {
    ALLOWED_TAGS,
    ALLOWED_ATTR: ['href', 'title', 'target', 'rel', 'class'],
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'svg', 'math', 'img'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'style'],
  });
}
