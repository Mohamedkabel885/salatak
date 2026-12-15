package com.salatak.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.VolumeProvider;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import androidx.core.content.FileProvider;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.util.Base64;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import android.provider.Settings;
import android.util.Base64;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSArray;
import java.lang.ref.WeakReference;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * The bridge the web app calls: it hands over the prayer times it already works out, and this side
 * turns each one into an exact alarm that survives the app being closed.
 */
@CapacitorPlugin(name = "Salatak")
public class SalatakPlugin extends Plugin {

    private static final int BASE_REQUEST = 1100;
    private static final int MAX_ALARMS = 24;

    private MediaSession holdSession;

    /** The live plugin, so the playback service can hand the page what it is doing. */
    private static WeakReference<SalatakPlugin> LIVE = new WeakReference<>(null);
    /** The last state the service published, so a page that opens late is not blind. */
    private static final JSONObject LAST_AUDIO = new JSONObject();

    @Override
    public void load() {
        LIVE = new WeakReference<>(this);
    }

    /** Called by the playback service on every change: playing, paused, moved on, stopped. */
    static void emitAudio(JSONObject state) {
        try {
            synchronized (LAST_AUDIO) {
                java.util.Iterator<String> keys = state.keys();
                while (keys.hasNext()) {
                    String key = keys.next();
                    LAST_AUDIO.put(key, state.opt(key));
                }
            }
        } catch (Exception ignored) {
            // the page still gets the event below
        }
        SalatakPlugin plugin = LIVE.get();
        if (plugin == null) return;
        JSObject data = new JSObject();
        data.put("playing", state.optBoolean("playing"));
        data.put("index", state.optInt("index"));
        data.put("length", state.optInt("length"));
        data.put("title", state.optString("title"));
        data.put("subtitle", state.optString("subtitle"));
        data.put("url", state.optString("url"));
        data.put("positionMs", state.optInt("positionMs"));
        data.put("durationMs", state.optInt("durationMs"));
        plugin.notifyListeners("audioState", data);
    }

