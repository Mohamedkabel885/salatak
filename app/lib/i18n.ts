export type Lang = 'ar' | 'en';

export type Strings = {
    appTitle: string;
    intro: string;
    tabTimes: string;
    tabAdhkar: string;
    tabQibla: string;
    tabLog: string;
    tabSettings: string;
    settingsHeading: string;
    changePlace: string;
    appearance: string;
    language: string;
    heroNext: string;
    heroIn: string;
    timesHeading: string;
    fajr: string;
    sunrise: string;
    dhuhr: string;
    asr: string;
    maghrib: string;
    isha: string;
    midnight: string;
    lastThird: string;
    nextTag: string;
    sunriseNote: string;
    lastThirdNote: string;
    midnightNote: string;
    placeHeading: string;
    country: string;
    // The middle list is governorates and the last one is cities; the names say which is which.
    governorate: string;
    city: string;
    search: string;
    myLocation: string;
    locating: string;
    autoIp: string;
    autoFailed: string;
    autoChange: string;
    autoGps: string;
    locationFailed: string;
    locationDenied: string;
    locationTimeout: string;
    locationUnavailable: string;
    locationUnsupported: string;
    tryAgain: string;
    timesIn: string;
    deviceTime: string;
    methodHeading: string;
    methodLabel: string;
    asrLabel: string;
    asrStandard: string;
    asrHanafi: string;
    qiblaHeading: string;
    qiblaNote: string;
    qiblaFromNorth: string;
    compassStart: string;
    compassOn: string;
    compassFailed: string;
    trackHeading: string;
    /** The page title of حصيلتي, which is the counter page now. */
    logHeading: string;
    trackToday: string;
    trackLast7: string;
    trackNote: string;
    fastHeading: string;
    fastToday: string;
    fastNote: string;
    adhkarHeading: string;
    adhkarNote: string;
    takhrijLabel: string;
    playDhikr: string;
    stopDhikr: string;
    placeMismatchTitle: string;
    placeMismatchBody: string;
    placeMismatchHint: string;
    adhkarSabah: string;
    adhkarSabahDue: string;
    adhkarMasaDue: string;
    adhkarMasa: string;
    adhkarNow: string;
    adhkarAfter: string;
    adhkarRemindNote: string;
    adhkarOpen: string;
    adhkarArabic: string;
    doneLabel: string;
    resetCat: string;
    ofLabel: string;
    awradHeading: string;
    awradNote: string;
    adhanHeading: string;
    adhanOn: string;
    adhanVoice: string;
    adhanDua: string;
    adhanTest: string;
    adhanStop: string;
    adhanCredit: string;
    adhanTapHint: string;
    adhanAtTime: string;
    jumuah: string;
    tasbihHeading: string;
    tasbihSubhan: string;
    tasbihHamd: string;
    tasbihAkbar: string;
    tasbihDone: string;
    tasbihAgain: string;
    tasbihStep: string;
    tasbihHint: string;
    khatmaHeading: string;
    khatmaNote: string;
    khatmaPick: string;
    khatmaDayUnit: string;
    khatmaToday: string;
    khatmaPortion: string;
    khatmaTickToday: string;
    khatmaDoneToday: string;
    khatmaAhead: string;
    khatmaBehind: string;
    khatmaOnTrack: string;
    khatmaStop: string;
    khatmaJuzOne: string;
    khatmaJuzHalf: string;
    khatmaJuzThird: string;
    khatmaCreate: string;
    lastRead: string;
    khatmaNew: string;
    khatmaName: string;
    khatmaDefault: string;
    khatmaScope: string;
    khatmaUnitJuz: string;
    khatmaUnitPage: string;
    khatmaUnitSurah: string;
    khatmaFrom: string;
    khatmaTo: string;
    khatmaDays: string;
    khatmaReadDays: string;
    khatmaEveryDay: string;
    khatmaWorkdays: string;
    khatmaWeekend: string;
    khatmaPickDays: string;
    khatmaWird: string;
    khatmaRemindAt: string;
    khatmaCreateBtn: string;
    khatmaEnds: string;
    khatmaJuzWord: string;
    khatmaJuzPlural: string;
    khatmaPageWord: string;
    khatmaPagePlural: string;
    khatmaRange: string;
    khatmaDaysShort: string[];
    khatmaCommitment: string;
    khatmaCurrentWird: string;
    khatmaTickDone: string;
    theme: string;
    themeAuto: string;
    themeLight: string;
    themeDark: string;
    langButton: string;
    adhanTitle: string;
    adhanBody: string;
    dismiss: string;
    chimeOn: string;
    chimeNote: string;
    on: string;
    off: string;
    noMatch: string;
    navHome: string;
    homeSections: string;
    statsLogHeading: string;
    myKhatma: string;
    homeQuran: string;
    homeQuranNote: string;
    homeTimes: string;
    homeTimesNote: string;
    homeAdhkar: string;
    homeAdhkarNote: string;
    homeQibla: string;
    homeQiblaNote: string;
    homeWird: string;
    powerTitle: string;
    powerBody: string;
    powerOpen: string;
    powerLater: string;
    powerRow: string;
    powerOn: string;
    powerOff: string;
    updateTitle: string;
    updateLine: string;
    updateNow: string;
    updateLater: string;
    updatePermission: string;
    updateRow: string;
    updateLatest: string;
    updateReady: string;
    updateChecking: string;
    updateDownloading: string;
    updatePaused: string;
    updateRestarted: string;
    updateInstalling: string;
    updateAllow: string;
    updateFailed: string;
    homeLog: string;
    homeLogNote: string;
    homeSettings: string;
    homeSettingsNote: string;
    allTimes: string;
    ofFive: string;
    quranHeading: string;
    quranSectionHeading: string;
    quranIntro: string;
    searchSurah: string;
    makkah: string;
    madinah: string;
    ayahsWord: string;
    ayahWord: string;
    listenSeek: string;
    soundTest: string;
    soundTestNo: string;
    continueReading: string;
    surahWord: string;
    tafsirLabel: string;
    copyManualHint: string;
    shareImageShare: string;
    shareImageHold: string;
    tafsirHide: string;
    tafsirHideAll: string;
    tafsirLoading: string;
    tafsirFailed: string;
    tafsirSource: string;
    tafsirSourceLabel: string;
    lastReadLabel: string;
    continueReading: string;
    savedLabel: string;
    prevSurah: string;
    nextSurah: string;
    surahList: string;
    textSize: string;
    bigger: string;
    smaller: string;
    quranSourceNote: string;
    viewPage: string;
    viewAyah: string;
    openPage: string;
    zoomHint: string;
    pageWord: string;
    ofWord: string;
    repeatLabel: string;
    counterTitle: string;
    wirdTitle: string;
    wirdPages: string;
    wirdMinutes: string;
    wirdAdd: string;
    wirdTick: string;
    wirdDone: string;
    wirdDoneMark: string;
    wirdNoPlan: string;
    wirdTimeLabel: string;
    wirdMode: string;
    wirdTarget: string;
    wirdNudgeTitle: string;
    wirdOpenKhatma: string;
    wirdNudgeBody: string;
    counterTahlil: string;
    counterIstighfar: string;
    counterSubhanBihamdih: string;
    counterHawla: string;
    counterDone: string;
    counterCustom: string;
    counterReset: string;
    counterTotal: string;
    repeatTimes: string;
    prevPage: string;
    nextPage: string;
    jumpPage: string;
    goButton: string;
    tapAyahHint: string;
    closeLabel: string;
    mushafNote: string;
    surahPrefix: string;
    remindHeading: string;
    remindOn: string;
    preAdhanSoundLabel: string;
    preAdhanWudu: string;
    preAdhanIstiftah: string;
    remindWhen: string;
    remindEach: string;
    remindLead: string;
    minWord: string;
    remindTitle: string;
    remindBody: string;
    remindNote: string;
    listenHeading: string;
    listenAyah: string;
    markSave: string;
    markRemove: string;
    holdAck: string;
    marksTitle: string;
    marksEmpty: string;
    marksButton: string;
    back: string;
    setLangRow: string;
    setPlaceRow: string;
    setThemeRow: string;
    setAdhanRow: string;
    setFridayRow: string;
    setTrackRow: string;
    setNightRow: string;
    setAdhkarRow: string;
    setAboutRow: string;
    salawatTitle: string;
    salawatHint: string;
    salawatReset: string;
    duhaLabel: string;
    nightLabel: string;
    morningAdhkar: string;
    eveningAdhkar: string;
    extraOn: string;
    remindShort: string;
    volLabel: string;
    alertModeLabel: string;
    alertAdhan: string;
    alertTone: string;
    iqamaLabel: string;
    iqamaMinutes: string;
    iqamaNow: string;
    iqamaIn: string;
    iqamaBody: string;
    onWord: string;
    preAdhanHint: string;
    preAdhanMute: string;
    noticeHide: string;
    exactOff: string;
    exactRow: string;
    adhanFailedState: string;
    overlayRow: string;
    dlNeedsApp: string;
    recChoose: string;
    recFailed: string;
    recFull: string;
    recListen: string;
    recStop: string;
    recDownload: string;
    recSaved: string;
    recSource: string;
    ofFiveShort: string;
    missedAsk: string;
    missedYes: string;
    missedNo: string;
    offsetLabel: string;
    kahfRow: string;
    jumuahToday: string;
    quranReadCard: string;
    quranReadCardNote: string;
    quranStartNote: string;
    quranListenCard: string;
    quranListenCardNote: string;
    quranIndexCard: string;
    quranIndexCardNote: string;
    reciterLabel: string;
    favAdd: string;
    rangeFrom: string;
    rangeTo: string;
    copyLabel: string;
    copiedLabel: string;
    favRemove: string;
    playAyah: string;
    stopAyah: string;
    audioFailed: string;
    startTitle: string;
    startLineOne: string;
    startLineTwo: string;
    startGo: string;
    shareAyah: string;
    shareImageTitle: string;
    shareImageBusy: string;
    shareImageHint: string;
    shareImageSave: string;
    nowPlaying: string;
    pauseListen: string;
    resumeListen: string;
    nextAyah: string;
    listenSurahFromStart: string;
    listenTitle: string;
    listenPlay: string;
    listenPrevSurah: string;
    listenNextSurah: string;
    listenHint: string;
    listenLoading: string;
    dlSurah: string;
    dlStop: string;
    dlDone: string;
    dlOffline: string;
    shelfOffline: string;
    shelfOnline: string;
    shelfDelete: string;
    shelfEmpty: string;
    dlEstimate: string;
    dlSaving: string;
    searchReciter: string;
    closePlayer: string;
    reciterCredit: string;
    searchQuran: string;
    searchAyahs: string;
    searchNoAyahs: string;
    searchHint: string;
    occHeading: string;
    occNote: string;
    occEmpty: string;
    monthWord: string;
    monthOfWord: string;
    monthLeft: string;
    monthDayOne: string;
    monthDays: string;
    monthLastDay: string;
    monthSacred: string;
    occWhite: string;
    occAshura: string;
    occArafah: string;
    occRamadan: string;
    occFitr: string;
    occAdha: string;
    statsHeading: string;
    statsPageTitle: string;
    statsNote: string;
    statsPrayers: string;
    statsPrayerOne: string;
    statsPrayerTwo: string;
    statsWird: string;
    statsPages: string;
    statsEmpty: string;
    homeStats: string;
    homeStatsNote: string;
    cats: Record<string, string>;
};

