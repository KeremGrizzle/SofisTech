const urunListesi = document.getElementById("urun-listesi");
const durumMesaji = document.getElementById("durum-mesaji");
const kategoriAlani = document.getElementById("kategori");

const parametreler = new URLSearchParams(window.location.search);
const kategori = parametreler.get("category") || "case";
kategoriAlani.value = kategori;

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
            const ad = document.createElement("h3");
            ad.textContent = urun.name;
            const fiyat = document.createElement("p");
            fiyat.textContent = urun.price_text || "Fiyat bilgisi yok";
            kart.append(ad, fiyat);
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