package com.funapp.readoc;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.OpenableColumns;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Uses only the temporary URI grant provided by the sending application. */
@CapacitorPlugin(name = "IncomingDocuments")
public class IncomingDocumentsPlugin extends Plugin {
    private static final long MB = 1024L * 1024L;
    private final ExecutorService io = Executors.newSingleThreadExecutor();
    private final ConcurrentHashMap<String, File> copies = new ConcurrentHashMap<>();
    private volatile Request pending;
    private volatile boolean destroyed;

    private static final class Request {
        final String id = UUID.randomUUID().toString();
        final Uri uri;
        final String mime;
        Request(Uri uri, String mime) { this.uri = uri; this.mime = mime; }
    }

    @Override
    public void load() {
        // Old interrupted imports are temporary, not entries saved in Recents.
        File[] stale = directory().listFiles();
        if (stale != null) for (File f : stale) f.delete();
        // BridgeActivity forwards the launch intent through handleOnNewIntent.
    }

    private File directory() {
        File d = new File(getContext().getCacheDir(), "incoming-documents");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    @Override
    @SuppressWarnings("deprecation")
    protected synchronized void handleOnNewIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        Uri uri;
        if (Intent.ACTION_VIEW.equals(action)) uri = intent.getData();
        else if (Intent.ACTION_SEND.equals(action)) {
            uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri == null && intent.getClipData() != null && intent.getClipData().getItemCount() > 0)
                uri = intent.getClipData().getItemAt(0).getUri();
        } else return;
        if (uri == null) return;
        if (destroyed) return;
        pending = new Request(uri, intent.getType());
        JSObject event = new JSObject();
        event.put("id", pending.id);
        notifyListeners("documentAvailable", event, true);
    }

    @PluginMethod
    public void getPending(PluginCall call) {
        Request r = pending;
        JSObject result = new JSObject();
        if (r != null) result.put("id", r.id);
        call.resolve(result);
    }

    private static String extensionForMime(String mime) {
        if (mime != null) mime = mime.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
        if ("application/pdf".equals(mime)) return ".pdf";
        if ("application/vnd.openxmlformats-officedocument.wordprocessingml.document".equals(mime)) return ".docx";
        if ("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet".equals(mime)) return ".xlsx";
        return "";
    }

    @PluginMethod
    public void openDocument(PluginCall call) {
        final Request request = pending;
        if (request == null || !request.id.equals(call.getString("id"))) {
            call.reject("Este documento fue reemplazado por otro.", "REPLACED");
            return;
        }
        io.execute(() -> {
            File copy = null;
            try {
                String scheme = request.uri.getScheme();
                if (!"content".equals(scheme) && !"file".equals(scheme)) {
                    call.reject("Descarga el adjunto primero y vuelve a abrirlo con ReaDoc.", "ACCESS");
                    return;
                }
                if ("file".equals(scheme)) {
                    String path = new File(request.uri.getPath()).getCanonicalPath();
                    String privateRoot = new File(getContext().getApplicationInfo().dataDir).getCanonicalPath();
                    if (path.equals(privateRoot) || path.startsWith(privateRoot + File.separator)) {
                        call.reject("No se puede abrir esa ubicación privada.", "ACCESS");
                        return;
                    }
                }
                String name = request.uri.getLastPathSegment();
                long declaredSize = -1;
                if ("content".equals(scheme)) {
                    try (Cursor c = getContext().getContentResolver().query(request.uri,
                        new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE }, null, null, null)) {
                        if (c != null && c.moveToFirst()) {
                            int n = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                            int s = c.getColumnIndex(OpenableColumns.SIZE);
                            if (n >= 0 && !c.isNull(n)) name = c.getString(n);
                            if (s >= 0 && !c.isNull(s)) declaredSize = c.getLong(s);
                        }
                    } catch (UnsupportedOperationException | IllegalArgumentException ignored) {
                        // Some attachment providers expose a stream but no metadata.
                    }
                }
                if (name == null || name.trim().isEmpty()) name = "Documento";
                name = name.replaceAll("[\\\\/\\p{Cntrl}]", "_");
                String lower = name.toLowerCase(Locale.ROOT);
                if (!lower.endsWith(".pdf") && !lower.endsWith(".docx") && !lower.endsWith(".xlsx")) {
                    if (lower.endsWith(".doc") || lower.endsWith(".xls")) {
                        call.reject("ReaDoc admite .docx, .xlsx y PDF, no .doc ni .xls antiguos.", "UNSUPPORTED");
                        return;
                    }
                    String mime = request.mime;
                    if (mime == null || extensionForMime(mime).isEmpty())
                        mime = getContext().getContentResolver().getType(request.uri);
                    String ext = extensionForMime(mime);
                    if (ext.isEmpty()) {
                        call.reject("El adjunto no es un PDF, DOCX o XLSX compatible.", "UNSUPPORTED");
                        return;
                    }
                    name += ext;
                    lower = name.toLowerCase(Locale.ROOT);
                }
                // A concrete supported MIME must agree with the selected reader.
                String mimeExtension = extensionForMime(request.mime);
                if (!mimeExtension.isEmpty() && !lower.endsWith(mimeExtension)) {
                    call.reject("El tipo del adjunto no coincide con su extensión.", "UNSUPPORTED");
                    return;
                }
                long limit = (lower.endsWith(".xlsx") ? 12 : 40) * MB;
                if (declaredSize > limit) {
                    call.reject("El adjunto supera el límite de tamaño de ReaDoc.", "TOO_LARGE");
                    return;
                }
                copy = new File(directory(), request.id + ".tmp");
                long size = 0;
                try (InputStream in = getContext().getContentResolver().openInputStream(request.uri);
                     FileOutputStream out = new FileOutputStream(copy)) {
                    if (in == null) throw new java.io.IOException("No stream");
                    byte[] buffer = new byte[32768];
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        if (Thread.currentThread().isInterrupted() || destroyed || pending != request)
                            throw new java.io.IOException("Cancelled");
                        size += read;
                        if (size > limit) {
                            copy.delete();
                            call.reject("El adjunto supera el límite de tamaño de ReaDoc.", "TOO_LARGE");
                            return;
                        }
                        out.write(buffer, 0, read);
                    }
                }
                if (size == 0) {
                    copy.delete();
                    call.reject("El adjunto está vacío. Descárgalo e inténtalo otra vez.", "CORRUPT");
                    return;
                }
                synchronized (this) {
                    if (destroyed || pending != request) {
                        copy.delete();
                        call.reject("Este documento fue reemplazado o cancelado.", "REPLACED");
                        return;
                    }
                    copies.put(request.id, copy);
                }
                JSObject result = new JSObject();
                result.put("name", name);
                result.put("size", size);
                result.put("fileUri", Uri.fromFile(copy).toString());
                call.resolve(result);
            } catch (SecurityException ex) {
                if (copy != null) copy.delete();
                call.reject("El permiso para leer el adjunto venció. Vuelve a abrirlo desde la app de origen o descárgalo en Archivos.", "ACCESS");
            } catch (Exception ex) {
                if (copy != null) copy.delete();
                call.reject("No se pudo leer el adjunto. Descárgalo y vuelve a abrirlo con ReaDoc.", "READ");
            }
        });
    }

    @PluginMethod
    public synchronized void releaseDocument(PluginCall call) {
        String id = call.getString("id");
        File copy = id == null ? null : copies.remove(id);
        if (copy != null) copy.delete();
        if (pending != null && pending.id.equals(id)) pending = null;
        call.resolve();
    }

    @Override
    protected synchronized void handleOnDestroy() {
        destroyed = true;
        pending = null;
        io.shutdownNow();
        for (File copy : copies.values()) copy.delete();
        copies.clear();
    }
}
