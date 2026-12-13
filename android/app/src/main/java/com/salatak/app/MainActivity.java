package com.salatak.app;

import android.os.Bundle;
import android.view.View;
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
        takeOverLongPress();
    }

    // The WebView's own long press used to run before the page did: on his phone a two second
    // press on an ayah brought up Android's copy and paste menu and the reading page never heard
    // the press, so the panel behind it never opened. The page has its own two second hold, so the
    // system one is taken away here. A text field keeps it, because that is where he may paste.
    private void takeOverLongPress() {
        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web == null) return;
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        web.setOnLongClickListener(new View.OnLongClickListener() {
            @Override
            public boolean onLongClick(View view) {
                WebView.HitTestResult hit = view instanceof WebView
                        ? ((WebView) view).getHitTestResult()
                        : null;
                int type = hit != null ? hit.getType() : WebView.HitTestResult.UNKNOWN_TYPE;
                return type != WebView.HitTestResult.EDIT_TEXT_TYPE;
            }
        });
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
