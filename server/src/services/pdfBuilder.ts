/**
 * Zero-dependency pure-JS PDF 1.4 generator using built-in Type1 Helvetica fonts.
 * Works identically in Node.js and Cloudflare Workers without filesystem AFM fonts.
 */

export interface PdfSection {
  heading: string;
  lines: string[];
}

export interface PdfDocumentInput {
  eyebrow: string;
  title: string;
  subtitle: string;
  sections: PdfSection[];
}

function sanitizePdfText(input: string): string {
  return String(input ?? '')
    .replace(/•/g, '-')
    .replace(/—|–/g, '-')
    .replace(/·/g, '|')
    .replace(/→/g, '->')
    .replace(/×/g, 'x')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapLine(text: string, maxChars: number): string[] {
  const clean = sanitizePdfText(text).trim();
  if (!clean) return [''];
  if (clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  const out: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      out.push(current);
      current = w;
    }
  }
  if (current) out.push(current);
  return out;
}

export function buildEnterprisePdf(input: PdfDocumentInput): Buffer {
  // A4 portrait: 595 x 842 points
  const pageWidth = 595;
  const pageHeight = 842;
  const marginX = 45;
  const pages: string[][] = [];
  let ops: string[] = [];
  let y = pageHeight - 45;

  const pushPage = (withBanner: boolean) => {
    if (ops.length > 0) pages.push(ops);
    ops = [];
    if (withBanner) {
      // Dark enterprise header banner (#0b1221)
      ops.push('0.043 0.071 0.129 rg');
      ops.push(`0 ${pageHeight - 86} ${pageWidth} 86 re f`);
      // Cyan eyebrow (#22d3ee)
      ops.push('0.133 0.827 0.933 rg');
      ops.push(`BT /F2 9 Tf ${marginX} ${pageHeight - 26} Td (${sanitizePdfText(input.eyebrow)}) Tj ET`);
      // White title
      ops.push('1 1 1 rg');
      ops.push(`BT /F2 16 Tf ${marginX} ${pageHeight - 48} Td (${sanitizePdfText(input.title)}) Tj ET`);
      // Slate subtitle
      ops.push('0.58 0.64 0.72 rg');
      ops.push(`BT /F1 8.5 Tf ${marginX} ${pageHeight - 68} Td (${sanitizePdfText(input.subtitle)}) Tj ET`);
      y = pageHeight - 114;
    } else {
      y = pageHeight - 50;
    }
  };

  pushPage(true);

  const ensureSpace = (needed: number) => {
    if (y - needed < 52) {
      pushPage(false);
    }
  };

  for (const section of input.sections) {
    ensureSpace(34);
    ops.push('0.059 0.09 0.165 rg');
    ops.push(`BT /F2 12 Tf ${marginX} ${y} Td (${sanitizePdfText(section.heading)}) Tj ET`);
    // Thin cyan divider line
    ops.push('0.133 0.827 0.933 RG 0.6 w');
    ops.push(`${marginX} ${y - 4} m ${pageWidth - marginX} ${y - 4} l S`);
    y -= 20;

    ops.push('0.118 0.161 0.231 rg');
    for (const rawLine of section.lines) {
      const wrapped = wrapLine(`- ${rawLine}`, 92);
      for (let i = 0; i < wrapped.length; i++) {
        ensureSpace(14);
        const xOffset = i === 0 ? marginX : marginX + 10;
        ops.push(`BT /F1 9.5 Tf ${xOffset} ${y} Td (${wrapped[i]}) Tj ET`);
        y -= 13.5;
      }
    }
    y -= 10;
  }

  if (ops.length > 0) pages.push(ops);

  // Assemble PDF objects:
  // 1: Catalog, 2: Pages, 3: Font F1 (Helvetica), 4: Font F2 (Helvetica-Bold)
  // For each page i: content stream obj = 5 + i*2, page obj = 6 + i*2
  const objects: string[] = [];
  const pageObjIds: number[] = [];

  for (let i = 0; i < pages.length; i++) {
    pageObjIds.push(6 + i * 2);
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`);
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n');

  for (let i = 0; i < pages.length; i++) {
    const stream = pages[i].join('\n');
    const contentId = 5 + i * 2;
    const pageId = 6 + i * 2;
    objects.push(`${contentId} 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream\nendobj\n`);
    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
  }

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
