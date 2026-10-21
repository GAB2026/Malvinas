package com.funapp.readoc;

import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.graphics.pdf.PdfRenderer;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.util.Base64;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.util.UUID;

@CapacitorPlugin(name = "DocumentPrint")
public class DocumentPrintPlugin extends Plugin {
    private File pendingPdf;
    private String pendingId;
    private long expectedSize;
    private WebView printView;
    private volatile boolean printing;

    private void clearPending() {
        if (pendingPdf != null) pendingPdf.delete();
        pendingPdf = null;
        pendingId = null;
    }

    @PluginMethod
    public synchronized void beginPdf(PluginCall call) {
        long size = call.getInt("size", 0);
        if (size < 1 || size > 40 * 1024 * 1024 || printing) {
            call.reject("No se puede preparar el PDF para imprimir."); return;
        }
        clearPending();
        try {
            pendingPdf = File.createTempFile("readoc-print-", ".pdf", getContext().getCacheDir());
            pendingId = UUID.randomUUID().toString();
            expectedSize = size;
            JSObject out = new JSObject();
            out.put("id", pendingId);
            call.resolve(out);
        } catch (Exception e) { clearPending(); call.reject("No se pudo preparar la impresión."); }
    }

    @PluginMethod
    public synchronized void appendPdf(PluginCall call) {
        if (pendingId == null || !pendingId.equals(call.getString("id"))) {
            call.reject("La impresión ya no está disponible."); return;
        }
        try {
            String encoded = call.getString("data", "");
            if (encoded.length() > 360000) throw new Exception("chunk");
            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            if (pendingPdf.length() + bytes.length > expectedSize) throw new Exception("size");
            try (FileOutputStream stream = new FileOutputStream(pendingPdf, true)) { stream.write(bytes); }
            call.resolve();
        } catch (Exception e) { clearPending(); call.reject("No se pudo preparar el PDF."); }
    }

    @PluginMethod
    public synchronized void cancelPdf(PluginCall call) {
        if (pendingId != null && pendingId.equals(call.getString("id"))) clearPending();
        call.resolve();
    }

    @PluginMethod
    public synchronized void printPdf(PluginCall call) {
        if (printing || pendingPdf == null || pendingPdf.length() != expectedSize
            || pendingId == null || !pendingId.equals(call.getString("id"))) {
            call.reject("El PDF no está listo para imprimir."); return;
        }
        final File pdf = pendingPdf;
        pendingPdf = null;
        pendingId = null;
        printing = true;
        String name = call.getString("name", "Documento");
        getActivity().runOnUiThread(() -> {
            try {
                final int pageCount;
                try (ParcelFileDescriptor descriptor = ParcelFileDescriptor.open(pdf, ParcelFileDescriptor.MODE_READ_ONLY);
                     PdfRenderer renderer = new PdfRenderer(descriptor)) {
                    pageCount = renderer.getPageCount();
                }
                PrintManager manager = (PrintManager) getContext().getSystemService(android.content.Context.PRINT_SERVICE);
                if (manager == null) throw new Exception("unavailable");
                manager.print(name, new PrintDocumentAdapter() {
                    @Override public void onLayout(PrintAttributes oldAttrs, PrintAttributes attrs,
                        CancellationSignal signal, LayoutResultCallback callback, Bundle extras) {
                        if (signal.isCanceled()) { callback.onLayoutCancelled(); return; }
                        callback.onLayoutFinished(new PrintDocumentInfo.Builder(name)
                            .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                            .setPageCount(pageCount).build(), true);
                    }
                    @Override public void onWrite(PageRange[] pages, ParcelFileDescriptor destination,
                        CancellationSignal signal, WriteResultCallback callback) {
                        // The print spooler applies the user's page selection to this complete PDF.
                        new Thread(() -> {
                            try (FileInputStream input = new FileInputStream(pdf);
                                 FileOutputStream output = new FileOutputStream(destination.getFileDescriptor())) {
                                byte[] buffer = new byte[32768];
                                int count;
                                while ((count = input.read(buffer)) != -1) {
                                    if (signal.isCanceled()) { callback.onWriteCancelled(); return; }
                                    output.write(buffer, 0, count);
                                }
                                callback.onWriteFinished(new PageRange[] { PageRange.ALL_PAGES });
                            } catch (Exception e) { callback.onWriteFailed("No se pudo imprimir el PDF."); }
                        }, "readoc-print").start();
                    }
                    @Override public void onFinish() { pdf.delete(); printing = false; }
                }, new PrintAttributes.Builder().build());
                call.resolve();
            } catch (Exception e) {
                pdf.delete(); printing = false;
                call.reject("No se pudo abrir el servicio de impresión de Android.");
            }
        });
    }

    @PluginMethod
    public void printHtml(PluginCall call) {
        String html = call.getString("html", "");
        if (printing || html.isEmpty() || html.length() > 24 * 1024 * 1024) {
            call.reject("No se puede imprimir este documento. Puede ser demasiado grande."); return;
        }
        printing = true;
        String name = call.getString("name", "Documento");
        getActivity().runOnUiThread(() -> {
            try {
                printView = new WebView(getActivity());
                printView.getSettings().setJavaScriptEnabled(false);
                printView.getSettings().setAllowFileAccess(false);
                printView.getSettings().setAllowContentAccess(false);
                printView.getSettings().setBlockNetworkLoads(true);
                printView.setWebViewClient(new WebViewClient() {
                    boolean started;
                    @Override public void onPageFinished(WebView view, String url) {
                        if (started) return;
                        started = true;
                        try {
                            PrintManager manager = (PrintManager) getContext().getSystemService(android.content.Context.PRINT_SERVICE);
                            if (manager == null) throw new Exception("unavailable");
                            PrintDocumentAdapter delegate = view.createPrintDocumentAdapter(name);
                            manager.print(name, new PrintDocumentAdapter() {
                                @Override public void onStart() { delegate.onStart(); }
                                @Override public void onLayout(PrintAttributes oldA, PrintAttributes newA,
                                    CancellationSignal s, LayoutResultCallback cb, Bundle extras) {
                                    delegate.onLayout(oldA, newA, s, cb, extras);
                                }
                                @Override public void onWrite(PageRange[] ranges, ParcelFileDescriptor dest,
                                    CancellationSignal s, WriteResultCallback cb) { delegate.onWrite(ranges, dest, s, cb); }
                                @Override public void onFinish() { delegate.onFinish(); destroyPrintView(); }
                            }, new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                            call.resolve();
                        } catch (Exception e) {
                            destroyPrintView(); call.reject("No se pudo abrir el servicio de impresión de Android.");
                        }
                    }
                });
                printView.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
            } catch (Exception e) { destroyPrintView(); call.reject("No se pudo preparar la impresión."); }
        });
    }

    private void destroyPrintView() {
        if (printView != null) { printView.destroy(); printView = null; }
        printing = false;
    }

    @Override protected void handleOnDestroy() {
        clearPending();
        getActivity().runOnUiThread(this::destroyPrintView);
    }
}
