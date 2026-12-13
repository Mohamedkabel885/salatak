package com.salatak.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The button on the notification: stop the adhan. */
public class ActionReceiver extends BroadcastReceiver {

    public static final String ACTION_STOP = "com.salatak.app.STOP";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) {
            return;
        }
        Intent service = new Intent(context, AdhanService.class);
        service.setAction(AdhanService.ACTION_STOP);
        context.startService(service);
    }
}
