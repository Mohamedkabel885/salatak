package com.salatak.app;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.MotionEvent;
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

    // The page's own hold timer never reaches its end on the phone: the WebView starts its
    // own long press at about half a second and tells the page the touch was cancelled, so the ayah
    // panel never opened no matter how long he held. The press is measured here instead, on the raw
    // touch stream the system gives this view, and the page is asked to open the ayah under the
    // finger. One second, and a finger that travels cancels it, so an ordinary tap opens nothing.
    // Nothing is consumed: the page still gets its own taps and scrolls.
    private final Handler holdHandler = new Handler(Looper.getMainLooper());
    private float holdX;
    private float holdY;
    private boolean holdArmed;
    private static final long HOLD_MS = 1000;

    private final Runnable holdFire = new Runnable() {
        @Override
        public void run() {
            if (!holdArmed) {
                return;
            }
            holdArmed = false;
            WebView web = getBridge() != null ? getBridge().getWebView() : null;
            if (web == null) {
                return;
            }
            // The page divides these by its own pixel ratio, so they are handed over as they came.
            web.evaluateJavascript(
                    "(function(){try{window.__salatakHoldAt&&window.__salatakHoldAt("
                            + holdX + "," + holdY + ")}catch(e){}})()",
                    null);
        }
    };

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        int action = event.getActionMasked();
        if (action == MotionEvent.ACTION_DOWN) {
            holdX = event.getX();
            holdY = event.getY();
            holdArmed = true;
            holdHandler.removeCallbacks(holdFire);
            holdHandler.postDelayed(holdFire, HOLD_MS);
        } else if (action == MotionEvent.ACTION_MOVE) {
            if (holdArmed) {
                float slip = 16f * getResources().getDisplayMetrics().density;
                float dx = event.getX() - holdX;
                float dy = event.getY() - holdY;
                if (dx * dx + dy * dy > slip * slip) {
                    // The finger travelled: this is a scroll, not a press.
                    holdHandler.removeCallbacks(holdFire);
                    holdArmed = false;
                }
            }
        } else if (action == MotionEvent.ACTION_UP) {
            holdHandler.removeCallbacks(holdFire);
            holdArmed = false;
        } else if (action == MotionEvent.ACTION_CANCEL) {
            // A cancel with the finger still on an ayah is the WebView's own long press talking.
            // The press keeps counting unless the finger actually travelled, which is what makes
            // the gesture survive the very thing that was killing it.
        }
        return super.dispatchTouchEvent(event);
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
