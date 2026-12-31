const urunListesi = document.getElementById("urun-listesi");
const durumMesaji = document.getElementById("durum-mesaji");
const kategoriAlani = document.getElementById("kategori");

const parametreler = new URLSearchParams(window.location.search);
const kategori = parametreler.get("category") || "case";
kategoriAlani.value = kategori;
function gorseliDene(adres, urunAdi) {
    return new Promise((bitir) => {
        if (typeof adres !== "string" || !adres.startsWith("https://")) {
            bitir(null);
            return;
        }

        const resim = new Image();
        resim.alt = urunAdi;
        resim.onload = () => bitir(resim);
        resim.onerror = () => bitir(null);
        resim.referrerPolicy = "no-referrer";
        resim.src = adres;
    });
}async function detayGorseliBul(urun) {
    const yanit = await fetch(`/api/urun?id=${encodeURIComponent(urun.id)}`);
    if (!yanit.ok) throw new Error("Ürün detayı alınamadı.");

    const detay = await yanit.json();
    const adresler = Array.isArray(detay.images) ? detay.images : [];

    for (const adres of adresler) {
        if (adres === urun.image) continue;
        const resim = await gorseliDene(adres, urun.name);
        if (resim) return resim;
    }

    return null;
}async function kartGorseliniYukle(alan, urun) {
    try {
        let resim = await gorseliDene(urun.image, urun.name);
        if (!resim && urun.id) resim = await detayGorseliBul(urun);

        if (resim) {
            alan.replaceChildren(resim);
        } else {
            alan.textContent = "Ürün görseli bulunamadı.";
        }
    } catch {
        alan.textContent = "Ürün görseli yüklenemedi.";
    }
}const gorselBekleyenler = new Map();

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
}, { rootMargin: "150px" });
async function urunleriYukle() {
    durumMesaji.textContent = "Ürünler yükleniyor…";

    try {
        const yanit = await fetch(`/api/urunler?category=${encodeURIComponent(kategori)}`);
        const veri = await yanit.json();

        if (!yanit.ok) {
            throw new Error(veri.mesaj);
        }
                  for (const urun of veri.products) {
            const kart = document.createElement("article");
            kart.className = "urun-karti";

            const gorselAlani = document.createElement("div");
            gorselAlani.className = "urun-gorsel-alani";
            gorselAlani.textContent = "Görsel yükleniyor…";
            kart.append(gorselAlani);

            gorselBekleyenler.set(gorselAlani, urun);
            gorselGozlemcisi.observe(gorselAlani);

              const ad = document.createElement("h3");
            const detayLinki = document.createElement("a");
            detayLinki.href = `urun.html?id=${encodeURIComponent(urun.id)}`;
            detayLinki.textContent = urun.name;
            ad.append(detayLinki);

            const fiyat = document.createElement("p");
            fiyat.textContent = urun.price_text || "Fiyat bilgisi yok";
            kart.append(ad, fiyat);

                        const ozellikler = Object.entries(urun.specs ?? {})
                .filter((ozellik) => ozellik[1] !== null && ozellik[1] !== "")
                .slice(0, 3);

            if (ozellikler.length > 0) {
                const liste = document.createElement("ul");
                liste.className = "urun-ozellikleri";

                for (const [etiket, deger] of ozellikler) {
                    const satir = document.createElement("li");
                    satir.textContent = `${etiket}: ${deger}`;
                    liste.append(satir);
                }

                kart.append(liste);
            }

            urunListesi.append(kart);
        }

          
        durumMesaji.textContent = veri.products.length
            ? `${veri.products.length} ürün gösteriliyor.`
            : "Bu kategoride ürün bulunamadı.";
    } catch (hata) {
        durumMesaji.textContent = hata.message;
    }
}

urunleriYukle();