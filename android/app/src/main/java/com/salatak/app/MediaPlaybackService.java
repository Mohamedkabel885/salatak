package com.salatak.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/**
 * The surah playing with the app closed.
 *
 * The page works out what comes next; this service holds the queue and the sound, so the reading
 * does not stop when the WebView is put away. The notification and the lock screen talk to the
 * same session, so the headset and the car buttons do the same thing as the buttons on screen.
 */
public class MediaPlaybackService extends Service {

    public static final String ACTION_PLAY = "com.salatak.app.AUDIO_PLAY";
    public static final String ACTION_TOGGLE = "com.salatak.app.AUDIO_TOGGLE";
    public static final String ACTION_STOP = "com.salatak.app.AUDIO_STOP";
    public static final String ACTION_NEXT = "com.salatak.app.AUDIO_NEXT";
    public static final String ACTION_PREV = "com.salatak.app.AUDIO_PREV";

    private static final String CHANNEL = "salatak_media";
    private static final int NOTE_ID = 7301;

    /** One item of the queue: the file, and the two lines the notification shows. */
    public static final class Track {
        public final String url;
        public final String title;
        public final String subtitle;

        Track(String url, String title, String subtitle) {
            this.url = url;
            this.title = title;
            this.subtitle = subtitle;
        }
    }

    private final List<Track> queue = new ArrayList<>();
    private int index = 0;
    private MediaPlayer player;
    // The next file is prepared while this one plays, so ayah after ayah has no silence between
    // them. It is only swapped in once it is ready; anything else falls back to a fresh start.
    private MediaPlayer pending;
    private int pendingIndex = -1;
    private MediaSession session;
    private AudioManager audio;
    private boolean playing;
    private boolean prepared;
    private int durationMs;
    private int positionMs;
    private final AudioManager.OnAudioFocusChangeListener focus = new AudioManager.OnAudioFocusChangeListener() {
        @Override
        public void onAudioFocusChange(int change) {
            if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
                pause();
            }
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        audio = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        session = new MediaSession(this, "SalatakReading");
        session.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                resume();
            }

            @Override
            public void onPause() {
                pause();
            }

            @Override
            public void onStop() {
                stopAll();
            }

            @Override
            public void onSkipToNext() {
                step(1);
            }

            @Override
            public void onSkipToPrevious() {
                step(-1);
            }

