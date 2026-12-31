const http = require("node:http");
const { readFile } = require("node:fs/promises");
const { readFileSync, writeFileSync, renameSync, appendFileSync } = require("node:fs");
const { join } = require("node:path");

const apiAnahtari = process.env.SOFISTECH_API_KEY;
if (!apiAnahtari) {
    console.error("SOFISTECH_API_KEY tanımlı değil.");
    process.exit(1);
}

const dosyalar = {
    "/index.html": "text/html", "/urunler.html": "text/html",
    "/urun.html": "text/html", "/sepet.html": "text/html",
    "/bilgisayar-topla.html": "text/html", "/style.css": "text/css",
    "/app.js": "text/javascript", "/urunler.js": "text/javascript",
    "/urun.js": "text/javascript", "/sepet.js": "text/javascript",
    "/sistem.js": "text/javascript"
};
const kategoriler = [
    "case", "cpu", "video-card", "motherboard", "memory",
    "internal-hard-drive", "power-supply", "cpu-cooler"
];

const sepetDosyasi = join(__dirname, "sepet-verisi.json");
const iletisimDosyasi = join(__dirname, "iletisim-kayitlari.jsonl");
const urunOnbellegi = new Map();
const kimlikGecerli = (id) => typeof id === "string" && /^[a-zA-Z0-9]{1,32}$/.test(id);
const fiyatGecerli = (fiyat) => Number.isFinite(fiyat) && fiyat >= 0;

function sepetiOku() {
    try {
        const urunler = JSON.parse(readFileSync(sepetDosyasi, "utf8"));
        if (!Array.isArray(urunler)) return [];
        return urunler.filter((urun) => urun && kimlikGecerli(urun.id) &&
            typeof urun.ad === "string" && fiyatGecerli(urun.fiyat) &&
            Number.isInteger(urun.adet) && urun.adet >= 1 && urun.adet <= 99);
    } catch (hata) {
        if (hata.code !== "ENOENT") console.warn("Kayıtlı sepet okunamadı:", hata.message);
        return [];
    }
}

const sepet = new Map(sepetiOku().map((urun) => [urun.id, urun]));

function sepetiKaydet(yeniSepet) {
    const gecici = sepetDosyasi + ".tmp";
    writeFileSync(gecici, JSON.stringify([...yeniSepet.values()], null, 2), "utf8");
    renameSync(gecici, sepetDosyasi);
    sepet.clear();
    for (const [id, urun] of yeniSepet) sepet.set(id, urun);
}

function hataOlustur(durum, mesaj) {
    return Object.assign(new Error(mesaj), { durum });
}

function jsonGonder(yanit, durum, veri) {
    yanit.writeHead(durum, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });
    yanit.end(JSON.stringify(veri));
}

function metotHatasi(yanit, izin) {
    yanit.setHeader("Allow", izin);
    throw hataOlustur(405, "Bu HTTP metodu desteklenmiyor.");
}

async function jsonOku(istek) {
    const parcalar = [];
    let boyut = 0;
    for await (const parca of istek) {
        boyut += parca.length;
        if (boyut > 16_384) throw hataOlustur(413, "Gönderilen veri fazla büyük.");
        parcalar.push(parca);
    }
    if (!boyut) return {};
    try {
        const veri = JSON.parse(Buffer.concat(parcalar).toString("utf8"));
        if (!veri || typeof veri !== "object" || Array.isArray(veri)) throw new Error();
        return veri;
    } catch {
        throw hataOlustur(400, "Gönderilen JSON okunamadı.");
    }
}

