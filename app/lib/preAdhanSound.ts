// The sound of the pre-adhan reminder: a soft sea swell, nothing else.
//
// It is made here, not sampled, so there is no licence to carry: pink noise shaped into two slow
// swells with the top and the bottom filtered off, so it reads as surf rather than as a tone or a
// melody. Four seconds, mono, 48 kbps, 27 KB, which is small enough to keep beside the app.
//
// The APK wrapper should point the «pre-adhan» notification channel at this same file instead of
// the system default, so the phone makes this sound with the notification and the app does not
// have to be open for it. The path below is the one both surfaces read.
export const PRE_ADHAN_SOUND = {
    file: '/audio/pre-adhan-waves.mp3',
    /** quiet on purpose: a reminder, not an alarm */
    volume: 0.35,
    /**
     * Where a real recording of the munajat goes when he sends one. Drop the file at this path and
     * it is used from then on, with nothing else to change: no build step, no code edit. Until it
     * is there, the swell above plays.
     */
    clip: '/audio/pre-adhan-munajat.mp3',
    /** a voice is the point, so it comes through louder than the swell under it */
    clipVolume: 0.7,
    /** the Android channel the wrapper should give this file to */
    androidChannel: 'pre-adhan',
} as const;

/**
 * Which of the two actually plays. The file is asked for with a HEAD first: a host that answers a
 * missing path with the app's own page would otherwise hand the player an HTML document, and the
 * reminder would go silent without saying why.
 */
export async function preAdhanFile(): Promise<string> {
    try {
        const answer = await fetch(PRE_ADHAN_SOUND.clip, { method: 'HEAD' });
        const type = answer.headers.get('content-type') || '';
        if (answer.ok && type.startsWith('audio/')) return PRE_ADHAN_SOUND.clip;
    } catch {
        // no clip, or no network to ask about one
    }
    return PRE_ADHAN_SOUND.file;
}
