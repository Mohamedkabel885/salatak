package com.salatak.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * A restart or an update wipes every alarm the phone was holding. The list is kept on the phone, so
 * it is set again here without the app being opened: the adhan after a restart does not wait for
 * him to tap the icon.
 */
public class BootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null) {
            return;
        }
        String action = intent.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
                || "android.intent.action.QUICKBOOT_POWERON".equals(action)) {
            // Recomputed, not just replayed: a restart can land after a week away, and the stored
            // list may have run out. The settings are on the phone, so the week is worked out here.
            if (AlarmPlanner.plan(context) == 0) {
                AlarmStore.apply(context, AlarmStore.load(context));
            }
        }
    }
}