async function apiShOku(yol, parametreler) {
    const adres = new URL(yol, "https://api.api.sh/pcpartpicker/v1/");
    for (const [ad, deger] of Object.entries(parametreler)) {
        if (deger) adres.searchParams.set(ad, deger);
    }
    let yanit;
    try {
        yanit = await fetch(adres, {
            headers: { "x-api-key": apiAnahtari },
            signal: AbortSignal.timeout(30000)
        });
    } catch {
        throw hataOlustur(502, "Ürün servisi yanıt vermedi. Tekrar deneyin.");
    }
    if (!yanit.ok) {
        const durum = yanit.status === 404 ? 404 : 502;
        throw hataOlustur(durum, `Ürün servisi isteği tamamlayamadı (HTTP ${yanit.status}).`);
    }
    try {
        return await yanit.json();
    } catch {
        throw hataOlustur(502, "Ürün servisinden geçerli veri alınamadı.");
    }
}

function katalogKaydi(id, veri, fiyat) {
    if (kimlikGecerli(id) && typeof veri.name === "string" && fiyatGecerli(fiyat)) {
        urunOnbellegi.set(id, { id, ad: veri.name, fiyat });
    }
}

async function detayOku(id) {
    if (!kimlikGecerli(id)) throw hataOlustur(400, "Geçersiz ürün kimliği.");
    const urun = await apiShOku("product", {
        id, fields: "id,name,images,specs,prices,category_url"
    });
    if (!urun?.name) throw hataOlustur(502, "Ürün detayı eksik geldi.");
    const fiyat = urun.prices?.find((kayit) => fiyatGecerli(kayit?.total));
    katalogKaydi(id, urun, fiyat?.total);
    return urun;
}

async function katalogOku(adres) {
    const kategori = adres.searchParams.get("category") || "case";
    if (!kategoriler.includes(kategori)) throw hataOlustur(400, "Geçersiz kategori.");
    const q = (adres.searchParams.get("q") || "").trim().slice(0, 100);
    const sayfa = adres.searchParams.get("page");
    const sira = adres.searchParams.get("sort");
    const veri = await apiShOku("products", {
        category: kategori,
        q,
        page: /^\d{1,4}$/.test(sayfa || "") ? sayfa : null,
        sort: ["price", "-price"].includes(sira) ? sira : null,
        raw: "0"
    });
    if (!Array.isArray(veri.products)) throw hataOlustur(502, "Ürün listesi eksik geldi.");
    for (const urun of veri.products) {
        if (urun) katalogKaydi(urun.id, urun, urun.price);
    }
    return { products: veri.products, next_page: veri.next_page ?? null };
}

function sepetYaniti() {
    const urunler = [...sepet.values()];
    const adet = urunler.reduce((toplam, urun) => toplam + urun.adet, 0);
    const toplam = urunler.reduce((cent, urun) => cent + Math.round(urun.fiyat * 100) * urun.adet, 0) / 100;
    return { urunler, adet, toplam };
}

async function sepetIstegi(istek, yanit, adres) {
    const metot = istek.method;
    if (metot === "GET") return jsonGonder(yanit, 200, sepetYaniti());
    if (!["POST", "PATCH", "DELETE"].includes(metot)) {
        return metotHatasi(yanit, "GET, POST, PATCH, DELETE");
    }

    const veri = await jsonOku(istek);
    const id = veri.id ?? adres.searchParams.get("id");
    if (!kimlikGecerli(id)) throw hataOlustur(400, "Geçersiz ürün kimliği.");

    if (metot === "POST") {
        if (!urunOnbellegi.has(id) && !sepet.has(id)) await detayOku(id);
        const mevcut = sepet.get(id);
        const urun = urunOnbellegi.get(id) ?? mevcut;
        if (!urun) throw hataOlustur(422, "Bu ürünün fiyatı yok. Sepete eklenemedi.");
        const adet = (mevcut?.adet || 0) + 1;
        if (adet > 99) throw hataOlustur(400, "En fazla 99 adet eklenebilir.");
        const yeni = new Map(sepet);
        yeni.set(id, { ...urun, adet });
        sepetiKaydet(yeni);
        return jsonGonder(yanit, mevcut ? 200 : 201, sepetYaniti());
    }

    const mevcut = sepet.get(id);
    if (metot === "PATCH" && !mevcut) throw hataOlustur(404, "Ürün artık sepette yok.");
    const yeni = new Map(sepet);
    if (metot === "PATCH") {
        const adet = Number(veri.adet ?? adres.searchParams.get("adet"));
        if (!Number.isInteger(adet) || adet < 1 || adet > 99) {
            throw hataOlustur(400, "Adet 1 ile 99 arasında olmalı.");
        }
        yeni.set(id, { ...mevcut, adet });
    } else {
        yeni.delete(id);
    }
    sepetiKaydet(yeni);
    return jsonGonder(yanit, 200, sepetYaniti());
}

