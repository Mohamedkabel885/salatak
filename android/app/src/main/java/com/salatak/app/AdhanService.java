package com.salatak.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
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
    private static final String CHANNEL = "salatak_adhan";
    private static final int NOTIFICATION_ID = 7101;

    private MediaPlayer player;
    // The adhan plays out of the asset table, and that handle has to stay open for as long as the
    // sound does: closing it under the player is what would cut the adhan off mid-word.
    private AssetFileDescriptor assetFd;
    // While the adhan plays this session holds the phone's volume keys, so pressing either of them
    // stops the sound instead of turning the volume up or down. It works with the app closed,
    // because the sound lives here in the service and not in the page.
    private MediaSession session;
    // What the notification says and which button it offers. While the sound is playing it is
    // «إيقاف»; once the adhan has finished, or was muted with the volume keys, or could not play at
    // all, the sound is gone and the only useful thing left is «استماع».
    private boolean ringing;
    private String label;
    private String adhanSource;
    private static final String PREFS = "salatak_adhan";

    private void holdVolumeKeys() {
        if (session != null) return;
        session = new MediaSession(this, "SalatakAdhan");
        session.setActive(true);
        session.setPlaybackState(new PlaybackState.Builder()
                .setState(PlaybackState.STATE_PLAYING, PlaybackState.PLAYBACK_POSITION_UNKNOWN, 1f)
                .build());
        session.setPlaybackToRemote(new VolumeProvider(VolumeProvider.VOLUME_CONTROL_RELATIVE, 100, 100) {
            @Override
            public void onAdjustVolume(int direction) {
                // He silenced it: the sound stops, the notification stays with «استماع».
                finishSound("اتكتم الأذان");
            }

            @Override
            public void onSetVolumeTo(int volume) {
                finishSound("اتكتم الأذان");
            }
        });
    }

    private void releaseVolumeKeys() {
        if (session == null) return;
        session.setActive(false);
        session.release();
        session = null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP.equals(action)) {
            // A stop can arrive on a service that was started in the foreground, and the system
            // expects the notification to go up before it comes down. It is shown for the instant
            // the stop takes, so that start never looks like one that forgot its notification.
            startForeground(NOTIFICATION_ID, buildNotification());
            stopEverything();
            return START_NOT_STICKY;
        }
        String label = intent != null ? intent.getStringExtra("label") : null;
        String adhan = intent != null ? intent.getStringExtra("adhan") : null;
        this.label = label;
        this.adhanSource = adhan;
        // Kept on the phone so «استماع» can play the same adhan again from the notification, long
        // after the page that scheduled it has gone.
        try {
            getSharedPreferences(PREFS, MODE_PRIVATE)
                    .edit()
                    .putString("label", label == null ? "" : label)
                    .putString("adhan", adhan == null ? "" : adhan)
                    .apply();
        } catch (Exception ignored) {
            // without it the listen button simply has nothing to replay
        }
        ringing = adhan != null && !adhan.isEmpty();
        startForeground(NOTIFICATION_ID, buildNotification());
        // Over whatever he had open, but only once he has allowed it: without that the system
        // refuses an activity started from here, and the notification's full screen intent still
        // brings the same screen up when the phone is locked.
        if (Settings.canDrawOverlays(this)) {
            Intent over = new Intent(this, AdhanActivity.class);
            over.putExtra("label", label);
            over.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            try {
                startActivity(over);
            } catch (Exception ignored) {
                // the notification is still there with its own stop button
            }
        }
        if (adhan != null && !adhan.isEmpty()) {
            holdVolumeKeys();
            play(adhan);
        }
        return START_STICKY;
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
        // Nothing played, so the sound never reached him: the button is «استماع», not «إيقاف».
        ringing = false;
        quietNote = "الأذان مش قادر يشتغل";
        releaseVolumeKeys();
        refresh();
    }

    private void play(String url) {
        if (url == null || url.isEmpty()) {
            reportFailure("no adhan file");
            return;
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
                return;
            }
            player.setOnPreparedListener((mp) -> {
                // It is about to play, so whatever the last attempt failed with is no longer true.
                AlarmStore.clearError(this);
                ringing = true;
                mp.start();
                refresh();
            });
            // The adhan finished on its own: the sound is over, so the button becomes «استماع».
            player.setOnCompletionListener(mp -> finishSound("خلص الأذان"));
            player.setOnErrorListener((mp, what, extra) -> {
                reportFailure("player error " + what);
                return true;
            });
            player.prepareAsync();
        } catch (Exception error) {
            // The notification stays, and the reason is written down where the app can show it.
            reportFailure(String.valueOf(error.getMessage()));
        }
    }

    private Notification buildNotification() {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager != null) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL,
                    "الأذان",
                    NotificationManager.IMPORTANCE_HIGH);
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
        Intent listen = new Intent(this, ActionReceiver.class);
        listen.setAction(ActionReceiver.ACTION_LISTEN);
        PendingIntent listenIntent = PendingIntent.getBroadcast(
                this, 4, listen, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL)
                .setContentTitle(label == null || label.isEmpty() ? "الصلاة" : label)
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setOngoing(true)
                .setContentIntent(openIntent);
        if (ringing) {
            builder.setContentText("حان وقت الصلاة")
                    .setFullScreenIntent(fullIntent, true)
                    .addAction(0, "إيقاف", stopIntent);
        } else {
            // Nothing is playing, so a button that stops would stop nothing. The one thing left to
            // do with an adhan he did not hear is to hear it.
            builder.setContentText(quietNote == null ? "الأذان خلص" : quietNote)
                    .addAction(0, "استماع", listenIntent);
        }
        return builder.build();
    }

    /** The note under the title once the sound is over: why it is over. */
    private String quietNote;

    /** The sound is over but the adhan still matters: the notification stays, with «استماع». */
    private void finishSound(String note) {
        ringing = false;
        quietNote = note;
        // Nothing is playing any more, so the session that held the volume keys lets them go.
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
        AlarmStore.clearError(this);
        refresh();
    }

    /** Re-draws the notification the service is already showing. */
    private void refresh() {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null) manager.notify(NOTIFICATION_ID, buildNotification());
    }

    private void stopEverything() {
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
