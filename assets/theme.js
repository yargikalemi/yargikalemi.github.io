/*!
 * Yargı Kalemi — ortak tema (gece modu) yönetimi
 * Tüm sayfalarda <head> içinde, CSS'ten ÖNCE ve senkron yüklenir:
 *  - Sayfa boyanmadan önce temayı uygular (açılışta beyaz "parlama" olmaz)
 *  - Tek anahtar kullanır: localStorage "yk_theme" (eski "theme" anahtarı otomatik taşınır)
 *  - Kullanıcı seçim yapmadıysa telefonun/bilgisayarın sistem temasını izler
 *  - <html style="color-scheme"> ayarlar → tarayıcının "zorla karanlık mod"u
 *    (Chrome/Samsung Internet) sitenin renklerini bozmaz
 */
/* GoatCounter (ziyaret sayacı): yazı adresleri uzantısız (/posts/yazi) veya .html'li (/posts/yazi.html)
   gelebilir. Okunma sayıları bölünmesin diye sayaca HER ZAMAN .html'li biçim gönderilir (eski kayıtlarla aynı). */
window.goatcounter = window.goatcounter || {};
window.goatcounter.path = function (p) {
    p = p.split('?')[0].split('#')[0];
    return /^\/posts\/[^\/.]+$/.test(p) ? p + '.html' : p;
};

(function () {
    var KEY = 'yk_theme';
    var root = document.documentElement;
    var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function read(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function write(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

    // Eski anahtarı ("theme" — ana sayfa kullanıyordu) yeni anahtara taşı
    var legacy = read('theme');
    if (legacy && !read(KEY)) write(KEY, legacy);
    if (legacy) { try { localStorage.removeItem('theme'); } catch (e) {} }

    function stored() {
        var v = read(KEY);
        return (v === 'dark' || v === 'light') ? v : null;
    }
    function preferred() { return stored() || (mq && mq.matches ? 'dark' : 'light'); }

    function syncButtons(t) {
        var btns = document.querySelectorAll('#theme-btn, [data-theme-toggle]');
        for (var i = 0; i < btns.length; i++) {
            btns[i].innerHTML = t === 'dark' ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
            btns[i].setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
            btns[i].setAttribute('title', t === 'dark' ? 'Açık temaya geç' : 'Koyu temaya geç');
        }
    }

    function apply(t) {
        root.setAttribute('data-theme', t);
        root.style.colorScheme = t;
        syncButtons(t);
    }

    apply(preferred());

    // Sistem teması değişirse (ve kullanıcı elle seçim yapmadıysa) takip et
    if (mq) {
        var onChange = function () { if (!stored()) apply(preferred()); };
        if (mq.addEventListener) mq.addEventListener('change', onChange);
        else if (mq.addListener) mq.addListener(onChange);
    }

    window.ykToggleTheme = function () {
        var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        write(KEY, next);
        apply(next);
    };

    function bind() {
        syncButtons(root.getAttribute('data-theme'));
        var btns = document.querySelectorAll('#theme-btn, [data-theme-toggle]');
        for (var i = 0; i < btns.length; i++) {
            if (btns[i].dataset.ykBound) continue;
            btns[i].dataset.ykBound = '1';
            btns[i].addEventListener('click', window.ykToggleTheme);
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
    else bind();
})();
