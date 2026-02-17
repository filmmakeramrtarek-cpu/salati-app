// ==========================================
// 1. التعريفات والإعدادات
// ==========================================
const locationNameEl = document.getElementById('location-name');
const citySelectorEl = document.getElementById('city-selector');
const dateElement = document.getElementById('date-display');
const nextPrayerNameElement = document.getElementById('next-prayer-name');
const countdownElement = document.getElementById('countdown');

// الإعدادات الافتراضية
const country = "Egypt";
const defaultCity = "Alexandria"; 

// حالة العرض: false تعني ظهور وقت الصلاة أولاً (وليس العداد)
let isCountdownMode = false; 


// ==========================================
// 2. دالة البدء (Init)
// ==========================================
function init() {
    // فحص المدينة المحفوظة
    const savedCity = localStorage.getItem('userCity');
    if (savedCity) {
        console.log("تم تحميل المدينة المحفوظة:", savedCity);
        fetchPrayerTimesByCity(savedCity);
    } else {
        attemptAutoDetect();
    }
}

// ==========================================
// 3. دوال جلب البيانات والموقع
// ==========================================
async function attemptAutoDetect() {
    try {
        const response = await fetch('https://ipwho.is/');
        const data = await response.json();
        
        if(data.success) {
            fetchPrayerTimesByCity(data.city);
        } else {
            fetchPrayerTimesByCity(defaultCity);
        }
    } catch (e) {
        fetchPrayerTimesByCity(defaultCity);
    }
}

async function fetchPrayerTimesByCity(city) {
    locationNameEl.innerText = translateCity(city);
    citySelectorEl.style.display = 'none';
    localStorage.setItem('userCity', city);

    const date = new Date();
    // طريقة 5: الهيئة المصرية العامة للمساحة
    const apiUrl = `https://api.aladhan.com/v1/timingsByCity/${date.getDate()}-${date.getMonth() + 1}-${date.getFullYear()}?city=${city}&country=${country}&method=5`;

    try {
        const res = await fetch(apiUrl);
        const data = await res.json();
        updateUI(data.data);
    } catch (error) {
        console.error(error);
        locationNameEl.innerText = "حدث خطأ في الاتصال";
    }
}

