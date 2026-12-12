import type { Method } from './prayer';

export type City = { id: string; name: string; country: string; lat: number; lng: number };

export const CITIES: City[] = [
    { id: 'cairo', name: 'القاهرة', country: 'مصر', lat: 30.0444, lng: 31.2357 },
    { id: 'giza', name: 'الجيزة', country: 'مصر', lat: 30.0131, lng: 31.2089 },
    { id: 'alex', name: 'الإسكندرية', country: 'مصر', lat: 31.2001, lng: 29.9187 },
    { id: 'qalyubia', name: 'بنها', country: 'مصر', lat: 30.4667, lng: 31.1833 },
    { id: 'sharqia', name: 'الزقازيق', country: 'مصر', lat: 30.5877, lng: 31.502 },
    { id: 'dakahlia', name: 'المنصورة', country: 'مصر', lat: 31.0409, lng: 31.3785 },
    { id: 'gharbia', name: 'طنطا', country: 'مصر', lat: 30.7865, lng: 31.0004 },
    { id: 'menoufia', name: 'شبين الكوم', country: 'مصر', lat: 30.5543, lng: 31.01 },
    { id: 'kafrelsheikh', name: 'كفر الشيخ', country: 'مصر', lat: 31.1107, lng: 30.9388 },
    { id: 'beheira', name: 'دمنهور', country: 'مصر', lat: 31.0341, lng: 30.4682 },
    { id: 'damietta', name: 'دمياط', country: 'مصر', lat: 31.4165, lng: 31.8133 },
    { id: 'portsaid', name: 'بورسعيد', country: 'مصر', lat: 31.2653, lng: 32.3019 },
    { id: 'ismailia', name: 'الإسماعيلية', country: 'مصر', lat: 30.5965, lng: 32.2715 },
    { id: 'suez', name: 'السويس', country: 'مصر', lat: 29.9668, lng: 32.5498 },
    { id: 'arish', name: 'العريش', country: 'مصر', lat: 31.1316, lng: 33.7984 },
    { id: 'tour', name: 'الطور', country: 'مصر', lat: 28.2411, lng: 33.6222 },
    { id: 'benisuef', name: 'بني سويف', country: 'مصر', lat: 29.0661, lng: 31.0994 },
    { id: 'fayoum', name: 'الفيوم', country: 'مصر', lat: 29.3084, lng: 30.8428 },
    { id: 'minya', name: 'المنيا', country: 'مصر', lat: 28.0871, lng: 30.7618 },
    { id: 'assiut', name: 'أسيوط', country: 'مصر', lat: 27.1809, lng: 31.1837 },
    { id: 'sohag', name: 'سوهاج', country: 'مصر', lat: 26.5591, lng: 31.6957 },
    { id: 'qena', name: 'قنا', country: 'مصر', lat: 26.1551, lng: 32.716 },
    { id: 'luxor', name: 'الأقصر', country: 'مصر', lat: 25.6872, lng: 32.6396 },
    { id: 'aswan', name: 'أسوان', country: 'مصر', lat: 24.0889, lng: 32.8998 },
    { id: 'hurghada', name: 'الغردقة', country: 'مصر', lat: 27.2579, lng: 33.8116 },
    { id: 'kharga', name: 'الخارجة', country: 'مصر', lat: 25.439, lng: 30.5586 },
    { id: 'matrouh', name: 'مرسى مطروح', country: 'مصر', lat: 31.3543, lng: 27.2373 },
    { id: 'makkah', name: 'مكة المكرمة', country: 'السعودية', lat: 21.4225, lng: 39.8262 },
    { id: 'madinah', name: 'المدينة المنورة', country: 'السعودية', lat: 24.4672, lng: 39.6111 },
    { id: 'riyadh', name: 'الرياض', country: 'السعودية', lat: 24.7136, lng: 46.6753 },
    { id: 'jeddah', name: 'جدة', country: 'السعودية', lat: 21.4858, lng: 39.1925 },
    { id: 'dubai', name: 'دبي', country: 'الإمارات', lat: 25.2048, lng: 55.2708 },
    { id: 'doha', name: 'الدوحة', country: 'قطر', lat: 25.2854, lng: 51.531 },
    { id: 'kuwait', name: 'الكويت', country: 'الكويت', lat: 29.3759, lng: 47.9774 },
    { id: 'manama', name: 'المنامة', country: 'البحرين', lat: 26.2285, lng: 50.586 },
    { id: 'muscat', name: 'مسقط', country: 'عُمان', lat: 23.588, lng: 58.3829 },
    { id: 'amman', name: 'عمّان', country: 'الأردن', lat: 31.9539, lng: 35.9106 },
    { id: 'beirut', name: 'بيروت', country: 'لبنان', lat: 33.8938, lng: 35.5018 },
    { id: 'damascus', name: 'دمشق', country: 'سوريا', lat: 33.5138, lng: 36.2765 },
    { id: 'baghdad', name: 'بغداد', country: 'العراق', lat: 33.3152, lng: 44.3661 },
    { id: 'khartoum', name: 'الخرطوم', country: 'السودان', lat: 15.5007, lng: 32.5599 },
    { id: 'tripoli', name: 'طرابلس', country: 'ليبيا', lat: 32.8872, lng: 13.1913 },
    { id: 'tunis', name: 'تونس', country: 'تونس', lat: 36.8065, lng: 10.1815 },
    { id: 'algiers', name: 'الجزائر', country: 'الجزائر', lat: 36.7538, lng: 3.0588 },
    { id: 'rabat', name: 'الرباط', country: 'المغرب', lat: 34.0209, lng: -6.8416 },
    { id: 'istanbul', name: 'إستانبول', country: 'تركيا', lat: 41.0082, lng: 28.9784 },
    { id: 'london', name: 'لندن', country: 'بريطانيا', lat: 51.5074, lng: -0.1278 },
    { id: 'paris', name: 'باريس', country: 'فرنسا', lat: 48.8566, lng: 2.3522 },
    { id: 'berlin', name: 'برلين', country: 'ألمانيا', lat: 52.52, lng: 13.405 },
    { id: 'newyork', name: 'نيويورك', country: 'أمريكا', lat: 40.7128, lng: -74.006 },
    { id: 'toronto', name: 'تورونتو', country: 'كندا', lat: 43.6532, lng: -79.3832 },
    { id: 'osaka', name: 'أوساكا', country: 'اليابان', lat: 34.6937, lng: 135.5023 },
    { id: 'tokyo', name: 'طوكيو', country: 'اليابان', lat: 35.6762, lng: 139.6503 },
    { id: 'kl', name: 'كوالالمبور', country: 'ماليزيا', lat: 3.139, lng: 101.6869 },
    { id: 'jakarta', name: 'جاكرتا', country: 'إندونيسيا', lat: -6.2088, lng: 106.8456 },
];

