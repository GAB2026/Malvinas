import { LIMITS, type Kind } from './files';

export interface Recent { id: string; name: string; kind: Kind; size: number; date: number; blob: Blob }

const DB = 'readoc';
const ST = 'recents';

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(ST, mode);
    const rq = fn(t.objectStore(ST));
    t.oncomplete = () => { db.close(); res(rq.result); };
    t.onerror = t.onabort = () => { db.close(); rej(t.error); };
  });
}

export async function listRecents(): Promise<Recent[]> {
  const all = await tx('readonly', (s) => s.getAll() as IDBRequest<Recent[]>);
  return all.sort((a, b) => b.date - a.date);
}
export async function saveRecent(file: File, kind: Kind) {
  if (file.size > LIMITS.recentBytes) return false;
  const all = await listRecents();
  const dup = all.find((r) => r.name === file.name && r.size === file.size);
  const id = dup?.id ?? crypto.randomUUID();
  await tx('readwrite', (s) => s.put({ id, name: file.name, kind, size: file.size, date: Date.now(), blob: file } as Recent));
  const rest = (await listRecents()).slice(LIMITS.recentCount);
  for (const r of rest) await removeRecent(r.id);
  return true;
}
export const removeRecent = (id: string) => tx('readwrite', (s) => s.delete(id));
export const clearRecents = () => tx('readwrite', (s) => s.clear());

export const getAutosave = () => localStorage.getItem('readoc.save') === '1';
export const setAutosave = (v: boolean) => localStorage.setItem('readoc.save', v ? '1' : '0');