            @Override
            public void onSeekTo(long position) {
                seekTo((int) position);
            }
        });
        session.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP.equals(action)) {
            stopAll();
            return START_NOT_STICKY;
        }
        if (ACTION_TOGGLE.equals(action)) {
            if (playing) pause();
            else resume();
            return START_STICKY;
        }
        if (ACTION_NEXT.equals(action)) {
            step(1);
            return START_STICKY;
        }
        if (ACTION_PREV.equals(action)) {
            step(-1);
            return START_STICKY;
        }
        if (ACTION_PLAY.equals(action) && intent != null) {
            load(intent.getStringExtra("queue"), intent.getIntExtra("index", 0));
            return START_STICKY;
        }
        // A restart with nothing to play has nothing to show either.
        if (player == null) {
            stopSelf();
            return START_NOT_STICKY;
        }
        return START_STICKY;
    }

    /** Replaces the queue and starts at the given item. */
    private void load(String raw, int start) {
        queue.clear();
        try {
            JSONArray list = new JSONArray(raw == null ? "[]" : raw);
            for (int i = 0; i < list.length(); i += 1) {
                JSONObject item = list.optJSONObject(i);
                if (item == null) continue;
                String url = item.optString("url", "");
                if (url.isEmpty()) continue;
                queue.add(new Track(url, item.optString("title", ""), item.optString("subtitle", "")));
            }
        } catch (Exception broken) {
            queue.clear();
        }
        if (queue.isEmpty()) {
            stopAll();
            return;
        }
        index = Math.max(0, Math.min(start, queue.size() - 1));
        playIndex(index);
    }

    private void playIndex(int at) {
        if (at < 0 || at >= queue.size()) {
            stopAll();
            return;
        }
        index = at;
        prepared = false;
        playing = false;
        positionMs = 0;
        durationMs = 0;
        releasePlayer();
        Track track = queue.get(at);
        player = new MediaPlayer();
        player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_MEDIA)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build());
        player.setOnPreparedListener((mp) -> {
            prepared = true;
            durationMs = mp.getDuration();
            startForeground(NOTE_ID, buildNotification());
            mp.start();
            playing = true;
            publish();
            armNext();
        });
        player.setOnCompletionListener((mp) -> {
            // The page asked for a queue, so the next track follows without the app being open.
            // When it was already prepared, it starts in the same breath and the ayah after an
            // ayah has no silence in between.
            if (pending != null && pendingIndex == index + 1) {
                MediaPlayer ready = pending;
                pending = null;
                int readyAt = pendingIndex;
                pendingIndex = -1;
                try {
                    mp.release();
                } catch (Exception ignored) {
                    // the finished player is going away either way
                }
                player = ready;
                index = readyAt;
                prepared = true;
                positionMs = 0;
                durationMs = durationOf(ready);
                try {
                    ready.start();
                    playing = true;
                    startForeground(NOTE_ID, buildNotification());
                    publish();
                    armNext();
                    return;
                } catch (Exception notReady) {
                    playing = false;
                }
            }
            if (index + 1 < queue.size()) playIndex(index + 1);
            else stopAll();
        });
        player.setOnErrorListener((mp, what, extra) -> {
            publish();
            return true;
        });
        try {
            player.setDataSource(this, Uri.parse(track.url));
            player.prepareAsync();
            startForeground(NOTE_ID, buildNotification());
            publish();
        } catch (Exception error) {
            AlarmStore.noteError(this, "audio: " + error.getMessage());
            stopAll();
        }
    }

    /** Prepares the following file while the current one plays, so the gap between them is zero. */
    private void armNext() {
        releasePending();
        final int at = index + 1;
        if (at >= queue.size()) return;
        try {
            MediaPlayer next = new MediaPlayer();
            next.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build());
            next.setOnErrorListener((mp, what, extra) -> true);
            next.setDataSource(this, Uri.parse(queue.get(at).url));
            pending = next;
            pendingIndex = at;
            next.prepareAsync();
        } catch (Exception error) {
            releasePending();
        }
    }

    private int durationOf(MediaPlayer mp) {
        try {
            return mp.getDuration();
        } catch (Exception unknown) {
            return 0;
        }
    }

    private void releasePending() {
        if (pending != null) {
            try {
                pending.release();
            } catch (Exception ignored) {
                // already gone
            }
            pending = null;
        }
        pendingIndex = -1;
    }

    private void pause() {
        if (player != null && playing) {
            try {
                player.pause();
                positionMs = player.getCurrentPosition();
            } catch (Exception ignored) {
                // nothing to pause
            }
        }
        playing = false;
        publish();
        updateNotification();
    }

    private void resume() {
        if (player == null) return;
        if (!prepared) return;
        try {
            player.start();
            playing = true;
        } catch (Exception ignored) {
            playing = false;
        }
        publish();
        updateNotification();
    }

    private void seekTo(int ms) {
        if (player == null || !prepared) return;
        try {
            player.seekTo(Math.max(0, ms));
            positionMs = Math.max(0, ms);
        } catch (Exception ignored) {
            // a seek on a released player is not worth a crash
        }
        publish();
    }

    private void step(int by) {
        int next = index + by;
        if (next < 0 || next >= queue.size()) return;
        playIndex(next);
    }

    private void stopAll() {
        playing = false;
        prepared = false;
        releasePending();
        releasePlayer();
        queue.clear();
        if (audio != null) audio.abandonAudioFocus(focus);
        if (session != null) {
            session.setPlaybackState(new PlaybackState.Builder()
                    .setState(PlaybackState.STATE_STOPPED, 0, 1f)
                    .build());
        }
        SalatakPlugin.emitAudio(state());
        stopForeground(true);
        stopSelf();
    }

    private void releasePlayer() {
        releasePending();
        if (player != null) {
            try {
                player.stop();
            } catch (Exception ignored) {
                // already stopped
            }
            player.release();
            player = null;
        }
    }

    private void updateNotification() {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (manager != null) manager.notify(NOTE_ID, buildNotification());
    }

    private Notification buildNotification() {
        NotificationManager manager = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager != null) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "تشغيل القرآن", NotificationManager.IMPORTANCE_LOW);
            channel.setSound(null, null);
            manager.createNotificationChannel(channel);
        }
        Track track = index < queue.size() ? queue.get(index) : null;
        String title = track != null && !track.title.isEmpty() ? track.title : "صلاتك";
        String subtitle = track != null ? track.subtitle : "";

        PendingIntent open = PendingIntent.getActivity(this, 11, new Intent(this, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent toggle = PendingIntent.getService(this, 12,
                new Intent(this, MediaPlaybackService.class).setAction(ACTION_TOGGLE),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent close = PendingIntent.getService(this, 13,
                new Intent(this, MediaPlaybackService.class).setAction(ACTION_STOP),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent next = PendingIntent.getService(this, 14,
                new Intent(this, MediaPlaybackService.class).setAction(ACTION_NEXT),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        PendingIntent prev = PendingIntent.getService(this, 15,
                new Intent(this, MediaPlaybackService.class).setAction(ACTION_PREV),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL)
                : new Notification.Builder(this);
        builder.setContentTitle(title)
                .setContentText(subtitle)
                .setSmallIcon(android.R.drawable.ic_media_play)
                .setContentIntent(open)
                .setOngoing(playing)
                .setVisibility(Notification.VISIBILITY_PUBLIC)
                .setShowWhen(false)
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_media_previous, "السابق", prev).build())
                .addAction(new Notification.Action.Builder(
                        playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                        playing ? "إيقاف" : "تشغيل", toggle).build())
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_media_next, "التالي", next).build())
                .addAction(new Notification.Action.Builder(
                        android.R.drawable.ic_menu_close_clear_cancel, "إغلاق", close).build());
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP && session != null) {
            Notification.MediaStyle style = new Notification.MediaStyle()
                    .setMediaSession(session.getSessionToken())
                    .setShowActionsInCompactView(0, 1, 2);
            builder.setStyle(style);
        }
        return builder.build();
    }

    /** The state the page reads: what is playing, where, and how far along. */
    private JSONObject state() {
        JSONObject out = new JSONObject();
        try {
            Track track = index < queue.size() ? queue.get(index) : null;
            out.put("playing", playing);
            out.put("index", index);
            out.put("length", queue.size());
            out.put("title", track != null ? track.title : "");
            out.put("subtitle", track != null ? track.subtitle : "");
            out.put("url", track != null ? track.url : "");
            out.put("positionMs", player != null && prepared ? player.getCurrentPosition() : positionMs);
            out.put("durationMs", durationMs);
        } catch (Exception ignored) {
            // a state that cannot be written is still a state that did not crash
        }
        return out;
    }

    private void publish() {
        if (session != null) {
            session.setPlaybackState(new PlaybackState.Builder()
                    .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                            player != null && prepared ? player.getCurrentPosition() : positionMs, 1f)
                    .setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE
                            | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_STOP
                            | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS
                            | PlaybackState.ACTION_SEEK_TO)
                    .build());
        }
        if (audio != null && playing) {
            audio.requestAudioFocus(focus, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        }
        SalatakPlugin.emitAudio(state());
    }

    @Override
    public void onDestroy() {
        releasePlayer();
        if (session != null) {
            session.setActive(false);
            session.release();
            session = null;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    /** Stops whatever is playing, from anywhere in the app (the adhan does this first). */
    public static void stopQuietly(Context context) {
        try {
            Intent stop = new Intent(context, MediaPlaybackService.class).setAction(ACTION_STOP);
            context.startService(stop);
        } catch (Exception ignored) {
            // a service that is not running has nothing to stop
        }
    }
}