export const STRINGS: Record<Lang, Strings> = {
    ar: {
        appTitle: 'صلاتك',
        tabTimes: 'المواقيت',
        tabAdhkar: 'الأذكار',
        tabQibla: 'القبلة',
        tabLog: 'صلاتي',
        tabSettings: 'الإعدادات',
        settingsHeading: 'الإعدادات',
        changePlace: 'تغيير المكان',
        appearance: 'الشكل واللغة',
        language: 'اللغة',
        intro: 'مواقيت صلاتك، القبلة، أذكارك، وصلواتك — كله في مكان واحد.',
        heroNext: 'الصلاة القادمة',
        heroIn: 'باقي',
        timesHeading: 'مواقيت النهاردة',
        fajr: 'الفجر',
        sunrise: 'الشروق',
        dhuhr: 'الظهر',
        asr: 'العصر',
        maghrib: 'المغرب',
        isha: 'العشاء',
        midnight: 'منتصف الليل',
        lastThird: 'الثلث الأخير',
        nextTag: 'الصلاة القادمة',
        sunriseNote: 'مش صلاة، وبينتهي بيه وقت الفجر',
        lastThirdNote: 'وقت الدعاء، من المغرب للفجر',
        midnightNote: 'بين المغرب وفجر بكرة',
        placeHeading: 'المكان',
        country: 'الدولة',
        governorate: 'المحافظة',
        city: 'المدينة',
        search: 'دوّر على اسم',
        myLocation: 'استخدم موقعي الحالي',
        locating: 'بندوّر على موقعك...',
        autoIp: 'المواقيت على أقرب مدينة لموقعك من الشبكة',
        autoFailed: 'اختار مدينتك.',
        autoChange: 'غيّر المدينة',
        autoGps: 'المواقيت على موقعك الحالي',
        locationFailed: 'معرفناش نجيب موقعك. جرّب تاني.',
        locationDenied: 'المتصفح رافض إذن الموقع. افتح إعدادات الموقع في المتصفح واسمح بالوصول، وبعدين جرّب تاني.',
        locationTimeout: 'تحديد الموقع اتأخر عن الوقت المسموح. جرّب تاني.',
        locationUnavailable: 'المتصفح مش قادر يحدد موقعك دلوقتي. جرّب تاني.',
        locationUnsupported: 'المتصفح ده مش بيدعم تحديد الموقع. اختار مدينتك من القائمة.',
        tryAgain: 'جرّب تاني',
        timesIn: 'الأوقات بتوقيت',
        deviceTime: 'ساعة المدينة دلوقتي',
        methodHeading: 'طريقة الحساب',
        methodLabel: 'الجهة',
        asrLabel: 'العصر',
        asrStandard: 'الجمهور',
        asrHanafi: 'الحنفي',
        qiblaHeading: 'اتجاه القبلة',
        qiblaNote: 'خلي أعلى الموبايل ناحية الشمال.',
        qiblaFromNorth: 'من الشمال',
        compassStart: 'شغّل البوصلة',
        compassOn: 'البوصلة شغالة',
        compassFailed: 'البوصلة مش متاحة هنا.',
        trackHeading: 'صلواتك',
        logHeading: 'تسبيحي',
        trackToday: 'النهاردة',
        trackLast7: 'آخر ٧ أيام',
        trackNote: 'المتابعة محفوظة على الجهاز ده بس.',
        fastHeading: 'الصيام',
        fastToday: 'صيام النهارده',
        fastNote: 'المتابعة محفوظة على الجهاز ده بس.',
        adhkarHeading: 'الأذكار',
        takhrijLabel: 'التخريج',
        playDhikr: 'اسمع الذكر',
        stopDhikr: 'وقّف الذكر',
        placeMismatchTitle: 'اتأكد من المكان',
        placeMismatchBody: 'المواقيت محسوبة على',
        placeMismatchHint: 'وموبايلك في توقيت مختلف، فلو انت مش هناك غيّر المكان.',
        adhkarSabah: 'أذكار الصباح',
        adhkarSabahDue: 'دور أذكار الصباح دلوقتي',
        adhkarMasaDue: 'دور أذكار المساء دلوقتي',
        adhkarMasa: 'أذكار المساء',
        adhkarNow: 'وقتها دلوقتي',
        adhkarAfter: 'بعد',
        adhkarRemindNote: 'التنبيه ده جوه التطبيق بس: بيظهرلك أول ما تفتحه في وقته، ومفيش إشعار بيوصلك والتطبيق مقفول.',
        adhkarOpen: 'افتح الأذكار',
        adhkarArabic: 'الأذكار مكتوبة بالعربي.',
        doneLabel: 'خلص',
        resetCat: 'ابدأ من جديد',
        ofLabel: 'من',
        awradHeading: 'أورادي',
        awradNote: 'علّم على اللي عملته النهاردة. العدّاد بيتصفّر كل يوم لوحده.',
        adhanHeading: 'الأذان',
        adhanOn: 'شغّل الأذان وقت كل صلاة',
        adhanVoice: 'صوت المؤذن',
        adhanDua: 'الدعاء بعد الأذان',
        adhanTest: 'اسمع الأذان',
        adhanStop: 'وقّف',
        adhanCredit: 'تسجيلات الأذان من AlAdhan.com (cdn.aladhan.com)، كل تسجيل بصوت مؤذنه المكتوب.',
        adhanTapHint: 'المتصفح مبيشغّلش صوت لوحده قبل ما تلمس الصفحة. دوس "اسمع الأذان" مرة، وبعد كده هيشتغل لوحده وقت الصلاة ما دام الصفحة مفتوحة.',
        adhanAtTime: 'وقت الصلاة. دوس تسمع الأذان.',
        jumuah: 'الجمعة',
        tasbihHeading: 'تسبيح بعد الصلاة',
        tasbihSubhan: 'سُبْحَانَ الله',
        tasbihHamd: 'الْحَمْدُ لِلَّه',
        tasbihAkbar: 'اللهُ أَكْبَر',
        tasbihDone: 'خلصت التسبيح. تقبّل الله.',
        tasbihAgain: 'ابدأ من جديد',
        tasbihStep: 'الخطوة',
        tasbihHint: 'دوس على الكلمة كل مرة تقولها، والعداد بيعدّ لوحده وينقلك للتالية.',
        khatmaHeading: 'خطة الختمة',
        khatmaNote: 'اختار المدة، والصفحة بتحسب وردك اليومي وبتتابع معاك.',
        khatmaPick: 'اختار مدة الختمة:',
        khatmaDayUnit: 'يوم',
        khatmaToday: 'ورد النهاردة',
        khatmaPortion: 'صفحات المصحف بالترتيب.',
        khatmaTickToday: 'علّم على ورد النهاردة',
        khatmaDoneToday: 'خلصت ورد النهاردة',
        khatmaAhead: 'متقدم بـ',
        khatmaBehind: 'متأخر بـ',
        khatmaOnTrack: 'ماشي في الوقت',
        khatmaStop: 'ابدأ ختمة جديدة',
        khatmaJuzOne: 'جزء في اليوم',
        khatmaJuzHalf: 'نصف جزء في اليوم',
        khatmaJuzThird: 'ثلث جزء في اليوم',
        khatmaCreate: 'إنشاء ختمة',
        lastRead: 'آخر قراءة',
        khatmaNew: 'إنشاء ختمة جديدة',
        khatmaName: 'اسم الختمة',
        khatmaDefault: 'ختمتي',
        khatmaScope: 'نطاق الختمة',
        khatmaUnitJuz: 'بالأجزاء',
        khatmaUnitPage: 'بالصفحات',
        khatmaUnitSurah: 'بالسور',
        khatmaFrom: 'من',
        khatmaTo: 'إلى',
        khatmaDays: 'المدة (الأيام)',
        khatmaReadDays: 'أيام القراءة',
        khatmaEveryDay: 'كل يوم',
        khatmaWorkdays: 'أيام العمل',
        khatmaWeekend: 'الويكند',
        khatmaPickDays: 'اختيار أيام',
        khatmaWird: 'كمية الورد',
        khatmaRemindAt: 'وقت التذكير',
        khatmaCreateBtn: 'إنشاء',
        khatmaEnds: 'بينتهي',
        khatmaJuzWord: 'الجزء',
        khatmaJuzPlural: 'الأجزاء',
        khatmaPageWord: 'الصفحة',
        khatmaPagePlural: 'الصفحات',
        khatmaRange: 'من',
        khatmaDaysShort: ['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'],
        khatmaCommitment: 'الالتزام',
        khatmaCurrentWird: 'الورد الحالي',
        khatmaTickDone: 'أتممت الورد',
        theme: 'الشكل',
        themeAuto: 'تلقائي',
        themeLight: 'فاتح',
        themeDark: 'غامق',
        langButton: 'English',
        adhanTitle: 'دخل وقت',
        adhanBody: 'بيشتغل والتطبيق مفتوح',
        dismiss: 'تمام',
        chimeOn: 'تنبيه صوتي وقت كل صلاة',
        chimeNote: 'نغمة قصيرة جوه الصفحة، مش تسجيل أذان، وبتشتغل والصفحة مفتوحة بس.',
        on: 'شغال',
        off: 'مقفول',
        noMatch: 'مفيش نتايج',
        viewPage: 'صفحة',
        viewAyah: 'آية آية',
        openPage: 'صفحة المصحف',
        zoomHint: 'اسحب الصفحة لليسار تشوف باقي السطر.',
        pageWord: 'صفحة',
        ofWord: 'من',
        repeatLabel: 'كرّر',
        counterTitle: 'عدّاد التسبيح',
        wirdTitle: 'ورد النهاردة',
        wirdPages: 'صفحة',
        wirdMinutes: 'دقيقة',
        wirdAdd: '+٥ دقايق',
        wirdTick: 'علّم على الورد',
        wirdDone: 'اتعلّم',
        wirdDoneMark: 'خلصت ورد النهاردة',
        wirdNoPlan: 'لسه مفيش خطة ختمة',
        wirdTimeLabel: 'وقت الورد',
        wirdMode: 'نوع الورد',
        wirdTarget: 'الهدف',
        wirdNudgeTitle: 'وقت وردك',
        wirdOpenKhatma: 'افتح خطة الختمة',
        wirdNudgeBody: 'الورد مستنيك.',
        counterTahlil: 'لا إله إلا الله',
        counterIstighfar: 'أستغفر الله',
        counterSubhanBihamdih: 'سبحان الله وبحمده',
        counterHawla: 'لا حول ولا قوة إلا بالله',
        counterDone: 'وصلت الهدف',
        counterCustom: 'مخصص',
        counterReset: 'تصفير',
        counterTotal: 'الإجمالي',
        repeatTimes: 'مرة',
        prevPage: 'الصفحة اللي قبل',
        nextPage: 'الصفحة اللي بعد',
        jumpPage: 'انتقل لصفحة',
        goButton: 'انتقل',
        tapAyahHint: 'دوس على أي آية تسمعها أو تحفظها أو تقرا تفسيرها.',
        closeLabel: 'اقفل',
        mushafNote: 'الصفحات والسطور على ترتيب مصحف المدينة (٦٠٤ صفحة)، والخط خط مجمع الملك فهد للمصحف الشريف (حفص).',
        surahPrefix: 'سورة',
        navHome: 'الرئيسية',
        homeSections: 'الأقسام',
        statsLogHeading: 'سجلّي',
        myKhatma: 'ختمتي',
        homeQuran: 'المصحف',
        homeQuranNote: '١١٤ سورة وتفسير',
        homeTimes: 'المواقيت',
        homeTimesNote: 'مواقيت النهاردة',
        homeAdhkar: 'الأذكار',
        homeAdhkarNote: 'عدّاد الأذكار',
        homeQibla: 'القبلة',
        homeQiblaNote: 'اتجاه الكعبة',
        homeWird: 'أوراد وتسبيح',
        powerTitle: 'خلّي الأذان يوصل',
        powerBody: 'أندرويد ممكن يوقف التطبيق وهو مقفول فيمنع الأذان. اسمح لصلاتك تشتغل من غير قيود البطارية.',
        powerOpen: 'افتح الإعدادات',
        powerLater: 'مش دلوقتي',
        powerRow: 'استثناء من قيود البطارية',
        powerOn: 'مسموح',
        powerOff: 'مقفول',
        updateTitle: 'فيه نسخة أحدث',
        updateLine: 'نسخة جديدة من صلاتك جاهزة.',
        updateNow: 'حدّث الآن',
        updateLater: 'بعدين',
        updatePermission: 'أول مرة أندرويد هيطلب تسمح بالتثبيت من صلاتك.',
        updateRow: 'تحديث التطبيق',
        updateLatest: 'أحدث نسخة',
        updateReady: 'جاهز',
        updateDownloading: 'بيتحمّل',
        updatePaused: 'التحميل واقف، مستني النت',
        updateRestarted: 'السيرفر مش بيكمّل، بادئ من الأول',
        updateInstalling: 'بيتثبّت',
        updateAllow: 'اسمح بالتثبيت من صلاتك وارجع',
        updateFailed: 'التحديث مش راضي ينزل، جرّب تاني',
        updateChecking: 'بيدوّر…',
        homeLog: 'صلاتي',
        homeLogNote: 'علّم على صلواتك',
        homeSettings: 'الإعدادات',
        homeSettingsNote: 'المكان والحساب',
        allTimes: 'المواقيت كاملة',
        ofFive: 'من ٥ النهاردة',
        quranHeading: 'المصحف',
        quranSectionHeading: 'القرآن',
        quranIntro: 'السور كلها بالنص العثماني، وتفسير كل آية تحت الآية.',
        searchSurah: 'دوّر على سورة',
        makkah: 'مكية',
        madinah: 'مدنية',
        ayahsWord: 'آية',
        ayahWord: 'آية',
        listenSeek: 'تقديم وتأخير التلاوة',
        soundTest: 'اختبار الصوت',
        soundTestNo: 'الصوت مش راضي يشتغل خالص',
        continueReading: 'كمّل قراءتك',
        surahWord: 'سورة',
        tafsirLabel: 'تفسير',
        copyManualHint: 'دوس مطوّل وانسخ',
        shareImageShare: 'شارك الصورة',
        shareImageHold: 'دوس مطوّل على الصورة لو الحفظ مقفول',
        tafsirHide: 'اقفل التفسير',
        tafsirHideAll: 'اقفل تفسير السورة',
        tafsirLoading: 'بنجيب التفسير...',
        tafsirFailed: 'التفسير مش متحمّل دلوقتي.',
        tafsirSource: 'التفسير الميسر',
        tafsirSourceLabel: 'المصدر',
        lastReadLabel: 'آخر قراءة',
        continueReading: 'كمّل قراءتك',
        savedLabel: 'المحفوظات',
        prevSurah: 'السورة اللي قبل',
        nextSurah: 'السورة اللي بعد',
        surahList: 'قائمة السور',
        textSize: 'حجم الخط',
        bigger: 'كبّر الخط',
        smaller: 'صغّر الخط',
        quranSourceNote: 'النص العثماني من مشروع تنزيل (tanzil.net)، والتفسير الميسر لمجمع الملك فهد لطباعة المصحف الشريف. الخط Amiri Quran برخصة OFL. صور القراء من ويكيميديا كومنز، رخصة CC BY-SA 3.0.',
        remindHeading: 'تنبيه قبل الصلاة',
        remindOn: 'نبّهني قبل كل صلاة',
        preAdhanSoundLabel: 'صوت التنبيه',
        preAdhanWudu: 'دعاء بعد الوضوء',
        preAdhanIstiftah: 'دعاء الاستفتاح',
        remindWhen: 'قبل الصلاة بربع ساعة',
        remindEach: 'لكل صلاة لوحدها',
        remindLead: 'قبل الصلاة بـ',
        minWord: 'دقيقة',
        remindTitle: 'قرب وقت الصلاة',
        remindBody: 'فاضل ربع ساعة على',
        remindNote: 'التنبيه بيظهر على الصفحة، وبيدق نغمة لو الصوت شغال. زي الأذان، المتصفح مش بيشغّل صوت قبل ما تلمس الصفحة مرة.',
        listenHeading: 'سماع التلاوة',
        listenAyah: 'اسمعه',
        markSave: 'احفظ الآية',
        markRemove: 'شيل العلامة',
        holdAck: 'تم',
        marksTitle: 'الآيات المحفوظة',
        marksEmpty: 'مفيش آيات محفوظة.',
        marksButton: 'المحفوظات',
        back: 'رجوع',
        setLangRow: 'اللغة',
        setPlaceRow: 'المكان وطريقة حساب الصلاة',
        setThemeRow: 'سمات البرنامج',
        setAdhanRow: 'الأذان',
        setFridayRow: 'يوم الجمعة والصلاة على النبي',
        setTrackRow: 'متتبع الصلوات والصيام',
        setNightRow: 'الشروق والضحى وقيام الليل',
        setAdhkarRow: 'الأذكار',
        setAboutRow: 'عن البرنامج',
        salawatTitle: 'الصلاة على النبي',
        salawatHint: 'سبّح',
        salawatReset: 'ابدأ من جديد',
        duhaLabel: 'الضحى',
        nightLabel: 'قيام الليل',
        morningAdhkar: 'أذكار الصباح',
        eveningAdhkar: 'أذكار المساء',
        extraOn: 'التذكير',
        remindShort: 'بيشتغل والتطبيق مفتوح',
        volLabel: 'مستوى الصوت',
        alertModeLabel: 'طريقة التنبيه',
        alertAdhan: 'الأذان كامل',
        alertTone: 'نغمة قصيرة',
        iqamaLabel: 'عداد الإقامة',
        iqamaMinutes: 'دقايق الإقامة',
        iqamaNow: 'الإقامة',
        iqamaIn: 'باقي',
        iqamaBody: 'الإقامة دلوقتي.',
        onWord: 'على',
        preAdhanHint: 'قبل الأذان · بيشتغل والتطبيق مقفول',
        preAdhanMute: 'إسكات',
        noticeHide: 'إخفاء',
        exactOff: 'المنبهات الدقيقة مقفولة على الموبايل، فالمنبه ممكن يتأخر. دوس على «مقفول» وسمح بيها.',
        exactRow: 'منبهات دقيقة',
        adhanFailedState: 'الأذان مش قادر يشتغل. جرّب تفتح التطبيق مرة، ولو فضل كده قوللي.',
        overlayRow: 'شاشة الأذان فوق التطبيقات',
        dlNeedsApp: 'التنزيل بيشتغل لما تفتح التطبيق لوحده',
        recChoose: 'اختار التسجيل',
        recFailed: 'التسجيل مش راضي يشتغل دلوقتي',
        recFull: 'تسجيل كامل',
        recListen: 'استماع',
        recStop: 'إيقاف',
        recDownload: 'تحميل',
        recSaved: 'محفوظ على الجهاز',
        recSource: 'أرشيف الإنترنت',
        ofFiveShort: 'من ٥',
        missedAsk: 'صليت صلاة',
        missedYes: 'صليت',
        missedNo: 'لسه',
        offsetLabel: 'تصحيح وقت الصلاة',
        kahfRow: 'سورة الكهف',
        jumuahToday: 'الجمعة النهاردة',
        quranReadCard: 'المصحف',
        quranReadCardNote: 'اقرا الصفحة زي المصحف',
        quranStartNote: 'من الأول',
        quranListenCard: 'المصحف مستمع',
        quranListenCardNote: 'اختار سورة واسمعها',
        quranIndexCard: 'فهرس السور',
        quranIndexCardNote: '١١٤ سورة وبحث',
        reciterLabel: 'صوت القارئ',
        favAdd: 'ضيف القارئ ده للمفضلة',
        rangeFrom: 'من',
        rangeTo: 'إلى',
        copyLabel: 'نسخ النص',
        copiedLabel: 'اتنسخ',
        favRemove: 'شيله من المفضلة',
        playAyah: 'اسمع',
        stopAyah: 'وقف',
        audioFailed: 'التلاوة مش بتفتح. دوس تشغيل تاني.',
        startTitle: 'قبل ما تبدأ',
        startLineOne: 'لو قفلت التطبيق أو الموبايل مفيش حاجة بتفضل شغالة، فحطّ منبه كمان للأذان.',
        startLineTwo: 'الصفحة دي مش بتطلب أذونات من الموبايل، ومفيش حاجة فيها تصحّي التطبيق وهو مقفول.',
        startGo: 'تمام',
        shareAyah: 'صورة الآية',
        shareImageTitle: 'صورة الآية',
        shareImageBusy: 'بجهّز الصورة…',
        shareImageHint: 'دوس مطوّل على الصورة لو الحفظ مقفول',
        shareImageSave: 'احفظ الصورة',
        nowPlaying: 'بيتقرأ دلوقتي',
        pauseListen: 'وقف شوية',
        resumeListen: 'كمّل',
        nextAyah: 'اللي بعدها',
        listenSurahFromStart: 'اسمع السورة من الأول',
        listenTitle: 'القرآن مستمع',
        listenPlay: 'شغّل السورة',
        listenPrevSurah: 'اللي قبلها',
        listenNextSurah: 'اللي بعدها',
        listenHint: 'السورة كاملة بصوت الشيخ اللي تختاره.',
        listenLoading: 'بيحمّل…',
        dlSurah: 'نزّل السورة',
        dlStop: 'وقّف التنزيل',
        dlDone: 'محمّلة على الجهاز',
        dlOffline: 'مفيش اتصال — السورة دي مش محمّلة',
        shelfOffline: 'أوفلاين',
        shelfOnline: 'أونلاين',
        shelfDelete: 'احذف السورة من الجهاز',
        shelfEmpty: 'مفيش سور متنزّلة على الجهاز',
        dlEstimate: 'الحجم حوالي',
        dlSaving: 'بيتنزّل',
        searchReciter: 'دوّر على قارئ',
        closePlayer: 'اقفل',
        reciterCredit: 'تلاوات الآيات من islamic.network وEveryAyah.com',
        searchQuran: 'دوّر في القرآن',
        searchAyahs: 'نتايج في الآيات',
        searchNoAyahs: 'مفيش آية فيها الكلمة دي',
        searchHint: 'دوّر بكلمة من الآية، ودوس على النتيجة تروح للآية في المصحف.',
        occHeading: 'المناسبات الجاية',
        occEmpty: 'مفيش مناسبات باقية في الشهر الهجري ده.',
        monthWord: 'الشهر',
        monthOfWord: 'من',
        monthLeft: 'فاضل على آخر الشهر',
        monthDayOne: 'يوم',
        monthDays: 'يوم',
        monthLastDay: 'آخر يوم في الشهر النهاردة.',
        monthSacred: 'من الأشهر الحُرُم اللي ذكرها القرآن.',
        occNote: 'مناسبات الشهر الهجري الحالي بس. التواريخ على تقويم أم القرى، وممكن تفرق يوم عن رؤية الهلال في مصر.',
        occWhite: 'الأيام البيض',
        occAshura: 'عاشوراء',
        occArafah: 'يوم عرفة',
        occRamadan: 'أول رمضان',
        occFitr: 'عيد الفطر',
        occAdha: 'عيد الأضحى',
        statsHeading: 'حصيلة الأسبوع',
        statsPageTitle: 'حصيلتي',
        statsPrayers: 'صلوات',
        statsPrayerOne: 'صلاة',
        statsPrayerTwo: 'صلاتين',
        statsWird: 'أوراد',
        statsPages: 'صفحات',
        statsEmpty: 'لسه مفيش حاجة متسجلة الأسبوع ده.',
        homeStats: 'حصيلتي',
        homeStatsNote: 'صلواتي وأورادي',
        cats: {
            sabah: 'أذكار الصباح',
            masaa: 'أذكار المساء',
            salah: 'بعد كل صلاة',
            wake: 'الاستيقاظ من النوم',
            nawm: 'قبل النوم',
            wudu: 'الخلاء والوضوء',
            home: 'البيت',
            masjid: 'المسجد',
            food: 'الأكل والشرب',
            safar: 'السفر',
            karb: 'الهم والكرب',
            marad: 'المرض والميت',
            istikhara: 'الاستخارة',
            wird: 'أوراد وتسبيح',
        },
    },
    en: {
        appTitle: 'Salatak',
        tabTimes: 'Times',
        tabAdhkar: 'Adhkar',
        tabQibla: 'Qibla',
        tabLog: 'My prayers',
        tabSettings: 'Settings',
        settingsHeading: 'Settings',
        changePlace: 'Change place',
        appearance: 'Appearance and language',
        language: 'Language',
        intro: 'Your prayer times, the qibla, your adhkar and your prayers — all in one place.',
        heroNext: 'Next prayer',
        heroIn: 'in',
        timesHeading: "Today's times",
        fajr: 'Fajr',
        sunrise: 'Sunrise',
        dhuhr: 'Dhuhr',
        asr: 'Asr',
        maghrib: 'Maghrib',
        isha: 'Isha',
        midnight: 'Islamic midnight',
        lastThird: 'Last third',
        nextTag: 'Next prayer',
        sunriseNote: 'Not a prayer; Fajr time ends here',
        lastThirdNote: 'A time for dua, between Maghrib and Fajr',
        midnightNote: 'Between Maghrib and tomorrow’s Fajr',
        placeHeading: 'Place',
        country: 'Country',
        governorate: 'Governorate',
        city: 'City',
        search: 'Search a name',
        myLocation: 'Use my current location',
        locating: 'Finding your location…',
        autoIp: 'Times are set for the nearest city to your network location',
        autoFailed: 'Could not work out your location, so pick your city to get the right times.',
        autoChange: 'Change city',
        autoGps: 'Times are set for where you are now',
        locationFailed: 'Could not get your location. Try again.',
        locationDenied: 'The browser is refusing location access. Allow it for this site in the browser settings, then try again.',
        locationTimeout: 'Finding your location took too long. Try again.',
        locationUnavailable: 'The browser cannot find your location right now. Try again.',
        locationUnsupported: 'This browser cannot use your location. Pick your city from the list.',
        tryAgain: 'Try again',
        timesIn: 'Times in',
        deviceTime: 'Local time there',
        methodHeading: 'Calculation',
        methodLabel: 'Authority',
        asrLabel: 'Asr',
        asrStandard: 'Standard',
        asrHanafi: 'Hanafi',
        qiblaHeading: 'Qibla direction',
        qiblaNote: 'Hold the top of the phone toward north; qibla sits at the marked angle.',
        qiblaFromNorth: 'from north',
        compassStart: 'Turn on compass',
        compassOn: 'Compass on',
        compassFailed: 'This device or browser will not share a compass here. Use the angle with your phone’s compass.',
        trackHeading: 'Your prayers',
        logHeading: 'My tasbih',
        trackToday: 'Today',
        trackLast7: 'Last 7 days',
        trackNote: 'Tracking is saved on this device only.',
        fastHeading: 'Fasting',
        fastToday: 'Fasting today',
        fastNote: 'Tracking is saved on this device only.',
        adhkarHeading: 'Adhkar counter',
        adhkarNote: 'Tap a dhikr each time you say it.',
        takhrijLabel: 'Source',
        playDhikr: 'Play this dhikr',
        stopDhikr: 'Stop this dhikr',
        placeMismatchTitle: 'Check the place',
        placeMismatchBody: 'Times are calculated for',
        placeMismatchHint: 'and your phone is in another time zone, so change the place if you are not there.',
        adhkarSabah: 'Morning adhkar',
        adhkarSabahDue: 'The morning adhkar are due now',
        adhkarMasaDue: 'The evening adhkar are due now',
        adhkarMasa: 'Evening adhkar',
        adhkarNow: 'due now',
        adhkarAfter: 'after',
        adhkarRemindNote: 'This reminder lives inside the app: it shows when you open it in its time, and nothing reaches you while the app is closed.',
        adhkarOpen: 'Open the adhkar',
        adhkarArabic: 'The adhkar are written in Arabic.',
        doneLabel: 'Done',
        resetCat: 'Start over',
        ofLabel: 'of',
        awradHeading: 'My wird',
        awradNote: 'Tick what you did today. The count clears each day.',
        adhanHeading: 'Adhan',
        adhanOn: 'Play the adhan at prayer time',
        adhanVoice: 'Muezzin',
        adhanDua: 'Dua after the adhan',
        adhanTest: 'Play the adhan',
        adhanStop: 'Stop',
        adhanCredit: 'Adhan recordings from AlAdhan.com (cdn.aladhan.com), each one by the muezzin named.',
        adhanTapHint: 'The browser will not start audio before you touch the page. Tap "Play the adhan" once; after that it can start on its own at prayer time while the page is open.',
        adhanAtTime: 'It is prayer time. Tap to hear the adhan.',
        jumuah: 'Jumuʿah',
        tasbihHeading: 'Tasbih after the prayer',
        tasbihSubhan: 'Subhan Allah',
        tasbihHamd: 'Al-hamdu lillah',
        tasbihAkbar: 'Allahu akbar',
        tasbihDone: 'Tasbih complete.',
        tasbihAgain: 'Start over',
        tasbihStep: 'Step',
        tasbihHint: 'Tap the phrase each time you say it; the count moves on to the next one by itself.',
        khatmaHeading: 'Khatma plan',
        khatmaNote: 'Pick a length and the page works out your daily portion and tracks it with you.',
        khatmaPick: 'Pick how long the khatma should take:',
        khatmaDayUnit: 'days',
        khatmaToday: 'Today\u2019s portion',
        khatmaPortion: 'Mushaf pages, in order.',
        khatmaTickToday: 'Mark today\u2019s portion done',
        khatmaDoneToday: 'Today\u2019s portion is done',
        khatmaAhead: 'ahead by',
        khatmaBehind: 'behind by',
        khatmaOnTrack: 'on track',
        khatmaStop: 'Start a new khatma',
        khatmaJuzOne: 'One juz a day',
        khatmaJuzHalf: 'Half a juz a day',
        khatmaJuzThird: 'A third of a juz a day',
        khatmaCreate: 'Create a khatma',
        lastRead: 'Last read',
        khatmaNew: 'Start a new khatma',
        khatmaName: 'Khatma name',
        khatmaDefault: 'My khatma',
        khatmaScope: 'Khatma range',
        khatmaUnitJuz: 'By juz',
        khatmaUnitPage: 'By page',
        khatmaUnitSurah: 'By surah',
        khatmaFrom: 'From',
        khatmaTo: 'To',
        khatmaDays: 'Length (days)',
        khatmaReadDays: 'Reading days',
        khatmaEveryDay: 'Every day',
        khatmaWorkdays: 'Workdays',
        khatmaWeekend: 'Weekend',
        khatmaPickDays: 'Pick days',
        khatmaWird: 'Daily portion',
        khatmaRemindAt: 'Reminder time',
        khatmaCreateBtn: 'Create',
        khatmaEnds: 'Ends',
        khatmaJuzWord: 'Juz',
        khatmaJuzPlural: 'Juz',
        khatmaPageWord: 'Page',
        khatmaPagePlural: 'Pages',
        khatmaRange: 'From',
        khatmaDaysShort: ['S', 'S', 'M', 'T', 'W', 'T', 'F'],
        khatmaCommitment: 'Commitment',
        khatmaCurrentWird: 'Current portion',
        khatmaTickDone: 'Portion done',
        theme: 'Theme',
        themeAuto: 'Auto',
        themeLight: 'Light',
        themeDark: 'Dark',
        langButton: 'العربية',
        adhanTitle: 'It is time for',
        adhanBody: 'Works while the app is open',
        dismiss: 'Got it',
        chimeOn: 'Sound at each prayer time',
        chimeNote: 'A short tone in the page, not an adhan recording, and only while the page is open.',
        on: 'On',
        off: 'Off',
        noMatch: 'No matches',
        viewPage: 'Page',
        viewAyah: 'Verse by verse',
        openPage: 'Mushaf page',
        zoomHint: 'Swipe the page sideways to see the rest of each line.',
        pageWord: 'Page',
        ofWord: 'of',
        repeatLabel: 'Repeat',
        counterTitle: 'Tasbih counter',
        wirdTitle: "Today's wird",
        wirdPages: 'pages',
        wirdMinutes: 'minutes',
        wirdAdd: '+5 min',
        wirdTick: 'Mark as done',
        wirdDone: 'Marked',
        wirdDoneMark: 'Done for today',
        wirdNoPlan: 'No khatma plan yet',
        wirdTimeLabel: 'Wird time',
        wirdMode: 'Wird type',
        wirdTarget: 'Target',
        wirdNudgeTitle: 'Wird time',
        wirdOpenKhatma: 'Open the khatma plan',
        wirdNudgeBody: 'Your wird is waiting.',
        counterTahlil: 'La ilaha illa Allah',
        counterIstighfar: 'Astaghfirullah',
        counterSubhanBihamdih: 'Subhan Allah wa bihamdih',
        counterHawla: 'La hawla wa la quwwata illa billah',
        counterDone: 'Target reached',
        counterCustom: 'Custom',
        counterReset: 'Reset',
        counterTotal: 'Total',
        repeatTimes: 'times',
        prevPage: 'Previous page',
        nextPage: 'Next page',
        jumpPage: 'Go to a page',
        goButton: 'Go',
        tapAyahHint: 'Tap any verse to hear it, save it, or read its tafsir.',
        closeLabel: 'Close',
        mushafNote: 'Pages and lines follow the Madinah mushaf (604 pages); the typeface is the King Fahd Complex Hafs font.',
        surahPrefix: 'Surah',
        navHome: 'Home',
        homeSections: 'Sections',
        statsLogHeading: 'My record',
        myKhatma: 'My khatma',
        homeQuran: 'Quran',
        homeQuranNote: '114 surahs, tafsir',
        homeTimes: 'Prayer times',
        homeTimesNote: 'Today in full',
        homeAdhkar: 'Adhkar',
        homeAdhkarNote: 'Dhikr counters',
        homeQibla: 'Qibla',
        homeQiblaNote: 'Kaaba direction',
        homeWird: 'Wirds and tasbih',
        powerTitle: 'Let the adhan arrive',
        powerBody: 'Android can stop the app while it is closed, and the adhan never comes. Allow صلاتك to run without battery limits.',
        powerOpen: 'Open settings',
        powerLater: 'Not now',
        powerRow: 'Battery exemption',
        powerOn: 'Allowed',
        powerOff: 'Limited',
        updateTitle: 'A newer version',
        updateLine: 'A new build of صلاتك is ready.',
        updateNow: 'Update now',
        updateLater: 'Later',
        updatePermission: 'The first time, Android asks you to allow installs from صلاتك.',
        updateRow: 'Update the app',
        updateLatest: 'Up to date',
        updateReady: 'Ready',
        updateDownloading: 'Downloading',
        updatePaused: 'Paused, waiting for the network',
        updateRestarted: 'The server cannot resume, starting over',
        updateInstalling: 'Installing',
        updateAllow: 'Allow installs from صلاتك, then come back',
        updateFailed: 'The update would not download. Try again.',
        updateChecking: 'Checking…',
        homeLog: 'My prayers',
        homeLogNote: 'Mark what you prayed',
        homeSettings: 'Settings',
        homeSettingsNote: 'Place and method',
        allTimes: 'All times',
        ofFive: 'of 5 prayers today',
        quranHeading: 'The Quran',
        quranSectionHeading: 'The Quran',
        quranIntro: 'Every surah in the Uthmani text, with tafsir under each verse.',
        searchSurah: 'Search a surah',
        makkah: 'Meccan',
        madinah: 'Medinan',
        ayahsWord: 'verses',
        ayahWord: 'Ayah',
        listenSeek: 'Scrub the recitation',
        soundTest: 'Test the sound',
        soundTestNo: 'The page cannot make sound at all',
        continueReading: 'Continue reading',
        surahWord: 'Surah',
        tafsirLabel: 'Tafsir',
        copyManualHint: 'Long-press and copy',
        shareImageShare: 'Share the image',
        shareImageHold: 'Long-press the picture if save is blocked',
        tafsirHide: 'Hide tafsir',
        tafsirHideAll: 'Hide surah tafsir',
        tafsirLoading: 'Loading the tafsir...',
        tafsirFailed: 'The tafsir is not loaded right now.',
        tafsirSource: 'Tafsir al-Muyassar',
        tafsirSourceLabel: 'Source',
        lastReadLabel: 'Last read',
        continueReading: 'Continue reading',
        savedLabel: 'Saved',
        prevSurah: 'Previous surah',
        nextSurah: 'Next surah',
        surahList: 'Surah list',
        textSize: 'Text size',
        bigger: 'Bigger text',
        smaller: 'Smaller text',
        quranSourceNote: 'Uthmani text from the Tanzil project (tanzil.net); tafsir al-Muyassar by the King Fahd Quran Printing Complex. Typeface: Amiri Quran, OFL licensed. Reciter portraits from Wikimedia Commons, CC BY-SA 3.0.',
        remindHeading: 'Prayer reminder',
        remindOn: 'Remind me before each prayer',
        preAdhanSoundLabel: 'Reminder sound',
        preAdhanWudu: 'Dua after wudu',
        preAdhanIstiftah: 'Opening dua',
        remindWhen: '15 minutes before',
        remindEach: 'Each prayer on its own',
        remindLead: 'Before the prayer by',
        minWord: 'min',
        remindTitle: 'A prayer is close',
        remindBody: '15 minutes left until',
        remindNote: 'The reminder shows on the page and plays a tone when sound is allowed. Like the adhan, a browser will not start audio until the page has been touched once.',
        listenHeading: 'Listen to the recitation',
        listenAyah: 'Listen',
        markSave: 'Bookmark ayah',
        markRemove: 'Remove bookmark',
        holdAck: 'Done',
        marksTitle: 'Bookmarked ayahs',
        marksEmpty: 'No bookmarked ayahs yet. Tap any ayah in the mushaf and save it here.',
        marksButton: 'Bookmarks',
        back: 'Back',
        setLangRow: 'Language',
        setPlaceRow: 'Place and calculation',
        setThemeRow: 'Appearance',
        setAdhanRow: 'Adhan',
        setFridayRow: 'Friday and salawat',
        setTrackRow: 'Prayer and fasting tracker',
        setNightRow: 'Sunrise, Duha and night prayer',
        setAdhkarRow: 'Adhkar',
        setAboutRow: 'About',
        salawatTitle: 'Salawat',
        salawatHint: 'Count',
        salawatReset: 'Start over',
        duhaLabel: 'Duha',
        nightLabel: 'Night prayer',
        morningAdhkar: 'Morning adhkar',
        eveningAdhkar: 'Evening adhkar',
        extraOn: 'Reminder',
        remindShort: 'Works while the app is open',
        volLabel: 'Volume',
        alertModeLabel: 'Alert type',
        alertAdhan: 'Full adhan',
        alertTone: 'Short tone',
        iqamaLabel: 'Iqama countdown',
        iqamaMinutes: 'Iqama minutes',
        iqamaNow: 'Iqama',
        iqamaIn: 'In',
        iqamaBody: 'The iqama is now.',
        onWord: 'until',
        preAdhanHint: 'Before the adhan · works with the app closed',
        preAdhanMute: 'Silence',
        noticeHide: 'Hide',
        exactOff: 'Exact alarms are off on this phone, so an alarm may arrive late. Tap "off" and allow them.',
        exactRow: 'Exact alarms',
        adhanFailedState: 'The adhan could not play. Open the app once; if it keeps happening, tell me.',
        overlayRow: 'Adhan screen over other apps',
        dlNeedsApp: 'Downloads work when the app is opened directly',
        recChoose: 'Choose the recording',
        recFailed: 'The recording will not play right now',
        recFull: 'Full recording',
        recListen: 'Listen',
        recStop: 'Stop',
        recDownload: 'Download',
        recSaved: 'Saved on the device',
        recSource: 'Internet Archive',
        ofFiveShort: 'of 5',
        missedAsk: 'Did you pray',
        missedYes: 'I prayed',
        missedNo: 'Not yet',
        offsetLabel: 'Prayer time correction',
        kahfRow: 'Surah Al-Kahf',
        jumuahToday: 'Friday today',
        quranReadCard: 'The mushaf',
        quranReadCardNote: 'Read the printed page',
        quranStartNote: 'From the start',
        quranListenCard: 'Listen',
        quranListenCardNote: 'Pick a surah and hear it',
        quranIndexCard: 'Surah index',
        quranIndexCardNote: '114 surahs and search',
        reciterLabel: 'Reciter',
        favAdd: 'Add this reciter to favourites',
        rangeFrom: 'From',
        rangeTo: 'To',
        copyLabel: 'Copy the text',
        copiedLabel: 'Copied',
        favRemove: 'Remove from favourites',
        playAyah: 'Listen',
        stopAyah: 'Stop',
        audioFailed: 'The recitation server did not answer. Try play again, and if it stays silent pick another reciter.',
        startTitle: 'Before you start',
        startLineOne: 'The recitation and the adhan play while the app is open. Once it is closed or the phone is locked, nothing keeps running, so set a phone alarm for the adhan as well.',
        startLineTwo: 'This page asks the phone for no permissions, and nothing in it can wake the app when it is closed.',
        startGo: 'Got it',
        shareAyah: 'Ayah image',
        shareImageTitle: 'Ayah image',
        shareImageBusy: 'Preparing the image…',
        shareImageHint: 'Long-press the picture if save is blocked',
        shareImageSave: 'Save image',
        nowPlaying: 'Now playing',
        pauseListen: 'Pause',
        resumeListen: 'Resume',
        nextAyah: 'Next verse',
        listenSurahFromStart: 'Listen to this surah',
        listenTitle: 'Quran listening',
        listenPlay: 'Play the surah',
        listenPrevSurah: 'Previous',
        listenNextSurah: 'Next',
        listenHint: 'The whole surah by the reciter you pick.',
        listenLoading: 'Loading…',
        dlSurah: 'Download this surah',
        dlStop: 'Stop the download',
        dlDone: 'Saved on the device',
        dlOffline: 'No connection — this surah is not saved',
        shelfOffline: 'Offline',
        shelfOnline: 'Online',
        shelfDelete: 'Remove the surah from the device',
        shelfEmpty: 'No surahs on the device yet',
        dlEstimate: 'About',
        dlSaving: 'Downloading',
        searchReciter: 'Search a reciter',
        closePlayer: 'Close',
        reciterCredit: 'Verse recitations from islamic.network and EveryAyah.com',
        searchQuran: 'Search the Quran',
        searchAyahs: 'Matches in the verses',
        searchNoAyahs: 'No verse contains that word',
        searchHint: 'Search a word from the verse, then tap a result to open it in the mushaf.',
        occHeading: 'Coming occasions',
        occEmpty: 'No occasions left in this Hijri month.',
        monthWord: 'Month',
        monthOfWord: 'of',
        monthLeft: 'left in this month',
        monthDayOne: 'day',
        monthDays: 'days',
        monthLastDay: 'Today is the last day of this month.',
        monthSacred: 'One of the sacred months named in the Quran.',
        occNote: "Only this Hijri month's occasions. Dates follow Umm al-Qura; in Egypt the sighting can put them a day apart.",
        occWhite: 'The white days',
        occAshura: 'Ashura',
        occArafah: 'Day of Arafah',
        occRamadan: 'First of Ramadan',
        occFitr: 'Eid al-Fitr',
        occAdha: 'Eid al-Adha',
        statsHeading: 'My week',
        statsPageTitle: 'Mine',
        statsNote: 'These numbers come from what is saved on this device, over the last 7 days.',
        statsPrayers: 'Prayers',
        statsPrayerOne: 'Prayer',
        statsPrayerTwo: 'Prayers',
        statsWird: 'Wird',
        statsPages: 'Pages',
        statsEmpty: 'Nothing logged in the last seven days yet.',
        homeStats: 'My week',
        homeStatsNote: 'Prayers and wird',
        cats: {
            sabah: 'Morning adhkar',
            masaa: 'Evening adhkar',
            salah: 'After each prayer',
            wake: 'On waking',
            nawm: 'Before sleep',
            wudu: 'Wudu and the toilet',
            home: 'The home',
            masjid: 'The mosque',
            food: 'Food and drink',
            safar: 'Travel',
            karb: 'Worry and distress',
            marad: 'Illness and death',
            istikhara: 'Istikhara',
            wird: 'Wird and tasbih',
        },
    },
};

export const METHODS_EN: Record<string, string> = {
    egypt: 'Egyptian General Authority of Survey',
    mwl: 'Muslim World League',
    umm: 'Umm al-Qura',
    karachi: 'University of Karachi',
    isna: 'North America (ISNA)',
    dubai: 'UAE',
};
