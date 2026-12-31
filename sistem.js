(() => {
    const anahtar = "sofistech-sistem";
    const kategoriler = Object.freeze({
        cpu: "İşlemci", motherboard: "Anakart", "video-card": "Ekran Kartı",
        memory: "RAM", "internal-hard-drive": "Depolama",
        "power-supply": "Güç Kaynağı", "cpu-cooler": "İşlemci Soğutucu", case: "Kasa"
    });
    const para = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "USD" });

    function oku() {
        try {
            const veri = JSON.parse(localStorage.getItem(anahtar) || "{}");
            return Object.fromEntries(Object.keys(kategoriler)
                .filter((kategori) => veri?.[kategori]?.id && typeof veri[kategori].ad === "string")
                .map((kategori) => [kategori, veri[kategori]]));
        } catch {
            return {};
        }
    }

    function yaz(sistem) {
        localStorage.setItem(anahtar, JSON.stringify(sistem));
    }

    function kategoriBul(urun, varsayilan) {
        try {
            const kategori = new URL(urun.category_url, "https://pcpartpicker.com").pathname
                .split("/").filter(Boolean).at(-1);
            if (Object.hasOwn(kategoriler, kategori)) return kategori;
        } catch {
            // Liste sayfasından gelen kategori, detay yanıtında adres yoksa kullanılabilir.
        }
        return Object.hasOwn(kategoriler, varsayilan) ? varsayilan : null;
    }

    function ekle(kategori, urun) {
        if (!Object.hasOwn(kategoriler, kategori) || !urun.id || !urun.name) {
            throw new Error("Bu ürünün sistem kategorisi belirlenemedi.");
        }
        const sistem = oku();
        const degisti = Boolean(sistem[kategori]);
        const fiyat = urun.prices?.find((kayit) => Number.isFinite(kayit?.total) && kayit.total >= 0);
        sistem[kategori] = { id: urun.id, ad: urun.name, fiyat: fiyat?.total ?? null };
        yaz(sistem);
        return degisti;
    }

    window.sofisSistem = { kategoriBul, ekle };

    const liste = document.getElementById("sistem-parcalari");
    if (!liste) return;
    const durum = document.getElementById("sistem-durumu");
    const toplam = document.getElementById("sistem-toplami");

    function goster() {
        const sistem = oku();
        const secimler = Object.entries(sistem);
        liste.replaceChildren();
        let cent = 0;
        let fiyatli = 0;

        for (const link of document.querySelectorAll(".parca-yuvalari a")) {
            const kategori = new URL(link.href).searchParams.get("category");
            const durumEtiketi = link.querySelector("span");
            if (!durumEtiketi) continue;
            durumEtiketi.textContent = sistem[kategori] ? "Değiştir →" : "Parça seç →";
            link.classList.toggle("parca-secili", Boolean(sistem[kategori]));
        }

        for (const [kategori, urun] of secimler) {
            const satir = document.createElement("li");
            const ad = document.createElement("a");
            ad.href = `urun.html?id=${encodeURIComponent(urun.id)}&category=${encodeURIComponent(kategori)}`;
            ad.textContent = `${kategoriler[kategori]} · ${urun.ad}`;
            const fiyat = document.createElement("span");
            const fiyatVar = Number.isFinite(urun.fiyat) && urun.fiyat >= 0;
            fiyat.textContent = fiyatVar ? para.format(urun.fiyat) : "Fiyat yok";
            if (fiyatVar) {
                cent += Math.round(urun.fiyat * 100);
                fiyatli++;
            }

            const sil = document.createElement("button");
            sil.type = "button";
            sil.className = "dugme dugme-ikincil";
            sil.textContent = "Kaldır";
            sil.setAttribute("aria-label", `${kategoriler[kategori]} parçasını kaldır`);
            sil.addEventListener("click", () => {
                try {
                    const guncel = oku();
                    delete guncel[kategori];
                    yaz(guncel);
                    goster();
                } catch {
                    durum.textContent = "Seçim kaydedilemedi. Tarayıcı depolamasını kontrol edin.";
                }
            });
            satir.append(ad, fiyat, sil);
            liste.append(satir);
        }

        toplam.textContent = fiyatli ? para.format(cent / 100) : "—";
        durum.textContent = secimler.length
            ? `${secimler.length} parça seçildi.${fiyatli < secimler.length ? " Toplam, yalnızca fiyatı bilinen parçaları içerir." : ""}`
            : "Henüz parça eklenmedi.";
    }

    window.addEventListener("storage", (olay) => {
        if (olay.key === anahtar) goster();
    });
    window.addEventListener("pageshow", goster);
    goster();
})();
