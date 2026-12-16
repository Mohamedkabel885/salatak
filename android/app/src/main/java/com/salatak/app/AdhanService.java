package com.salatak.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.IntentFilter;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Handler;
import android.os.Looper;
import android.media.MediaPlayer;
import android.media.VolumeProvider;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;
import android.provider.Settings;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/** Plays the adhan in the foreground, so the sound outlives the app being closed. */
public class AdhanService extends Service {

    public static final String ACTION_START = "com.salatak.app.START";
    public static final String ACTION_STOP = "com.salatak.app.STOP";
    /** Told to the screen that came up over the app: the sound is over, so it goes too. */
    public static final String ACTION_ENDED = "com.salatak.app.ADHAN_ENDED";
    /** Whether a sound is playing right now, for a screen that came up late and needs to know. */
    public static volatile boolean RINGING = false;
    private static final String CHANNEL = "salatak_adhan";
    // A new id on purpose: a channel keeps the sound and importance it was made with, so the old
    // silent reminder channel could never be turned into a ringing one.
    private static final String REMINDER_CHANNEL = "salatak_reminder_v2";
    private static final int REMINDER_ID = 4102;
    private static final int NOTIFICATION_ID = 7101;

    private MediaPlayer player;
    // The adhan plays out of the asset table, and that handle has to stay open for as long as the
    // sound does: closing it under the player is what would cut the adhan off mid-word.
    private AssetFileDescriptor assetFd;
    // While the adhan plays this session holds the phone's volume keys, so pressing either of them
    // stops the sound instead of turning the volume up or down. It works with the app closed,
    // because the sound lives here in the service and not in the page.
    private MediaSession session;
    // The prayer the adhan is for, kept so the notification can say it.
    private String label;
    // The adhan plays on the alarm stream, so the phone's volume keys move the alarm volume and the
    // system does not hand them to a media session at all. Watching the stream itself is what
    // actually catches the press; the session below stays because it is the documented way and it
    // does work where the system does route to it.
    private BroadcastReceiver volumeWatch;
    // The dua that follows the adhan, when the build ships one and he has it switched on.
    private String dua;
    // The reminder before the prayer: it rings like the adhan but carries the notice words, and no
    // dua follows it.
    private boolean reminder;
    private String noteText;
    private boolean playingDua;
    /** Whether the last file actually started, which is what decides if a screen is worth showing. */
    private boolean playStarted;
    // The dua is meant to follow the adhan's own end. That end is announced by the player, and a
    // player that is cut off, or handed off by the phone, may never announce it. The backstop is
    // the same handover on a clock, so the dua comes either way and never twice.
    private final Handler handoff = new Handler(Looper.getMainLooper());
    private final Runnable backstop = () -> followWithDua();
    // Turning the phone face down stops the adhan, like the stop button and the volume keys.
    private SensorManager sensors;
    private SensorEventListener tiltWatch;
    // A wave or a lift must not stop it: the phone has to stay face down this long.
    private static final long FACE_DOWN_HOLD_MS = 700L;
    // Flat on the table, screen at the floor. Gravity along -z, and not lying on its edge.
    private static final float FACE_DOWN_Z = -8.0f;
    private static final float FACE_DOWN_TILT = 4.0f;

