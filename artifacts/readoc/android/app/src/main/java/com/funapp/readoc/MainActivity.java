package com.funapp.readoc;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(IncomingDocumentsPlugin.class);
        registerPlugin(DocumentPrintPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