    /** Starts a queue of surahs in the service, so it plays with the app closed. */
    @PluginMethod
    public void audioPlay(PluginCall call) {
        try {
            JSArray queue = call.getArray("queue");
            Integer index = call.getInt("index", 0);
            Intent intent = new Intent(getContext(), MediaPlaybackService.class);
            intent.setAction(MediaPlaybackService.ACTION_PLAY);
            intent.putExtra("queue", queue != null ? queue.toString() : "[]");
            intent.putExtra("index", index == null ? 0 : index);
            ContextCompat.startForegroundService(getContext(), intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("audio: " + error.getMessage());
        }
    }

    @PluginMethod
    public void audioToggle(PluginCall call) {
        send(MediaPlaybackService.ACTION_TOGGLE);
        call.resolve();
    }

    @PluginMethod
    public void audioStop(PluginCall call) {
        send(MediaPlaybackService.ACTION_STOP);
        call.resolve();
    }

    @PluginMethod
    public void audioNext(PluginCall call) {
        send(MediaPlaybackService.ACTION_NEXT);
        call.resolve();
    }

    @PluginMethod
    public void audioPrev(PluginCall call) {
        send(MediaPlaybackService.ACTION_PREV);
        call.resolve();
    }

    /** What the service is doing right now, for a page that has just come back. */
    @PluginMethod
    public void audioStatus(PluginCall call) {
        JSObject out = new JSObject();
        synchronized (LAST_AUDIO) {
            out.put("playing", LAST_AUDIO.optBoolean("playing"));
            out.put("index", LAST_AUDIO.optInt("index"));
            out.put("length", LAST_AUDIO.optInt("length"));
            out.put("title", LAST_AUDIO.optString("title"));
            out.put("subtitle", LAST_AUDIO.optString("subtitle"));
            out.put("url", LAST_AUDIO.optString("url"));
            out.put("positionMs", LAST_AUDIO.optInt("positionMs"));
            out.put("durationMs", LAST_AUDIO.optInt("durationMs"));
        }
        call.resolve(out);
    }

    private void send(String action) {
        try {
            Intent intent = new Intent(getContext(), MediaPlaybackService.class);
            intent.setAction(action);
            getContext().startService(intent);
        } catch (Exception ignored) {
            // a service that is not running has nothing to do
        }
    }


    /**
     * While the adhan plays inside the app (not the alarm), the volume keys still have to stop it.
     * The page calls this when it starts the sound and releases it when the sound ends.
     */
    @PluginMethod
    public void holdVolume(PluginCall call) {
        if (holdSession == null) {
            holdSession = new MediaSession(getContext(), "SalatakInApp");
            holdSession.setActive(true);
            holdSession.setPlaybackState(new PlaybackState.Builder()
                    .setState(PlaybackState.STATE_PLAYING, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
                    .build());
            holdSession.setPlaybackToRemote(new VolumeProvider(VolumeProvider.VOLUME_CONTROL_RELATIVE, 100, 100) {
                @Override
                public void onAdjustVolume(int direction) {
                    notifyListeners("volumeKey", new JSObject());
                }

                @Override
                public void onSetVolumeTo(int volume) {
                    notifyListeners("volumeKey", new JSObject());
                }
            });
        }
        call.resolve();
    }

    @PluginMethod
    public void releaseVolume(PluginCall call) {
        if (holdSession != null) {
            holdSession.setActive(false);
            holdSession.release();
            holdSession = null;
        }
        call.resolve();
    }

    /** One request code of its own, outside the range the weekly list uses and cancels. */
    private static final int TEST_REQUEST = 1900;

    /**
     * The page's settings, not its times: the phone works the week out itself from the place, the
     * method, the offsets and the lead times, and sets the alarms without needing the page again.
     */
    @PluginMethod
    public void saveAlarmSettings(PluginCall call) {
        Context context = getContext();
        JSObject settings = call.getObject("settings");
        AlarmPlanner.saveSettings(context, settings);
        int count = AlarmPlanner.plan(context);
        JSObject result = new JSObject();
        result.put("scheduled", count);
        result.put("exact", AlarmStore.exactAllowed(context));
        result.put("lastPlan", AlarmPlanner.lastPlanAt(context));
        call.resolve(result);
    }

    @PluginMethod
    public void schedule(PluginCall call) {
        Context context = getContext();
        JSArray alarms = call.getArray("alarms");
        JSONArray list = new JSONArray();
        if (alarms != null) {
            for (int i = 0; i < alarms.length() && i < AlarmStore.MAX_ALARMS; i += 1) {
                JSONObject item = alarms.optJSONObject(i);
                if (item != null && item.optLong("at", 0L) > 0L) {
                    list.put(item);
                }
            }
        }
        // Kept on the phone as well as handed to AlarmManager, so a restart can set them again
        // without the app being opened.
        AlarmStore.save(context, list);
        boolean exact = AlarmStore.apply(context, list);
        AlarmStore.noteError(context, "");
        JSObject result = new JSObject();
        result.put("exact", exact);
        result.put("scheduled", list.length());
        call.resolve(result);
    }

    /**
     * The settings button: one alarm, thirty seconds out, through the same receiver and the same
     * service as a real prayer. It is set on its own request code so it never disturbs the week of
     * alarms already booked, and it reports what the phone allowed so the row can say why nothing
     * came if nothing comes.
     */
    @PluginMethod
    public void testAlert(PluginCall call) {
        Context context = getContext();
        int seconds = call.getInt("seconds", 30);
        long at = System.currentTimeMillis() + Math.max(5, Math.min(120, seconds)) * 1000L;
        boolean notifications = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notifications = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED;
        }
        Intent intent = new Intent(context, AlarmReceiver.class);
        intent.setAction(AlarmReceiver.ACTION_ALARM);
        intent.putExtra("label", call.getString("label", ""));
        intent.putExtra("adhan", call.getString("adhan", ""));
        intent.putExtra("dua", call.getString("dua", ""));
        // Empty on purpose: no text means the service takes the adhan path, which is the path the
        // test is meant to prove.
        intent.putExtra("text", "");
        intent.putExtra("at", at);
        PendingIntent pending = PendingIntent.getBroadcast(context, TEST_REQUEST, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent show = new Intent(context, MainActivity.class);
        PendingIntent showIntent = PendingIntent.getActivity(context, TEST_REQUEST, show,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        boolean exact = true;
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) {
            call.reject("no alarm service");
            return;
        }
        try {
            manager.setAlarmClock(new AlarmManager.AlarmClockInfo(at, showIntent), pending);
        } catch (SecurityException refused) {
            manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending);
            exact = false;
        }
        JSObject result = new JSObject();
        result.put("at", at);
        result.put("exact", exact);
        result.put("notifications", notifications);
        call.resolve(result);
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
        JSObject status = new JSObject();
        status.put("ignoring", ignoring);
        status.put("notifications", notifications);
        boolean exact = AlarmStore.exactAllowed(getContext());
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            AlarmManager exactManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            exact = exact && exactManager != null && exactManager.canScheduleExactAlarms();
        }
        status.put("exact", exact);
        status.put("scheduled", AlarmStore.count(getContext()));
        status.put("next", AlarmStore.next(getContext()));
        status.put("adhanError", AlarmStore.lastError(getContext()));
        status.put("overlay", Settings.canDrawOverlays(getContext()));
        status.put("holdTrace", AlarmStore.trace(getContext()));
        status.put("lastFired", AlarmStore.lastFiredAt(getContext()));
        status.put("lastFiredLabel", AlarmStore.lastFiredLabel(getContext()));
        status.put("lastPlan", AlarmPlanner.lastPlanAt(getContext()));
        status.put("planCounts", AlarmPlanner.counts(getContext()));
        call.resolve(status);
    }

