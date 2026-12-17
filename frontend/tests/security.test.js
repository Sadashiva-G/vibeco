import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderSafeMarkdown } from '../src/utils/markdown.js';
import { buildMarkdownDocument } from '../src/utils/exportNotes.js';

// Pass-through sanitizer stub to verify Marked's built-in HTML escaping & URL blocking
const passthroughSanitizer = {
  sanitize: (html) => html,
};

describe('Markdown rendering & XSS security', () => {
  it('renders headings, bullets, and bold text cleanly', () => {
    const html = renderSafeMarkdown(
      '# Groceries\n- **milk**\n- sourdough bread',
      passthroughSanitizer
    );
    assert.match(html, /<h1>Groceries<\/h1>/);
    assert.match(html, /<ul>/);
    assert.match(html, /<li><strong>milk<\/strong><\/li>/);
  });

  it('escapes raw HTML tags such as <script> and <img onerror>', () => {
    const xssPayload =
      '<script>alert("xss")</script>\n<img src=x onerror=alert(1)>';
    const html = renderSafeMarkdown(xssPayload, passthroughSanitizer);
    assert.equal(html.includes('<script>'), false);
    assert.equal(html.includes('<img'), false);
    assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(html.includes('&lt;img'));
  });

  it('blocks javascript: links in markdown', () => {
    const html = renderSafeMarkdown(
      '[click me](javascript:alert(1)) and [safe](https://example.com)',
      passthroughSanitizer
    );
    assert.equal(html.includes('javascript:'), false);
    assert.ok(html.includes('<span>click me</span>'));
    assert.ok(html.includes('href="https://example.com"'));
  });

  it('builds a clean Markdown export document for multiple notes', () => {
    const md = buildMarkdownDocument([
      {
        title: 'Pinned Note',
        content: '- Buy milk',
        tags: ['home'],
        colour: 'amber',
        pinned: true,
        createdAt: '2026-12-17T10:00:00.000Z',
      },
    ]);
    assert.match(md, /^# NoteNest Export/);
    assert.match(md, /## Pinned Note/);
    assert.match(md, /Pinned/);
    assert.match(md, /#home/);
    assert.match(md, /- Buy milk/);
  });
});
