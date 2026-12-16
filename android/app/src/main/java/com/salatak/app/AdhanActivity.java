package com.salatak.app;

import android.app.Activity;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Handler;
import android.os.Looper;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * The adhan, over whatever he had open. It comes up from the alarm itself, so it has to be able to
 * stand on its own without the web build behind it: the prayer's name, and the two answers to it.
 * Either volume key stops the sound, which is the way a phone answers an alarm.
 */
public class AdhanActivity extends Activity {

    // The same deep surface and teal the app uses in the dark theme, so the screen is not a
    // different app for one minute.
    private static final int SURFACE = Color.rgb(11, 21, 18);
    private static final int INK = Color.rgb(242, 245, 240);
    private static final int TEAL = Color.rgb(45, 145, 122);

    private TextView title;
    /** The longest a full-screen adhan can stay up, whatever happens to the sound. */
    private static final long MAX_MS = 5L * 60L * 1000L;

    // The screen exists for as long as the adhan does. When the sound ends - finished, muted with
    // the volume keys, stopped from the notification - it goes, and he is left wherever he was.
    private final BroadcastReceiver ended = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            finish();
        }
    };
    private boolean watching;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        String label = getIntent() != null ? getIntent().getStringExtra("label") : null;

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(SURFACE);
        int pad = dp(28);
        root.setPadding(pad, pad, pad, pad);

        TextView small = new TextView(this);
        small.setText("حان وقت الصلاة");
        small.setTextColor(TEAL);
        small.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        small.setGravity(Gravity.CENTER);
        root.addView(small);

        title = new TextView(this);
        title.setText(label == null || label.isEmpty() ? "الأذان" : label);
        title.setTextColor(INK);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 44);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        titleParams.topMargin = dp(18);
        root.addView(title, titleParams);

        Button stop = new Button(this);
        stop.setText("إيقاف");
        stop.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        stop.setTextColor(INK);
        stop.setBackgroundColor(Color.rgb(26, 40, 36));
        stop.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                stopAdhan();
                finish();
            }
        });
        LinearLayout.LayoutParams stopParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(64));
        stopParams.topMargin = dp(36);
        root.addView(stop, stopParams);

        setContentView(root);
        // The screen belongs to the adhan and to nothing else: if the service goes without saying
        // so, this still closes rather than sitting over his phone with no sound behind it.
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override
            public void run() {
                finish();
            }
        }, MAX_MS);
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (!watching) {
            watching = true;
            IntentFilter filter = new IntentFilter(AdhanService.ACTION_ENDED);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(ended, filter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(ended, filter);
            }
        }
    }

    @Override
    protected void onStop() {
        if (watching) {
            watching = false;
            try {
                unregisterReceiver(ended);
            } catch (Exception ignored) {
                // already gone
            }
        }
        super.onStop();
    }

    @Override
    protected void onResume() {
        super.onResume();
        // A screen that arrives after the sound has already stopped has nothing to say: it closes
        // itself rather than sitting over the app until he dismisses it.
        if (!AdhanService.RINGING) {
            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                @Override
                public void run() {
                    if (!AdhanService.RINGING && !isFinishing()) finish();
                }
            }, 1200);
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void stopAdhan() {
        stopService(new Intent(this, AdhanService.class));
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        int code = event.getKeyCode();
        if (code == KeyEvent.KEYCODE_VOLUME_UP || code == KeyEvent.KEYCODE_VOLUME_DOWN) {
            // Caught here and not only in onKeyDown: this runs before the window hands the key on,
            // so the press stops the adhan even if something else would have taken it first.
            if (event.getAction() == KeyEvent.ACTION_DOWN) {
                stopAdhan();
                finish();
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_VOLUME_UP || keyCode == KeyEvent.KEYCODE_VOLUME_DOWN) {
            // Either volume key stops the adhan, the way it stops an alarm on any phone.
            stopAdhan();
            finish();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