async function iletisimIstegi(istek, yanit) {
    if (istek.method !== "POST") return metotHatasi(yanit, "POST");
    const veri = await jsonOku(istek);
    const ad = typeof veri.ad === "string" ? veri.ad.trim() : "";
    const eposta = typeof veri.eposta === "string" ? veri.eposta.trim() : "";
    const mesaj = typeof veri.mesaj === "string" ? veri.mesaj.trim() : "";
    if (!ad || ad.length > 100 || eposta.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta) || !mesaj || mesaj.length > 2000) {
        throw hataOlustur(400, "Adınızı, geçerli bir e-posta adresini ve mesajınızı kontrol edin.");
    }
    appendFileSync(iletisimDosyasi, JSON.stringify({ ad, eposta, mesaj, tarih: new Date().toISOString() }) + "\n", "utf8");
    return jsonGonder(yanit, 201, { mesaj: "Mesajınız kaydedildi." });
}

const sunucu = http.createServer(async (istek, yanit) => {
    try {
        const adres = new URL(istek.url, "http://127.0.0.1:3000");

        const kaynak = istek.headers.origin;
        if (istek.method !== "GET" && istek.method !== "HEAD" &&
            kaynak && kaynak !== "http://" + istek.headers.host) {
            throw hataOlustur(403, "Bu işlem yalnızca SofisTech sayfasından yapılabilir.");
        }

        if (adres.pathname === "/api/sepet") return await sepetIstegi(istek, yanit, adres);
        if (adres.pathname === "/api/iletisim") return await iletisimIstegi(istek, yanit);

        if (adres.pathname === "/api/urunler" || adres.pathname === "/api/urun") {
            if (istek.method !== "GET") return metotHatasi(yanit, "GET");
            const veri = adres.pathname === "/api/urunler"
                ? await katalogOku(adres)
                : await detayOku(adres.searchParams.get("id"));
            return jsonGonder(yanit, 200, veri);
        }

        if (istek.method !== "GET" && istek.method !== "HEAD") return metotHatasi(yanit, "GET, HEAD");
        const yol = adres.pathname === "/" ? "/index.html" : adres.pathname;
        if (!Object.hasOwn(dosyalar, yol)) throw hataOlustur(404, "Sayfa bulunamadı.");

        let icerik;
        try {
            icerik = await readFile(join(__dirname, yol.slice(1)));
        } catch (hata) {
            if (hata.code === "ENOENT") throw hataOlustur(404, "Dosya bulunamadı.");
            throw hata;
        }
        yanit.writeHead(200, {
            "Content-Type": `${dosyalar[yol]}; charset=utf-8`,
            "Cache-Control": "no-cache",
            "X-Content-Type-Options": "nosniff"
        });
        yanit.end(istek.method === "HEAD" ? undefined : icerik);
    } catch (hata) {
        if (!hata.durum) console.error(hata);
        jsonGonder(yanit, hata.durum || 500, hata.durum ? { mesaj: hata.message } : { mesaj: "İşlem tamamlanamadı. Tekrar deneyin." });
    }
});

sunucu.listen(3000, "127.0.0.1", () => {
    console.log("SofisTech çalışıyor: http://127.0.0.1:3000");
});
