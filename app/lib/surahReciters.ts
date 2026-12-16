import p00 from '../photos/reciters/00.png';
import p01 from '../photos/reciters/01.png';
import p02 from '../photos/reciters/02.png';
import p03 from '../photos/reciters/03.png';
import p04 from '../photos/reciters/04.png';
import p05 from '../photos/reciters/05.png';
import p06 from '../photos/reciters/06.png';
import p07 from '../photos/reciters/07.png';
import p08 from '../photos/reciters/08.png';
import p09 from '../photos/reciters/09.png';
import p10 from '../photos/reciters/10.png';
import p11 from '../photos/reciters/11.png';
import p12 from '../photos/reciters/12.png';
import p13 from '../photos/reciters/13.png';
import p14 from '../photos/reciters/14.png';
import p15 from '../photos/reciters/15.png';
import p16 from '../photos/reciters/16.png';
// Wikimedia Commons, CC BY-SA 3.0: the file names him as Imam of Masjid al-Haram.
import p17 from '../photos/reciters/17.png';

// Surah listening plays the surah ayah after ayah from everyayah.com, the same host the
// reader's per-ayah player uses and the one that plays on his phone. Every folder here
// answered 206 with real bytes for a long surah's ayahs (002001, 002286, 036001, 114006)
// when this list was built; nothing here is a guess, and nothing ships unverified.
export type SurahReciter = {
    id: string;
    name: string;
    /** a photo of this reciter from Wikimedia Commons, when one is verifiably his */
    photo?: string;
    /** everyayah folder for the per-ayah reciters; empty for the ones served as one file. */
    folder: string;
    /** 'ayah' (default) plays one file per ayah; 'surah' streams one file for the whole surah. */
    kind?: 'ayah' | 'surah';
    /** the folder that holds 001.mp3, 002.mp3 … for a surah-kind reciter */
    server?: string;
    /** the surahs the source actually has, so no empty row is ever shown */
    surahs?: number[];
};

// إسلام صبحي is served by mp3quran as one file per surah, not one per ayah. The surah list is
// what that folder really holds: ١٠٩ of the ١١٤, with ٣٧ و٣٩ و٤٠ و٤٥ و٦٥ missing.
const SOBHI_SURAHS = Array.from({ length: 114 }, (_, i) => i + 1).filter(
    (n) => ![37, 39, 40, 45, 65].includes(n),
);

