# SofisTech

SofisTech, bilgisayar parçalarını API.SH üzerinden PCPartPicker verisiyle
listeleyen bir e-ticaret eğitim projesidir.

## Çalışan akışlar

- Kategori, ürün adı ve fiyat sırasına göre katalog. Marka ve fiyat
  aralığı filtreleri açık olan sonuç sayfasına uygulanır.
- Ürün detayı, teknik özellikler ve aynı kategoriden benzer ürünler.
- Gerçek ürün fiyatıyla sepete ekleme, adet değiştirme ve silme.
- Bilgisayar Topla sayfasında kategori başına bir parça seçme, değiştirme
  ve kaldırma. Parçalar aynı tarayıcıda saklanır.
- İletişim formu, mesajı bu yerel uygulamanın kayıt dosyasına yazar.

## Çalıştırma

Node.js ve API.SH anahtarı gerekir. Proje klasöründe bir PowerShell terminali aç.
İlk komut sorunca API anahtarını terminale gir.

```powershell
$anahtar = Read-Host "API anahtarını gir" -AsSecureString
$env:SOFISTECH_API_KEY = ([pscredential]::new("SofisTech", $anahtar)).GetNetworkCredential().Password
node --watch sunucu.js
```

[Ana sayfayı](http://127.0.0.1:3000/) aç. Terminal açık kaldığı sürece
Node, sunucu kodu değiştiğinde kendini yeniden başlatır.

## HTTP akışı

| Metot ve adres | İşlev |
| --- | --- |
| `GET /api/urunler?category=case` | Dış API'den kategorideki parçaları listeler |
| `GET /api/urun?id=...` | Tek ürünün detayını alır |
| `GET /api/sepet` | Sepeti ve toplamı okur |
| `POST /api/sepet` | Ürünü ekler |
| `PATCH /api/sepet` | Ürün adetini değiştirir |
| `DELETE /api/sepet` | Ürünü çıkarır |
| `POST /api/iletisim` | Mesajı yerelde kaydeder |

API anahtarı sunucunun ortam değişkeninde tutulur. Yerel sepet ve iletişim
kayıtları Git'e dahil edilmez. Sepet tek bir yerel demo sepetidir. Hesap,
ödeme, e-posta gönderimi ve otomatik parça uyumluluğu kontrolü bu sürümün
kapsamı dışındadır. API fiyatları ABD dolarıdır.