    /**
     * The phone's own share sheet for the ayah picture: any app on the device can take it. The page
     * cannot do this itself, because the WebView has no way to hand a file to another app.
     */
    @PluginMethod
    public void shareImage(PluginCall call) {
        String base64 = call.getString("base64");
        String name = call.getString("name");
        String text = call.getString("text");
        if (base64 == null || base64.isEmpty()) {
            call.reject("no image");
            return;
        }
        try {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            File dir = new File(getContext().getCacheDir(), "share");
            if (!dir.exists() && !dir.mkdirs()) {
                call.reject("no cache dir");
                return;
            }
            File out = new File(dir, name == null || name.isEmpty() ? "ayah.png" : name);
            FileOutputStream stream = new FileOutputStream(out);
            stream.write(bytes);
            stream.close();
            Uri uri = FileProvider.getUriForFile(
                    getContext(), getContext().getPackageName() + ".fileprovider", out);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("image/png");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            if (text != null && !text.isEmpty()) {
                send.putExtra(Intent.EXTRA_TEXT, text);
            }
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent chooser = Intent.createChooser(send, "شارك الآية");
            chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(chooser);
            call.resolve();
        } catch (Exception error) {
            call.reject(String.valueOf(error.getMessage()));
        }
    }

    /** The paper behind the page, so the wrapper never shows a black frame while it paints. */
    @PluginMethod
    public void setSurface(PluginCall call) {
        try {
            String color = call.getString("color");
            if (color != null && getActivity() instanceof MainActivity) {
                ((MainActivity) getActivity()).paintSurface(color);
            }
        } catch (Throwable error) {
            // Never let a colour take the app down while it is opening.
        }
        call.resolve();
    }

    /** A sheet is up: the wrapper stops measuring touches until it closes. */
    @PluginMethod
    public void setModal(PluginCall call) {
        try {
            Boolean open = call.getBoolean("open");
            if (getActivity() instanceof MainActivity) {
                ((MainActivity) getActivity()).setModal(Boolean.TRUE.equals(open));
            }
        } catch (Throwable error) {
            // Same here: a sheet being open is not worth a crash.
        }
        call.resolve();
    }

