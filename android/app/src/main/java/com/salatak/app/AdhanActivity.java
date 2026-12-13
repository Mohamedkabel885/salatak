package com.salatak.app;

import android.app.Activity;
import android.content.Intent;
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

        Button listen = new Button(this);
        listen.setText("اسمع");
        listen.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        listen.setTextColor(SURFACE);
        listen.setBackgroundColor(TEAL);
        listen.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View view) {
                // He accepted it: the sound stays, the screen goes.
                finish();
            }
        });
        LinearLayout.LayoutParams listenParams = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(64));
        listenParams.topMargin = dp(36);
        root.addView(listen, listenParams);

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
                LinearLayout.LayoutParams.MATCH_PARENT, dp(56));
        stopParams.topMargin = dp(12);
        root.addView(stop, stopParams);

        setContentView(root);
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void stopAdhan() {
        stopService(new Intent(this, AdhanService.class));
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
