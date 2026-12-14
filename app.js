const MAIN_API = "https://alnchnd.apidarkness.workers.dev/all";
const CAR_API = "https://car.apidarkness.workers.dev";

const MARKET_DATA = {
  car: [
    // دنا پلاس توربو اتوماتیک.
    { id: "dena", icon: "🚗", title: "دنا پلاس توربو اتوماتیک", price: 1180000000, high: 1195000000, low: 1170000000, bubble: "داخلی" },
    // تارا V4 LX.
    { id: "tara", icon: "🚗", title: "تارا V4 LX", price: 1090000000, high: 1110000000, low: 1080000000, bubble: "داخلی" },
    // تویوتا کرولا هیبرید.
    { id: "corolla", icon: "🚘", title: "تویوتا کرولا هیبرید", price: 3450000000, high: 3490000000, low: 3410000000, bubble: "وارداتی" },
    // نیسان قشقایی.
    { id: "qashqai", icon: "🚘", title: "نیسان قشقایی", price: 3820000000, high: 3860000000, low: 3780000000, bubble: "وارداتی" }
  ]
};

// عنوان و توضیح هر تب در این شیء نگهداری می‌شود.
const TAB_INFO = {
  // اطلاعات تب خلاصه.
  summary: { title: "⇄ گزارش جامع خلاصه بازار", hint: "نرخ روزانه، نوسانات ۲۴ ساعته، سقف و کف بازار و محاسبه حباب" },
  // اطلاعات تب ارزها.
  currency: { title: "💵 نرخ روز ارزها", hint: "نرخ فروش به تومان و نسبت برابری با دلار آمریکا" },
  // اطلاعات تب سکه‌ها.
  coin: { title: "🪙 بازار سکه", hint: "قیمت فعلی و حباب سکه‌ها" },
  // اطلاعات تب طلا.
  gold: { title: "💰 بازار طلا و فلزات", hint: "نرخ طلای ۱۸ عیار، انس جهانی طلا و نقره" },
  // اطلاعات تب خودرو.
  car: { title: "🚗 قیمت روز خودرو", hint: "جدول قیمت خودروهای داخلی و وارداتی" },
  // اطلاعات تب لیست شخصی.
  personal: { title: "🧩 فهرست شخصی شما", hint: "آیتم‌های نشان‌گذاری شده در مرورگر شما" }
};

// تب فعال را در ابتدا روی خلاصه بازار قرار می‌دهد.
let activeTab = "summary";
// لیست آیتم‌های نشان‌گذاری‌شده را از localStorage می‌خواند؛ اگر چیزی ذخیره نشده، سه مورد پیش‌فرض را می‌گیرد.
let savedIds = JSON.parse(localStorage.getItem("qeimatnama_indigo_favs") || '[]');

// عنصر محل ساخت جدول را برای استفاده بعدی در متغیر نگه می‌دارد.
const tableContainer = document.getElementById("tableContainer");
// عنصر عنوان بخش را نگه می‌دارد.
const sectionTitle = document.getElementById("sectionTitle");
// عنصر توضیح بخش را نگه می‌دارد.
const sectionHint = document.getElementById("sectionHint");

const TICKER_ITEMS = [
    { elementId: "ticker-tether", itemId: "usdt", statusId: "tether-status", pillId: "tether pill" },
    { elementId: "ticker-dollar", itemId: "usd", statusId: "dollar-status", pillId: "dollar pill" },
    { elementId: "ticker-emami", itemId: "sekkeh", statusId: "emami-status", pillId: "emami pill" },
    { elementId: "ticker-bahar", itemId: "bahar", statusId: "bahar-status", pillId: "bahar pill" },
    { elementId: "ticker-gold", itemId: "18ayar", statusId: "gold-status", pillId: "gold pill" }
];