    /** Whether the app may bring the adhan screen up over whatever else is open. */
    @PluginMethod
    public void overlayStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("allowed", Settings.canDrawOverlays(getContext()));
        call.resolve(result);
    }

    /** Straight to the row that allows it, the same way the battery exemption is asked for. */
    @PluginMethod
    public void requestOverlay(PluginCall call) {
        Context context = getContext();
        try {
            Intent intent = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + context.getPackageName()));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
        } catch (Exception ignored) {
            // a phone without that screen keeps the notification, which is the fallback anyway
        }
        call.resolve();
    }

    /** Opens the system screen that grants the battery exemption, straight on this app's row. */
    /** The screen that lets this app set exact alarms. Android 12 and later refuse without it. */
    @PluginMethod
    public void requestExact(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(Uri.parse("package:" + getContext().getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(intent);
            } catch (Exception ignored) {
                // a phone without that screen falls through to the app's own settings page
                try {
                    Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    fallback.setData(Uri.parse("package:" + getContext().getPackageName()));
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(fallback);
                } catch (Exception ignoredToo) {
                    // nothing left to open; the row on the screen still says it is off
                }
            }
        }
        call.resolve();
    }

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


    /** The system screen where notifications for this app are switched on, for the settings row. */
    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        try {
            Intent intent = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            intent.putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        } catch (Exception failed) {
            try {
                Intent fallback = new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                fallback.setData(android.net.Uri.parse("package:" + getContext().getPackageName()));
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(fallback);
            } catch (Exception ignored) {
                // nothing to open: the row still says notifications are off
            }
        }
        call.resolve();
    }

    /** The installed version, so the web side can compare it with the one on the site. */
    @PluginMethod
    public void getVersionCode(PluginCall call) {
        int code = 0;
        String name = "";
        try {
            android.content.pm.PackageInfo info = getContext().getPackageManager()
                    .getPackageInfo(getContext().getPackageName(), 0);
            code = (int) (Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode);
            name = info.versionName == null ? "" : info.versionName;
        } catch (Exception ignored) {
            // an unreadable package still answers zero, and the web side simply offers nothing
        }
        call.resolve(new com.getcapacitor.JSObject().put("versionCode", code).put("versionName", name));
    }

    /**
     * Downloads the new APK into the app's own cache and opens the system installer on it. If the
     * phone has not allowed this app to install packages, the unknown-sources screen is opened
     * instead, so the first attempt teaches him the one switch Android requires.
     */
    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        final String url = call.getString("url");
        if (url == null || url.isEmpty()) {
            call.reject("no url");
            return;
        }
        final Context context = getContext().getApplicationContext();
        new Thread(() -> {
            try {
                File dir = new File(context.getCacheDir(), "updates");
                if (!dir.exists() && !dir.mkdirs()) {
                    call.reject("no cache dir");
                    return;
                }
                File target = new File(dir, "salatak-update.apk");
                HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
                connection.setConnectTimeout(20000);
                connection.setReadTimeout(30000);
                connection.connect();
                long total = connection.getContentLengthLong();
                try (InputStream in = connection.getInputStream();
                     FileOutputStream out = new FileOutputStream(target)) {
                    byte[] buffer = new byte[64 * 1024];
                    long done = 0;
                    int read;
                    while ((read = in.read(buffer)) > 0) {
                        out.write(buffer, 0, read);
                        done += read;
                        com.getcapacitor.JSObject progress = new com.getcapacitor.JSObject();
                        progress.put("received", done);
                        progress.put("total", total);
                        notifyListeners("updateProgress", progress);
                    }
                }
                connection.disconnect();
                openInstaller(context, target, call);
            } catch (Exception error) {
                call.reject("download failed: " + error.getMessage());
            }
        }).start();
    }

    /** The half-finished APK: kept in the cache so it outlives a closed app or a lost connection. */
    private static File partialFile(Context context) {
        return new File(new File(context.getCacheDir(), "updates"), "salatak-update.apk.part");
    }

    @PluginMethod
    public void partialSize(PluginCall call) {
        File part = partialFile(getContext());
        long bytes = part.exists() ? part.length() : 0L;
        call.resolve(new com.getcapacitor.JSObject().put("bytes", bytes));
    }

    @PluginMethod
    public void appendPartial(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("no data");
            return;
        }
        File part = partialFile(getContext());
        try {
            File dir = part.getParentFile();
            if (dir != null && !dir.exists() && !dir.mkdirs()) {
                call.reject("no cache dir");
                return;
            }
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            try (FileOutputStream out = new FileOutputStream(part, true)) {
                out.write(bytes);
            }
            call.resolve();
        } catch (Exception error) {
            call.reject("append failed: " + error.getMessage());
        }
    }

    @PluginMethod
    public void resetPartial(PluginCall call) {
        File part = partialFile(getContext());
        //noinspection ResultOfMethodCallIgnored
        part.delete();
        call.resolve();
    }

    @PluginMethod
    public void installPartial(PluginCall call) {
        File part = partialFile(getContext());
        if (!part.exists() || part.length() == 0L) {
            call.resolve(new com.getcapacitor.JSObject().put("failed", true));
            return;
        }
        File apk = new File(part.getParentFile(), "salatak-update.apk");
        try {
            if (apk.exists() && !apk.delete()) {
                call.resolve(new com.getcapacitor.JSObject().put("failed", true));
                return;
            }
            if (!part.renameTo(apk)) {
                // A rename across the same folder should always work; if it does not, the bytes
                // are copied instead of throwing the download away.
                try (FileInputStream in = new FileInputStream(part);
                     FileOutputStream out = new FileOutputStream(apk)) {
                    byte[] buffer = new byte[65536];
                    int read;
                    while ((read = in.read(buffer)) > 0) {
                        out.write(buffer, 0, read);
                    }
                }
                //noinspection ResultOfMethodCallIgnored
                part.delete();
            }
            openInstaller(getContext(), apk, call);
        } catch (Exception error) {
            call.resolve(new com.getcapacitor.JSObject().put("failed", true));
        }
    }

    private void openInstaller(Context context, File apk, PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            PackageManager manager = context.getPackageManager();
            if (!manager.canRequestPackageInstalls()) {
                try {
                    Intent allow = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + context.getPackageName()));
                    allow.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    context.startActivity(allow);
                } catch (Exception ignored) {
                    // nothing to open; the sheet already explains the switch
                }
                call.resolve(new com.getcapacitor.JSObject().put("needsPermission", true));
                return;
            }
        }
        Uri uri = FileProvider.getUriForFile(context, context.getPackageName() + ".fileprovider", apk);
        Intent install = new Intent(Intent.ACTION_VIEW);
        install.setDataAndType(uri, "application/vnd.android.package-archive");
        install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        context.startActivity(install);
        call.resolve(new com.getcapacitor.JSObject().put("started", true));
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
