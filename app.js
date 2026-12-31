function panelAc(buton) {
    const alan = buton.closest(".ust-alan, .kurumsal");
    const panel = document.getElementById(buton.dataset.pencere);
    if (!alan || !panel) return;

    const acikPanel = document.querySelector("dialog[open]");
    if (acikPanel === panel && panel.parentElement === alan) return;
    if (acikPanel) acikPanel.close();
    alan.append(panel);
    panel.open = true;
}

for (const buton of document.querySelectorAll("[data-pencere]")) {
    buton.addEventListener("mouseenter", () => panelAc(buton));
    buton.addEventListener("click", () => panelAc(buton));
}
for (const alan of document.querySelectorAll(".ust-alan, .kurumsal")) {
    alan.addEventListener("mouseleave", () => alan.querySelector("dialog[open]")?.close());
}
document.addEventListener("keydown", (olay) => {
    if (olay.key === "Escape") document.querySelector("dialog[open]")?.close();
});

async function sepetOzetiniYukle() {
    const sayi = document.getElementById("sepet-sayisi");
    try {
        const yanit = await fetch("/api/sepet");
        if (yanit.ok) sayi.textContent = (await yanit.json()).adet;
    } catch {
        sayi.textContent = "—";
    }
}
window.addEventListener("pageshow", sepetOzetiniYukle);

const iletisim = document.getElementById("iletisim-formu");
iletisim.addEventListener("submit", async (olay) => {
    olay.preventDefault();
    const durum = document.getElementById("iletisim-durum");
    const dugme = iletisim.querySelector("button[type=submit]");
    dugme.disabled = true;
    durum.textContent = "Mesaj kaydediliyor…";
    try {
        const veri = Object.fromEntries(new FormData(iletisim));
        const yanit = await fetch("/api/iletisim", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(veri)
        });
        const sonuc = await yanit.json();
        if (!yanit.ok) throw new Error(sonuc.mesaj);
        durum.textContent = sonuc.mesaj;
        iletisim.reset();
    } catch (hata) {
        durum.textContent = hata.message || "Mesaj kaydedilemedi.";
    } finally {
        dugme.disabled = false;
    }
});
