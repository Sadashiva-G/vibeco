import { jsPDF } from 'jspdf';

function slugify(text) {
  return (
    String(text || 'note')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'note'
  );
}

function formatDate(isoString) {
  try {
    return new Date(isoString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoString || '';
  }
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildMarkdownDocument(notes) {
  const exportedAt = new Date().toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const header = `# NoteNest Export\n\n*Exported on ${exportedAt} · ${notes.length} note${notes.length === 1 ? '' : 's'}*\n\n---\n\n`;

  const body = notes
    .map((note) => {
      const badges = [];
      if (note.pinned) badges.push('Pinned');
      if (note.colour) badges.push(`Colour: ${note.colour}`);
      if (note.tags?.length) {
        badges.push(`Tags: ${note.tags.map((t) => `#${t}`).join(', ')}`);
      }
      badges.push(`Created: ${formatDate(note.createdAt)}`);

      const content = (note.content || '').trim() || '*(Empty note)*';
      return `## ${note.title}\n\n> ${badges.join(' | ')}\n\n${content}\n`;
    })
    .join('\n---\n\n');

  return header + body;
}

export function exportAllNotesMarkdown(notes) {
  const md = buildMarkdownDocument(notes);
  const dateTag = new Date().toISOString().slice(0, 10);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `notenest-notes-${dateTag}.md`);
}

export function exportSingleNoteMarkdown(note) {
  const tagsLine = note.tags?.length
    ? `**Tags:** ${note.tags.map((t) => `#${t}`).join(', ')}  \n`
    : '';
  const pinnedLine = note.pinned ? '**Status:** Pinned  \n' : '';
  const md = `# ${note.title}\n\n${pinnedLine}${tagsLine}**Created:** ${formatDate(
    note.createdAt
  )}\n\n---\n\n${note.content || ''}\n`;
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, `${slugify(note.title)}.md`);
}

/**
 * Render one or more notes cleanly into a paginated PDF document and download it.
 */
export function exportNotesPdf(notes, filename = null) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const maxWidth = pageWidth - marginX * 2;
  let y = 52;

  const ensureSpace = (neededHeight) => {
    if (y + neededHeight > pageHeight - 50) {
      doc.addPage();
      y = 52;
    }
  };

  // Document Banner
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(74, 29, 58);
  doc.text('NoteNest', marginX, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(110, 110, 120);
  doc.text(
    `Exported ${new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })} · ${notes.length} note${notes.length === 1 ? '' : 's'}`,
    marginX,
    y + 16
  );

  y += 32;
  doc.setDrawColor(225, 215, 222);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 22;

  notes.forEach((note, index) => {
    ensureSpace(72);

    // Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(35, 30, 38);
    const titlePrefix = note.pinned ? '[PINNED] ' : '';
    const titleLines = doc.splitTextToSize(`${titlePrefix}${note.title}`, maxWidth);
    doc.text(titleLines, marginX, y);
    y += titleLines.length * 17 + 2;

    // Metadata
    const metaParts = [`Created: ${formatDate(note.createdAt)}`];
    if (note.tags?.length) {
      metaParts.push(`Tags: ${note.tags.map((t) => `#${t}`).join(' ')}`);
    }
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(110, 110, 125);
    const metaLines = doc.splitTextToSize(metaParts.join('   •   '), maxWidth);
    doc.text(metaLines, marginX, y);
    y += metaLines.length * 13 + 6;

    // Content lines with light markdown formatting
    const rawLines = (note.content || '(Empty note)').split(/\r?\n/);
    for (const rawLine of rawLines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        y += 8;
        continue;
      }

      let displayLine = trimmed;
      let fontStyle = 'normal';
      let fontSize = 10.5;
      let indent = 0;

      if (/^#{1,3}\s+/.test(trimmed)) {
        displayLine = trimmed.replace(/^#{1,6}\s+/, '');
        fontStyle = 'bold';
        fontSize = 11.5;
      } else if (/^[-*]\s+/.test(trimmed)) {
        displayLine = `•  ${trimmed.replace(/^[-*]\s+/, '')}`;
        indent = 10;
      } else if (/^>\s+/.test(trimmed)) {
        displayLine = `"${trimmed.replace(/^>\s+/, '')}"`;
        fontStyle = 'italic';
        indent = 10;
      }

      // Strip inline markdown tokens cleanly for readable PDF text
      displayLine = displayLine
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*(.+?)\*/g, '$1')
        .replace(/`(.+?)`/g, '$1');

      doc.setFont('helvetica', fontStyle);
      doc.setFontSize(fontSize);
      doc.setTextColor(55, 55, 65);

      const wrapped = doc.splitTextToSize(displayLine, maxWidth - indent);
      ensureSpace(wrapped.length * 14 + 4);
      doc.text(wrapped, marginX + indent, y);
      y += wrapped.length * 14 + 2;
    }

    if (index < notes.length - 1) {
      y += 10;
      ensureSpace(20);
      doc.setDrawColor(235, 230, 235);
      doc.line(marginX, y, pageWidth - marginX, y);
      y += 18;
    }
  });

  const outputName =
    filename ||
    (notes.length === 1
      ? `${slugify(notes[0].title)}.pdf`
      : `notenest-notes-${new Date().toISOString().slice(0, 10)}.pdf`);

  doc.save(outputName);
}
