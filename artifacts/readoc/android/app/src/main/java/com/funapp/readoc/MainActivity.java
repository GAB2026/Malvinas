package com.funapp.readoc;

import android.os.Bundle;
import android.content.Intent;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(IncomingDocumentsPlugin.class);
        registerPlugin(DocumentPrintPlugin.class);
        super.onCreate(savedInstanceState);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        // Keep the latest attachment if Android later recreates this activity.
        if (intent != null) setIntent(intent);
        super.onNewIntent(intent);
    }
}
