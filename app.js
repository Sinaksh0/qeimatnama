const MAIN_API = "https://alnchnd.apidarkness.workers.dev/all";
const CAR_API = "https://car.apidarkness.workers.dev";

// فقط وقتی صفحه داخل تلگرام اجرا شود تنظیمات Mini App اعمال می‌شوند.
function initializeTelegramMiniApp() {
    const webApp = window.Telegram?.WebApp;
    if (!webApp) return;

    document.documentElement.classList.add("telegram-mini-app");
    webApp.ready();
    webApp.expand();

    if (typeof webApp.isVersionAtLeast === "function" && webApp.isVersionAtLeast("6.1")) {
        webApp.setHeaderColor("#101426");
        webApp.setBackgroundColor("#101426");
    }

    if (typeof webApp.isVersionAtLeast === "function"
        && webApp.isVersionAtLeast("7.7")
        && typeof webApp.disableVerticalSwipes === "function") {
        webApp.disableVerticalSwipes();
    }
}

initializeTelegramMiniApp();

const MARKET_DATA = { car: {} };

const TAB_INFO = {
    summary: { title: "⇄ گزارش جامع خلاصه بازار", hint: "نرخ روزانه، نوسانات ۲۴ ساعته و محاسبه حباب" },
    currency: { title: "💵 نرخ روز ارزها", hint: "نرخ فروش به تومان و نسبت برابری با دلار آمریکا" },
    coin: { title: "🪙 بازار سکه", hint: "قیمت فعلی و حباب سکه‌ها" },
    gold: { title: "💰 بازار طلا و فلزات", hint: "نرخ طلای ۱۸ عیار، انس جهانی طلا و نقره" },
    car: { title: "🚗 قیمت روز خودرو", hint: "قیمت خودروهای داخلی و وارداتی" },
    personal: { title: "🧩 فهرست شخصی شما", hint: "آیتم‌های نشان‌گذاری شده در مرورگر شما" }
};

const TICKER_ITEMS = [
    { elementId: "ticker-tether", itemId: "usdt", statusId: "tether-status", pillId: "tether pill" },
    { elementId: "ticker-dollar", itemId: "usd", statusId: "dollar-status", pillId: "dollar pill" },
    { elementId: "ticker-emami", itemId: "sekkeh", statusId: "emami-status", pillId: "emami pill" },
    { elementId: "ticker-bahar", itemId: "bahar", statusId: "bahar-status", pillId: "bahar pill" },
    { elementId: "ticker-gold", itemId: "18ayar", statusId: "gold-status", pillId: "gold pill" }
];

const CAR_BRANDS = {
    irankhodro: "dakheli/irankhodro",
    saipa: "dakheli/saipa",
    modiran: "dakheli/modiran",
    kerman: "dakheli/kerman",
    bahman: "dakheli/bahman",
    sayer: "dakheli/sayer",
    toyota: "varedati/toyota",
    hyundai: "varedati/hyundai",
    kia: "varedati/kia",
    bmw: "varedati/bmw",
    benz: "varedati/benz",
    audi: "varedati/audi",
    volvo: "varedati/volvo",
    mazda: "varedati/mazda",
    mitsubishi: "varedati/mitsubishi",
    nissan: "varedati/nissan",
    honda: "varedati/honda"
};

const Brand_Car = {
    irankhodro: "ایران خودرو",
    saipa: "سایپا",
    modiran: "مدیران خودرو",
    kerman: "کرمان موتور",
    bahman: "بهمن موتور",
    sayer: "سایر خودروها",
    toyota: "تویوتا",
    hyundai: "هیوندای",
    kia: "کیا",
    bmw: "بی ام و",
    benz: "بنز",
    audi: "آوی",
    volvo: "ولو",
    mazda: "مایزدا",
    mitsubishi: "میتسوبیشی",
    nissan: "نیسان",
    honda: "هوندا"
};

let activeTab = localStorage.getItem("set_tab") || "summary";
let activeCarType = "dakheli";
let activeBrand = "irankhodro";
let savedIds = JSON.parse(localStorage.getItem("qeimatnama_indigo_favs") || '[]');

const tableContainer = document.getElementById("tableContainer");
const sectionTitle = document.getElementById("sectionTitle");
const sectionHint = document.getElementById("sectionHint");
const pageLoader = document.getElementById("pageLoader");
const loaderStatus = document.getElementById("loaderStatus");
const btnRefresh = document.getElementById("btnRefresh");
const carNavSection = document.getElementById("carNavSection");
const carBrandNav = document.getElementById("carBrandNav");
let isFirstLoad = true;


async function load_price() {
    const response = await fetch(MAIN_API);

    if (!response.ok) {
        throw new Error("پاسخ نامعتبر از سرور: " + response.status);
    }
    
    const data = await response.json();
    return data
}
    
