// @ts-nocheck
/**
 * docxPatcher.ts
 *
 * XML-surgery approach to DOCX editing:
 *   1. Unzip the DOCX (a ZIP of XML files) with JSZip
 *   2. Parse word/document.xml
 *   3. Render HTML preview with Mammoth (for the editor)
 *   4. On save: diff the user's edited text against original <w:t> runs
 *   5. Patch only changed text nodes back into the XML
 *   6. Re-zip → new base64 DOCX
 *
 * Result: images, alignment, fonts, page layout, tables — all perfectly preserved.
 */

import JSZip from 'jszip';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface DocxContext {
  /** The live JSZip instance (all files intact) */
  zip: JSZip;
  /** Raw XML string of word/document.xml */
  originalXml: string;
  /** Ordered list of every <w:t> text value in document order */
  originalRuns: string[];
}

// ─────────────────────────────────────────────────────────────
// 1. Open DOCX → extract context
// ─────────────────────────────────────────────────────────────

/**
 * Decode a base64 DOCX, open it with JSZip, parse document.xml,
 * and return a DocxContext that can be held in a ref.
 */
export async function openDocx(base64: string): Promise<DocxContext> {
  // Decode base64 → Uint8Array
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

  const zip = await JSZip.loadAsync(bytes);

  const xmlFile = zip.file('word/document.xml');
  if (!xmlFile) throw new Error('Invalid DOCX: word/document.xml not found');

  const originalXml = await xmlFile.async('string');
  const originalRuns = extractTextRuns(originalXml);

  return { zip, originalXml, originalRuns };
}

// ─────────────────────────────────────────────────────────────
// 2. Extract text runs from XML
// ─────────────────────────────────────────────────────────────

/**
 * Parse word/document.xml and return the text content of every
 * <w:t> element in document order.
 */
export function extractTextRuns(xmlString: string): string[] {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'application/xml');
  const wt = xmlDoc.getElementsByTagNameNS(
    'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
    't'
  );
  const runs: string[] = [];
  for (let i = 0; i < wt.length; i++) {
    runs.push(wt[i].textContent ?? '');
  }
  return runs;
}

// ─────────────────────────────────────────────────────────────
// 3. Extract plain text from edited HTML
// ─────────────────────────────────────────────────────────────

/**
 * Flatten the ReactQuill/HTML output into an ordered list of
 * non-empty text strings that correspond (roughly) to the
 * paragraph/run structure of the original document.
 *
 * Strategy: walk every leaf text node, collecting non-whitespace strings.
 */
function extractHtmlTextTokens(html: string): string[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<body>${html}</body>`, 'text/html');
  const tokens: string[] = [];

  function walk(node: Node) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      if (text.trim().length > 0) tokens.push(text);
      return;
    }
    for (let i = 0; i < node.childNodes.length; i++) {
      walk(node.childNodes[i]);
    }
  }

  walk(doc.body);
  return tokens;
}

// ─────────────────────────────────────────────────────────────
// 4. Patch XML and rebuild DOCX
// ─────────────────────────────────────────────────────────────

/**
 * Compare the original <w:t> runs with the user's edited HTML,
 * patch only the runs that changed, rebuild the ZIP, and return
 * the new DOCX as a base64 string.
 *
 * Matching strategy:
 *   - We align the HTML tokens against the original runs sequentially.
 *   - If there are more HTML tokens than runs, extra tokens are ignored
 *     (structural additions aren't supported — by design for templates).
 *   - If there are fewer tokens, remaining runs stay unchanged.
 */
export async function patchAndRebuild(
  context: DocxContext,
  editedHtml: string
): Promise<string> {
  const { zip, originalXml, originalRuns } = context;

  const editedTokens = extractHtmlTextTokens(editedHtml);

  // Parse the XML for patching
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(originalXml, 'application/xml');

  const wt = xmlDoc.getElementsByTagNameNS(
    'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
    't'
  );

  let patchCount = 0;

  // Walk <w:t> nodes and match against edited tokens sequentially.
  // We skip runs that were empty originally (e.g. empty placeholders)
  // and try to match non-empty tokens to non-empty runs.
  let tokenIdx = 0;
  for (let runIdx = 0; runIdx < wt.length; runIdx++) {
    if (tokenIdx >= editedTokens.length) break;

    const originalText = wt[runIdx].textContent ?? '';

    // Skip originally-empty runs (preserve them as-is)
    if (originalText.trim() === '') continue;

    const newText = editedTokens[tokenIdx];
    tokenIdx++;

    if (newText !== originalText) {
      wt[runIdx].textContent = newText;
      // Ensure Word preserves leading/trailing spaces
      if (newText.startsWith(' ') || newText.endsWith(' ')) {
        wt[runIdx].setAttributeNS(
          'http://www.w3.org/XML/1998/namespace',
          'xml:space',
          'preserve'
        );
      }
      patchCount++;
    }
  }

  console.log(`[docxPatcher] Patched ${patchCount} text run(s)`);

  // Serialize patched XML back to string
  const serializer = new XMLSerializer();
  const patchedXml = serializer.serializeToString(xmlDoc);

  // Update the file inside the ZIP
  zip.file('word/document.xml', patchedXml);

  // Re-generate the ZIP as base64
  const newBase64 = await zip.generateAsync({ type: 'base64' });
  return newBase64;
}

// ─────────────────────────────────────────────────────────────
// 5. Convenience: base64 → Blob (for download)
// ─────────────────────────────────────────────────────────────

export function base64ToDocxBlob(base64: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}
