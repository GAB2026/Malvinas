package ar.malvinas.distancia;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.util.Log;
import android.widget.Toast;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.install.model.UpdateAvailability;

/** Ask Google Play for this account's available version, never scrape store HTML. */
final class StoreUpdateChecker {
    private final Activity activity;
    private boolean checking;
    private int promptedVersion = -1;
    private AlertDialog dialog;

    StoreUpdateChecker(Activity activity) {
        this.activity = activity;
    }

    void beginOpening() {
        promptedVersion = -1;
    }

    void check() {
        if (checking || activity.isFinishing() || activity.isDestroyed()) return;
        checking = true;
        AppUpdateManagerFactory.create(activity).getAppUpdateInfo()
            .addOnSuccessListener(info -> {
                checking = false;
                if (activity.isFinishing() || activity.isDestroyed()
                    || !activity.hasWindowFocus()
                    || info.updateAvailability() != UpdateAvailability.UPDATE_AVAILABLE
                    || info.availableVersionCode() == promptedVersion
                    || (dialog != null && dialog.isShowing())) return;
                promptedVersion = info.availableVersionCode();
                dialog = new AlertDialog.Builder(activity)
                    .setTitle("Nueva versión disponible")
                    .setMessage("Hay una actualización de Distancia a Las Malvinas. "
                        + "Abrí Google Play para actualizarla.")
                    .setNegativeButton("Más tarde", (d, which) -> {})
                    .setPositiveButton("Ir a Google Play", (d, which) -> openStore())
                    .show();
            })
            .addOnFailureListener(error -> {
                checking = false;
                // Offline / non-Play installations must remain usable.
                Log.w("MalvinasUpdate", "No se pudo comprobar la actualización con Google Play", error);
            });
    }

    private void openStore() {
        String id = activity.getPackageName();
        try {
            activity.startActivity(new Intent(Intent.ACTION_VIEW,
                Uri.parse("market://details?id=" + id)).setPackage("com.android.vending"));
        } catch (ActivityNotFoundException missingPlay) {
            try {
                activity.startActivity(new Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://play.google.com/store/apps/details?id=" + id)));
            } catch (ActivityNotFoundException missingBrowser) {
                Toast.makeText(activity, "No se pudo abrir Google Play en este dispositivo.",
                    Toast.LENGTH_LONG).show();
            }
        }
    }
}