    private void holdVolumeKeys() {
        if (volumeWatch == null) {
            volumeWatch = new BroadcastReceiver() {
                @Override
                public void onReceive(Context context, Intent intent) {
                    if (intent == null) return;
                    int stream = intent.getIntExtra("android.media.EXTRA_VOLUME_STREAM_TYPE", -1);
                    if (stream == AudioManager.STREAM_ALARM || stream == AudioManager.STREAM_MUSIC) {
                        stopEverything();
                    }
                }
            };
            try {
                registerReceiver(volumeWatch, new IntentFilter("android.media.VOLUME_CHANGED_ACTION"));
            } catch (Exception ignored) {
                volumeWatch = null;
            }
        }
        if (session != null) return;
        session = new MediaSession(this, "SalatakAdhan");
        session.setActive(true);
        session.setPlaybackState(new PlaybackState.Builder()
                .setState(PlaybackState.STATE_PLAYING, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
                .build());
        session.setPlaybackToRemote(new VolumeProvider(VolumeProvider.VOLUME_CONTROL_RELATIVE, 100, 100) {
            @Override
            public void onAdjustVolume(int direction) {
                stopEverything();
            }

            @Override
            public void onSetVolumeTo(int volume) {
                stopEverything();
            }
        });
    }

    private void watchFaceDown() {
        if (tiltWatch != null) return;
        sensors = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        if (sensors == null) return;
        Sensor gravity = sensors.getDefaultSensor(Sensor.TYPE_GRAVITY);
        if (gravity == null) gravity = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        if (gravity == null) return;
        final Handler handler = new Handler(Looper.getMainLooper());
        tiltWatch = new SensorEventListener() {
            private boolean waiting;

            private final Runnable fire = () -> {
                if (waiting) {
                    waiting = false;
                    stopEverything();
                }
            };

            @Override
            public void onSensorChanged(SensorEvent event) {
                float x = event.values[0];
                float y = event.values[1];
                float z = event.values[2];
                boolean down = z < FACE_DOWN_Z && Math.hypot(x, y) < FACE_DOWN_TILT;
                if (down) {
                    if (!waiting) {
                        waiting = true;
                        handler.postDelayed(fire, FACE_DOWN_HOLD_MS);
                    }
                } else if (waiting) {
                    waiting = false;
                    handler.removeCallbacks(fire);
                }
            }

            @Override
            public void onAccuracyChanged(Sensor sensor, int accuracy) {
                // nothing to do
            }
        };
        try {
            sensors.registerListener(tiltWatch, gravity, SensorManager.SENSOR_DELAY_NORMAL);
        } catch (Exception ignored) {
            tiltWatch = null;
        }
    }

    private void releaseFaceDown() {
        if (sensors != null && tiltWatch != null) {
            try {
                sensors.unregisterListener(tiltWatch);
            } catch (Exception ignored) {
                // already gone
            }
        }
        tiltWatch = null;
    }

    private void releaseVolumeKeys() {
        if (volumeWatch != null) {
            try {
                unregisterReceiver(volumeWatch);
            } catch (Exception ignored) {
                // already gone
            }
            volumeWatch = null;
        }
        if (session == null) return;
        session.setActive(false);
        session.release();
        session = null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            // The system restarted the service on its own, with nothing to play. An adhan that was
            // cut off is not worth faking, and play(null) here would have stopped the service and
            // taken any follow-on sound with it.
            stopSelf();
            return START_NOT_STICKY;
        }
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP.equals(action)) {
            // A stop can arrive on a service that was started in the foreground, and the system
            // expects the notification to go up before it comes down. It is shown for the instant
            // the stop takes, so that start never looks like one that forgot its notification.
            startForeground(NOTIFICATION_ID, buildNotification());
            stopEverything();
            return START_NOT_STICKY;
        }
        // The adhan comes first: whatever he was listening to stops, and it does not come back on
        // its own when the adhan ends.
        MediaPlaybackService.stopQuietly(this);
        String label = intent != null ? intent.getStringExtra("label") : null;
        String adhan = intent != null ? intent.getStringExtra("adhan") : null;
        String text = intent != null ? intent.getStringExtra("text") : null;
        long due = intent != null ? intent.getLongExtra("at", 0L) : 0L;
        // A reminder before the prayer rings from here like the adhan, with the words it carries:
        // the same sound, the same stop button, the same volume keys and face down stop. When the
        // phone hands it over long after its time, the notice says it is late.
        // Recorded before anything can fail: this is the proof the alarm itself arrived.
        AlarmStore.noteFired(this, label == null ? "" : label);
        boolean isReminder = text != null && !text.isEmpty();
        if (isReminder && (adhan == null || adhan.isEmpty())) {
            // Nothing to play: the notice still goes up rather than the reminder vanishing.
            showReminder(label, text);
            return START_NOT_STICKY;
        }
        this.reminder = isReminder;
        this.noteText = isReminder && due > 0L && System.currentTimeMillis() - due > 5L * 60000L
                ? "فات · " + text
                : text;
        this.label = label;
        this.dua = intent != null ? intent.getStringExtra("dua") : null;
        this.playingDua = false;
        // A service that is up means an adhan is in progress, sound or no sound: the screen that
        // came up over the app stays while this is true.
        RINGING = true;
        // Android 13 refuses a foreground notification when he never allowed notifications, and a
        // service that dies there takes the sound with it. The adhan still plays; the settings row
        // says why no notice appeared.
        try {
            startForeground(NOTIFICATION_ID, buildNotification());
        } catch (Exception refused) {
            AlarmStore.noteError(this, "الإشعارات مقفولة");
        }
        holdVolumeKeys();
        watchFaceDown();
        playStarted = play(adhan);
        if (!playStarted) {
            // Nothing to play: no screen and no silence pretending to be an adhan. The reason is
            // kept for the settings row and the notification is taken down.
            AlarmStore.noteError(this, "تعذر تشغيل الصوت");
            endNow();
            return START_NOT_STICKY;
        }
        // The screen is opened only now, after the sound is really going.
        if (!isReminder && Settings.canDrawOverlays(this)) {
            Intent over = new Intent(this, AdhanActivity.class);
            over.putExtra("label", label);
            over.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            try {
                startActivity(over);
            } catch (Exception ignored) {
                // the notification is still there with its own stop button
            }
        }
        return START_STICKY;
    }

    /** The reminder notification: the words the page would show, and nothing else. */
    private void showReminder(String label, String text) {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        String channel = REMINDER_CHANNEL;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager != null) {
            NotificationChannel note = new NotificationChannel(
                    channel,
                    "تذكير قبل الصلاة",
                    NotificationManager.IMPORTANCE_HIGH);
            note.setSound(null, null);
            manager.createNotificationChannel(note);
        }
        Intent open = new Intent(this, MainActivity.class);
        PendingIntent openIntent = PendingIntent.getActivity(
                this, 4, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification reminder = new NotificationCompat.Builder(this, channel)
                .setContentTitle(label == null || label.isEmpty() ? "الصلاة" : label)
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setAutoCancel(true)
                .setContentIntent(openIntent)
                .build();
        // The service was started in the foreground by the alarm, so it has to go foreground once
        // before it stops; the notification is detached, so it stays up after the service is gone.
        startForeground(REMINDER_ID, reminder);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_DETACH);
        } else {
            stopForeground(false);
        }
        if (manager != null) manager.notify(REMINDER_ID, reminder);
        stopSelf();
    }

    /** A relative path is a file inside the APK, which needs no network and cannot 404. */
    private static boolean isInsideApk(String source) {
        return source != null
                && !source.isEmpty()
                && !source.startsWith("http://")
                && !source.startsWith("https://")
                && !source.startsWith("file://")
                && !source.startsWith("/");
    }

    private void closeAsset() {
        if (assetFd == null) return;
        try {
            assetFd.close();
        } catch (Exception ignored) {
            // already closed
        }
        assetFd = null;
    }

    // A file inside the APK has no address on the disk. The player cannot open
    // file:///android_asset/..., which is why the alarm came up with its notification and no
    // sound: it is read through the asset table instead, and if that ever fails, the same bytes
    // are written into the cache once and played from there.
    private boolean setSource(String url) {
        if (isInsideApk(url)) {
            String name = "public/" + url.replaceFirst("^/+", "");
            try {
                assetFd = getAssets().openFd(name);
                player.setDataSource(assetFd.getFileDescriptor(), assetFd.getStartOffset(), assetFd.getLength());
                return true;
            } catch (Exception notAFile) {
                closeAsset();
            }
            try {
                File out = new File(getCacheDir(), "adhan/" + name.replace('/', '_'));
                if (!out.exists() || out.length() == 0) {
                    File dir = out.getParentFile();
                    if (dir != null) dir.mkdirs();
                    InputStream in = getAssets().open(name);
                    FileOutputStream os = new FileOutputStream(out);
                    byte[] buffer = new byte[65536];
                    int read;
                    while ((read = in.read(buffer)) > 0) {
                        os.write(buffer, 0, read);
                    }
                    in.close();
                    os.close();
                }
                player.setDataSource(out.getAbsolutePath());
                return true;
            } catch (Exception error) {
                reportFailure("asset " + name + ": " + error.getMessage());
                return false;
            }
        }
        try {
            player.setDataSource(url);
            return true;
        } catch (Exception error) {
            reportFailure(String.valueOf(error.getMessage()));
            return false;
        }
    }

    private void reportFailure(String why) {
        AlarmStore.noteError(this, why);
        releaseVolumeKeys();
        refresh();
    }

    /** Starts a file. Answers false when nothing could be started, so the caller can stop here. */
    private boolean play(String url) {
        if (url == null || url.isEmpty()) {
            reportFailure("no adhan file");
            return false;
        }
        try {
            if (player != null) {
                player.release();
            }
            closeAsset();
            player = new MediaPlayer();
            player.setAudioAttributes(
                    new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ALARM)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build());
            if (!setSource(url)) {
                return false;
            }
            player.setOnPreparedListener((mp) -> {
                // It is about to play, so whatever the last attempt failed with is no longer true.
                AlarmStore.clearError(this);
                RINGING = true;
                mp.start();
                refresh();
                // The adhan knows how long it is. The dua is due when that runs out, whether or
                // not the player gets to say so itself.
                int total = mp.getDuration();
                if (!playingDua && dua != null && !dua.isEmpty() && total > 0) {
                    handoff.removeCallbacks(backstop);
                    handoff.postDelayed(backstop, total + 600L);
                }
            });
            // The adhan is over. If a dua follows it, that plays next and everything closes when
            // the dua ends; otherwise the notification and the screen go with the adhan.
            player.setOnCompletionListener(mp -> {
                if (playingDua) {
                    // The dua has ended too: everything goes with it.
                    stopEverything();
                    return;
                }
                followWithDua();
            });
            player.setOnErrorListener((mp, what, extra) -> {
                reportFailure("player error " + what);
                return true;
            });
            player.prepareAsync();
            return true;
        } catch (Exception error) {
            // The notification stays, and the reason is written down where the app can show it.
            reportFailure(String.valueOf(error.getMessage()));
            return false;
        }
    }

    /**
     * The handover after the adhan. Reached from the player's own end and from the backstop, so it
     * has to be the only place that starts the dua: the flag is set before anything else happens,
     * and whichever call arrives second does nothing.
     */
    private void followWithDua() {
        if (playingDua) return;
        handoff.removeCallbacks(backstop);
        String next = dua;
        if (next == null || next.isEmpty()) {
            stopEverything();
            return;
        }
        playingDua = true;
        handoff.post(() -> {
            // Posted, not run inside the player's own callback: the player that just ended is
            // released and replaced here, and that must not happen under its own callback.
            if (!play(next)) {
                AlarmStore.noteError(this, "تعذر تشغيل الدعاء");
                stopEverything();
            }
        });
    }

    /** Ends the whole thing at once: sound, notification, and the screen that came up over the app. */
    private void endNow() {
        tellScreen();
        stopEverything();
    }

    private Notification buildNotification() {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        String channelId = reminder ? REMINDER_CHANNEL : CHANNEL;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager != null) {
            NotificationChannel channel = new NotificationChannel(
                    channelId,
                    reminder ? "تذكير قبل الصلاة" : "الأذان",
                    NotificationManager.IMPORTANCE_HIGH);
            // The sound is the service's own player, not the channel's: a channel sound would ring
            // a second time and would not stop with the stop button.
            channel.setSound(null, null);
            manager.createNotificationChannel(channel);
        }
        Intent open = new Intent(this, MainActivity.class);
        PendingIntent openIntent = PendingIntent.getActivity(
                this, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent full = new Intent(this, AdhanActivity.class);
        full.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent fullIntent = PendingIntent.getActivity(
                this, 3, full, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Intent stop = new Intent(this, ActionReceiver.class);
        stop.setAction(ActionReceiver.ACTION_STOP);
        PendingIntent stopIntent = PendingIntent.getBroadcast(
                this, 2, stop, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        // One answer to an adhan: stop it. Nothing here offers to play it again.
        NotificationCompat.Builder built = new NotificationCompat.Builder(this, channelId)
                .setContentTitle(label == null || label.isEmpty() ? "الصلاة" : label)
                .setContentText(reminder && noteText != null ? noteText : "حان وقت الصلاة")
                .setStyle(new NotificationCompat.BigTextStyle().bigText(reminder && noteText != null ? noteText : "حان وقت الصلاة"))
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(reminder ? NotificationCompat.CATEGORY_REMINDER : NotificationCompat.CATEGORY_ALARM)
                .setOngoing(true)
                .setContentIntent(openIntent)
                .addAction(0, "إيقاف", stopIntent);
        // The full screen belongs to the adhan; a reminder that takes the phone over fifteen
        // minutes early would be in the way of whatever he is reading.
        if (!reminder) built.setFullScreenIntent(fullIntent, true);
        return built.build();
    }

    /** Tells the full screen that came up over the app that there is nothing left to show. */
    private void tellScreen() {
        try {
            Intent ended = new Intent(ACTION_ENDED);
            ended.setPackage(getPackageName());
            sendBroadcast(ended);
        } catch (Exception ignored) {
            // a screen that misses it still closes when the service goes
        }
    }

    /** Re-draws the notification the service is already showing. */
    private void refresh() {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null) manager.notify(NOTIFICATION_ID, buildNotification());
    }

    private void stopEverything() {
        // Stopped by him, or by the volume keys: nothing follows. The dua is only what comes after
        // an adhan that ran to its end.
        playingDua = false;
        handoff.removeCallbacks(backstop);
        dua = null;
        reminder = false;
        noteText = null;
        releaseFaceDown();
        RINGING = false;
        tellScreen();
        releaseVolumeKeys();
        if (player != null) {
            try {
                player.stop();
            } catch (Exception ignored) {
                // already stopped
            }
            player.release();
            player = null;
        }
        closeAsset();
        stopForeground(true);
        stopSelf();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        stopEverything();
        super.onDestroy();
    }
}
