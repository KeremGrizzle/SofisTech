const urunAdi = document.getElementById("urun-adi");
const urunDetayi = document.getElementById("urun-detayi");
const id = new URLSearchParams(window.location.search).get("id");

async function detayYukle() {
    if (!id) {
        urunDetayi.textContent = "Ürün listesinden bir ürün seç.";
        return;
    }

    try {
        const yanit = await fetch(`/api/urun?id=${encodeURIComponent(id)}`);
        const urun = await yanit.json();
        if (!yanit.ok) throw new Error(urun.mesaj);

        urunAdi.textContent = urun.name;
        const resimAdresi = urun.images?.find((adres) => adres.startsWith("https://"));
        if (resimAdresi) {
            const resim = document.createElement("img");
            resim.referrerPolicy = "no-referrer";
            resim.src = resimAdresi;
                        resim.alt = urun.name;
            urunDetayi.append(resim);
        }

        const fiyat = document.createElement("p");
        const fiyatKaydi = urun.prices?.find((kayit) => kayit.total_text);
        fiyat.textContent = fiyatKaydi?.total_text || "Fiyat bilgisi yok";
        urunDetayi.append(fiyat);

        const liste = document.createElement("ul");
        liste.className = "urun-ozellikleri";
        for (const [etiket, deger] of Object.entries(urun.specs ?? {})) {
            const satir = document.createElement("li");
            satir.textContent = `${etiket}: ${deger}`;
            liste.append(satir);
        }
        urunDetayi.append(liste);
    } catch (hata) {
        urunDetayi.textContent = hata.message;
    }}
detayYukle();