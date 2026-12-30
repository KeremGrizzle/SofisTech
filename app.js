/* Açılır Pemcereler*/
const bilgiButonlari = document.querySelectorAll("[data-pencere]");

bilgiButonlari.forEach((buton) => {
    const alan = buton.closest(".ust-alan, .kurumsal");
    const panel = document.getElementById(buton.dataset.pencere);

    function paneliAc() {
        const acikPanel = document.querySelector("dialog[open]");

        if (acikPanel === panel && panel.parentElement === alan) return;
        if (acikPanel) acikPanel.close();

        // Metni, üzerine geldiğimiz düğmenin bulunduğu bölümün sonuna taşı.
        alan.append(panel);
        panel.open = true;
    }

    buton.addEventListener("mouseenter", paneliAc);
    buton.addEventListener("click", paneliAc);
});

document.querySelectorAll(".ust-alan, .kurumsal").forEach((alan) => {
    alan.addEventListener("mouseleave", () => {
        const acikPanel = alan.querySelector("dialog[open]");
        if (acikPanel) acikPanel.close();
    });
});

const kategoriButonlari = document.querySelectorAll("[data-kategori]");
const kategoriBaslik = document.getElementById("kategori-baslik");

function kategoriSec(secilenButon){
    kategoriBaslik.textContent = secilenButon.textContent.trim();

    kategoriButonlari.forEach((buton)=>{
        const seciliMi = buton ===  secilenButon;
        buton.setAttribute("aria-pressed", String(seciliMi));

    });

}

kategoriButonlari.forEach((buton) =>{
    buton.addEventListener("click", () =>{
        kategoriSec(buton);

    });
});

kategoriSec(kategoriButonlari[0]);