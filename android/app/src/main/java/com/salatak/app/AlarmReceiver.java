package com.salatak.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.content.ContextCompat;

/** The alarm itself: it wakes the adhan service, which is what keeps running with the app closed. */
public class AlarmReceiver extends BroadcastReceiver {

    public static final String ACTION_ALARM = "com.salatak.app.ALARM";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) {
            return;
        }
        Intent service = new Intent(context, AdhanService.class);
        service.setAction(AdhanService.ACTION_START);
        service.putExtra("label", intent.getStringExtra("label"));
        service.putExtra("adhan", intent.getStringExtra("adhan"));
        service.putExtra("dua", intent.getStringExtra("dua"));
        service.putExtra("text", intent.getStringExtra("text"));
        service.putExtra("at", intent.getLongExtra("at", 0L));
        ContextCompat.startForegroundService(context, service);
    }
}
