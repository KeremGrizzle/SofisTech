# SofisTech

SofisTech, bilgisayar parçalarını kategorilerize etmek ve bir sistem için ürün seçmek amacıyla geliştirilen öğrenme aşamasında görev olarak aldığım bir e-ticaret projesidir. Proje şu anda geliştirme aşamasındadır.

## Projenin amacı

- Bilgisayar bileşenlerini gerçek bir API'den HTTP isteğiyle almak.
- Gelen verileri JavaScript ile işleyip ürün kartlarını sayfada oluşturmak.
- Kategori, arama, filtreleme ve sıralama işlemlerini kullanıcıya sunmak.
- Sepet akışını ve görev kapsamında istenen HTTP metotlarını uygulamak.

## Şu anki durum

HTML ve CSS ile sitenin ilk arayüz iskeleti oluşturuldu. Üst menü, parça arama alanı, sekiz ürün kategorisi, filtre alanı, ürün listesi alanı, sepet, kurumsal bölümler ve iletişim formu sayfada yer alıyor. Farklı ekran genişlikleri için ilk CSS kuralları yazıldı.

Ürünler henüz bir API'den çekilip sayfada gösterilmiyor. `app.js` dosyasında şu an yalnızca `fetch` ile yapılmış bir JSONPlaceholder denemesi bulunuyor. Kategori, arama, filtre, sıralama, sepet, kurumsal pencereler, iletişim formu ve hesap düğmelerinin JavaScript işlevleri henüz tamamlanmadı.

## Geliştirme planı

1. Mevcut HTML/CSS yerleşimini gözden geçirip kurumsal pencereleri çalıştırmak.
2. Ücretsiz bilgisayar parçası API'sini doğrulamak ve yanıt yapısını incelemek.
3. `GET` isteğiyle gelen ürünleri JavaScript kullanarak HTML içine yerleştirmek.
4. Kategori, arama, filtreleme ve sıralama işlemlerini eklemek.
5. Sepeti işlevsel hâle getirmek.
6. İletişim ve diğer veri yazma işlemleri için uygun servis üzerinde `POST`, `PATCH` ve `DELETE` akışlarını geliştirmek.
7. İşlevleri ve farklı ekran genişliklerindeki görünümü test etmek.

## Kullanılan teknolojiler

- HTML: Sayfanın yapısı
- CSS: Görünüm ve duyarlı yerleşim
- JavaScript: Kullanıcı etkileşimleri ve API istekleri
- Git ve GitHub: Geliştirme geçmişi ve sürüm takibi

## Yerelde açma

Depoyu bilgisayarınıza alın ve klasörü VS Code ile açın. `index.html` dosyasını Live Server ile çalıştırabilirsiniz. Şu aşamada ek bir paket kurulumu gerekmiyor. Ürün listesi boş görünür; gerçek API bağlantısı sonraki geliştirme adımıdır.

## Dosyalar

| Dosya | Görevi |
| --- | --- |
| `index.html` | Sayfa bölümleri ve ürünlerin ekleneceği alanlar |
| `style.css` | Sayfanın görünümü ve ekran genişliğine göre düzeni |
| `app.js` | Geliştirilecek etkileşim ve veri çekme kodu |

## Geliştirme kayıtları

Her çalışan aşama ayrı bir commit ile kaydedilecek. Commit başlığında değişikliğin kısa özeti, açıklamasında ise eklenen işlevler ve mevcut sınırlar belirtilecek. Böylece proje ilerleyişi GitHub üzerinden takip edilebilecek.
