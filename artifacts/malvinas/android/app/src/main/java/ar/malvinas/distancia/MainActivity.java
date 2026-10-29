package ar.malvinas.distancia;

import com.getcapacitor.BridgeActivity;
import android.os.Bundle;

public class MainActivity extends BridgeActivity {
    private StoreUpdateChecker updateChecker;
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ShareDirectPlugin.class);
        registerPlugin(LocationSettingsPlugin.class);
        super.onCreate(savedInstanceState);
        updateChecker = new StoreUpdateChecker(this);
    }

    @Override
    public void onStart() {
        super.onStart();
        if (updateChecker != null) updateChecker.beginOpening();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus && updateChecker != null) updateChecker.check();
    }
}
