# Gelen Kutusu Worker — Kurulum (≈10 dakika)

Bu Worker, sitedeki **soru/yorum formlarını** doğrudan admin panelinin **Gelen Kutusu**'na düşürür.
GitHub token Cloudflare'de gizli kalır; public repo'ya hiç girmez.

> **Worker zaten kuruluysa ve yalnızca güncelliyorsan (2026-12 güncellemesi):**
> Cloudflare → Workers & Pages → `yk-inbox` → **Edit code** → editördeki kodun TAMAMINI bu repodaki
> güncel `worker.js` ile değiştir → **Deploy**. Ortam değişkenleri aynen kalır; başka bir şey gerekmez.
> Repo'ya push etmek Worker'ı **güncellemez**, bu adım elle yapılmalıdır.
>
> Güncellemede neler değişti:
> - Yalnızca yargikalemi.com'dan gelen gönderiler kabul ediliyor (doğrudan bot istekleri reddediliyor)
> - Aynı anda gelen iki gönderi çakışırsa 4 kez yeniden deneniyor (önceden 1 kez → biri kaybolabiliyordu)
> - comments.json 1 MB'ı aşsa da okunabiliyor

---

## 1. Cloudflare hesabı + Worker oluştur
1. https://dash.cloudflare.com → ücretsiz hesap aç / giriş yap
2. Sol menü → **Workers & Pages** → **Create application** → **Create Worker**
3. İsim ver: `yk-inbox` → **Deploy**
4. **Edit code** → açılan editöre bu repodaki **`worker.js`** dosyasının TAMAMINI yapıştır → **Deploy**

## 2. GitHub token oluştur
1. https://github.com/settings/tokens → **Generate new token (classic)**
2. Yetki: sadece **`repo`** kutusunu işaretle
3. Token'ı kopyala (bir daha gösterilmez)

## 3. Ortam değişkenlerini gir
Worker sayfası → **Settings** → **Variables and Secrets** → şunları ekle:

| İsim | Tür | Değer |
|------|-----|-------|
| `GH_TOKEN` | **Secret (Encrypt)** | 2. adımdaki token |
| `GH_REPO` | Text | `yargikalemi/yargikalemi.github.io` |
| `ALLOWED_ORIGIN` | Text | `https://yargikalemi.com` (yargikalemi.com, www ve github.io zaten varsayılan olarak izinli; ek adres gerekirse virgülle yaz) |
| `FORMSPREE_URL` | Text (ops.) | `https://formspree.io/f/xwvjaebn` — e-posta bildirimi istersen |

**Save / Deploy.**

## 4. Worker adresini bana ver
Worker'ın adresi şuna benzer:
```
https://yk-inbox.<kullanıcı-adın>.workers.dev
```
Adres `assets/post.js` (tüm yazı sayfaları) ve `index.html` içindeki `INBOX_ENDPOINT` sabitinde tanımlıdır.

---

## Nasıl çalışır?
1. Ziyaretçi soru/yorum gönderir → Worker `comments.json`'a `status: "beklemede"` ekler
2. Admin panel → **Gelen Kutusu** → öğeyi görürsün
3. **Yorum**: *Onayla* dersin → sitede yayımlanır
4. **Soru**: *Cevapla* dersin → cevabını yazıp yayımlarsın
5. *Sil* dersin → tamamen kalkar

> Worker adresi girilene kadar formlar eskisi gibi Formspree'ye (e-posta) gönderir; hiçbir şey bozulmaz.

## Ücret
Cloudflare ücretsiz katman: **günde 100.000 istek**. Bu site için fazlasıyla yeter.
