package com.salatak.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The buttons on the notification: prayed, and stop the adhan. */
public class ActionReceiver extends BroadcastReceiver {

    public static final String ACTION_DONE = "com.salatak.app.DONE";
    public static final String ACTION_STOP = "com.salatak.app.STOP";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) {
            return;
        }
        String action = intent.getAction();
        Intent service = new Intent(context, AdhanService.class);
        service.setAction(AdhanService.ACTION_STOP);
        context.startService(service);
        if (ACTION_DONE.equals(action)) {
            // The web side hears this when it is next open, so the tick lands where he can see it.
            Intent noted = new Intent(SalatakPlugin.ACTION_MARKED);
            noted.setPackage(context.getPackageName());
            noted.putExtra("label", intent.getStringExtra("label"));
            context.sendBroadcast(noted);
        }
    }
}
