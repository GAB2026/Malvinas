import { Capacitor, registerPlugin } from '@capacitor/core';
import type { OpenDoc } from '@/components/reader';

interface PrintPlugin {
  beginPdf(options: { size: number }): Promise<{ id: string }>;
  appendPdf(options: { id: string; data: string }): Promise<void>;
  printPdf(options: { id: string; name: string }): Promise<void>;
  cancelPdf(options: { id: string }): Promise<void>;
  printHtml(options: { html: string; name: string }): Promise<void>;
}
const printer = registerPlugin<PrintPlugin>('DocumentPrint');

function printHtml(doc: OpenDoc, root: HTMLElement): string {
  const content = root.querySelector<HTMLElement>('[data-print-content]');
  if (!content) throw new Error('Esperá a que termine de cargar el documento.');
  const copy = content.cloneNode(true) as HTMLElement;
  copy.style.zoom = '1';
  copy.querySelectorAll('script, iframe, object, embed, a[href]').forEach(el => {
    if (el.tagName === 'A') el.removeAttribute('href');
    else el.remove();
  });
  // Include bundled viewer styles, never remote stylesheets.
  const styles = Array.from(document.styleSheets).map(sheet => {
    try { return Array.from(sheet.cssRules).map(rule => rule.cssText).join('\n'); }
    catch { return ''; }
  }).join('\n');
  const escape = (value: string) => value.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
  const sheet = root.querySelector('[role="tab"][aria-selected="true"]')?.textContent;
  const note = doc.kind === 'xlsx'
    ? `<p class="print-note">${escape(sheet || '')} — Se imprime la hoja seleccionada y los datos disponibles en la vista.${escape(root.querySelector('[data-testid="text-xlsx-note"]')?.textContent || '')}</p>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escape(doc.name)}</title><style>${styles}
    @page { size: auto; margin: 12mm; }
    html,body { background:white!important; color:black; height:auto!important; overflow:visible!important; }
    body { margin:0; font-family: sans-serif; }
    .docx-host,.docx-wrapper { padding:0!important; margin:0!important; background:white!important; min-width:0!important; zoom:1!important; }
    .docx-wrapper>section.docx { box-shadow:none!important; margin:0!important; width:auto!important; min-height:0!important; max-width:100%!important; }
    section.docx { break-after:page; } section.docx:last-child { break-after:auto; }
    table { border-collapse:collapse; width:100%; font-size:9pt; zoom:1!important; }
    th,td { position:static!important; max-width:none!important; overflow:visible!important; white-space:pre-wrap!important; overflow-wrap:anywhere; border:1px solid #aaa; padding:3px; }
    thead { display:table-header-group; } tr { break-inside:avoid; }
    img { max-width:100%; } .print-note { font-size:9pt; margin-bottom:12px; }
  </style></head><body>${note}${copy.outerHTML}</body></html>`;
}

export async function printDocument(doc: OpenDoc, root: HTMLElement): Promise<void> {
  if (doc.kind !== 'pdf') {
    const html = printHtml(doc, root);
    if (Capacitor.isNativePlatform()) {
      await printer.printHtml({ html, name: doc.name });
    } else {
      const win = window.open('', '_blank');
      if (!win) throw new Error('Permití abrir una pestaña para imprimir el documento.');
      win.document.open();
      win.document.write(html);
      win.document.close();
      await Promise.all(Array.from(win.document.images).map(image => image.decode().catch(() => {})));
      await win.document.fonts.ready;
      win.focus();
      win.print();
    }
    return;
  }
  if (!Capacitor.isNativePlatform()) {
    const url = URL.createObjectURL(new Blob([doc.data], { type: 'application/pdf' }));
    const win = window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 300_000);
    if (!win) throw new Error('Permití abrir una pestaña para imprimir el PDF.');
    return;
  }
  const { id } = await printer.beginPdf({ size: doc.data.byteLength });
  try {
    const bytes = new Uint8Array(doc.data);
    for (let offset = 0; offset < bytes.length; offset += 256 * 1024) {
      const chunk = bytes.subarray(offset, offset + 256 * 1024);
      let binary = '';
      for (let i = 0; i < chunk.length; i += 8192)
        binary += String.fromCharCode(...chunk.subarray(i, i + 8192));
      await printer.appendPdf({ id, data: btoa(binary) });
    }
    await printer.printPdf({ id, name: doc.name });
  } finally {
    await printer.cancelPdf({ id }).catch(() => {});
  }
}
