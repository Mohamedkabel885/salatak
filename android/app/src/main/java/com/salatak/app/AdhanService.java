package com.salatak.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.VolumeProvider;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.IBinder;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/** Plays the adhan in the foreground, so the sound outlives the app being closed. */
public class AdhanService extends Service {

    public static final String ACTION_START = "com.salatak.app.START";
    public static final String ACTION_STOP = "com.salatak.app.STOP";
    private static final String CHANNEL = "salatak_adhan";
    private static final int NOTIFICATION_ID = 7101;

    private MediaPlayer player;
    // While the adhan plays this session holds the phone's volume keys, so pressing either of them
    // stops the sound instead of turning the volume up or down. It works with the app closed,
    // because the sound lives here in the service and not in the page.
    private MediaSession session;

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
                stopEverything();
            }

            @Override
            public void onSetVolumeTo(int volume) {
                stopEverything();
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
            stopEverything();
            return START_NOT_STICKY;
        }
        String label = intent != null ? intent.getStringExtra("label") : null;
        String adhan = intent != null ? intent.getStringExtra("adhan") : null;
        startForeground(NOTIFICATION_ID, buildNotification(label));
        if (adhan != null && !adhan.isEmpty()) {
            holdVolumeKeys();
            play(adhan);
        }
        return START_STICKY;
    }

    private void play(String url) {
        try {
            if (player != null) {
                player.release();
            }
            player = new MediaPlayer();
            player.setAudioAttributes(
                    new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ALARM)
                            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                            .build());
            player.setDataSource(url);
            player.setOnPreparedListener(MediaPlayer::start);
            player.setOnCompletionListener(mp -> stopEverything());
            player.prepareAsync();
        } catch (Exception ignored) {
            // a phone that cannot reach the file still gets the notification
        }
    }

    private Notification buildNotification(String label) {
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
        Intent stop = new Intent(this, ActionReceiver.class);
        stop.setAction(ActionReceiver.ACTION_STOP);
        PendingIntent stopIntent = PendingIntent.getBroadcast(
                this, 2, stop, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL)
                .setContentTitle(label == null || label.isEmpty() ? "الصلاة" : label)
                .setContentText("حان وقت الصلاة")
                .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setOngoing(true)
                .setContentIntent(openIntent)
                .addAction(0, "إيقاف", stopIntent)
                .build();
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
