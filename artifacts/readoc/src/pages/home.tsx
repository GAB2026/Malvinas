import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, FileSpreadsheet, FileType, ShieldCheck, Trash2, X } from 'lucide-react';
import { fmtSize, LIMITS, ReaError, validate, type Kind } from '@/lib/files';
import { clearRecents, getAutosave, listRecents, removeRecent, saveRecent, setAutosave, type Recent } from '@/lib/recents';
import { ErrorState, type OpenDoc } from '@/components/reader';

const Icon = ({ k }: { k: Kind }) => (k === 'pdf' ? <FileType /> : k === 'xlsx' ? <FileSpreadsheet /> : <FileText />);

export default function Home({ onOpen }: { onOpen: (d: OpenDoc) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [recents, setRecents] = useState<Recent[]>([]);
  const [save, setSave] = useState(getAutosave());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<ReaError | null>(null);
  const [showPriv, setShowPriv] = useState(false);

  const refresh = useCallback(() => { listRecents().then(setRecents).catch(() => setRecents([])); }, []);
  useEffect(refresh, [refresh]);

  const openFile = async (file: File, persist: boolean) => {
    setErr(null); setBusy(true);
    try {
      validate(file.name, file.size);
      const data = await file.arrayBuffer();
      const kind = validate(file.name, file.size, data);
      let notice: string | undefined;
      if (persist) {
        try {
          if (!await saveRecent(file, kind))
            notice = 'Se abrió el archivo, pero no se guardó en Recientes: la copia local admite hasta 25 MB.';
        } catch {
          notice = 'Se abrió el archivo, pero no se pudo guardar la copia local. Puedes volver a elegir el original.';
        }
      }
      onOpen({ name: file.name, kind, data, notice });
    } catch (e) {
      setErr(e instanceof ReaError ? e : new ReaError('generic', 'No se pudo abrir el archivo.'));
    } finally { setBusy(false); }
  };

  if (err) return <ErrorState error={err} onBack={() => { setErr(null); refresh(); }} />;

  return (
    <div className="min-h-[100dvh] max-w-xl mx-auto px-5 pb-10" style={{ paddingTop: 'max(2rem, env(safe-area-inset-top))' }}>
      <header className="rise flex items-center gap-3 mb-10">
        <div className="size-10 rounded-xl bg-primary text-primary-foreground grid place-items-center font-serif text-xl">R</div>
        <span className="font-serif text-2xl tracking-tight">ReaDoc</span>
      </header>
      <section className="rise" style={{ animationDelay: '80ms' }}>
        <h1 className="font-serif text-4xl leading-tight mb-3">Lee tus documentos,<br />sin que salgan de tu móvil.</h1>
        <p className="text-muted-foreground mb-6">Abre archivos DOCX, XLSX y PDF directamente en el dispositivo. Sin cuentas ni conexión.</p>
        <input ref={input} type="file" hidden data-testid="input-file"
          accept=".docx,.xlsx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void openFile(f, save); }} />
        <button onClick={() => input.current?.click()} disabled={busy} data-testid="button-pick-file"
          className="w-full min-h-28 rounded-3xl border-2 border-dashed border-primary/40 bg-card flex flex-col items-center justify-center gap-1 active:scale-[.98] transition-transform hover:border-primary disabled:opacity-60">
          <span className="text-lg font-medium text-primary">{busy ? 'Leyendo archivo…' : 'Elegir un archivo'}</span>
          <span className="text-xs text-muted-foreground">.docx · .xlsx · .pdf — hasta {fmtSize(LIMITS.pdfDocxBytes)} (XLSX {fmtSize(LIMITS.xlsxBytes)})</span>
        </button>
        <label className="flex items-center gap-3 mt-4 min-h-11 text-sm cursor-pointer">
          <input type="checkbox" className="size-5 accent-[hsl(174_48%_25%)]" checked={save} data-testid="checkbox-autosave"
            onChange={(e) => { setSave(e.target.checked); setAutosave(e.target.checked); }} />
          Guardar una copia en este dispositivo para reabrir rápido
        </label>
      </section>

      <section className="mt-10 rise" style={{ animationDelay: '160ms' }}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-medium">Recientes</h2>
          {recents.length > 0 && (
            <button className="text-sm text-muted-foreground min-h-11 px-2 flex items-center gap-1" data-testid="button-clear-recents"
              onClick={() => { if (confirm('¿Borrar todas las copias guardadas? Tus archivos originales no se tocan.')) clearRecents().then(refresh); }}>
              <Trash2 className="size-4" />Borrar todo
            </button>
          )}
        </div>
        {recents.length === 0 ? (
          <div className="rounded-2xl bg-muted/60 p-6 text-center text-sm text-muted-foreground" data-testid="status-empty">
            Aún no hay nada aquí. Si activas la copia local, tus archivos abiertos aparecerán para reabrirlos al instante.
          </div>
        ) : (
          <ul className="space-y-2">
            {recents.map((r) => (
              <li key={r.id} className="flex items-center rounded-2xl bg-card border">
                <button className="flex-1 min-w-0 flex items-center gap-3 p-3 text-left min-h-14 active:scale-[.98] transition-transform" data-testid={`button-recent-${r.id}`}
                  onClick={() => openFile(new File([r.blob], r.name), false)}>
                  <span className="text-primary shrink-0"><Icon k={r.kind} /></span>
                  <span className="min-w-0">
                    <span className="block truncate">{r.name}</span>
                    <span className="block text-xs text-muted-foreground">{fmtSize(r.size)} · {new Date(r.date).toLocaleDateString('es')}</span>
                  </span>
                </button>
                <button aria-label={`Quitar ${r.name} de recientes`} data-testid={`button-remove-${r.id}`} className="size-11 grid place-items-center text-muted-foreground"
                  onClick={() => removeRecent(r.id).then(refresh)}><X className="size-5" /></button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 rise" style={{ animationDelay: '240ms' }}>
        <button onClick={() => setShowPriv((v) => !v)} aria-expanded={showPriv} data-testid="button-privacy"
          className="flex items-center gap-2 text-sm text-primary min-h-11"><ShieldCheck className="size-5" />Privacidad</button>
        {showPriv && (
          <div className="rounded-2xl bg-card border p-4 text-sm text-muted-foreground space-y-2" data-testid="text-privacy">
            <p>ReaDoc funciona totalmente sin conexión: no hay servidores, cuentas ni análisis. Los documentos se leen en tu dispositivo y nunca se envían a ningún sitio.</p>
            <p>Si activas la copia local, se guarda una copia en el almacenamiento privado de la app (máx. {LIMITS.recentCount} archivos de {fmtSize(LIMITS.recentBytes)}). Quitarla de Recientes no borra tu archivo original.</p>
            <p>Los enlaces externos y recursos remotos de los documentos se bloquean. Las macros y fórmulas no se ejecutan.</p>
          </div>
        )}
      </section>
    </div>
  );
}
