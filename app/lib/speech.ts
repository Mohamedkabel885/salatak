// Reading a dhikr out loud with the device's own voice. The recitation cannot use an audio
// element on his phone, but speech synthesis is a different engine that plays through the
// system, so the cards use it: nothing plays until the speaker on a card is pressed, one dhikr
// at a time, and the wording handed to it is the card's own wording, character for character.
let current: SpeechSynthesisUtterance | null = null;
let arabicVoice: SpeechSynthesisVoice | null = null;

function synth(): SpeechSynthesis | null {
    if (typeof window === 'undefined') return null;
    const api = (window as unknown as { speechSynthesis?: SpeechSynthesis }).speechSynthesis;
    return api ?? null;
}

function pickVoice(api: SpeechSynthesis) {
    if (arabicVoice) return arabicVoice;
    const voices = api.getVoices();
    arabicVoice = voices.find((voice) => /^ar/i.test(voice.lang)) ?? null;
    return arabicVoice;
}

/** True when this browser has a speech engine at all (his Android Chrome does). */
export function speechAvailable() {
    return synth() !== null;
}

/** Read one dhikr aloud. Returns false when the device has no voice to read it with. */
export function speakDhikr(text: string, onEnd?: () => void): boolean {
    const api = synth();
    if (!api) return false;
    stopSpeech();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickVoice(api);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang ?? 'ar-SA';
    utterance.rate = 0.85;
    utterance.pitch = 1;
    utterance.onend = () => {
        if (current !== utterance) return;
        current = null;
        onEnd?.();
    };
    utterance.onerror = () => {
        if (current !== utterance) return;
        current = null;
        onEnd?.();
    };
    current = utterance;
    api.speak(utterance);
    return true;
}

export function stopSpeech() {
    const api = synth();
    if (!api) return;
    current = null;
    try {
        api.cancel();
    } catch {
        // nothing was speaking
    }
}