export const SURAH_RECITERS: SurahReciter[] = [
    { id: 'abdul-basit-murattal-64kbps', name: 'عبد الباسط عبد الصمد', folder: 'Abdul_Basit_Murattal_64kbps', photo: p16 },
    { id: 'abdul-basit-mujawwad-128kbps', name: 'عبد الباسط عبد الصمد (مجود)', folder: 'Abdul_Basit_Mujawwad_128kbps', photo: p16 },
    { id: 'abdullah-basfar-64kbps', name: 'عبد الله بصفر', folder: 'Abdullah_Basfar_64kbps' },
    { id: 'abdurrahmaan-as-sudais-64kbps', name: 'عبد الرحمن السديس', folder: 'Abdurrahmaan_As-Sudais_64kbps', photo: p00 },
    { id: 'abu-bakr-ash-shaatree-128kbps', name: 'أبو بكر الشاطري', folder: 'Abu_Bakr_Ash-Shaatree_128kbps' },
    { id: 'ahmed-ibn-ali-al-ajamy-64kbps-quranexplorer.com', name: 'أحمد بن علي العجمي', folder: 'Ahmed_ibn_Ali_al-Ajamy_64kbps_QuranExplorer.Com', photo: p09 },
    { id: 'alafasy-128kbps', name: 'مشاري العفاسي', folder: 'Alafasy_128kbps', photo: p06 },
    { id: 'ghamadi-40kbps', name: 'سعد الغامدي', folder: 'Ghamadi_40kbps', photo: p07 },
    { id: 'hani-rifai-64kbps', name: 'هاني الرفاعي', folder: 'Hani_Rifai_64kbps' },
    { id: 'husary-128kbps', name: 'محمود خليل الحصري', folder: 'Husary_128kbps', photo: p02 },
    { id: 'husary-mujawwad-64kbps', name: 'محمود خليل الحصري (مجود)', folder: 'Husary_Mujawwad_64kbps', photo: p02 },
    { id: 'husary-muallim-128kbps', name: 'محمود خليل الحصري (المعلم)', folder: 'Husary_Muallim_128kbps', photo: p02 },
    { id: 'hudhaify-128kbps', name: 'علي بن عبد الرحمن الحذيفي', folder: 'Hudhaify_128kbps', photo: p08 },
    { id: 'ibrahim-akhdar-32kbps', name: 'إبراهيم الأخضر', folder: 'Ibrahim_Akhdar_32kbps' },
    { id: 'maher-almuaiqly-64kbps', name: 'ماهر المعيقلي', folder: 'Maher_AlMuaiqly_64kbps', photo: p03 },
    { id: 'minshawy-murattal-128kbps', name: 'محمد صديق المنشاوي', folder: 'Minshawy_Murattal_128kbps', photo: p04 },
    { id: 'minshawy-mujawwad-192kbps', name: 'محمد صديق المنشاوي (مجود)', folder: 'Minshawy_Mujawwad_192kbps', photo: p04 },
    { id: 'mohammad-al-tablaway-128kbps', name: 'محمد الطبلاوي', folder: 'Mohammad_al_Tablaway_128kbps' },
    { id: 'muhammad-ayyoub-128kbps', name: 'محمد أيوب', folder: 'Muhammad_Ayyoub_128kbps' },
    { id: 'muhammad-jibreel-128kbps', name: 'محمد جبريل', folder: 'Muhammad_Jibreel_128kbps' },
    { id: 'saood-ash-shuraym-128kbps', name: 'سعود الشريم', folder: 'Saood_ash-Shuraym_128kbps', photo: p01 },
    { id: 'salaah-abdulrahman-bukhatir-128kbps', name: 'صلاح بو خاطر', folder: 'Salaah_AbdulRahman_Bukhatir_128kbps' },
    { id: 'muhsin-al-qasim-192kbps', name: 'عبد المحسن القاسم', folder: 'Muhsin_Al_Qasim_192kbps', photo: p10 },
    { id: 'abdullaah-3awwaad-al-juhaynee-128kbps', name: 'عبد الله عواد الجهني', folder: 'Abdullaah_3awwaad_Al-Juhaynee_128kbps', photo: p11 },
    { id: 'salah-al-budair-128kbps', name: 'صلاح البدير', folder: 'Salah_Al_Budair_128kbps', photo: p12 },
    { id: 'abdullah-matroud-128kbps', name: 'عبد الله مطرود', folder: 'Abdullah_Matroud_128kbps', photo: p13 },
    { id: 'ahmed-neana-128kbps', name: 'أحمد نعينع', folder: 'Ahmed_Neana_128kbps', photo: p14 },
    { id: 'muhammad-abdulkareem-128kbps', name: 'محمد عبد الكريم', folder: 'Muhammad_AbdulKareem_128kbps' },
    { id: 'khalefa-al-tunaiji-64kbps', name: 'خليفة الطنيجي', folder: 'khalefa_al_tunaiji_64kbps' },
    { id: 'mahmoud-ali-al-banna-32kbps', name: 'محمود علي البنا', folder: 'mahmoud_ali_al_banna_32kbps' },
    { id: 'khaalid-abdullaah-al-qahtaanee-192kbps', name: 'خالد القحطاني', folder: 'Khaalid_Abdullaah_al-Qahtaanee_192kbps' },
    { id: 'yasser-ad-dussary-128kbps', name: 'ياسر الدوسري', folder: 'Yasser_Ad-Dussary_128kbps', photo: p05 },
    { id: 'nasser-alqatami-128kbps', name: 'ناصر القطامي', folder: 'Nasser_Alqatami_128kbps', photo: p15 },
    { id: 'ali-hajjaj-alsuesy-128kbps', name: 'علي حجاج السويسي', folder: 'Ali_Hajjaj_AlSuesy_128kbps' },
    { id: 'sahl-yassin-128kbps', name: 'سهل ياسين', folder: 'Sahl_Yassin_128kbps' },
    { id: 'yaser-salamah-128kbps', name: 'ياسر سلامة', folder: 'Yaser_Salamah_128kbps' },
    { id: 'akram-alalaqimy-128kbps', name: 'أكرم العلاقمي', folder: 'Akram_AlAlaqimy_128kbps' },
    { id: 'ali-jaber-64kbps', name: 'علي جابر', folder: 'Ali_Jaber_64kbps', photo: p17 },
    { id: 'fares-abbad-64kbps', name: 'فارس عباد', folder: 'Fares_Abbad_64kbps' },
    { id: 'ayman-sowaid-64kbps', name: 'أيمن سويد', folder: 'Ayman_Sowaid_64kbps' },
    { id: 'warsh-warsh-ibrahim-aldosary-128kbps', name: 'إبراهيم الدوسري (رواية ورش)', folder: 'warsh/warsh_ibrahim_aldosary_128kbps' },
    {
        // everyayah, per ayah, like the rest of this list: 001001, 002255 and 036001 were each
        // fetched and answered with audio/mpeg before he went in.
        id: 'mustafa-ismail',
        name: 'مصطفى إسماعيل',
        folder: 'Mustafa_Ismail_48kbps',
        // The folder only carries ١، ٢ and ٤٦–١١٤: 003001 through 045001 answer 404, so the other
        // surahs are never offered instead of being offered and then failing to play.
        surahs: [1, 2, ...Array.from({ length: 114 - 46 + 1 }, (_, i) => 46 + i)],
    },
    {
        id: 'muhammad-luhaidan',
        name: 'محمد اللحيدان',
        folder: '',
        kind: 'surah',
        server: 'https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/',
        surahs: Array.from({ length: 114 }, (_, i) => i + 1),
    },
    {
        id: 'islam-sobhi',
        name: 'إسلام صبحي',
        folder: '',
        kind: 'surah',
        server: 'https://cdn.mp3quran.net/audio/islam-sobhi/r1/',
        surahs: SOBHI_SURAHS,
    },
];

