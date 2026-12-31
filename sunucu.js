const http = require("node:http");
const { readFile} = require("node:fs/promises");
const{ join } = require("node:path");

const apiAnahtari = process.env.SOFISTECH_API_KEY;
if(!apiAnahtari) {
    console.error("SOFISTECH_API_KEY tanımlı değil");
    process.exit(1);
}

const dosyalar = {
    "/index.html": "text/html",
    "/urunler.html": "text/html",
    "/urun.html": "text/html",
    "/sepet.html": "text/html",
    "/bilgisayar-topla.html": "text/html",
    "/style.css": "text/css",
    "/app.js": "text/javascript",
    "/urunler.js": "text/javascript",
    "/urun.js": "text/javascript"
};

const kategoriler = [
    "case", "cpu", "video-card", "motherboard", "memory",
    "internal-hard-drive", "power-supply", "cpu-cooler"
];

function jsonGonder(yanit, durum, veri) {
    yanit.writeHead(durum, { "Content-Type": "application/json; charset=utf-8" });
    yanit.end(JSON.stringify(veri));
}

const sunucu = http.createServer(async (istek, yanit) => {
    const adres = new URL(istek.url, "http://127.0.0.1:3000");

    if (adres.pathname === "/api/urunler") {
        const kategori = adres.searchParams.get("category") || "case";

        if (!kategoriler.includes(kategori)) {
            return jsonGonder(yanit, 400, { mesaj: "Geçersiz kategori." });
        }

        const apiAdresi = new URL("https://api.api.sh/pcpartpicker/v1/products");
        apiAdresi.searchParams.set("category", kategori);

        try {
            const apiYaniti = await fetch(apiAdresi, {
                method: "GET",
                headers: { "x-api-key": apiAnahtari },
                signal: AbortSignal.timeout(30000)
            });

                        if (!apiYaniti.ok) {
                return jsonGonder(yanit, 502, {
                    mesaj: `API.SH isteği başarısız (${apiYaniti.status}).`
                });
            }

            const veri = await apiYaniti.json();
            return jsonGonder(yanit, 200, { products: veri.products });
              } catch {
            return jsonGonder(yanit, 502, { mesaj: "API.SH yanıtı alınamadı." });
        }
            }
    if (adres.pathname === "/api/urun") {
        const id = adres.searchParams.get("id");
        if (!id || !/^[a-zA-Z0-9]{1,32}$/.test(id)) {
            return jsonGonder(yanit, 400, { mesaj: "Geçersiz ürün kimliği." });
        }

        const apiAdresi = new URL("https://api.api.sh/pcpartpicker/v1/product");
        apiAdresi.searchParams.set("id", id);
        apiAdresi.searchParams.set("fields", "id,name,images,specs,prices");
        try {
            const apiYaniti = await fetch(apiAdresi, {
                headers: { "x-api-key": apiAnahtari },
                signal: AbortSignal.timeout(30000)
            });
            if (!apiYaniti.ok) return jsonGonder(yanit, 502, { mesaj: `Ürün alınamadı (${apiYaniti.status}).` });
            return jsonGonder(yanit, 200, await apiYaniti.json());
        } catch {
            return jsonGonder(yanit, 502, { mesaj: "Ürün detayına ulaşılamadı." });
        }
    }
    const yol = adres.pathname === "/" ? "/index.html" : adres.pathname;
    if (!Object.hasOwn(dosyalar, yol)) {
        return jsonGonder(yanit, 404, { mesaj: "Sayfa bulunamadı." });
    }

    try {
        const icerik = await readFile(join(__dirname, yol.slice(1)));
        yanit.writeHead(200, { "Content-Type": `${dosyalar[yol]}; charset=utf-8` });
        yanit.end(icerik);
    } catch {
        jsonGonder(yanit, 404, { mesaj: "Dosya bulunamadı." });
    }
});

sunucu.listen(3000, "127.0.0.1", () => {
    console.log("SofisTech çalışıyor: http://127.0.0.1:3000");
});