const urunAdi = document.getElementById("urun-adi");
const urunDetayi = document.getElementById("urun-detayi");
const onerilenUrunler = document.getElementById("onerilen-urunler");
const oneriDurumu = document.getElementById("oneri-durumu");
const parametreler = new URLSearchParams(window.location.search);
const id = parametreler.get("id");
const para = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "USD" });

function gorselEkle(alan, adresler, ad) {
    const gecerli = [...new Set(adresler.filter((adres) => typeof adres === "string" && adres.startsWith("https://")))];
    const resim = new Image();
    resim.alt = ad;
    resim.referrerPolicy = "no-referrer";
    let siradaki = 0;
    function dene() {
        if (siradaki < gecerli.length) {
            resim.src = gecerli[siradaki++];
        } else {
            alan.textContent = "Ürün görseli bulunamadı.";
        }
    }
    resim.addEventListener("load", () => alan.replaceChildren(resim));
    resim.addEventListener("error", dene);
    dene();
}

function oneriKartiOlustur(urun, kategori) {
    const kart = document.createElement("article");
    kart.className = "urun-karti oneri-karti";
    const gorsel = document.createElement("div");
    gorsel.className = "urun-gorsel-alani";
    gorselEkle(gorsel, [urun.image], "");
    const ad = document.createElement("a");
    ad.href = `urun.html?${new URLSearchParams({ id: urun.id, category: kategori })}`;
    ad.textContent = urun.name;
    kart.append(gorsel, ad);
    return kart;
}

async function onerileriYukle(urun, kategori) {
    if (!kategori) {
        oneriDurumu.textContent = "Bu ürün için kategori bulunamadı.";
        return;
    }
    oneriDurumu.textContent = "Benzer ürünler yükleniyor…";
    try {
        const yanit = await fetch(`/api/urunler?${new URLSearchParams({ category: kategori })}`);
        const veri = await yanit.json();
        if (!yanit.ok) throw new Error(veri.mesaj);
        const oneriler = veri.products.filter((aday) => aday.id && aday.id !== urun.id).slice(0, 4);
        for (const oneri of oneriler) onerilenUrunler.append(oneriKartiOlustur(oneri, kategori));
        oneriDurumu.textContent = oneriler.length ? "" : "Bu kategoride benzer ürün bulunamadı.";
    } catch {
        oneriDurumu.textContent = "Benzer ürünler şu anda alınamadı.";
    }
}

function eylemleriEkle(alan, urun, kategori, fiyat) {
    const islemler = document.createElement("div");
    islemler.className = "urun-eylemleri";

    const sepeteEkle = document.createElement("button");
    sepeteEkle.type = "button";
    sepeteEkle.className = "dugme";
    sepeteEkle.textContent = "Sepete ekle";
    sepeteEkle.disabled = !fiyat;

    const sistemeEkle = document.createElement("button");
    sistemeEkle.type = "button";
    sistemeEkle.className = "dugme dugme-ikincil";
    sistemeEkle.textContent = "Sistemime ekle";
    sistemeEkle.disabled = !kategori;

    const durum = document.createElement("p");
    durum.className = "urun-eylem-durumu";
    durum.setAttribute("role", "status");
    if (!fiyat) durum.textContent = "Fiyatı olmayan ürünler sepete eklenemez.";

    sepeteEkle.addEventListener("click", async () => {
        sepeteEkle.disabled = true;
        durum.textContent = "Ürün ekleniyor…";
        try {
            const yanit = await fetch("/api/sepet", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id })
            });
            const sonuc = await yanit.json();
            if (!yanit.ok) throw new Error(sonuc.mesaj);
            const link = document.createElement("a");
            link.href = "sepet.html";
            link.textContent = "Sepeti aç";
            durum.replaceChildren(`Sepete eklendi. Sepette ${sonuc.adet} ürün var. `, link);
        } catch (hata) {
            durum.textContent = hata.message || "Ürün sepete eklenemedi.";
        } finally {
            sepeteEkle.disabled = false;
        }
    });

    sistemeEkle.addEventListener("click", () => {
        try {
            const degisti = window.sofisSistem.ekle(kategori, { ...urun, id });
            const link = document.createElement("a");
            link.href = "bilgisayar-topla.html";
            link.textContent = "Sistemimi aç";
            durum.replaceChildren(degisti ? "Bu kategorideki parça değiştirildi. " : "Parça sistemine eklendi. ", link);
        } catch {
            durum.textContent = "Parça kaydedilemedi. Tarayıcı depolamasını kontrol edin.";
        }
    });

    islemler.append(sepeteEkle, sistemeEkle);
    alan.append(islemler, durum);
}

async function detayYukle() {
    if (!id) {
        urunDetayi.textContent = "Ürün listesinden bir ürün seç.";
        return;
    }

    urunDetayi.textContent = "Ürün yükleniyor…";
    try {
        const yanit = await fetch(`/api/urun?${new URLSearchParams({ id })}`);
        const urun = await yanit.json();
        if (!yanit.ok) throw new Error(urun.mesaj);

        urunAdi.textContent = urun.name;
        document.title = `${urun.name} | SofisTech`;
        const kategori = window.sofisSistem.kategoriBul(urun, parametreler.get("category"));
        if (kategori) {
            document.getElementById("listeye-don").href = `urunler.html?${new URLSearchParams({ category: kategori })}`;
        }
        const gorsel = document.createElement("div");
        gorsel.className = "urun-gorsel-alani detay-gorseli";
        gorselEkle(gorsel, Array.isArray(urun.images) ? urun.images : [], urun.name);

        const bilgi = document.createElement("div");
        bilgi.className = "detay-bilgileri";
        const fiyatKaydi = urun.prices?.find((kayit) => Number.isFinite(kayit?.total) && kayit.total >= 0);
        const fiyat = document.createElement("p");
        fiyat.className = "detay-fiyati";
        fiyat.textContent = fiyatKaydi ? para.format(fiyatKaydi.total) : "Fiyat bilgisi yok";
        bilgi.append(fiyat);

        eylemleriEkle(bilgi, urun, kategori, fiyatKaydi);

        const baslik = document.createElement("h3");
        baslik.textContent = "Teknik özellikler";
        const liste = document.createElement("dl");
        liste.className = "detay-ozellikleri";
        for (const [etiket, deger] of Object.entries(urun.specs ?? {})) {
            if (deger == null || deger === "") continue;
            const satir = document.createElement("div");
            const ad = document.createElement("dt");
            ad.textContent = etiket;
            const metin = document.createElement("dd");
            metin.textContent = Array.isArray(deger) ? deger.join(", ") : deger;
            satir.append(ad, metin);
            liste.append(satir);
        }
        if (!liste.children.length) {
            const bos = document.createElement("dd");
            bos.textContent = "Bu ürün için teknik özellik bulunamadı.";
            const baslik = document.createElement("dt");
            baslik.textContent = "Özellikler";
            liste.append(baslik, bos);
        }
        bilgi.append(baslik, liste);
        urunDetayi.replaceChildren(gorsel, bilgi);
        await onerileriYukle(urun, kategori);
    } catch (hata) {
        urunDetayi.textContent = hata.message || "Ürün detayı açılamadı.";
    }
}

detayYukle();
