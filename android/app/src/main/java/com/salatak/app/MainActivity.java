package com.salatak.app;

import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // The native side of the app: the prayer alarms, the adhan that plays with the app
        // closed, and the notification actions. Everything else is the same web build.
        registerPlugin(SalatakPlugin.class);
        super.onCreate(savedInstanceState);
    }

    // The back press belongs to the app first. The web side answers with one step back: the sheet
    // in front of him closes, the reading page is left, the screen before this one comes back. Only
    // when it has nowhere left to go does the app step aside, and it keeps the session in the
    // background instead of closing it.
    @Override
    public void onBackPressed() {
        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web == null) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript(
                "(function(){try{return window.__salatakBack&&window.__salatakBack()?'1':'0'}catch(e){return '0'}})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (value == null || !value.contains("1")) {
                            moveTaskToBack(true);
                        }
                    }
                });
    }
}