function getIconBySlug(slug) {
    if (slug.includes("sekkeh") || slug.includes("bahar") || slug.includes("nim") || slug.includes("rob")) {
        return "🪙";
    }

    else if (slug.includes("18ayar") || slug.includes("abshodeh")) {
        return "💰";
    }

    else if (slug.includes("usd_xau")) {
        return "🥇";
    }

    else if (slug.includes("xag")) {
        return "🥈";
    }

    return "💸";
}

function mapItem(item) {
    if (item.slug) {
        const bubbleVal = item.bubble && typeof item.bubble.amount === "number"
        ? item.bubble.amount
        : "—";

        return {
        id: item.slug,
        icon: getIconBySlug(item.slug),
        title: item.name_persian,
        price: item.price ?? item.price_toman,
        bubble: bubbleVal,
        percentage: item.change?.percentage ?? item.change_toman?.value,
        sign: item.change?.sign ?? item.change_toman?.sign,
        isUSD: typeof item.price_toman === "number" ? false : item.currency !== "تومان"
        };
    }

    if (item.code){
        return {
            id: item.code,
            icon: getIconBySlug(item.code),
            title: item.name_persian,
            price: item.sell_price.value,
            rate: item.usd_rate.value,
            bubble: "—",
            percentage: item.sell_price.change_percentage,
            sign: item.sell_price.direction.sign,
            isUSD: item.currency !== "تومان"
        }
    }
}

async function load_price() {
    const response = await fetch(MAIN_API);

    if (!response.ok) {
        throw new Error("پاسخ نامعتبر از سرور: " + response.status);
    }
    
    const data = await response.json();
    return data
}

async function prepare_data () {
    const data = await load_price()
    if (data) {
        const goldItems = data?.gold_prices?.items;
        const currency = data?.currency_prices?.items;
        const tether = data?.crypto_prices?.items?.find(item => item.slug === "usdt");

        if (Array.isArray(goldItems)) {
        const gold_convert = goldItems.map(mapItem);

        MARKET_DATA.gold = gold_convert.filter(i => ["18ayar", "abshodeh", "usd_xau", "xag"].includes(i.id));
        MARKET_DATA.coin = gold_convert.filter(i => ["sekkeh", "bahar", "nim", "rob"].includes(i.id));
        }

        if (Array.isArray(currency)) {
            const cur_convert = currency.map(mapItem);
            MARKET_DATA.currency = cur_convert.filter(i => ["usd", "eur", "cad", "aed", "try", "gbp", "iqd", "omr", "sar", "afn"].includes(i.id));
        }

        MARKET_DATA.summary = [
            ...tether ? [mapItem(tether)] : [],
            ...MARKET_DATA.currency.filter(item => item.id === "usd"),
            ...MARKET_DATA.currency.filter(item => item.id === "eur"),
            ...MARKET_DATA.coin.filter(item => item.id === "sekkeh"),
            ...MARKET_DATA.coin.filter(item => item.id === "bahar"),
            ...MARKET_DATA.gold,
        ];
    }
    updateTickers();
    renderTable();
    refreshSimulation();
    animateTabContent();
}

