// CopyCrafter bot -> premium okuyucu (SADECE OKUR, dosyaya yazmaz)
// Admin panel premium.json dosyasını yazar, bot burada okur.

const fs = require('fs');
const path = require('path');

// Yol .env dosyasından çekilir; eğer tanımlı değilse botun olduğu klasördeki premium.json'ı arar
const PREMIUM_FILE = process.env.PREMIUM_FILE || path.join(__dirname, 'premium.json');

// Paket başına günlük komut limiti (sitedeki fiyat tablosuyla aynı)
const TIER_LIMITS = { Light: 20, Pro: 50, Enterprise: 9999 };

let cache = new Map();
let lastMtime = 0;

function load() {
    try {
        const st = fs.statSync(PREMIUM_FILE);
        if (st.mtimeMs === lastMtime) return; // dosya değişmediyse tekrar okuma
        const list = JSON.parse(fs.readFileSync(PREMIUM_FILE, 'utf8'));
        const m = new Map();
        for (const p of list) m.set(String(p.discordId), p);
        cache = m;
        lastMtime = st.mtimeMs;
    } catch (e) {
        // Dosya yok / o an yazılıyor: son başarılı listeyi kullanmaya devam et
    }
}

/**
 * Kullanıcının aktif premium'unu döndürür, yoksa (veya süresi dolduysa) null.
 * Dönen: { tier, dailyLimit, expiresAt (ms, süresizse null) }
 */
function getPremium(userId) {
    load();
    const p = cache.get(String(userId));
    if (!p) return null;
    if (p.expiresAt && p.expiresAt <= Date.now()) return null; // süresi dolmuş
    return {
        tier: p.tier,
        dailyLimit: TIER_LIMITS[p.tier] || 1,
        expiresAt: p.expiresAt || null
    };
}

module.exports = { getPremium, TIER_LIMITS };