// The adhan recordings the page can play. Each file is a genuine recording, bundled with the
// page so it plays without a network round trip; the muezzin is named on the page.

export type Muezzin = {
    id: string;
    ar: string;
    en: string;
    file: string;
};

export const MUEZZINS: Muezzin[] = [
    { id: 'mishary', ar: 'الشيخ مشاري راشد العفاسي', en: 'Mishary Rashid Alafasy', file: '/audio/adhan-mishary.mp3' },
    { id: 'nafees', ar: 'الشيخ أحمد النفيس', en: 'Ahmad al-Nafees', file: '/audio/adhan-nafees.mp3' },
    { id: 'zahrani', ar: 'الشيخ منصور الزهراني', en: 'Mansour Al-Zahrani', file: '/audio/adhan-zahrani.mp3' },
    { id: 'ozcan', ar: 'الحافظ مصطفى أوزجان (تركيا)', en: 'Hafiz Mustafa Özcan (Turkey)', file: '/audio/adhan-ozcan.mp3' },
];

export function muezzinOf(id: string) {
    return MUEZZINS.find((item) => item.id === id) ?? MUEZZINS[0];
}
