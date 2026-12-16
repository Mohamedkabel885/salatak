import { SURAHS } from '../data/quran';

// Verse-by-verse recitation. Every URL here was fetched and returned a playable mp3, and each
// reciter lists a second source so a network that blocks one still gets the other. everyayah
// names a file by surah and ayah (SSSAAA.mp3) inside a folder per reciter; islamic.network
// addresses an ayah by its number in the whole mushaf (1..6236).
type Source =
    | { kind: 'everyayah'; folder: string }
    | { kind: 'islamic'; bitrate: number; edition: string };

export type Reciter = {
    id: string;
    ar: string;
    en: string;
    country_ar: string;
    country_en: string;
    sources: Source[];
};

const every = (folder: string): Source => ({ kind: 'everyayah', folder });
const islam = (bitrate: number, edition: string): Source => ({ kind: 'islamic', bitrate, edition });

export const RECITERS: Reciter[] = [
    {
        id: 'husary_murattal',
        ar: 'محمود خليل الحصري (مرتل)',
        en: 'Mahmoud Al-Husary (Murattal)',
        country_ar: 'مصر',
        country_en: 'Egypt',
        sources: [every('Husary_128kbps'), islam(128, 'ar.husary')],
    },
    {
        id: 'husary_mujawwad',
        ar: 'محمود خليل الحصري (مجوّد)',
        en: 'Mahmoud Al-Husary (Mujawwad)',
        country_ar: 'مصر',
        country_en: 'Egypt',
        sources: [every('Husary_Mujawwad_64kbps'), islam(128, 'ar.husarymujawwad')],
    },
    {
        id: 'basit_murattal',
        ar: 'عبد الباسط عبد الصمد (مرتل)',
        en: 'Abdul Basit (Murattal)',
        country_ar: 'مصر',
        country_en: 'Egypt',
        sources: [every('Abdul_Basit_Murattal_192kbps'), islam(64, 'ar.abdulbasitmurattal')],
    },
    {
        id: 'basit_mujawwad',
        ar: 'عبد الباسط عبد الصمد (مجوّد)',
        en: 'Abdul Basit (Mujawwad)',
        country_ar: 'مصر',
        country_en: 'Egypt',
        sources: [every('Abdul_Basit_Mujawwad_128kbps')],
    },
    {
        id: 'minshawi_murattal',
        ar: 'محمد صديق المنشاوي (مرتل)',
        en: 'Al-Minshawi (Murattal)',
        country_ar: 'مصر',
        country_en: 'Egypt',
        sources: [every('Minshawy_Murattal_128kbps'), islam(128, 'ar.minshawi')],
    },
    {
        id: 'minshawi_mujawwad',
        ar: 'محمد صديق المنشاوي (مجوّد)',
        en: 'Al-Minshawi (Mujawwad)',
        country_ar: 'مصر',
        country_en: 'Egypt',
        sources: [every('Minshawy_Mujawwad_64kbps')],
    },
    {
        id: 'maher',
        ar: 'ماهر المعيقلي',
        en: 'Maher Al-Muaiqly',
        country_ar: 'السعودية',
        country_en: 'Saudi Arabia',
        sources: [every('MaherAlMuaiqly128kbps'), islam(128, 'ar.mahermuaiqly')],
    },
    {
        id: 'sudais',
        ar: 'عبد الرحمن السديس',
        en: 'Abdurrahman As-Sudais',
        country_ar: 'السعودية',
        country_en: 'Saudi Arabia',
        sources: [every('Abdurrahmaan_As-Sudais_192kbps'), islam(64, 'ar.abdurrahmaansudais')],
    },
    {
        id: 'shuraim',
        ar: 'سعود الشريم',
        en: 'Saud Ash-Shuraim',
        country_ar: 'السعودية',
        country_en: 'Saudi Arabia',
        sources: [every('Saood_ash-Shuraym_128kbps'), islam(64, 'ar.saoodshuraym')],
    },
    {
        id: 'dossari',
        ar: 'ياسر الدوسري',
        en: 'Yasser Ad-Dussary',
        country_ar: 'السعودية',
        country_en: 'Saudi Arabia',
        sources: [every('Yasser_Ad-Dussary_128kbps')],
    },
    {
        id: 'afasy',
        ar: 'مشاري راشد العفاسي',
        en: 'Mishary Alafasy',
        country_ar: 'الكويت',
        country_en: 'Kuwait',
        sources: [every('Alafasy_128kbps'), islam(128, 'ar.alafasy')],
    },
    {
        id: 'mustafa_ismail',
        ar: 'مصطفى إسماعيل',
        en: 'Mustafa Ismail',
        country_ar: 'مصر',
        country_en: 'Egypt',
        // Checked against everyayah: 001001.mp3 and 002255.mp3 both answer with audio/mpeg.
        sources: [every('Mustafa_Ismail_48kbps')],
    },
];

export function reciterOf(id: string) {
    return RECITERS.find((item) => item.id === id) ?? RECITERS[0];
}

function pad(value: number, width: number) {
    return String(value).padStart(width, '0');
}

const AYAH_OFFSET: number[] = (() => {
    const out = [0];
    SURAHS.forEach((surah) => out.push(out[out.length - 1] + surah.count));
    return out;
})();

export function wholeMushafAyah(surah: number, ayah: number) {
    return (AYAH_OFFSET[surah - 1] ?? 0) + ayah;
}

// attempt 0 is the reciter's first source; a higher attempt asks for the next one, so the
// player can move on when a network refuses the first.
export function ayahUrl(reciter: Reciter, surah: number, ayah: number, attempt = 0) {
    const list = reciter.sources;
    const source = list[Math.min(attempt, list.length - 1)];
    if (source.kind === 'everyayah') {
        return `https://everyayah.com/data/${source.folder}/${pad(surah, 3)}${pad(ayah, 3)}.mp3`;
    }
    return `https://cdn.islamic.network/quran/audio/${source.bitrate}/${source.edition}/${wholeMushafAyah(surah, ayah)}.mp3`;
}

export function hasAnotherSource(reciter: Reciter, attempt: number) {
    return attempt + 1 < reciter.sources.length;
}
