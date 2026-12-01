# Yargı Kalemi — Yazı Standardı

Bu kurallar sitedeki mevcut 24 yazının incelenmesiyle çıkarıldı: en çok kullanılan ve en düzgün görünen yapı (ör. *Emekli Maaşına Haciz*, *Rücû Davası*, *Yiyecek Bedeli* yazıları) standart kabul edildi.

Amaç: her yazının aynı düzende olması; gece modunda ve telefonda sorunsuz görünmesi; yazarların biçimle uğraşmadan içeriğe odaklanması.

> Admin panelinde editörün yanındaki **Standart Kontrol** kutusu bu kuralları canlı olarak denetler ve **Yazı Standardı rehberi** bağlantısı bu belgenin özetini açar. Uyarılar yayını engellemez.

---

## 1. İskelet

| Sıra | Bölüm | Editörde |
|---|---|---|
| 1 | **Giriş**: konu ve yazının cevaplayacağı soru (1–3 paragraf) | *Ara Başlık* |
| 2 | **1. 2. 3. …**: ana bölümler (en az 2) | *Ara Başlık* |
| 3 | **A. B. C. …**: gerekirse bölüm içi ayrım | *Alt Başlık* |
| 4 | **Sonuç** (veya *Sonuç ve Değerlendirme*): özet ve pratik öneri | *Ara Başlık* |

Boş bir yazıda **Şablon** butonu bu iskeleti hazır ekler.

**Neden?** Mevcut yazılarda "Giriş" ve "Sonuç" 5 farklı biçimde girilmişti (H1, H2, H3, H4, düz paragraf). 29 yerde yazı içinde H1 kullanılmıştı. Sayfa başlığı zaten H1 olduğu için bu SEO'yu da bozuyordu.

## 2. Başlık, özet, kategori, görsel

- **Başlık:** 40–120 karakter. Okuyucunun aradığı soruyu içersin (ör. *Emekli Maaşına Haciz Konulabilir mi?*).
- **Özet:** 150–300 karakter, 2–3 cümle. Ana sayfadaki kartta ve Google sonuçlarında görünür. Mevcut yazılarda 53 ile 669 karakter arasında değişiyordu; uzun özetler kartları gereksiz uzatıyor.
- **Kategori:** listeden seçilir.
- **Kapak görseli:** yatay (3:2). Yükleme sırasında otomatik olarak en fazla 1600 px'e küçültülür ve WebP'ye çevrilir.

## 3. Paragraf ve vurgu

- Paragraflar 2–5 cümle. Yayında otomatik olarak iki yana yaslanır (arşivdeki baskın düzen).
- Vurgu için yalnızca **kalın** ve *italik* kullanın.
- **Renk, yazı tipi ve punto kullanmayın.** Bunlar gece modunda okunmaz hale geliyor ve yazılar arası tutarlılığı bozuyor. Bu araçlar editörde *Gelişmiş* düğmesinin arkasında durur.
- Kanun metni veya karardan uzun alıntı için **Alıntı** butonunu kullanın.
- Okuyucuya önemli uyarı veya ipucu için **Not kutusu** (ⓘ) butonunu kullanın.
- Belgeler, adımlar gibi sayılabilir öğeler için madde veya numaralı liste kullanın.

## 4. Atıf biçimi (mevcut yazılardaki baskın kullanım)

- **Karar:** *Yargıtay 12. Hukuk Dairesinin 15.03.2012 tarihli, 2011/21445 E., 2012/8120 K. sayılı kararı*
- **Mevzuat:** ilk geçişte tam ad: *2004 sayılı İcra ve İflas Kanunu (İİK)*. Sonrasında kısaltma: *İİK'nun 89/1. maddesi*

## 5. Word / Google Docs / ChatGPT'den aktarma

Metni doğrudan editöre yapıştırın. Yapıştırma sırasında:

- yazı tipi, punto, renk, arka plan, satır aralığı ve boş paragraf artıkları temizlenir,
- kalın, italik, link, liste, tablo ve başlık yapısı korunur,
- "Giriş", "1. …", "A. …" ve "Sonuç" satırları doğru başlık seviyesine çevrilir.

Word'deki görünümü olduğu gibi korumak istisnai olarak gerekirse, araç çubuğundaki **"Yapıştırırken Word biçimini koru"** kutusunu işaretleyin.

Eski bir yazıyı düzenlerken **Standarda Uygula** aynı temizliği bütün yazıya uygular. Metnin kendisine dokunmaz ve **Geri Al** (Ctrl+Z) ile geri alınabilir. Mevcut 24 yazının hepsinde metin kaybı olmadığı test edildi.

---

## Teknik not (geliştiriciler için)

- Standart içerik satır içi `font-size`, `font-family` veya `<font>` taşımaz. Bu tür içerik yayın sayfasında `post-body yk-std` sınıfını alır ve iki yana yaslanır (`isStdContent()`, `admin.html`).
- Standart bileşenler `assets/post.css` içindedir: `h2`, `h3`, `h4`, `blockquote`, `.yk-not`, `.yk-not.uyari`, `table`.
- Dönüştürücü: `sanitizeToStandard()` (`admin.html`). Hem yapıştırmada hem *Standarda Uygula* butonunda çalışır.