// عدد را برای نمایش فارسی/انگلیسی قالب‌بندی می‌کند.
function formatPrice(val, isUSD, includeUnit = true) {
    // اگر ورودی عدد نباشد، همان مقدار را بدون تغییر برمی‌گرداند.
    if (typeof val !== "number") return val;
    // برای آیتم‌های دلاری، علامت دلار و دقیقاً دو رقم اعشار می‌سازد.
    if (isUSD) return `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    // عدد را با جداکننده هزارگان انگلیسی قالب‌بندی می‌کند.
    const numStr = val.toLocaleString("en-US");
    // واحد و عدد را جدا می‌کند تا جهت RTL ترتیب آن‌ها را عوض نکند.
    if (!includeUnit) return numStr;

    return includeUnit
        ? `${numStr} تومان` : numStr;
}

// همه کارت‌های تیکر را از همان آرایه summary به‌روز می‌کند.
function updateTickers() {
    TICKER_ITEMS.forEach(({ elementId, itemId, statusId, pillId }) => {
        const element = document.getElementById(elementId);
        const status = document.getElementById(statusId);
        const pill = document.getElementById(pillId);
        const item = MARKET_DATA.summary.find(entry => entry.id === itemId);

        if (!element || !item || !status || !pill) return;
        status.classList.remove("delta-up", "delta-down");
        pill.classList.remove("up", "down");
        element.textContent = formatPrice(item.price, item.isUSD, true);

        if (item.sign === "+") {
            status.textContent = ` [${item.percentage}٪ ▲]`;
            status.classList.add("delta-up");
            pill.classList.add("up")
        } 
        
        else if (item.sign === "-") {
            status.textContent = ` [${item.percentage}٪ ▼]`;
            status.classList.add("delta-down");
            pill.classList.add("down")
        }
    });
}

// آیتم را به لیست شخصی اضافه یا از آن حذف می‌کند.
function toggleSave(id) {
    // اگر id قبلاً در لیست باشد، آن را حذف می‌کند.
    if (savedIds.includes(id)) {
        savedIds = savedIds.filter(item => item !== id);
    } else {
        // اگر id وجود نداشته باشد، آن را به انتهای لیست اضافه می‌کند.
        savedIds.push(id);
    }
    // لیست تازه را در localStorage ذخیره می‌کند تا بعد از رفرش باقی بماند.
    localStorage.setItem("qeimatnama_indigo_favs", JSON.stringify(savedIds));
    // جدول را دوباره می‌سازد تا وضعیت دکمه‌ها به‌روز شود.
    renderTable();
}

// دکمه نشان‌گذاری هر ردیف را می‌سازد.
function bookmarkButton(id) {
    // بررسی می‌کند آیا این آیتم در لیست شخصی هست یا نه.
    const isSaved = savedIds.includes(id);
    // کلاس saved و متن دکمه را بر اساس وضعیت انتخاب تنظیم می‌کند.
    return `<button type="button" class="btn-bookmark ${isSaved ? "saved" : ""}" data-id="${id}">${isSaved ? "★ در لیست" : "☆ افزودن"}</button>`;
}

// عنوان، توضیح و جدول تب فعال را می‌سازد.
function renderTable() {
    // عنوان تب فعال را در هدر کارت قرار می‌دهد.
    sectionTitle.textContent = TAB_INFO[activeTab].title;
    // توضیح تب فعال را در زیرعنوان قرار می‌دهد.
    sectionHint.textContent = TAB_INFO[activeTab].hint;

    // اگر تب فعال «لیست شخصی» باشد، فقط آیتم‌های ذخیره‌شده را نمایش می‌دهد.
    if (activeTab === "personal") {
        // تمام آرایه‌های داده را کنار هم قرار می‌دهد.
        const merged = [...MARKET_DATA.summary, ...MARKET_DATA.currency, ...MARKET_DATA.coin, ...MARKET_DATA.gold, ...MARKET_DATA.car];
        // آیتم‌های تکراری را بر اساس id حذف می‌کند.
        const unique = Array.from(new Map(merged.map(item => [item.id, item])).values());
        // فقط آیتم‌هایی را نگه می‌دارد که id آن‌ها در savedIds باشد.
        const list = unique.filter(item => savedIds.includes(item.id));

        // اگر لیست شخصی خالی باشد، پیام راهنما نمایش می‌دهد.
        if (!list.length) {
        tableContainer.innerHTML = `<div class="empty-msg">هنوز موردی در لیست شخصی ذخیره نشده است. از تب‌های دیگر روی «☆ افزودن» کلیک کنید.</div>`;
        return;
        }

        // جدول لیست شخصی را با عنوان، قیمت و دکمه نشان‌گذاری می‌سازد.
        tableContainer.innerHTML = `
        <table bordered striped compact>
            <thead>
            <tr>
                <th>نماد</th>
                <th>عنوان</th>
                <th>💵 نرخ فروش</th>
                <th>⭐ نشان‌گذاری</th>
            </tr>
            </thead>
            <tbody>
            ${list.map(r => `
                <tr>
                <td class="col-symbol">${r.icon}</td>
                <td class="col-title">${r.title}</td>
                <td class="col-price">${formatPrice(r.price, r.isUSD, true)}</td>
                <td>${bookmarkButton(r.id)}</td>
                </tr>
            `).join("")}
            </tbody>
        </table>
        `;
        // از ادامه تابع خارج می‌شود تا جدول معمولی ساخته نشود.
        return;
    }

    // آرایه داده‌های تب فعلی را می‌گیرد؛ اگر تب نامعتبر بود آرایه خالی می‌گیرد.
    const rows = MARKET_DATA[activeTab] || [];

    // برای تب ارزها، ستون «نسبت به دلار» اضافه می‌شود.
    if (activeTab === "currency") {
        tableContainer.innerHTML = `
        <table bordered striped compact>
            <thead>
            <tr>
                <th>نماد</th>
                <th>عنوان</th>
                <th>💵 نرخ فروش</th>
                <th>📊 نسبت به دلار</th>
                <th>⭐ نشان‌گذاری</th>
            </tr>
            </thead>
            <tbody>
            ${rows.map(r => `
                <tr>
                <td class="col-symbol">${r.icon}</td>
                <td class="col-title">${r.title}</td>
                <td class="col-price">${formatPrice(r.price, r.isUSD, true)}</td>
                <td class="col-num">${r.rate}</td>
                <td>${bookmarkButton(r.id)}</td>
                </tr>
            `).join("")}
            </tbody>
        </table>
        `;
        // از ادامه تابع خارج می‌شود تا جدول عمومی ساخته نشود.
        return;
    }

    // برای تب خودرو، ستون‌های بیشینه، کمینه و نوع خودرو اضافه می‌شود.
    if (activeTab === "car") {
        tableContainer.innerHTML = `
        <table bordered striped compact>
            <thead>
            <tr>
                <th>نماد</th>
                <th>مدل خودرو</th>
                <th>💵 نرخ فروش</th>
                <th>🏷️ نوع</th>
                <th>⭐ نشان‌گذاری</th>
            </tr>
            </thead>
            <tbody>
            ${rows.map(r => `
                <tr>
                <td class="col-symbol">${r.icon}</td>
                <td class="col-title">${r.title}</td>
                <td class="col-price">${formatPrice(r.price, r.isUSD, true)}</td>
                <td>${r.bubble}</td>
                <td>${bookmarkButton(r.id)}</td>
                </tr>
            `).join("")}
            </tbody>
        </table>
        `;
        // از ادامه تابع خارج می‌شود تا جدول عمومی ساخته نشود.
        return;
    }

    // جدول عمومی برای تب‌های خلاصه، سکه و طلا.
    tableContainer.innerHTML = `
        <table bordered striped compact>
        <thead>
            <tr>
            <th>نماد</th>
            <th>عنوان</th>
            <th>💵 نرخ فروش</th>
            <th>🫧 حباب قیمتی</th>
            <th>⭐ نشان‌گذاری</th>
            </tr>
        </thead>
        <tbody>
            ${rows.map(r => `
            <tr>
                <td class="col-symbol">${r.icon}</td>
                <td class="col-title">${r.title}</td>
                <td class="col-price">${formatPrice(r.price, r.isUSD, true)}</td>
                <td class="col-num">${typeof r.bubble === "number" ? formatPrice(r.bubble, r.isUSD, true) : r.bubble}</td>
                <td>${bookmarkButton(r.id)}</td>
            </tr>
            `).join("")}
        </tbody>
        </table>
    `;
}

// تفویض رویداد برای دکمه‌های نشان‌گذاری داخل جدول.
tableContainer.addEventListener("click", event => {
    // نزدیک‌ترین دکمه bookmark را از عنصر کلیک‌شده پیدا می‌کند.
    const btn = event.target.closest(".btn-bookmark");
    // اگر روی دکمه bookmark کلیک نشده باشد، کار دیگری نمی‌کند.
    if (!btn) return;
    // id آیتم را به تابع toggleSave می‌فرستد.
    toggleSave(btn.dataset.id);
});

// برای همه دکمه‌های تب، رویداد کلیک می‌سازد.
document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        // کلاس active را از همه تب‌ها حذف می‌کند.
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        // تب کلیک‌شده را فعال می‌کند.
        btn.classList.add("active");
        // نام تب انتخاب‌شده را در activeTab ذخیره می‌کند.
        activeTab = btn.dataset.tab;
        // جدول و عنوان جدید را می‌سازد.
        renderTable();
        // انیمیشن ورود محتوای جدید را دوباره اجرا می‌کند.
        animateTabContent();
    });
});

// کلاس انیمیشن را از نو شروع می‌کند تا هر بار تب عوض شود، حرکت تکرار شود.
function animateTabContent() {
    // کلاس قبلی را حذف می‌کند.
    tableContainer.classList.remove("tab-content-enter");
    // خواندن offsetWidth باعث می‌شود مرورگر تغییر را ثبت کند و انیمیشن از ابتدا شروع شود.
    void tableContainer.offsetWidth;
    // کلاس انیمیشن را دوباره اضافه می‌کند.
    tableContainer.classList.add("tab-content-enter");
}

// ساعت لحظه‌ای را در نوار وضعیت نمایش می‌دهد.
function refreshSimulation() {
    // تاریخ و ساعت فعلی مرورگر را می‌گیرد.
    const now = new Date();
    // ساعت را با قالب فارسی و ساعت/دقیقه/ثانیه می‌سازد.
    const timeStr = now.toLocaleTimeString("fa-IR");
    // متن ساعت را داخل عنصر lastUpdate قرار می‌دهد.
    document.getElementById("lastUpdate").textContent = `🕒 آخرین به‌روزرسانی: ${timeStr}`;
}

const pageLoader = document.getElementById("pageLoader");
const loaderStatus = document.getElementById("loaderStatus");
const btnRefresh = document.getElementById("btnRefresh");
let isFirstLoad = true;

function hideLoader() {
    if (!pageLoader) return;
    pageLoader.classList.add("is-hidden");
}

// بارگذاری داده‌ها و مدیریت وضعیت لودینگ و خطا
async function refreshData() {
    btnRefresh.classList.add("is-syncing");
    if (!isFirstLoad) {
        tableContainer.classList.add("is-syncing");
    }

    try {
        await prepare_data();
    } catch (err) {
        console.error("خطا در بارگذاری داده‌ها:", err);
        if (loaderStatus) {
            loaderStatus.textContent = "خطا در ارتباط با سرور؛ لطفاً دوباره تلاش کنید.";
        }
        tableContainer.innerHTML = `<div class="empty-msg">خطا در بارگذاری داده‌ها. لطفاً اتصال اینترنت را بررسی کرده و دکمه به‌روزرسانی را بزنید.</div>`;
    } finally {
        btnRefresh.classList.remove("is-syncing");
        tableContainer.classList.remove("is-syncing");

        if (isFirstLoad) {
            isFirstLoad = false;
            setTimeout(hideLoader, 280);
        }
    }
}

// با کلیک روی دکمه به‌روزرسانی، داده‌ها دوباره دریافت می‌شوند.
btnRefresh.addEventListener("click", refreshData);

// نمایش اولیه جدول با داده‌های ثابت تا قبل از پاسخ API صفحه خالی نماند
renderTable();
animateTabContent();
// دریافت داده‌های زنده همراه با لودینگ اولیه
refreshData();