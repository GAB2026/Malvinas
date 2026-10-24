package com.funapp.warm;

import android.app.AlertDialog;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.webkit.WebView;
import android.widget.Toast;

/**
 * Sideload-only graphics comparison. This source set is not packaged in normal
 * releases. Heating algorithms, pinning and lifecycle are inherited unchanged.
 */
public class WarmDiagnosticActivity extends MainActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        bridge.getWebView().post(this::showGraphicsChoice);
    }

    private void showGraphicsChoice() {
        if (isFinishing() || isDestroyed()) return;
        new AlertDialog.Builder(this)
            .setTitle("Warmie Prueba · gráficos 1")
            .setMessage(
                "APK de diagnóstico, separada de Warmie de Google Play.\n\n"
                + "Primero probá COMPATIBLE. Después cerrá la app por completo, "
                + "volvé a abrirla y probá NORMAL.\n\n"
                + "Solo cambia cómo se dibuja la pantalla; los cálculos de calor "
                + "y el anclaje son los mismos. El rendimiento puede variar.\n\n"
                + "No realices compras en esta app de prueba.")
            .setPositiveButton("Compatible", (dialog, which) -> applyGraphicsMode(true))
            .setNegativeButton("Normal", (dialog, which) -> applyGraphicsMode(false))
            .setNeutralButton("Datos del teléfono", (dialog, which) -> showDeviceInfo())
            .setCancelable(false)
            .show();
    }

    private void applyGraphicsMode(boolean software) {
        WebView webView = bridge.getWebView();
        webView.setLayerType(
            software ? View.LAYER_TYPE_SOFTWARE : View.LAYER_TYPE_NONE, null);
        String mode = software ? "COMPATIBLE" : "NORMAL";
        Log.i("WarmieGraphicsTest", "mode=" + mode + "\n" + deviceInfo());
        Toast.makeText(this, "Warmie Prueba · modo " + mode, Toast.LENGTH_LONG).show();
    }

    private String deviceInfo() {
        String webViewVersion = "No disponible";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            PackageInfo provider = WebView.getCurrentWebViewPackage();
            if (provider != null) {
                webViewVersion = provider.packageName + " · " + provider.versionName;
            }
        }
        return "Prueba gráfica 1 · base Warmie 3.54.31 / 102\n"
            + Build.MANUFACTURER + " " + Build.MODEL + "\n"
            + "Android " + Build.VERSION.RELEASE + " · API " + Build.VERSION.SDK_INT + "\n"
            + "WebView: " + webViewVersion;
    }

    private void showDeviceInfo() {
        new AlertDialog.Builder(this)
            .setTitle("Datos de diagnóstico")
            .setMessage(deviceInfo())
            .setPositiveButton("Volver", (dialog, which) -> showGraphicsChoice())
            .setCancelable(false)
            .show();
    }
}
