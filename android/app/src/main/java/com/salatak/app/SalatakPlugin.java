package com.salatak.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

/**
 * The bridge the web app calls: it hands over the prayer times it already works out, and this side
 * turns each one into an exact alarm that survives the app being closed.
 */
@CapacitorPlugin(name = "Salatak")
public class SalatakPlugin extends Plugin {

    public static final String ACTION_MARKED = "com.salatak.app.MARKED";
    private static final int BASE_REQUEST = 1100;
    private static final int MAX_ALARMS = 24;

    @PluginMethod
    public void schedule(PluginCall call) {
        Context context = getContext();
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) {
            call.reject("no alarm service");
            return;
        }
        cancelAll(context, manager);
        JSArray alarms = call.getArray("alarms");
        if (alarms != null) {
            for (int i = 0; i < alarms.length() && i < MAX_ALARMS; i++) {
                JSONObject item = alarms.optJSONObject(i);
                if (item == null) {
                    continue;
                }
                long at = item.optLong("at", 0L);
                if (at <= 0L) {
                    continue;
                }
                String label = item.optString("label", "");
                String adhan = item.optString("adhan", "");
                Intent intent = new Intent(context, AlarmReceiver.class);
                intent.setAction(AlarmReceiver.ACTION_ALARM);
                intent.putExtra("label", label);
                intent.putExtra("adhan", adhan);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
                PendingIntent pending = PendingIntent.getBroadcast(context, BASE_REQUEST + i, intent, flags);
                Intent show = new Intent(context, MainActivity.class);
                PendingIntent showIntent = PendingIntent.getActivity(context, BASE_REQUEST + i, show, flags);
                AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(at, showIntent);
                manager.setAlarmClock(info, pending);
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        Context context = getContext();
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager != null) {
            cancelAll(context, manager);
        }
        call.resolve();
    }

    /** Whether the phone lets this app set exact alarms; the web side asks before promising one. */
    @PluginMethod
    public void canScheduleExact(PluginCall call) {
        boolean allowed = true;
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.S) {
            AlarmManager manager = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
            allowed = manager != null && manager.canScheduleExactAlarms();
        }
        call.resolve(new com.getcapacitor.JSObject().put("allowed", allowed));
    }


    /**
     * What the phone currently allows: whether the app is exempt from battery optimisation (which
     * is what keeps a background alarm alive) and whether notifications are granted.
     */
    @PluginMethod
    public void status(PluginCall call) {
        Context context = getContext();
        boolean ignoring = true;
        PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && power != null) {
            ignoring = power.isIgnoringBatteryOptimizations(context.getPackageName());
        }
        boolean notifications = true;
        if (Build.VERSION.SDK_INT >= 33) {
            notifications = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED;
        }
        call.resolve(new com.getcapacitor.JSObject().put("ignoring", ignoring).put("notifications", notifications));
    }

    /** Opens the system screen that grants the battery exemption, straight on this app's row. */
    @PluginMethod
    public void requestIgnoreBattery(PluginCall call) {
        Context context = getContext();
        boolean opened = false;
        try {
            Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
            intent.setData(Uri.parse("package:" + context.getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            opened = true;
        } catch (Exception ignored) {
            // a phone that does not take the direct request falls through to the list below
        }
        if (!opened) {
            try {
                Intent list = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                list.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(list);
            } catch (Exception ignored) {
                // nothing to open: the web side keeps its own state
            }
        }
        call.resolve();
    }

    /** Asks for notifications on Android 13 and later, where it is a runtime permission. */
    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33) {
            Activity activity = getActivity();
            if (activity != null) {
                activity.requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, 9001);
            }
        }
        call.resolve();
    }

    private void cancelAll(Context context, AlarmManager manager) {
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        for (int i = 0; i < MAX_ALARMS; i++) {
            Intent intent = new Intent(context, AlarmReceiver.class);
            intent.setAction(AlarmReceiver.ACTION_ALARM);
            PendingIntent pending = PendingIntent.getBroadcast(context, BASE_REQUEST + i, intent, flags);
            if (pending != null) {
                manager.cancel(pending);
                pending.cancel();
            }
        }
    }
}
