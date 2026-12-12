import { a, c, k, type Country } from './geo';

export const WORLD: Country[] = [
    k('السعودية', 'Saudi Arabia', [
        c('مكة المكرمة', 'Makkah', 21.4225, 39.8262, 'Asia/Riyadh', [
            a('مكة المكرمة', 'Makkah', 21.4225, 39.8262),
            a('جدة', 'Jeddah', 21.4858, 39.1925),
            a('الطائف', 'Taif', 21.2703, 40.4158),
        ]),
        c('المدينة المنورة', 'Madinah', 24.4672, 39.6111, 'Asia/Riyadh', [
            a('المدينة المنورة', 'Madinah', 24.4672, 39.6111),
            a('ينبع', 'Yanbu', 24.0895, 38.0618),
            a('بدر', 'Badr', 23.78, 38.79),
        ]),
        c('الرياض', 'Riyadh', 24.7136, 46.6753, 'Asia/Riyadh', [
            a('الرياض', 'Riyadh', 24.7136, 46.6753),
            a('الخرج', 'Al Kharj', 24.1483, 47.305),
            a('الدرعية', 'Diriyah', 24.7516, 46.5736),
        ]),
        c('الدمام', 'Dammam', 26.4207, 50.0888, 'Asia/Riyadh', [
            a('الدمام', 'Dammam', 26.4207, 50.0888),
            a('الخبر', 'Khobar', 26.2794, 50.2083),
            a('الظهران', 'Dhahran', 26.2361, 50.0393),
        ]),
        c('أبها', 'Abha', 18.2164, 42.5053, 'Asia/Riyadh'),
        c('بريدة', 'Buraydah', 26.326, 43.975, 'Asia/Riyadh'),
        c('تبوك', 'Tabuk', 28.3835, 36.5662, 'Asia/Riyadh'),
        c('حائل', 'Hail', 27.5219, 41.6907, 'Asia/Riyadh'),
    ]),
    k('الإمارات', 'United Arab Emirates', [
        c('دبي', 'Dubai', 25.2048, 55.2708, 'Asia/Dubai', [
            a('دبي', 'Dubai', 25.2048, 55.2708),
            a('جبل علي', 'Jebel Ali', 25.0117, 55.0628),
            a('حتا', 'Hatta', 24.7989, 56.1158),
        ]),
        c('أبوظبي', 'Abu Dhabi', 24.4539, 54.3773, 'Asia/Dubai', [
            a('أبوظبي', 'Abu Dhabi', 24.4539, 54.3773),
            a('العين', 'Al Ain', 24.2075, 55.7447),
        ]),
        c('الشارقة', 'Sharjah', 25.3463, 55.4209, 'Asia/Dubai', [
            a('الشارقة', 'Sharjah', 25.3463, 55.4209),
            a('خورفكان', 'Khor Fakkan', 25.3392, 56.3575),
        ]),
        c('عجمان', 'Ajman', 25.4052, 55.5136, 'Asia/Dubai'),
        c('رأس الخيمة', 'Ras Al Khaimah', 25.7895, 55.9432, 'Asia/Dubai'),
        c('الفجيرة', 'Fujairah', 25.1288, 56.3265, 'Asia/Dubai'),
    ]),
    k('الكويت', 'Kuwait', [
        c('مدينة الكويت', 'Kuwait City', 29.3759, 47.9774, 'Asia/Kuwait', [
            a('مدينة الكويت', 'Kuwait City', 29.3759, 47.9774),
            a('حولي', 'Hawalli', 29.3328, 48.0283),
            a('الفروانية', 'Farwaniya', 29.2775, 47.9586),
            a('الجهراء', 'Jahra', 29.3375, 47.6581),
        ]),
        c('الأحمدي', 'Ahmadi', 29.0769, 48.0838, 'Asia/Kuwait'),
    ]),
    k('قطر', 'Qatar', [
        c('الدوحة', 'Doha', 25.2854, 51.531, 'Asia/Qatar', [
            a('الدوحة', 'Doha', 25.2854, 51.531),
            a('الوكرة', 'Al Wakrah', 25.1659, 51.5985),
            a('الخور', 'Al Khor', 25.6804, 51.4969),
        ]),
        c('الريان', 'Al Rayyan', 25.2919, 51.4244, 'Asia/Qatar'),
    ]),
    k('البحرين', 'Bahrain', [
        c('المنامة', 'Manama', 26.2285, 50.586, 'Asia/Bahrain', [
            a('المنامة', 'Manama', 26.2285, 50.586),
            a('المحرق', 'Muharraq', 26.2572, 50.6119),
            a('الرفاع', 'Riffa', 26.13, 50.555),
        ]),
    ]),
    k('عُمان', 'Oman', [
        c('مسقط', 'Muscat', 23.588, 58.3829, 'Asia/Muscat', [
            a('مسقط', 'Muscat', 23.588, 58.3829),
            a('مطرح', 'Muttrah', 23.6172, 58.5922),
            a('السيب', 'Seeb', 23.6703, 58.1891),
        ]),
        c('صلالة', 'Salalah', 17.0151, 54.0924, 'Asia/Muscat'),
        c('صحار', 'Sohar', 24.3419, 56.7094, 'Asia/Muscat'),
        c('نزوى', 'Nizwa', 22.9333, 57.5333, 'Asia/Muscat'),
    ]),
    k('اليمن', 'Yemen', [
        c('صنعاء', 'Sanaa', 15.3694, 44.191, 'Asia/Aden'),
        c('عدن', 'Aden', 12.7855, 45.0187, 'Asia/Aden'),
        c('تعز', 'Taiz', 13.5795, 44.0209, 'Asia/Aden'),
        c('حضرموت', 'Hadramout', 15.9439, 48.7772, 'Asia/Aden'),
    ]),
    k('الأردن', 'Jordan', [
        c('عمّان', 'Amman', 31.9539, 35.9106, 'Asia/Amman', [
            a('عمّان', 'Amman', 31.9539, 35.9106),
            a('الزرقاء', 'Zarqa', 32.0728, 36.088),
            a('الرصيفة', 'Russeifa', 32.0178, 36.0464),
        ]),
        c('إربد', 'Irbid', 32.5556, 35.85, 'Asia/Amman'),
        c('العقبة', 'Aqaba', 29.5321, 35.0063, 'Asia/Amman'),
        c('السلط', 'Salt', 32.0392, 35.7272, 'Asia/Amman'),
        c('مادبا', 'Madaba', 31.7167, 35.8, 'Asia/Amman'),
    ]),
    k('فلسطين', 'Palestine', [
        c('القدس', 'Jerusalem', 31.7683, 35.2137, 'Asia/Hebron', [
            a('القدس', 'Jerusalem', 31.7683, 35.2137),
            a('رام الله', 'Ramallah', 31.9038, 35.2034),
            a('بيت لحم', 'Bethlehem', 31.7054, 35.2024),
        ]),
        c('غزة', 'Gaza', 31.5017, 34.4668, 'Asia/Gaza'),
        c('نابلس', 'Nablus', 32.2211, 35.2544, 'Asia/Hebron'),
        c('الخليل', 'Hebron', 31.5326, 35.0998, 'Asia/Hebron'),
        c('جنين', 'Jenin', 32.4615, 35.3008, 'Asia/Hebron'),
    ]),
    k('لبنان', 'Lebanon', [
        c('بيروت', 'Beirut', 33.8938, 35.5018, 'Asia/Beirut', [
            a('بيروت', 'Beirut', 33.8938, 35.5018),
            a('طرابلس', 'Tripoli', 34.4367, 35.8497),
            a('صيدا', 'Saida', 33.5606, 35.3758),
        ]),
        c('زحلة', 'Zahle', 33.8463, 35.9019, 'Asia/Beirut'),
        c('جبيل', 'Jbeil', 34.123, 35.6519, 'Asia/Beirut'),
    ]),
    k('سوريا', 'Syria', [
        c('دمشق', 'Damascus', 33.5138, 36.2765, 'Asia/Damascus', [
            a('دمشق', 'Damascus', 33.5138, 36.2765),
            a('ريف دمشق', 'Rif Dimashq', 33.5167, 36.4),
        ]),
        c('حلب', 'Aleppo', 36.2021, 37.1343, 'Asia/Damascus'),
        c('حمص', 'Homs', 34.7324, 36.7137, 'Asia/Damascus'),
        c('حماة', 'Hama', 35.1318, 36.7578, 'Asia/Damascus'),
        c('اللاذقية', 'Latakia', 35.5196, 35.7915, 'Asia/Damascus'),
    ]),
    k('العراق', 'Iraq', [
        c('بغداد', 'Baghdad', 33.3152, 44.3661, 'Asia/Baghdad', [
            a('بغداد', 'Baghdad', 33.3152, 44.3661),
            a('الكاظمية', 'Kadhimiya', 33.3822, 44.3397),
            a('الأعظمية', 'Adhamiya', 33.3833, 44.3667),
        ]),
        c('البصرة', 'Basra', 30.5085, 47.7804, 'Asia/Baghdad'),
        c('الموصل', 'Mosul', 36.335, 43.1189, 'Asia/Baghdad'),
        c('أربيل', 'Erbil', 36.1901, 44.0091, 'Asia/Baghdad'),
        c('النجف', 'Najaf', 32.0, 44.3333, 'Asia/Baghdad'),
        c('كربلاء', 'Karbala', 32.6167, 44.0247, 'Asia/Baghdad'),
    ]),
    k('السودان', 'Sudan', [
        c('الخرطوم', 'Khartoum', 15.5007, 32.5599, 'Africa/Khartoum', [
            a('الخرطوم', 'Khartoum', 15.5007, 32.5599),
            a('أم درمان', 'Omdurman', 15.6445, 32.4777),
            a('الخرطوم بحري', 'Bahri', 15.6333, 32.5333),
        ]),
        c('بورتسودان', 'Port Sudan', 19.6158, 37.2164, 'Africa/Khartoum'),
        c('ود مدني', 'Wad Madani', 14.4012, 33.5199, 'Africa/Khartoum'),
        c('عطبرة', 'Atbara', 17.7022, 33.9864, 'Africa/Khartoum'),
    ]),
    k('ليبيا', 'Libya', [
        c('طرابلس', 'Tripoli', 32.8872, 13.1913, 'Africa/Tripoli'),
        c('بنغازي', 'Benghazi', 32.1167, 20.0667, 'Africa/Tripoli'),
        c('مصراتة', 'Misrata', 32.3754, 15.0925, 'Africa/Tripoli'),
        c('سبها', 'Sabha', 27.0377, 14.4283, 'Africa/Tripoli'),
    ]),
    k('تونس', 'Tunisia', [
        c('تونس', 'Tunis', 36.8065, 10.1815, 'Africa/Tunis', [
            a('تونس', 'Tunis', 36.8065, 10.1815),
            a('أريانة', 'Ariana', 36.8665, 10.1647),
            a('بن عروس', 'Ben Arous', 36.7531, 10.2189),
        ]),
        c('صفاقس', 'Sfax', 34.7406, 10.7603, 'Africa/Tunis'),
        c('سوسة', 'Sousse', 35.8256, 10.6084, 'Africa/Tunis'),
        c('القيروان', 'Kairouan', 35.6781, 10.0963, 'Africa/Tunis'),
    ]),
    k('الجزائر', 'Algeria', [
        c('الجزائر', 'Algiers', 36.7538, 3.0588, 'Africa/Algiers'),
        c('وهران', 'Oran', 35.6971, -0.6308, 'Africa/Algiers'),
        c('قسنطينة', 'Constantine', 36.365, 6.6147, 'Africa/Algiers'),
        c('عنابة', 'Annaba', 36.9, 7.7667, 'Africa/Algiers'),
        c('سطيف', 'Setif', 36.1898, 5.4108, 'Africa/Algiers'),
    ]),
    k('المغرب', 'Morocco', [
        c('الرباط', 'Rabat', 34.0209, -6.8416, 'Africa/Casablanca', [
            a('الرباط', 'Rabat', 34.0209, -6.8416),
            a('سلا', 'Sale', 34.0531, -6.7985),
            a('تمارة', 'Temara', 33.9287, -6.9067),
        ]),
        c('الدار البيضاء', 'Casablanca', 33.5731, -7.5898, 'Africa/Casablanca'),
        c('مراكش', 'Marrakesh', 31.6295, -7.9811, 'Africa/Casablanca'),
        c('فاس', 'Fez', 34.0181, -5.0078, 'Africa/Casablanca'),
        c('طنجة', 'Tangier', 35.7595, -5.834, 'Africa/Casablanca'),
        c('أكادير', 'Agadir', 30.4278, -9.5981, 'Africa/Casablanca'),
    ]),
    k('موريتانيا', 'Mauritania', [
        c('نواكشوط', 'Nouakchott', 18.0735, -15.9582, 'Africa/Nouakchott'),
        c('نواذيبو', 'Nouadhibou', 20.931, -17.0347, 'Africa/Nouakchott'),
    ]),
    k('تركيا', 'Turkey', [
        c('إستانبول', 'Istanbul', 41.0082, 28.9784, 'Europe/Istanbul', [
            a('إستانبول', 'Istanbul', 41.0082, 28.9784),
            a('الفاتح', 'Fatih', 41.0186, 28.9497),
            a('أوسكودار', 'Uskudar', 41.0267, 29.0154),
        ]),
        c('أنقرة', 'Ankara', 39.9334, 32.8597, 'Europe/Istanbul'),
        c('إزمير', 'Izmir', 38.4237, 27.1428, 'Europe/Istanbul'),
        c('بورصة', 'Bursa', 40.1885, 29.061, 'Europe/Istanbul'),
        c('أنطاليا', 'Antalya', 36.8969, 30.7133, 'Europe/Istanbul'),
        c('قونية', 'Konya', 37.8746, 32.4932, 'Europe/Istanbul'),
    ]),
    k('بريطانيا', 'United Kingdom', [
        c('لندن', 'London', 51.5074, -0.1278, 'Europe/London', [
            a('لندن', 'London', 51.5074, -0.1278),
            a('شرق لندن', 'East London', 51.5465, 0.0113),
            a('غرب لندن', 'West London', 51.5127, -0.2333),
        ]),
        c('مانشستر', 'Manchester', 53.4808, -2.2426, 'Europe/London'),
        c('برمنغهام', 'Birmingham', 52.4862, -1.8904, 'Europe/London'),
        c('ليدز', 'Leeds', 53.8008, -1.5491, 'Europe/London'),
        c('ليفربول', 'Liverpool', 53.4084, -2.9916, 'Europe/London'),
        c('غلاسكو', 'Glasgow', 55.8642, -4.2518, 'Europe/London'),
        c('برادفورد', 'Bradford', 53.796, -1.7594, 'Europe/London'),
    ]),
    k('فرنسا', 'France', [
        c('باريس', 'Paris', 48.8566, 2.3522, 'Europe/Paris', [
            a('باريس', 'Paris', 48.8566, 2.3522),
            a('سان دوني', 'Saint-Denis', 48.9362, 2.3574),
        ]),
        c('مارسيليا', 'Marseille', 43.2965, 5.3698, 'Europe/Paris'),
        c('ليون', 'Lyon', 45.764, 4.8357, 'Europe/Paris'),
        c('ليل', 'Lille', 50.6292, 3.0573, 'Europe/Paris'),
        c('تولوز', 'Toulouse', 43.6047, 1.4442, 'Europe/Paris'),
    ]),
    k('ألمانيا', 'Germany', [
        c('برلين', 'Berlin', 52.52, 13.405, 'Europe/Berlin'),
        c('فرانكفورت', 'Frankfurt', 50.1109, 8.6821, 'Europe/Berlin'),
        c('ميونخ', 'Munich', 48.1351, 11.582, 'Europe/Berlin'),
        c('هامبورغ', 'Hamburg', 53.5511, 9.9937, 'Europe/Berlin'),
        c('كولونيا', 'Cologne', 50.9375, 6.9603, 'Europe/Berlin'),
        c('شتوتغارت', 'Stuttgart', 48.7758, 9.1829, 'Europe/Berlin'),
    ]),
    k('هولندا', 'Netherlands', [
        c('أمستردام', 'Amsterdam', 52.3676, 4.9041, 'Europe/Amsterdam'),
        c('لاهاي', 'The Hague', 52.0705, 4.3007, 'Europe/Amsterdam'),
        c('روتردام', 'Rotterdam', 51.9244, 4.4777, 'Europe/Amsterdam'),
        c('أوترخت', 'Utrecht', 52.0907, 5.1214, 'Europe/Amsterdam'),
    ]),
    k('بلجيكا', 'Belgium', [
        c('بروكسل', 'Brussels', 50.8503, 4.3517, 'Europe/Brussels'),
        c('أنتويرب', 'Antwerp', 51.2194, 4.4025, 'Europe/Brussels'),
    ]),
    k('إيطاليا', 'Italy', [
        c('روما', 'Rome', 41.9028, 12.4964, 'Europe/Rome'),
        c('ميلانو', 'Milan', 45.4642, 9.19, 'Europe/Rome'),
        c('باليرمو', 'Palermo', 38.1157, 13.3615, 'Europe/Rome'),
    ]),
    k('إسبانيا', 'Spain', [
        c('مدريد', 'Madrid', 40.4168, -3.7038, 'Europe/Madrid'),
        c('برشلونة', 'Barcelona', 41.3874, 2.1686, 'Europe/Madrid'),
        c('مالقة', 'Malaga', 36.7213, -4.4214, 'Europe/Madrid'),
    ]),
    k('السويد', 'Sweden', [
        c('ستوكهولم', 'Stockholm', 59.3293, 18.0686, 'Europe/Stockholm'),
        c('مالمو', 'Malmo', 55.605, 13.0038, 'Europe/Stockholm'),
        c('غوتنبرغ', 'Gothenburg', 57.7089, 11.9746, 'Europe/Stockholm'),
    ]),
    k('النرويج', 'Norway', [
        c('أوسلو', 'Oslo', 59.9139, 10.7522, 'Europe/Oslo'),
        c('برغن', 'Bergen', 60.3913, 5.3221, 'Europe/Oslo'),
    ]),
    k('الدنمارك', 'Denmark', [
        c('كوبنهاغن', 'Copenhagen', 55.6761, 12.5683, 'Europe/Copenhagen'),
        c('آرهوس', 'Aarhus', 56.1629, 10.2039, 'Europe/Copenhagen'),
    ]),
    k('سويسرا', 'Switzerland', [
        c('زيورخ', 'Zurich', 47.3769, 8.5417, 'Europe/Zurich'),
        c('جنيف', 'Geneva', 46.2044, 6.1432, 'Europe/Zurich'),
    ]),
    k('النمسا', 'Austria', [
        c('فيينا', 'Vienna', 48.2082, 16.3738, 'Europe/Vienna'),
    ]),
    k('اليونان', 'Greece', [
        c('أثينا', 'Athens', 37.9838, 23.7275, 'Europe/Athens'),
        c('سالونيك', 'Thessaloniki', 40.6401, 22.9444, 'Europe/Athens'),
    ]),
    k('روسيا', 'Russia', [
        c('موسكو', 'Moscow', 55.7558, 37.6173, 'Europe/Moscow'),
        c('قازان', 'Kazan', 55.7963, 49.1088, 'Europe/Moscow'),
    ]),
    k('أوكرانيا', 'Ukraine', [
        c('كييف', 'Kyiv', 50.4501, 30.5234, 'Europe/Kyiv'),
    ]),
    k('أمريكا', 'United States', [
        c('نيويورك', 'New York', 40.7128, -74.006, 'America/New_York', [
            a('مانهاتن', 'Manhattan', 40.7831, -73.9712),
            a('بروكلين', 'Brooklyn', 40.6782, -73.9442),
            a('كوينز', 'Queens', 40.7282, -73.7949),
        ]),
        c('شيكاغو', 'Chicago', 41.8781, -87.6298, 'America/Chicago'),
        c('ديترويت', 'Detroit', 42.3314, -83.0458, 'America/Detroit'),
        c('هيوستن', 'Houston', 29.7604, -95.3698, 'America/Chicago'),
        c('لوس أنجلوس', 'Los Angeles', 34.0522, -118.2437, 'America/Los_Angeles'),
        c('واشنطن', 'Washington', 38.9072, -77.0369, 'America/New_York'),
    ]),
    k('كندا', 'Canada', [
        c('تورونتو', 'Toronto', 43.6532, -79.3832, 'America/Toronto', [
            a('تورونتو', 'Toronto', 43.6532, -79.3832),
            a('ميسيساغا', 'Mississauga', 43.589, -79.6441),
            a('سكاربورو', 'Scarborough', 43.7764, -79.2318),
        ]),
        c('مونتريال', 'Montreal', 45.5017, -73.5673, 'America/Toronto'),
        c('أوتاوا', 'Ottawa', 45.4215, -75.6972, 'America/Toronto'),
        c('كالغاري', 'Calgary', 51.0447, -114.0719, 'America/Edmonton'),
        c('فانكوفر', 'Vancouver', 49.2827, -123.1207, 'America/Vancouver'),
    ]),
    k('البرازيل', 'Brazil', [
        c('ساو باولو', 'Sao Paulo', -23.5505, -46.6333, 'America/Sao_Paulo'),
        c('ريو دي جانيرو', 'Rio de Janeiro', -22.9068, -43.1729, 'America/Sao_Paulo'),
    ]),
    k('المكسيك', 'Mexico', [
        c('مكسيكو سيتي', 'Mexico City', 19.4326, -99.1332, 'America/Mexico_City'),
    ]),
    k('أستراليا', 'Australia', [
        c('سيدني', 'Sydney', -33.8688, 151.2093, 'Australia/Sydney'),
        c('ملبورن', 'Melbourne', -37.8136, 144.9631, 'Australia/Melbourne'),
        c('بريزبن', 'Brisbane', -27.4698, 153.0251, 'Australia/Brisbane'),
        c('بيرث', 'Perth', -31.9505, 115.8605, 'Australia/Perth'),
    ]),
    k('نيوزيلندا', 'New Zealand', [
        c('أوكلاند', 'Auckland', -36.8485, 174.7633, 'Pacific/Auckland'),
        c('ويلينغتون', 'Wellington', -41.2865, 174.7762, 'Pacific/Auckland'),
    ]),
    k('اليابان', 'Japan', [
        c('طوكيو', 'Tokyo', 35.6762, 139.6503, 'Asia/Tokyo'),
        c('أوساكا', 'Osaka', 34.6937, 135.5023, 'Asia/Tokyo'),
        c('كيوتو', 'Kyoto', 35.0116, 135.7681, 'Asia/Tokyo'),
        c('ناغويا', 'Nagoya', 35.1815, 136.9066, 'Asia/Tokyo'),
        c('فوكوكا', 'Fukuoka', 33.5904, 130.4017, 'Asia/Tokyo'),
    ]),
    k('كوريا الجنوبية', 'South Korea', [
        c('سيول', 'Seoul', 37.5665, 126.978, 'Asia/Seoul'),
    ]),
    k('الصين', 'China', [
        c('بكين', 'Beijing', 39.9042, 116.4074, 'Asia/Shanghai'),
        c('شنغهاي', 'Shanghai', 31.2304, 121.4737, 'Asia/Shanghai'),
    ]),
    k('ماليزيا', 'Malaysia', [
        c('كوالالمبور', 'Kuala Lumpur', 3.139, 101.6869, 'Asia/Kuala_Lumpur'),
        c('بينانغ', 'Penang', 5.4141, 100.3288, 'Asia/Kuala_Lumpur'),
        c('جوهور باهرو', 'Johor Bahru', 1.4927, 103.7414, 'Asia/Kuala_Lumpur'),
    ]),
    k('إندونيسيا', 'Indonesia', [
        c('جاكرتا', 'Jakarta', -6.2088, 106.8456, 'Asia/Jakarta'),
        c('سورابايا', 'Surabaya', -7.2575, 112.7521, 'Asia/Jakarta'),
        c('باندونغ', 'Bandung', -6.9175, 107.6191, 'Asia/Jakarta'),
    ]),
    k('سنغافورة', 'Singapore', [
        c('سنغافورة', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'),
    ]),
    k('تايلاند', 'Thailand', [
        c('بانكوك', 'Bangkok', 13.7563, 100.5018, 'Asia/Bangkok'),
    ]),
    k('الهند', 'India', [
        c('دلهي', 'Delhi', 28.6139, 77.209, 'Asia/Kolkata'),
        c('مومباي', 'Mumbai', 19.076, 72.8777, 'Asia/Kolkata'),
        c('حيدر آباد', 'Hyderabad', 17.385, 78.4867, 'Asia/Kolkata'),
        c('كوتشي', 'Kochi', 9.9312, 76.2673, 'Asia/Kolkata'),
    ]),
    k('باكستان', 'Pakistan', [
        c('كراتشي', 'Karachi', 24.8607, 67.0011, 'Asia/Karachi'),
        c('لاهور', 'Lahore', 31.5204, 74.3587, 'Asia/Karachi'),
        c('إسلام آباد', 'Islamabad', 33.6844, 73.0479, 'Asia/Karachi'),
        c('بيشاور', 'Peshawar', 34.0151, 71.5249, 'Asia/Karachi'),
    ]),
    k('بنغلاديش', 'Bangladesh', [
        c('دكا', 'Dhaka', 23.8103, 90.4125, 'Asia/Dhaka'),
        c('شيتاغونغ', 'Chittagong', 22.3569, 91.7832, 'Asia/Dhaka'),
    ]),
    k('أفغانستان', 'Afghanistan', [
        c('كابول', 'Kabul', 34.5553, 69.2075, 'Asia/Kabul'),
    ]),
    k('إيران', 'Iran', [
        c('طهران', 'Tehran', 35.6892, 51.389, 'Asia/Tehran'),
        c('مشهد', 'Mashhad', 36.2605, 59.6168, 'Asia/Tehran'),
    ]),
    k('نيجيريا', 'Nigeria', [
        c('لاغوس', 'Lagos', 6.5244, 3.3792, 'Africa/Lagos'),
        c('أبوجا', 'Abuja', 9.0765, 7.3986, 'Africa/Lagos'),
        c('كانو', 'Kano', 12.0022, 8.592, 'Africa/Lagos'),
    ]),
    k('كينيا', 'Kenya', [
        c('نيروبي', 'Nairobi', -1.2921, 36.8219, 'Africa/Nairobi'),
        c('مومباسا', 'Mombasa', -4.0435, 39.6682, 'Africa/Nairobi'),
    ]),
    k('إثيوبيا', 'Ethiopia', [
        c('أديس أبابا', 'Addis Ababa', 9.03, 38.74, 'Africa/Addis_Ababa'),
    ]),
    k('الصومال', 'Somalia', [
        c('مقديشو', 'Mogadishu', 2.0469, 45.3182, 'Africa/Mogadishu'),
    ]),
    k('غانا', 'Ghana', [
        c('أكرا', 'Accra', 5.6037, -0.187, 'Africa/Accra'),
    ]),
    k('السنغال', 'Senegal', [
        c('داكار', 'Dakar', 14.7167, -17.4677, 'Africa/Dakar'),
    ]),
    k('جنوب أفريقيا', 'South Africa', [
        c('جوهانسبرغ', 'Johannesburg', -26.2041, 28.0473, 'Africa/Johannesburg'),
        c('كيب تاون', 'Cape Town', -33.9249, 18.4241, 'Africa/Johannesburg'),
        c('ديربان', 'Durban', -29.8587, 31.0218, 'Africa/Johannesburg'),
    ]),
];
