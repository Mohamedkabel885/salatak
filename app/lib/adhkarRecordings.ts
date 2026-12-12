// Whole-section recordings: أذكار الصباح read end to end in one file, and أذكار المساء likewise.
//
// A reciter's name is written only when the source itself writes it: the card shows `by` when it is
// here and «تسجيل كامل» when the upload names nobody. A licence is printed only when the source
// states one, so the two مشاري راشد العفاسي files carry no licence line at all. Adding another recording is one more
// entry in the array, nothing else: the card, the player, the download and the remembered choice
// all read this list.
//
// The URLs are archive.org's own download paths. The file names in that item are stored with their
// percent-escapes as literal characters, which is why the paths below look double-encoded; a single
// encoding 404s.

export type SectionId = 'sabah' | 'masaa';

export type SectionRecording = {
    id: string;
    /** the file itself: استماع streams it, تحميل puts it on the shelf */
    url: string;
    /** the page the file came from, where its licence is stated */
    item: string;
    /** left out when the source states no licence: the card then prints no licence at all */
    licence?: string;
    licenceUrl?: string;
    /** the length the file itself reports, in seconds */
    seconds: number;
    bytes: number;
    /** only when the source names him */
    by?: string;
    /** where the file stops being adhkar, in seconds: the مساء file ends with an advert and a
     *  rights line, so the player never goes past this */
    end?: number;
    /** the card that is being recited from this second on, in the recording's own order */
    marks?: { id: string; at: number }[];
};

export const SECTION_RECORDINGS: Record<SectionId, SectionRecording[]> = {
    sabah: [
        {
            id: 'archive-alafasy-sabah',
            url: 'https://archive.org/download/adkar_sabah_masae_safar/adkar_affassi_assaba7.mp3',
            item: 'https://archive.org/details/adkar_sabah_masae_safar',
            seconds: 1149.71,
            bytes: 36794956,
            by: 'مشاري راشد العفاسي',
            marks: [
                { id: 'b2', at: 24 },
                { id: 'b4', at: 95 },
                { id: 'b5', at: 118 },
                { id: 'b6', at: 133 },
                { id: 'b7', at: 347 },
                { id: 'b9', at: 397 },
                { id: 'b11', at: 420 },
                { id: 'b12', at: 467 },
                { id: 'b14', at: 565 },
                { id: 'b16', at: 591 },
                { id: 'b17', at: 672 },
                { id: 'b18', at: 741 },
                { id: 'b19', at: 780 },
                { id: 'b20', at: 810 },
                { id: 'b21', at: 845 },
                { id: 'b22', at: 884 },
                { id: 'b23', at: 893 },
                { id: 'b25', at: 918 },
                { id: 'b34', at: 947 },
                { id: 'b28', at: 976 },
                { id: 'b32', at: 987 },
                { id: 'b31', at: 1053 },
                { id: 'b27', at: 1086 },
                { id: 'b33', at: 1096 },
                { id: 'b29', at: 1113 },
            ],
        },
    ],
    masaa: [
        {
            id: 'archive-alafasy-masaa',
            url: 'https://archive.org/download/adkar_sabah_masae_safar/adkar_affassi_lmasae.mp3',
            item: 'https://archive.org/details/adkar_sabah_masae_safar',
            seconds: 1299.07,
            bytes: 41572352,
            by: 'مشاري راشد العفاسي',
            end: 1200,
            marks: [
                { id: 'e2', at: 6 },
                { id: 'e4', at: 101 },
                { id: 'e5', at: 124 },
                { id: 'e6', at: 164 },
                { id: 'e8', at: 353 },
                { id: 'e10', at: 413 },
                { id: 'e11', at: 449 },
                { id: 'e13', at: 478 },
                { id: 'e15', at: 581 },
                { id: 'e16', at: 638 },
                { id: 'e17', at: 696 },
                { id: 'e18', at: 770 },
                { id: 'e19', at: 813 },
                { id: 'e20', at: 845 },
                { id: 'e21', at: 883 },
                { id: 'e22', at: 925 },
                { id: 'e24', at: 931 },
                { id: 'e26', at: 959 },
                { id: 'e29', at: 970 },
                { id: 'e34', at: 992 },
                { id: 'e28', at: 1019 },
                { id: 'e32', at: 1025 },
                { id: 'e30', at: 1074 },
            ],
        },
    ],
};
