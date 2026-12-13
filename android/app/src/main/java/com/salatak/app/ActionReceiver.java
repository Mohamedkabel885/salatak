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
        // Stopping the service takes the notification and the sound down together, and it is the
        // one way to do it from the background that the system always allows.
        context.stopService(new Intent(context, AdhanService.class));
    }
}
