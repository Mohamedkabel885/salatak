package com.salatak.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The button on the notification: stop the adhan. */
public class ActionReceiver extends BroadcastReceiver {

    public static final String ACTION_STOP = "com.salatak.app.STOP";
    /** The button that offers to play the adhan again once it has finished or was muted. */
    public static final String ACTION_LISTEN = "com.salatak.app.LISTEN";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) {
            return;
        }
        if (ACTION_LISTEN.equals(intent.getAction())) {
            // «استماع»: play the same adhan again, out of the file the service wrote down when it
            // last ran. Nothing in the page is involved, so it works with the app closed.
            Intent again = new Intent(context, AdhanService.class);
            again.setAction(AdhanService.ACTION_START);
            try {
                android.content.SharedPreferences prefs = context.getSharedPreferences("salatak_adhan", Context.MODE_PRIVATE);
                again.putExtra("label", prefs.getString("label", ""));
                again.putExtra("adhan", prefs.getString("adhan", ""));
            } catch (Exception ignored) {
                // with nothing written down there is nothing to replay
            }
            if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                context.startForegroundService(again);
            } else {
                context.startService(again);
            }
            return;
        }
        // Stopping the service takes the notification and the sound down together, and it is the
        // one way to do it from the background that the system always allows.
        context.stopService(new Intent(context, AdhanService.class));
    }
}