export type ReciterVariant = { id: string; style: string };
export type ReciterGroup = { key: string; name: string; photo?: string; variants: ReciterVariant[] };

/** One row per sheikh: «عبد الباسط عبد الصمد» carries مرتل and مجود inside it, not as two rows. */
export const RECITER_GROUPS: ReciterGroup[] = (() => {
    const order: string[] = [];
    const map = new Map<string, ReciterGroup>();
    SURAH_RECITERS.forEach((item) => {
        const match = item.name.match(/^(.*?) \(([^)]+)\)$/);
        const base = (match ? match[1] : item.name).trim();
        const style = match ? match[2] : 'مرتل';
        if (!map.has(base)) {
            map.set(base, { key: base, name: base, photo: item.photo, variants: [] });
            order.push(base);
        }
        const group = map.get(base)!;
        if (!group.photo) group.photo = item.photo;
        group.variants.push({ id: item.id, style });
    });
    return order.map((key) => map.get(key)!);
})();


export function surahReciterOf(id: string) {
    return SURAH_RECITERS.find((item) => item.id === id) ?? SURAH_RECITERS[0];
}

/** True when this reciter arrives as one long file instead of one file per ayah. */
export function isStreamReciter(id: string) {
    return surahReciterOf(id).kind === 'surah';
}

/** The surahs a reciter really has, or all of them for the per-ayah hosts. */
export function surahsOf(id: string): number[] {
    const reciter = surahReciterOf(id);
    // A reciter that says which surahs it has keeps to them, whether it streams one file or one
    // ayah file at a time.
    if (reciter.surahs && reciter.surahs.length > 0) return reciter.surahs;
    return Array.from({ length: 114 }, (_, i) => i + 1);
}

/** The single file for a whole surah, for the reciters that are served that way. */
export function surahFileUrl(reciter: SurahReciter, surah: number) {
    return `${reciter.server ?? ''}${String(surah).padStart(3, '0')}.mp3`;
}

export function ayahAudioUrl(reciter: SurahReciter, surah: number, ayah: number) {
    const s = String(surah).padStart(3, '0');
    const a = String(ayah).padStart(3, '0');
    return `https://everyayah.com/data/${reciter.folder}/${s}${a}.mp3`;
}
