# PROJECT CONTEXT
Type: LEGAL_BLOG — yargikalemi.com
Stack: Vanilla HTML/CSS/JS, GitHub Pages (build adımı yok) + Cloudflare Worker (yorum/soru gelen kutusu)
Repo: yargikalemi/yargikalemi.github.io (branch: main)
Yazı yönetimi: yalnızca admin paneli (`admin.html`). Telegram botu 2026-12'de kaldırıldı.
Kullanım: site ve admin paneli telefondan da yoğun kullanılıyor → her değişiklik mobilde de test edilmeli.

# ARCHITECTURE
- `index.html`       → ana sayfa; posts.json / categories.json / faq.json / comments.json'ı tarayıcıda çeker
- `posts/*.html`     → her yazının statik sayfası (SEO). admin.html'deki `buildPostHtml()` üretir
- `assets/post.css`  → TÜM yazı sayfalarının ortak stili (gece modu düzeltmeleri, standart bileşenler)
- `assets/post.js`   → TÜM yazı sayfalarının ortak betiği (paylaş, yorum/soru formu, renk koruma)
- `assets/theme.js`  → ortak tema yönetimi; her sayfada <head> içinde, CSS'ten önce yüklenir
- `admin.html`       → yönetim paneli (GitHub token ile doğrudan GitHub API'ye yazar)
- `worker.js`        → Cloudflare Worker: ziyaretçi yorum/sorularını comments.json'a "pending" ekler (WORKER_KURULUM.md)
- `yasal.html`, `404.html`, `sitemap.xml`, `robots.txt`, `CNAME`
- Veri: `posts.json`, `categories.json`, `faq.json`, `faq-categories.json`, `comments.json`, `trash.json`
- `posts-index.json` → ana sayfanın yüklediği hafif liste (content yok). posts.json ile AYNI commit'te yazılır
  (`publishPosts` / `savePosts`); yoksa index.html posts.json'a düşer
- GİZLİ depo `yargikalemi/yargikalemi-gizli`: drafts.json (taslaklar; cihazda da localStorage `yk_drafts`) ve
  iletisim.json (okuyucu e-postaları: { "<yorum id>": "eposta" }). Site dosyaları herkese açık yayınlandığı için
  taslaklar ve e-postalar ASLA site deposuna yazılmaz. comments.json'da authorEmail BULUNMAZ (KVKK);
  admin `writeComments()` e-postayı ayırır, `readComments()` geri ekler; Worker `saveContact()` ile yazar
- İkonlar: favicon.ico (16/32/48), favicon-96.png, apple-touch-icon.png, icon-192/512.png, site.webmanifest (kök dizin)
- Adresler uzantısız yayınlanır (canonical, sitemap, paylaşım: /posts/<slug>). Dosyalar yine posts/<slug>.html.
  GoatCounter'a yol HER ZAMAN .html'li gider (theme.js `goatcounter.path`) → okunma sayıları bölünmez
- posts.json'daki `updated` (YYYY-AA-GG) alanı: sitemap lastmod ve JSON-LD dateModified için
- Görseller: `images/`. Eski PNG/JPG'lerin yanında `x.png.webp` kopyası var; site önce WebP'yi dener,
  yüklenemezse orijinale düşer. Yeni yüklemeler admin'de otomatik WebP'ye çevrilir.

# KURALLAR
- MEVCUT YAZILARIN İÇERİĞİNE (posts.json content / posts/*.html gövdesi) DOKUNMA. Görünüm düzeltmeleri
  yalnızca assets/post.css / post.js üzerinden yapılır.
- Yazı sayfası şablonunu değiştirirken: stil/betik değişikliği → assets/ dosyalarına; şablon HTML'i → buildPostHtml().
  Mevcut sayfaları yeniden üretmek gerekirse GÖVDEYİ KORUYARAK üret (posts.json içeriğiyle DEĞİL — bkz. NOTLAR).
- Tema anahtarı: localStorage `yk_theme` ('light' | 'dark'; yoksa sistem teması).
- Gece modu: içerikteki satır içi koyu renkler post.css'te nötrlenir; parlak renkler ve açık zeminler post.js'te sınıflandırılır.
- Admin panelinde dosya okuma `ghText()` ile (1 MB üstü dosyalar için Blob API). Yazı kaydı `publishPosts()` ile
  tek commit (Git Data API) + posts.json çakışma kontrolü; çalışmazsa eski dosya-dosya yönteme düşer.
- Düzenlenen yazı `editingSlug` ile takip edilir (id sıra numarasıdır, kayabilir).
- Yazı standardı: YAZI_STANDARDI.md. Dönüştürücü: `sanitizeToStandard()`.
- posts.json formatı: {id, featured, title, category, excerpt, date ("9 Eylül 2026"), readTime, content(HTML), slug, image?, scheduledAt?, updated?}
- Açılışta (boot → launchApp) senkron çalışan kodun kullandığı let/const'lar boot'tan ÖNCE tanımlanmalı (TDZ hatası)
- Telefonda (≤600px) iki yana yaslı paragraflar sola yaslanır (post.css); bilgisayarda yaslı kalır
- Commit: her tamamlanan özellik sonrası yerel commit at. GitHub'a push = canlı yayın → kullanıcı onayı olmadan push yapılmaz.
  Push öncesi `git pull --rebase` (admin paneli canlı repoya sürekli commit atar).

# GERİ DÖNÜŞ
- Optimizasyon öncesi sürüm: git tag `yedek-2026-12-01` (ve branch `yedek-orijinal`)
- Tek komut: Masaüstündeki `Yargikalemi_GERI_YUKLE.ps1` (varsayılan: yalnızca kod; `-Tamamen`: her şey)
- Ek yedekler: Masaüstünde `Yargikalemi_YEDEK_2026-12-01.zip` ve `.bundle`

# NOTLAR
- Yazı #12 (gozaltina-alindiginizda...): canlı sayfa ile posts.json'daki metin AYNI; tek fark sitede ilk paragrafın
  "…isteyin." cümlesinden sonra ikiye bölünmüş olması. Panelden kaydedilirse bu bölünme kalkar (önemsiz).

# TEST (yerel)
- Statik sunucu ile aç (ör. `npx serve .`); admin'i test ederken GitHub API'yi taklit et, gerçek token kullanma.
- Kontrol: gece modunda tüm yazılarda metin kontrastı ≥ 3, mobil 390px'de yatay taşma yok, konsol hatası yok.
