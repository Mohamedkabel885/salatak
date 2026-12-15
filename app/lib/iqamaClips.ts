// The iqama callout: one short line per prayer, spoken, no music.
//
// `line` is exactly what the clip says, kept beside the file so the pairing is never guessed.
// To swap a clip: drop the file in public/audio/iqama/ and point `file` at it here. A prayer
// with no clip plays the app's own short chime instead, so the iqama is never silent by accident.
export type IqamaClip = { file: string; line: string };

// One recording for all five: «قد قامت الصلاة». The same file is named by every prayer, so the
// callout says the same thing whenever it comes.
const QAD_QAMAT = { file: '/audio/iqama/qad-qamat.mp3', line: 'قد قامت الصلاة' };

export const IQAMA_CLIPS: Record<string, IqamaClip | null> = {
    fajr: QAD_QAMAT,
    dhuhr: QAD_QAMAT,
    asr: QAD_QAMAT,
    maghrib: QAD_QAMAT,
    isha: QAD_QAMAT,
};