// ==========================================
// 4. دوال واجهة المستخدم (UI)
// ==========================================
function updateUI(data) {
    // أ. تجهيز التاريخ بالعربية
    const gDate = data.date.gregorian;
    const hDate = data.date.hijri;

    const monthsAr = [
        "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", 
        "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    ];

    const dateStringAr = `${gDate.day} ${monthsAr[gDate.month.number - 1]} ${gDate.year}`;
    document.getElementById('date-display').innerText = `${hDate.weekday.ar}، ${dateStringAr}`;
    
    // ب. تحديث جدول المواقيت
    const timings = data.timings;
    document.getElementById('fajr').innerText = formatTime(timings.Fajr.split(' ')[0]);
    document.getElementById('sunrise').innerText = formatTime(timings.Sunrise.split(' ')[0]);
    document.getElementById('dhuhr').innerText = formatTime(timings.Dhuhr.split(' ')[0]);
    document.getElementById('asr').innerText = formatTime(timings.Asr.split(' ')[0]);
    document.getElementById('maghrib').innerText = formatTime(timings.Maghrib.split(' ')[0]);
    document.getElementById('isha').innerText = formatTime(timings.Isha.split(' ')[0]);

    // ج. تشغيل العداد
    startCountdown(timings);
}

function startCountdown(timings) {
    const prayerTimesList = [
        { name: 'الفجر', time: timings.Fajr.split(' ')[0] },
        { name: 'الشروق', time: timings.Sunrise.split(' ')[0] },
        { name: 'الظهر', time: timings.Dhuhr.split(' ')[0] },
        { name: 'العصر', time: timings.Asr.split(' ')[0] },
        { name: 'المغرب', time: timings.Maghrib.split(' ')[0] },
        { name: 'العشاء', time: timings.Isha.split(' ')[0] }
    ];

    const card = document.querySelector('.next-prayer-card');
    // إزالة أي حدث سابق وتعيين الجديد
    card.onclick = null; 
    card.onclick = function() {
        isCountdownMode = !isCountdownMode; 
        // سيتم التحديث تلقائياً عبر setInterval
    };

    function updateTimer() {
        const now = new Date();
        let nextPrayer = null;

        // 1. تحديد الصلاة القادمة
        for (let i = 0; i < prayerTimesList.length; i++) {
            const pTime = prayerTimesList[i].time;
            const [pHours, pMinutes] = pTime.split(':').map(Number);
            const prayerDate = new Date();
            prayerDate.setHours(pHours, pMinutes, 0);

            if (prayerDate > now) {
                nextPrayer = prayerTimesList[i];
                break;
            }
        }

        if (!nextPrayer) nextPrayer = prayerTimesList[0]; 

        // 2. تحديث الاسم
        nextPrayerNameElement.innerHTML = `<span class="next-prayer-name-highlight">${nextPrayer.name}</span>`;
        
        // 3. العرض (عداد أو وقت ثابت)
        if (isCountdownMode) {
            // === وضع العداد التنازلي ===
            const [nextHours, nextMinutes] = nextPrayer.time.split(':').map(Number);
            const targetDate = new Date();
            targetDate.setHours(nextHours, nextMinutes, 0);
            
            if (targetDate < now) targetDate.setDate(targetDate.getDate() + 1);

            const diff = targetDate - now;
            const hoursLeft = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutesLeft = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const secondsLeft = Math.floor((diff % (1000 * 60)) / 1000);

            countdownElement.innerText = 
                `${hoursLeft.toString().padStart(2, '0')}:${minutesLeft.toString().padStart(2, '0')}:${secondsLeft.toString().padStart(2, '0')}`;
        
        } else {
            // === وضع الوقت الثابت (تم التعديل هنا فقط) ===
            // سنقوم بصياغة الوقت يدوياً هنا ليظهر AM/PM بدلاً من ص/م
            let [h, m] = nextPrayer.time.split(':');
            h = parseInt(h);
            let suffix = h >= 12 ? 'PM' : 'AM'; // استخدام الإنجليزية
            h = h % 12;
            h = h ? h : 12; 
            
            // النتيجة: 5:12 PM (سيظهر مضبوطاً تماماً)
            countdownElement.innerText = `${h}:${m} ${suffix}`;
        }
            
        // 4. تمييز القائمة
        document.querySelectorAll('.prayer-item').forEach(item => {
            item.classList.remove('active');
            if(item.firstElementChild.innerText === nextPrayer.name) {
                item.classList.add('active');
            }
        });
    }

    if (window.timerInterval) clearInterval(window.timerInterval);
    window.timerInterval = setInterval(updateTimer, 1000);
    updateTimer(); 
}

// ==========================================
// 5. دوال مساعدة
// ==========================================
function formatTime(time24) {
    let [hours, minutes] = time24.split(':');
    hours = parseInt(hours);
    let ampm = hours >= 12 ? 'م' : 'ص';
    hours = hours % 12;
    hours = hours ? hours : 12; 
    return `${hours}:${minutes} ${ampm}`;
}

function toggleCitySelector() {
    if (citySelectorEl.style.display === 'block') {
        citySelectorEl.style.display = 'none';
    } else {
        citySelectorEl.style.display = 'block';
    }
}

function manualSelectCity(city) {
    fetchPrayerTimesByCity(city);
}

function translateCity(englishName) {
    const dictionary = {
        'Cairo': 'القاهرة', 'Alexandria': 'الإسكندرية', 'Giza': 'الجيزة',
        'Mansoura': 'المنصورة', 'Tanta': 'طنطا', 'Zagazig': 'الزقازيق',
        'Assiut': 'أسيوط', 'Sohag': 'سوهاج', 'Aswan': 'أسوان',
        'Luxor': 'الأقصر', 'Port Said': 'بورسعيد', 'Suez': 'السويس',
        'Ismailia': 'الإسماعيلية', 'Fayoum': 'الفيوم', 'Minya': 'المنيا',
        'Beni Suef': 'بني سويف', 'Qena': 'قنا', 'Damietta': 'دمياط',
        'Hurghada': 'الغردقة', 'Sharm El Sheikh': 'شرم الشيخ'
    };
    return dictionary[englishName] || englishName;
}

// تشغيل التطبيق
init();