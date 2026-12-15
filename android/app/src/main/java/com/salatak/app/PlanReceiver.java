package com.salatak.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The daily re-plan: it recomputes the week from the saved settings without any page running. */
public class PlanReceiver extends BroadcastReceiver {

    public static final String ACTION_PLAN = "com.salatak.app.PLAN";

    @Override
    public void onReceive(Context context, Intent intent) {
        AlarmPlanner.plan(context);
    }
}