async function load_car_price(method_brand) {
    const response = await fetch(`${CAR_API}/${method_brand}`);
    if (!response.ok) {
        throw new Error("پاسخ نامعتبر از سرور: " + response.status);
    }
    const data = await response.json();
    return data;
}

function getIconBySlug(slug) {
    const currencyIcons = {
        usd: "🇺🇸",
        eur: "🇪🇺",
        cad: "🇨🇦",
        aed: "🇦🇪",
        try: "🇹🇷",
        gbp: "🇬🇧",
        iqd: "🇮🇶",
        omr: "🇴🇲",
        sar: "🇸🇦",
        afn: "🇦🇫"
    };

    if (currencyIcons[slug]) {
        return currencyIcons[slug];
    }

    else if (slug.includes("sekkeh") || slug.includes("bahar") || slug.includes("nim") || slug.includes("rob")) {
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
            price: item.sell_price.value || "-",
            rate: item.usd_rate.value,
            bubble: "—",
            percentage: item.sell_price.change_percentage,
            sign: item.sell_price.direction.sign,
            isUSD: item.currency !== "تومان"
        }
    }
}

function mapCarItem(item) {
    return {
        id: item.name_persian ?? item.name,
        factory: item.factory_price_txt,
        bazar: item.bazar_price_txt,
        change: item.change_price,
        disagreement: item.disagreement_price
    }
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

async function prepare_car_data () {
    for (const [category, brands] of Object.entries(CAR_BRANDS)) {
        try {
            const data = await load_car_price(brands);
            if (data && Array.isArray(data.cars)) {
                MARKET_DATA.car[category] = data.cars.map(mapCarItem);
            }
        } catch (error) {
            console.error(`Error loading car price for ${brands}:`, error);
        }
    }
    insert_button_car();
}

function insert_button_car () {
    const availableBrands = Object.entries(CAR_BRANDS)
        .filter(([, path]) => path.startsWith(`${activeCarType}/`))
        .filter(([brand]) => MARKET_DATA.car[brand]?.length);

    if (!availableBrands.some(([brand]) => brand === activeBrand)) {
        activeBrand = availableBrands[0]?.[0] || "";
    }

    carBrandNav.innerHTML = availableBrands.map(([brand]) => `
        <button type="button" class="car-brand-btn ${brand === activeBrand ? "active" : ""}" data-car-brand="${brand}">
          <span>${Brand_Car[brand] || brand}</span>
        </button>
    `).join("");
}

function formatPrice(val, isUSD, includeUnit = true) {
    if (typeof val !== "number") return val;

    if (isUSD) return `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    const numStr = val.toLocaleString("en-US");

    if (!includeUnit) return numStr;

    return includeUnit
        ? `${numStr} تومان` : numStr;
}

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

function toggleSave(id) {

    if (savedIds.includes(id)) {
        savedIds = savedIds.filter(item => item !== id);
    } 
    else 
    {
        savedIds.push(id);
    }

    localStorage.setItem("qeimatnama_indigo_favs", JSON.stringify(savedIds));
    renderTable();
}


function bookmarkButton(id) {

    const isSaved = savedIds.includes(id);
    return `<button type="button" class="btn-bookmark ${isSaved ? "saved" : ""}" data-id="${id}">${isSaved ? "★ در لیست" : "☆ افزودن"}</button>`;
}


function renderTable() {

    sectionTitle.textContent = TAB_INFO[activeTab].title;
    sectionHint.textContent = TAB_INFO[activeTab].hint;

    if (activeTab === "personal") {
        const merged = [...MARKET_DATA.summary, ...MARKET_DATA.currency, ...MARKET_DATA.coin, ...MARKET_DATA.gold];
        const unique = Array.from(new Map(merged.map(item => [item.id, item])).values());
        const list = unique.filter(item => savedIds.includes(item.id));

        if (!list.length) {
        tableContainer.innerHTML = `<div class="empty-msg">هنوز موردی در لیست شخصی ذخیره نشده است. از تب‌های دیگر روی «☆ افزودن» کلیک کنید.</div>`;
        return;
        }

        tableContainer.innerHTML = `
        <table bordered striped compact>
            <thead>
            <tr>
                <th>نماد</th>
                <th>عنوان</th>
                <th>💵 نرخ فروش (تومان)</th>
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

        return;
    }

    const rows = MARKET_DATA[activeTab] || [];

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
                <td class="col-price">${formatPrice(r.price, r.isUSD, false)}</td>
                <td class="col-num">$${r.rate}</td>
                <td>${bookmarkButton(r.id)}</td>
                </tr>
            `).join("")}
            </tbody>
        </table>
        `;

        return;
    }

    if (activeTab === "car") {
        const cars = rows[activeBrand] || [];
        if (!cars.length) {
            tableContainer.innerHTML = `<div class="empty-msg">اینترنت خود را بررسی کنید.</div>`;
            return;
        }

        tableContainer.innerHTML = `
        <table bordered striped compact>
            <thead>
            <tr>
                <th>🚘 خودرو</th>
                <th>🏭 کارخانه</th>
                <th>🏷️ بازار</th>
                <th>📈 تغییر ۲۴ساعته</th>
                <th>↔️ اختلاف کارخانه و بازار</th>
            </tr>
            </thead>
            <tbody>
            ${cars.map(r => `
                <tr>
                <td class="col-title">${r.id}</td>
                <td class="col-price">${r.factory}</td>
                <td class="col-price">${r.bazar}</td>
                <td>${r.change}</td>
                <td>${r.disagreement}</td>
                </tr>
            `).join("")}
            </tbody>
        </table>
        `;
        return;
    }

    tableContainer.innerHTML = `
        <table bordered striped compact>
        <thead>
            <tr>
            <th>نماد</th>
            <th>عنوان</th>
            <th>💵 نرخ فروش (تومان)</th>
            <th>🫧 حباب قیمتی (تومان)</th>
            <th>⭐ نشان‌گذاری</th>
            </tr>
        </thead>
        <tbody>
            ${rows.map(r => `
            <tr>
                <td class="col-symbol">${r.icon}</td>
                <td class="col-title">${r.title}</td>
                <td class="col-price">${formatPrice(r.price, r.isUSD, false)}</td>
                <td class="col-num">${typeof r.bubble === "number" ? formatPrice(r.bubble, r.isUSD, false) : r.bubble}</td>
                <td>${bookmarkButton(r.id)}</td>
            </tr>
            `).join("")}
        </tbody>
        </table>
    `;
}

