const sepetListesi = document.getElementById("sepet-listesi");
const sepetDurumu = document.getElementById("sepet-durumu");
const sepetToplam = document.getElementById("sepet-toplam");
const para = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "USD" });
let istekSuruyor = false;

async function sepetiGuncelle(metot = "GET", veri) {
    if (istekSuruyor) return;
    istekSuruyor = true;
    sepetListesi.setAttribute("aria-busy", "true");
    const acikDugmeler = [...sepetListesi.querySelectorAll("button:not(:disabled)")];
    acikDugmeler.forEach((dugme) => { dugme.disabled = true; });

    try {
        const ayar = { method: metot };
        if (veri) {
            ayar.headers = { "Content-Type": "application/json" };
            ayar.body = JSON.stringify(veri);
        }
        const yanit = await fetch("/api/sepet", ayar);
        const sonuc = await yanit.json();
        if (!yanit.ok) throw new Error(sonuc.mesaj);
        sepetiGoster(sonuc);
    } catch (hata) {
        sepetDurumu.textContent = hata.message || "Sepet güncellenemedi.";
        acikDugmeler.forEach((dugme) => { dugme.disabled = false; });
    } finally {
        istekSuruyor = false;
        sepetListesi.removeAttribute("aria-busy");
    }
}

function sepetButonu(yazi, aciklama, eylem, devreDisi = false) {
    const buton = document.createElement("button");
    buton.type = "button";
    buton.className = "dugme dugme-ikincil";
    buton.textContent = yazi;
    buton.setAttribute("aria-label", aciklama);
    buton.disabled = devreDisi;
    buton.addEventListener("click", eylem);
    return buton;
}

function sepetiGoster(sepet) {
    sepetListesi.replaceChildren();
    for (const urun of sepet.urunler) {
        const satir = document.createElement("li");
        satir.className = "sepet-satiri";

        const bilgi = document.createElement("div");
        const ad = document.createElement("a");
        ad.href = `urun.html?id=${encodeURIComponent(urun.id)}`;
        ad.textContent = urun.ad;
        const tutar = document.createElement("p");
        tutar.textContent = `${para.format(urun.fiyat)} / adet · ${para.format(urun.fiyat * urun.adet)}`;
        bilgi.append(ad, tutar);

        const islemler = document.createElement("div");
        islemler.className = "sepet-islemleri";
        const adet = document.createElement("span");
        adet.textContent = urun.adet;
        const azalt = sepetButonu("−", `${urun.ad} adet azalt`, () => {
            sepetiGuncelle("PATCH", { id: urun.id, adet: urun.adet - 1 });
        }, urun.adet <= 1);
        const artir = sepetButonu("+", `${urun.ad} adet artır`, () => {
            sepetiGuncelle("PATCH", { id: urun.id, adet: urun.adet + 1 });
        }, urun.adet >= 99);
        const sil = sepetButonu("Sil", `${urun.ad} ürününü sepetten çıkar`, () => {
            sepetiGuncelle("DELETE", { id: urun.id });
        });
        islemler.append(azalt, adet, artir, sil);
        satir.append(bilgi, islemler);
        sepetListesi.append(satir);
    }

    sepetToplam.textContent = para.format(sepet.toplam);
    sepetDurumu.textContent = sepet.adet ? `Sepetinde ${sepet.adet} ürün var.` : "Sepetinde henüz ürün yok.";
}

window.addEventListener("pageshow", () => sepetiGuncelle());
