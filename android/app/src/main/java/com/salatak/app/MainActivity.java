package com.salatak.app;

import android.content.res.Configuration;
import android.graphics.Color;
import android.app.Activity;
import android.graphics.drawable.ColorDrawable;
import android.view.Window;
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
        AlarmStore.noteTrace(this, "الإقلاع: بدأ");
        try {
            takeOverLongPress();
        } catch (Throwable error) {
            AlarmStore.noteTrace(this, "الإقلاع: الضغط " + error.getClass().getSimpleName());
        }
        try {
            boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                    == Configuration.UI_MODE_NIGHT_YES;
            paintSurface(night ? "#171310" : "#fbf6ea");
            AlarmStore.noteTrace(this, "الإقلاع: تم");
        } catch (Throwable error) {
            // A colour is never worth the app failing to open.
            AlarmStore.noteTrace(this, "الإقلاع: السطح " + error.getClass().getSimpleName());
        }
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
                if (type == WebView.HitTestResult.EDIT_TEXT_TYPE) {
                    return false;
                }
                // The WebView's own long press proves the finger has been still for its timeout, so
                // this is a second way into the same panel when the touch stream never reached the
                // activity at all. The rest of the second is waited out here.
                holdHandler.removeCallbacks(holdFire);
                holdArmed = true;
                // The long press has already waited its own timeout; only the rest of the half
                // second is waited here.
                holdHandler.postDelayed(holdFire, Math.max(0, HOLD_MS - 500));
                return true;
            }
        });
    }

    // Two gestures live here, both measured on the raw touch stream: the one second hold that opens
    // the ayah panel, and the sideways drag that turns the page. Neither depends on the page hearing
    // the gesture: the WebView takes a drag for a scroll and starts its own long press at about half
    // a second, and either one takes the touch stream away from the page before it can finish.
    private final Handler holdHandler = new Handler(Looper.getMainLooper());
    // A sheet is open: the page's own dialog stops the page, but the touches measured here would
    // still turn pages and open the panel behind it, so nothing is measured while it is up.
    private boolean modalOpen;
    // Just under half a second, the same number as HOLD_MS in parts/Mushaf.tsx. The two change
    // together.
    private static final long HOLD_MS = 430;
    private static final float HOLD_SLIP_DP = 28f;
    private static final float TURN_SLIP_DP = 8f;

    private float downX;
    private float downY;
    private long downAt;
    private boolean holdArmed;
    private boolean dragging;
    private boolean scrolling;
    private float dragProgress;
    private long lastTurnCall;
    private final StringBuilder trace = new StringBuilder();

    private void noteTrace(String part) {
        if (trace.length() > 0) {
            trace.append(" · ");
        }
        trace.append(part);
        AlarmStore.noteTrace(this, trace.toString());
    }

    private float dp(float value) {
        return value * getResources().getDisplayMetrics().density;
    }

    private void runJs(String script, ValueCallback<String> back) {
        WebView web = getBridge() != null ? getBridge().getWebView() : null;
        if (web == null) {
            return;
        }
        web.evaluateJavascript(script, back);
    }

    private final Runnable holdFire = new Runnable() {
        @Override
        public void run() {
            if (!holdArmed) {
                return;
            }
            holdArmed = false;
            noteTrace("المؤقت");
            // No coordinates and no hit test: the page kept the ayah it saw under the finger, and
            // it is asked for that by name. If it never saw the press, the second call opens the
            // first ayah of the page he is on, so something always appears.
            runJs(
                    "(function(){try{return window.__salatakOpenHeld&&window.__salatakOpenHeld()?'1':'0'}catch(e){return '0'}})()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if (value != null && value.contains("1")) {
                                noteTrace("الصفحة ردّت");
                                return;
                            }
                            noteTrace("احتياطي");
                            runJs("(function(){try{return window.__salatakOpenPageAyah&&window.__salatakOpenPageAyah()?'1':'0'}catch(e){return '0'}})()", null);
                        }
                    });
        }
    };

    @Override
    public boolean dispatchTouchEvent(MotionEvent event) {
        if (modalOpen) {
            // The sheet in front owns the screen: nothing behind it turns or opens.
            return super.dispatchTouchEvent(event);
        }
        int action = event.getActionMasked();
        if (action == MotionEvent.ACTION_DOWN) {
            downX = event.getX();
            downY = event.getY();
            downAt = System.currentTimeMillis();
            holdArmed = true;
            dragging = false;
            scrolling = false;
            dragProgress = 0;
            trace.setLength(0);
            noteTrace("اللمسة وصلت");
            holdHandler.removeCallbacks(holdFire);
            holdHandler.postDelayed(holdFire, HOLD_MS);
        } else if (action == MotionEvent.ACTION_MOVE) {
            float dx = event.getX() - downX;
            float dy = event.getY() - downY;
            if (!dragging && !scrolling) {
                if (Math.abs(dx) > dp(TURN_SLIP_DP) && Math.abs(dx) > Math.abs(dy)) {
                    // Sideways: this is a page turn, not a press.
                    dragging = true;
                    holdHandler.removeCallbacks(holdFire);
                    holdArmed = false;
                    lastTurnCall = 0;
                    noteTrace("سحب");
                } else if (Math.abs(dy) > dp(TURN_SLIP_DP) && Math.abs(dy) >= Math.abs(dx)) {
                    // Up and down: the page scrolls, and nothing here is a gesture of ours.
                    scrolling = true;
                    holdHandler.removeCallbacks(holdFire);
                    holdArmed = false;
                } else if (Math.abs(dx) > dp(HOLD_SLIP_DP) || Math.abs(dy) > dp(HOLD_SLIP_DP)) {
                    // A press that wandered too far to still be a press.
                    holdHandler.removeCallbacks(holdFire);
                    holdArmed = false;
                }
            }
            if (dragging) {
                WebView web = getBridge() != null ? getBridge().getWebView() : null;
                float cssWidth = web != null && web.getWidth() > 0
                        ? web.getWidth() / getResources().getDisplayMetrics().density
                        : 360f;
                dragProgress = dx / cssWidth;
                long now = System.currentTimeMillis();
                if (now - lastTurnCall > 30) {
                    lastTurnCall = now;
                    runJs("(function(){try{window.__salatakTurn&&window.__salatakTurn(" + dragProgress + ")}catch(e){}})()", null);
                }
            }
        } else if (action == MotionEvent.ACTION_UP) {
            holdHandler.removeCallbacks(holdFire);
            holdArmed = false;
            if (dragging) {
                float dx = event.getX() - downX;
                WebView web = getBridge() != null ? getBridge().getWebView() : null;
                float cssWidth = web != null && web.getWidth() > 0
                        ? web.getWidth() / getResources().getDisplayMetrics().density
                        : 360f;
                float travelled = Math.abs(dx);
                float speed = travelled / Math.max(1, System.currentTimeMillis() - downAt);
                boolean commit = Math.abs(dragProgress) > 0.45 || (speed > 0.35f && travelled > dp(24));
                noteTrace(commit ? "تقليب" : "رجوع");
                runJs("(function(){try{window.__salatakTurnRelease&&window.__salatakTurnRelease(" + (commit ? "1" : "0") + ")}catch(e){}})()", null);
                dragging = false;
            }
        } else if (action == MotionEvent.ACTION_CANCEL) {
            // A cancel with the finger still on an ayah is the WebView's own long press talking, so
            // the press keeps counting. A drag that was already a turn is closed as a return.
            if (dragging) {
                runJs("(function(){try{window.__salatakTurnRelease&&window.__salatakTurnRelease(0)}catch(e){}})()", null);
                dragging = false;
                holdHandler.removeCallbacks(holdFire);
                holdArmed = false;
            }
        }
        return super.dispatchTouchEvent(event);
    }

    /** The colour behind the page, so a frame the page has not painted is paper and not black. */
    void paintSurface(final String color) {
        final Activity self = this;
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    int parsed = Color.parseColor(color);
                    Window window = getWindow();
                    if (window != null) {
                        window.setBackgroundDrawable(new ColorDrawable(parsed));
                    }
                    WebView web = getBridge() != null ? getBridge().getWebView() : null;
                    if (web != null) {
                        web.setBackgroundColor(parsed);
                    }
                } catch (Throwable error) {
                    // The colour is a nicety; it must never be the reason the app goes down.
                    AlarmStore.noteTrace(self, "السطح: " + error.getClass().getSimpleName());
                }
            }
        });
    }

    void setModal(boolean open) {
        if (modalOpen == open) {
            return;
        }
        modalOpen = open;
        if (open) {
            // A sheet opening cancels whatever press was in flight.
            holdHandler.removeCallbacks(holdFire);
            holdArmed = false;
            dragging = false;
        }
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
