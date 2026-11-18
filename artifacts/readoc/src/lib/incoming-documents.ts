import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { ReaError, validate, type Kind } from './files';

export interface IncomingDocumentsPlugin {
  getPending(): Promise<{ id?: string }>;
  openDocument(options: { id: string }): Promise<{ name: string; size: number; fileUri: string }>;
  releaseDocument(options: { id: string }): Promise<void>;
  addListener(event: 'documentAvailable', handler: (event: { id: string }) => void): Promise<PluginListenerHandle>;
}
const IncomingDocuments = registerPlugin<IncomingDocumentsPlugin>('IncomingDocuments');

// The adapter keeps native imports testable without a device or network.
export function incomingDocumentClient(
  plugin: IncomingDocumentsPlugin,
  isNative = () => Capacitor.isNativePlatform(),
  fileSource = (uri: string) => Capacitor.convertFileSrc(uri),
  read = fetch,
) {
  return {
    watch: (onDocument: (id: string) => void) => watchIncomingDocuments(onDocument, plugin, isNative()),
    read: (id: string) => readIncomingDocument(id, plugin, fileSource, read),
  };
}

export function importError(error: unknown): ReaError {
  if (error instanceof ReaError) return error;
  const e = error as { code?: string; message?: string };
  const kind = e?.code === 'TOO_LARGE' ? 'toolarge'
    : e?.code === 'UNSUPPORTED' ? 'unsupported' : e?.code === 'CORRUPT' ? 'corrupt' : 'generic';
  return new ReaError(kind, e?.message || 'No se pudo abrir el adjunto. Descárgalo y vuelve a elegir ReaDoc.');
}

/** Subscribe first, then check the launch document; IDs prevent duplicate opens. */
export async function watchIncomingDocuments(
  onDocument: (id: string) => void,
  plugin = IncomingDocuments,
  native = Capacitor.isNativePlatform(),
): Promise<() => void> {
  if (!native) return () => {};
  const seen = new Set<string>();
  let active = true;
  const receive = ({ id }: { id?: string }) => {
    if (!active || !id || seen.has(id)) return;
    seen.add(id);
    onDocument(id);
  };
  const listener = await plugin.addListener('documentAvailable', receive);
  try { receive(await plugin.getPending()); }
  catch (e) { await listener.remove(); throw e; }
  return () => { active = false; void listener.remove(); };
}

export async function readIncomingDocument(
  id: string,
  plugin = IncomingDocuments,
  fileSource = (uri: string) => Capacitor.convertFileSrc(uri),
  read = fetch,
): Promise<{ id: string; name: string; kind: Kind; data: ArrayBuffer }> {
  try {
    const file = await plugin.openDocument({ id });
    validate(file.name, file.size);
    const response = await read(fileSource(file.fileUri));
    if (!response.ok) throw new ReaError('generic', 'No se pudo leer la copia temporal del adjunto.');
    const data = await response.arrayBuffer();
    const kind = validate(file.name, file.size, data);
    return { id, name: file.name, kind, data };
  } catch (e) {
    throw importError(e);
  } finally {
    // The viewer owns an in-memory buffer; temporary native copies can now go.
    await plugin.releaseDocument({ id }).catch(() => {});
  }
}