export const METHODS: Method[] = [
    { id: 'egypt', label: 'الهيئة المصرية العامة للمساحة', fajrAngle: 19.5, ishaAngle: 17.5 },
    { id: 'mwl', label: 'رابطة العالم الإسلامي', fajrAngle: 18, ishaAngle: 17 },
    { id: 'umm', label: 'أم القرى', fajrAngle: 18.5, ishaAngle: null, ishaMinutes: 90 },
    { id: 'karachi', label: 'كراتشي', fajrAngle: 18, ishaAngle: 18 },
    { id: 'isna', label: 'أمريكا الشمالية', fajrAngle: 15, ishaAngle: 15 },
    { id: 'dubai', label: 'الإمارات', fajrAngle: 18.2, ishaAngle: 18.2 },
];

export type { Dhikr, DhikrCategory } from './adhkar';
export { ADHKAR } from './adhkar';

export const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerKey = (typeof PRAYER_KEYS)[number];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
    fajr: 'الفجر',
    dhuhr: 'الظهر',
    asr: 'العصر',
    maghrib: 'المغرب',
    isha: 'العشاء',
};


// The wird: optional acts a man keeps up with, ticked each day (the ticks clear at midnight).
export type WirdItem = { id: string; ar: string; en: string; noteAr: string; noteEn: string };

export const AWRAD: WirdItem[] = [
    { id: 'quran', ar: 'ورد القرآن', en: 'Quran portion', noteAr: 'صفحة بعد كل صلاة', noteEn: 'A page after each prayer' },
    { id: 'istighfar', ar: 'استغفار', en: 'Istighfar', noteAr: 'في أي وقت من اليوم', noteEn: 'Any time of day' },
    { id: 'salawat', ar: 'صلاة على النبي', en: 'Blessings on the Prophet', noteAr: 'بعد المغرب', noteEn: 'After Maghrib' },
    { id: 'qiyam', ar: 'قيام الليل', en: 'Night prayer', noteAr: 'ركعتان على الأقل', noteEn: 'At least two rakʿahs' },
    { id: 'witr', ar: 'الوتر', en: 'Witr', noteAr: 'بعد العشاء، وآخره أفضل', noteEn: 'After Isha, last of the night' },
    { id: 'duha', ar: 'صلاة الضحى', en: 'Duha prayer', noteAr: 'من بعد الشروق لحد الظهر', noteEn: 'Sunrise to noon' },
    { id: 'rawatib', ar: 'السنن الرواتب', en: 'Sunnah prayers', noteAr: '١٢ ركعة مع الفرائض', noteEn: '12 rakʿahs with the fard' },
    { id: 'siyam', ar: 'صيام الاثنين', en: 'Monday fast', noteAr: 'علّم على اليوم اللي تصوم فيه', noteEn: 'Tick the days you fast' },
    { id: 'siyam-khamis', ar: 'صيام الخميس', en: 'Thursday fast', noteAr: 'علّم على اليوم اللي تصوم فيه', noteEn: 'Tick the days you fast' },
    { id: 'kahf', ar: 'سورة الكهف', en: 'Surat al-Kahf', noteAr: 'يوم الجمعة', noteEn: 'On Friday' }
];
