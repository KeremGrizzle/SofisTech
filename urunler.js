const urunListesi = document.getElementById("urun-listesi");
const durumMesaji = document.getElementById("durum-mesaji");
const form = document.getElementById("katalog-formu");
const sayfalama = document.getElementById("sayfalama");
const parametreler = new URLSearchParams(window.location.search);
const kategoriAlani = document.getElementById("kategori");
const kategoriSecenekleri = Array.from(kategoriAlani.options, (secenek) => secenek.value);
const kategori = kategoriSecenekleri.includes(parametreler.get("category")) ? parametreler.get("category") : "case";
const sayfa = Math.max(1, Number(parametreler.get("page")) || 1);

kategoriAlani.value = kategori;
for (const ad of ["q", "marka", "min", "max", "sort"]) {
    form.elements[ad].value = parametreler.get(ad) || "";
}

function gorseliDene(adres, urunAdi) {
    return new Promise((bitir) => {
        if (typeof adres !== "string" || !adres.startsWith("https://")) return bitir(null);
        const resim = new Image();
        resim.alt = urunAdi;
        resim.referrerPolicy = "no-referrer";
        resim.onload = () => bitir(resim);
        resim.onerror = () => bitir(null);
        resim.src = adres;
    });
}

async function kartGorseliniYukle(alan, urun) {
    try {
        let resim = await gorseliDene(urun.image, urun.name);
        if (!resim && urun.id) {
            const yanit = await fetch(`/api/urun?${new URLSearchParams({ id: urun.id })}`);
            if (yanit.ok) {
                const detay = await yanit.json();
                const alternatifler = Array.isArray(detay.images) ? [...new Set(detay.images)] : [];
                for (const adres of alternatifler) {
                    if (adres === urun.image) continue;
                    resim = await gorseliDene(adres, urun.name);
                    if (resim) break;
                }
            }
        }
        if (resim) alan.replaceChildren(resim);
        else alan.textContent = "Ürün görseli bulunamadı.";
    } catch {
        alan.textContent = "Ürün görseli yüklenemedi.";
    }
}

const gorselBekleyenler = new Map();
const gorselGozlemcisi = new IntersectionObserver((kayitlar, gozlemci) => {
    for (const kayit of kayitlar) {
        if (!kayit.isIntersecting) continue;
        const alan = kayit.target;
        const urun = gorselBekleyenler.get(alan);
        if (!urun) continue;
        gozlemci.unobserve(alan);
        gorselBekleyenler.delete(alan);
        kartGorseliniYukle(alan, urun);
    }
}, { rootMargin: "120px" });

function urunKartiOlustur(urun) {
    const kart = document.createElement("article");
    kart.className = "urun-karti katalog-karti";

    const gorselAlani = document.createElement("div");
    gorselAlani.className = "urun-gorsel-alani";
    gorselAlani.textContent = "Görsel yükleniyor…";
    kart.append(gorselAlani);
    gorselBekleyenler.set(gorselAlani, urun);
    gorselGozlemcisi.observe(gorselAlani);

    const ad = document.createElement("h3");
    const detayLinki = document.createElement("a");
    detayLinki.href = `urun.html?${new URLSearchParams({ id: urun.id, category: kategori })}`;
    detayLinki.textContent = urun.name;
    ad.append(detayLinki);

    const fiyat = document.createElement("p");
    fiyat.className = "kart-fiyati";
    fiyat.textContent = urun.price_text || "Fiyat bilgisi yok";
    kart.append(ad, fiyat);

    const ozellikler = Object.entries(urun.specs ?? {})
        .filter(([, deger]) => deger != null && deger !== "").slice(0, 3);
    if (ozellikler.length) {
        const liste = document.createElement("ul");
        liste.className = "urun-ozellikleri";
        for (const [etiket, deger] of ozellikler) {
            const satir = document.createElement("li");
            satir.textContent = `${etiket}: ${deger}`;
            liste.append(satir);
        }
        kart.append(liste);
    }
    return kart;
}

function sayfaLinki(yazi, sayfaNo) {
    const filtreler = new URLSearchParams(parametreler);
    filtreler.set("category", kategori);
    filtreler.set("page", sayfaNo);
    const link = document.createElement("a");
    link.className = "dugme dugme-ikincil";
    link.href = `urunler.html?${filtreler}`;
    link.textContent = yazi;
    return link;
}

async function urunleriYukle() {
    durumMesaji.textContent = "Ürünler yükleniyor…";
    const min = form.elements.min.value ? Number(form.elements.min.value) : null;
    const max = form.elements.max.value ? Number(form.elements.max.value) : null;
    const marka = form.elements.marka.value.trim().toLocaleLowerCase("tr-TR");

    if (min !== null && max !== null && min > max) {
        durumMesaji.textContent = "En düşük fiyat, en yüksek fiyattan büyük olamaz.";
        return;
    }

    try {
        const sorgu = new URLSearchParams({ category: kategori, page: sayfa });
        for (const ad of ["q", "sort"]) {
            if (form.elements[ad].value) sorgu.set(ad, form.elements[ad].value);
        }
        const yanit = await fetch(`/api/urunler?${sorgu}`);
        const veri = await yanit.json();
        if (!yanit.ok) throw new Error(veri.mesaj);

        const sonuclar = veri.products.filter((urun) => {
            if (!urun?.id || !urun.name) return false;
            const urunMarkasi = String(urun.specs?.Manufacturer || urun.name).toLocaleLowerCase("tr-TR");
            if (marka && !urunMarkasi.includes(marka)) return false;
            if (min === null && max === null) return true;
            return Number.isFinite(urun.price) &&
                (min === null || urun.price >= min) && (max === null || urun.price <= max);
        });

        for (const urun of sonuclar) urunListesi.append(urunKartiOlustur(urun));
        durumMesaji.textContent = sonuclar.length
            ? `Sayfa ${sayfa} · ${sonuclar.length} ürün`
            : "Bu sayfada filtrelere uyan ürün bulunamadı.";

        if (sayfa > 1) sayfalama.append(sayfaLinki("← Önceki sayfa", sayfa - 1));
        if (veri.next_page) sayfalama.append(sayfaLinki("Sonraki sayfa →", veri.next_page));
    } catch (hata) {
        durumMesaji.textContent = hata.message || "Ürünler yüklenemedi.";
    }
}

urunleriYukle();
