// The iqama callout: one short line per prayer, spoken, no music.
//
// `line` is exactly what the clip says, kept beside the file so the pairing is never guessed.
// To swap a clip: drop the file in public/audio/iqama/ and point `file` at it here. A prayer
// with no clip plays the app's own short chime instead, so the iqama is never silent by accident.
export type IqamaClip = { file: string; line: string };

export const IQAMA_CLIPS: Record<string, IqamaClip | null> = {
    fajr: { file: '/audio/iqama/fajr.mp3', line: 'اقتربت صلاة الفجر' },
    dhuhr: { file: '/audio/iqama/dhuhr.mp3', line: 'اقتربت صلاة الظهر' },
    asr: { file: '/audio/iqama/asr.mp3', line: 'اقتربت صلاة العصر' },
    maghrib: { file: '/audio/iqama/maghrib.mp3', line: 'اقتربت صلاة المغرب' },
    isha: { file: '/audio/iqama/isha.mp3', line: 'اقتربت صلاة العشاء' },
};
