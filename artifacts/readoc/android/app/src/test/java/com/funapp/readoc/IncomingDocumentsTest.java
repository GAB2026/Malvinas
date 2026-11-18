package com.funapp.readoc;

import static org.junit.Assert.*;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.ClipData;
import android.content.pm.PackageManager;
import android.content.pm.ProviderInfo;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import java.io.File;
import java.io.FileNotFoundException;
import java.nio.file.Files;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowContentResolver;

/** Exercises real ContentResolver reads without granting storage/network permissions. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 35)
public class IncomingDocumentsTest {
    private static final String PDF = "application/pdf";
    private static final String DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    private static final String XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    private TestPlugin plugin;
    private AttachmentProvider provider;

    static final class TestPlugin extends IncomingDocumentsPlugin {
        JSObject lastEvent;
        @Override public Context getContext() { return RuntimeEnvironment.getApplication(); }
        @Override protected void notifyListeners(String event, JSObject data, boolean retain) { lastEvent = data; }
    }

    static final class Call extends PluginCall {
        final CountDownLatch done = new CountDownLatch(1);
        JSObject result;
        String code;
        String message;
        Call(String id) { super(null, "IncomingDocuments", "test", "test", new JSObject().put("id", id)); }
        @Override public void resolve(JSObject value) { result = value; done.countDown(); }
        @Override public void resolve() { done.countDown(); }
        @Override public void reject(String msg, String errorCode, Exception ex, JSObject data) {
            message = msg; code = errorCode; done.countDown();
        }
        Call await() throws Exception {
            assertTrue("Native call did not finish", done.await(10, TimeUnit.SECONDS));
            return this;
        }
    }

    public static final class AttachmentProvider extends ContentProvider {
        File source;
        String name = "adjunto.pdf";
        String mime = PDF;
        long size = 8;
        boolean denied;
        boolean missing;
        boolean noMetadata;
        @Override public boolean onCreate() { return true; }
        @Override public String getType(Uri uri) { return mime; }
        @Override public Cursor query(Uri uri, String[] projection, String selection, String[] args, String order) {
            if (denied) throw new SecurityException("Grant expired");
            if (noMetadata) throw new UnsupportedOperationException("No metadata");
            MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
            c.addRow(new Object[]{name, size < 0 ? null : size});
            return c;
        }
        @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
            assertEquals("Original must be opened read-only", "r", mode);
            if (denied) throw new SecurityException("Grant expired");
            if (missing) throw new FileNotFoundException("Attachment removed");
            return ParcelFileDescriptor.open(source, ParcelFileDescriptor.MODE_READ_ONLY);
        }
        @Override public Uri insert(Uri uri, ContentValues values) { throw new AssertionError("No writes"); }
        @Override public int delete(Uri uri, String where, String[] args) { throw new AssertionError("No deletes"); }
        @Override public int update(Uri uri, ContentValues values, String where, String[] args) { throw new AssertionError("No writes"); }
    }

    @Before public void setup() throws Exception {
        provider = new AttachmentProvider();
        provider.source = File.createTempFile("original", ".pdf", RuntimeEnvironment.getApplication().getCacheDir());
        Files.write(provider.source.toPath(), "%PDF-1.7".getBytes());
        ProviderInfo info = new ProviderInfo();
        info.authority = "attachments.test";
        provider.attachInfo(RuntimeEnvironment.getApplication(), info);
        ShadowContentResolver.registerProviderInternal("attachments.test", provider);
        plugin = new TestPlugin();
        plugin.load();
    }
    @After public void cleanup() { plugin.handleOnDestroy(); provider.source.delete(); }

    private String receive(String action, String mime) {
        Uri uri = Uri.parse("content://attachments.test/opaque/42");
        Intent intent = new Intent(action).setType(mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        if (Intent.ACTION_VIEW.equals(action)) intent.setDataAndType(uri, mime);
        else intent.putExtra(Intent.EXTRA_STREAM, uri);
        plugin.handleOnNewIntent(intent);
        return plugin.lastEvent.getString("id");
    }
    private Call open(String id) throws Exception {
        Call call = new Call(id); plugin.openDocument(call); return call.await();
    }
    private void release(String id) throws Exception {
        Call call = new Call(id); plugin.releaseDocument(call); call.await();
    }
    private void noCopies() {
        File directory = new File(plugin.getContext().getCacheDir(), "incoming-documents");
        assertEquals(0, directory.list().length);
    }

    @Test public void coldLaunchPendingAndWarmIntentAreDistinct() throws Exception {
        String cold = receive(Intent.ACTION_VIEW, PDF);
        Call pending = new Call(null); plugin.getPending(pending);
        assertEquals(cold, pending.await().result.getString("id"));
        Call first = open(cold);
        assertNull(first.code);
        assertEquals(8, first.result.getLong("size"));
        File copy = new File(Uri.parse(first.result.getString("fileUri")).getPath());
        assertArrayEquals(Files.readAllBytes(provider.source.toPath()), Files.readAllBytes(copy.toPath()));
        release(cold);
        assertFalse(copy.exists());
        String warm = receive(Intent.ACTION_VIEW, PDF);
        assertNotEquals(cold, warm);
        assertNull(open(warm).code);
        release(warm);
        assertEquals("%PDF-1.7", new String(Files.readAllBytes(provider.source.toPath()), java.nio.charset.StandardCharsets.UTF_8));
        noCopies();
    }

    @Test public void shareAndClipDataUseTheSameReadOnlyImport() throws Exception {
        for (String mime : new String[]{PDF, DOCX, XLSX}) {
            provider.name = "Documento";
            provider.mime = mime;
            String id = receive(Intent.ACTION_SEND, mime);
            assertTrue(open(id).result.getString("name").contains("."));
            release(id);
        }
        Intent clip = new Intent(Intent.ACTION_SEND).setType(PDF);
        clip.setClipData(ClipData.newRawUri("attachment", Uri.parse("content://attachments.test/42")));
        plugin.handleOnNewIntent(clip);
        String id = plugin.lastEvent.getString("id");
        assertNull(open(id).code);
        release(id);
        noCopies();
    }

    @Test public void expiredGrantExplainsHowToRecover() throws Exception {
        provider.denied = true;
        String id = receive(Intent.ACTION_VIEW, PDF);
        Call call = open(id);
        assertEquals("ACCESS", call.code);
        assertTrue(call.message.contains("permiso"));
        release(id);
        noCopies();
    }

    @Test public void unavailableAttachmentHasAnActionableError() throws Exception {
        provider.missing = true;
        String id = receive(Intent.ACTION_VIEW, PDF);
        Call call = open(id);
        assertEquals("READ", call.code);
        assertTrue(call.message.contains("Descárgalo"));
        release(id);
        noCopies();
    }

    @Test public void providerWithoutMetadataStillOpensByMime() throws Exception {
        provider.noMetadata = true;
        String id = receive(Intent.ACTION_VIEW, PDF);
        assertEquals("42.pdf", open(id).result.getString("name"));
        release(id);
    }

    @Test public void legacyMismatchedEmptyAndOversizedFilesAreRejected() throws Exception {
        provider.name = "viejo.xls";
        assertEquals("UNSUPPORTED", open(receive(Intent.ACTION_VIEW, XLSX)).code);
        provider.name = "renombrado.docx";
        assertEquals("UNSUPPORTED", open(receive(Intent.ACTION_VIEW, PDF)).code);
        provider.name = "grande.xlsx";
        provider.size = 12 * 1024 * 1024 + 1;
        assertEquals("TOO_LARGE", open(receive(Intent.ACTION_VIEW, XLSX)).code);
        provider.name = "vacio.pdf";
        provider.size = 0;
        Files.write(provider.source.toPath(), new byte[0]);
        assertEquals("CORRUPT", open(receive(Intent.ACTION_VIEW, PDF)).code);
        noCopies();
    }

    @Test public void unknownOrFalseSizeCannotBypassTheStreamingLimit() throws Exception {
        provider.name = "grande.xlsx";
        Files.write(provider.source.toPath(), new byte[12 * 1024 * 1024 + 1]);
        for (long size : new long[]{-1, 1}) {
            provider.size = size;
            String id = receive(Intent.ACTION_VIEW, XLSX);
            assertEquals("TOO_LARGE", open(id).code);
            release(id);
            noCopies();
        }
    }

    @Test public void replacedOrReleasedIdsCannotBeReopened() throws Exception {
        String first = receive(Intent.ACTION_VIEW, PDF);
        String second = receive(Intent.ACTION_VIEW, PDF);
        assertEquals("REPLACED", open(first).code);
        release(second);
        assertEquals("REPLACED", open(second).code);
        noCopies();
    }

    @Test public void networkAndPrivateFileLocationsAreNotReadable() throws Exception {
        for (Uri uri : new Uri[]{Uri.parse("https://example.org/doc.pdf"),
                Uri.fromFile(new File(plugin.getContext().getApplicationInfo().dataDir, "private.pdf"))}) {
            plugin.handleOnNewIntent(new Intent(Intent.ACTION_VIEW).setDataAndType(uri, PDF));
            assertEquals("ACCESS", open(plugin.lastEvent.getString("id")).code);
        }
        noCopies();
    }

    @Test public void manifestResolvesOnlyDocumentIntentsWithoutBroadPermissions() throws Exception {
        Context context = plugin.getContext();
        PackageManager pm = context.getPackageManager();
        for (String mime : new String[]{PDF, DOCX, XLSX}) {
            Intent view = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(Uri.parse("content://attachments.test/42"), mime)
                .addCategory(Intent.CATEGORY_DEFAULT).setPackage(context.getPackageName());
            assertFalse("Missing VIEW filter for " + mime, pm.queryIntentActivities(view, 0).isEmpty());
            Intent send = new Intent(Intent.ACTION_SEND).setType(mime)
                .addCategory(Intent.CATEGORY_DEFAULT).setPackage(context.getPackageName());
            assertFalse("Missing SEND filter for " + mime, pm.queryIntentActivities(send, 0).isEmpty());
        }
        Intent generic = new Intent(Intent.ACTION_VIEW)
            .setDataAndType(Uri.parse("content://attachments.test/opaque/42"), "application/octet-stream")
            .addCategory(Intent.CATEGORY_DEFAULT).setPackage(context.getPackageName());
        assertFalse("Generic MIME with an opaque URI must reach validation", pm.queryIntentActivities(generic, 0).isEmpty());
        Intent web = new Intent(Intent.ACTION_VIEW).setDataAndType(Uri.parse("https://example.org/a.pdf"), PDF)
            .setPackage(context.getPackageName());
        assertTrue(pm.queryIntentActivities(web, 0).isEmpty());
        String[] permissions = pm.getPackageInfo(context.getPackageName(), PackageManager.GET_PERMISSIONS).requestedPermissions;
        if (permissions != null) for (String permission : permissions)
            assertFalse(permission, permission.equals("android.permission.INTERNET") ||
                permission.contains("STORAGE") || permission.startsWith("android.permission.READ_MEDIA"));
    }
}
