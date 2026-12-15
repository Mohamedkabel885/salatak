// The sound of the reminder before the prayer: one of two duas, the one he chose.
//
// Nothing here is taken from a file he did not pick. The choice in the adhan settings is the only
// thing that decides what plays, so a file left in the assets never sounds by itself.

export type PreAdhanTone = 'wudu' | 'istiftah';

export const PRE_ADHAN_TONES: { id: PreAdhanTone; file: string }[] = [
    { id: 'wudu', file: '/audio/pre-adhan-dua-3-wudu.mp3' },
    { id: 'istiftah', file: '/audio/pre-adhan-dua-2-istiftah.mp3' },
];

export function preAdhanToneFile(tone: PreAdhanTone): string {
    return (PRE_ADHAN_TONES.find((item) => item.id === tone) ?? PRE_ADHAN_TONES[0]).file;
}

/** A voice is the point of the reminder, so it comes through clearly but not as an alarm. */
export const PRE_ADHAN_TONE_VOLUME = 0.7;