function hideLoader() {
    if (!pageLoader) return;
    pageLoader.classList.add("is-hidden");
}

async function refreshData() {
    btnRefresh.classList.add("is-syncing");
    if (!isFirstLoad) {
        tableContainer.classList.add("is-syncing");
    }

    try {
        await prepare_data();
    }
    catch (err)
    {
        console.error("خطا در بارگذاری قیمت‌ها:", err);
        if (loaderStatus) {
            loaderStatus.textContent = "خطا در ارتباط با سرور؛ لطفاً دوباره تلاش کنید.";
        }
        tableContainer.innerHTML = `<div class="empty-msg">خطا در بارگذاری داده‌ها. لطفاً اتصال اینترنت را بررسی کرده و دکمه به‌روزرسانی را بزنید.</div>`;
    }

    try {
        await prepare_car_data();
    }
    catch (err)
    {
        console.error("خطا در بارگذاری خودروها:", err);
    }
    finally 
    {
        btnRefresh.classList.remove("is-syncing");
        tableContainer.classList.remove("is-syncing");

        if (isFirstLoad) {
            isFirstLoad = false;
            setTimeout(hideLoader, 200);
        }
    }
}

if (activeTab === "summary")
{
    const summaryactive = document.querySelector(".tab-btn[data-tab='summary']");
    if (summaryactive) {
        summaryactive.classList.add("active");
    }
}
else if (activeTab === "currency")
{
    const currencyactive = document.querySelector(".tab-btn[data-tab='currency']");
    if (currencyactive) {
        currencyactive.classList.add("active");
    }
}
else if (activeTab === "coin")
{
    const coinactive = document.querySelector(".tab-btn[data-tab='coin']");
    if (coinactive) {
        coinactive.classList.add("active");
    }
}
else if (activeTab === "gold")
{
    const goldactive = document.querySelector(".tab-btn[data-tab='gold']");
    if (goldactive) {
        goldactive.classList.add("active");
    }
}
else if (activeTab === "car")
{
    const caractive = document.querySelector(".tab-btn[data-tab='car']");
    if (caractive) {
        caractive.classList.add("active");
    }
    carNavSection.classList.remove("hidden");
}
else if (activeTab === "personal")
{
    const personalactive = document.querySelector(".tab-btn[data-tab='personal']");
    if (personalactive) {
        personalactive.classList.add("active");
    }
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
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");

        activeTab = btn.dataset.tab;
        localStorage.setItem("set_tab", activeTab);
        
        if (activeTab === "car") {
            carNavSection.classList.remove("hidden");
        }
        else 
        {
            if (!carNavSection.classList.contains("hidden")) {
                carNavSection.classList.add("hidden");
            }
        }
        renderTable();
        animateTabContent();
    });
});

document.querySelectorAll(".car-type-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".car-type-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activeCarType = btn.dataset.carType;
        insert_button_car();
        renderTable();
    });
});

carBrandNav.addEventListener("click", event => {
    const btn = event.target.closest(".car-brand-btn");
    if (!btn) return;

    activeBrand = btn.dataset.carBrand;
    insert_button_car();
    renderTable();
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

btnRefresh.addEventListener("click", refreshData);

animateTabContent();
refreshData();