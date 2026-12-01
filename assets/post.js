/*!
 * Yargı Kalemi — yazı sayfası ortak betiği (posts/*.html)
 * Sayfaya özel bilgiler sayfadaki window.YK_POST = {url, title, slug} nesnesinden okunur.
 */
(function () {
    'use strict';
    var P = window.YK_POST || {};
    var PU = P.url || location.href, PT = P.title || document.title, POST_SLUG = P.slug || '';
    var QA_ENDPOINT = 'https://formspree.io/f/xwvjaebn';
    var INBOX_ENDPOINT = 'https://yk-inbox.yargikalemi.workers.dev/';
    var SUBMIT_ENDPOINT = INBOX_ENDPOINT || QA_ENDPOINT;

    function $(id) { return document.getElementById(id); }
    function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function fmtDate(d) { try { return new Date(d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }

    /* ── Okuma ilerleme çubuğu + başa dön ── */
    var prog = $('prog'), gt = $('go-top'), ticking = false;
    function onScroll() {
        var s = window.scrollY, t = document.documentElement.scrollHeight - window.innerHeight;
        if (prog) prog.style.width = (t > 0 ? (s / t * 100) : 0) + '%';
        if (gt) gt.classList.toggle('vis', s > 380);
        ticking = false;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    var fy = $('footer-year'); if (fy) fy.textContent = new Date().getFullYear();

    /* ── Paylaş / kopyala ── */
    window.shr = function (p) {
        var u = encodeURIComponent(PU), t = encodeURIComponent(PT);
        var m = { tw: 'https://twitter.com/intent/tweet?text=' + t + '&url=' + u, wa: 'https://wa.me/?text=' + encodeURIComponent(PT + ' ' + PU) };
        window.open(m[p], '_blank', 'noopener');
    };
    window.cp = function () {
        function ok() { var el = $('copy-ok'); if (!el) return; el.classList.add('show'); setTimeout(function () { el.classList.remove('show'); }, 2500); }
        if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(PU).then(ok, fallback); }
        else fallback();
        function fallback() {   // eski telefon tarayıcıları için
            var ta = document.createElement('textarea'); ta.value = PU; ta.setAttribute('readonly', '');
            ta.style.cssText = 'position:fixed;top:-1000px;opacity:0'; document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); ok(); } catch (e) { prompt('Bağlantıyı kopyalayın:', PU); }
            ta.remove();
        }
    };

    /* ── Soru / Yorum sekmeleri ── */
    window.switchTab = function (tab, btn) {
        document.querySelectorAll('.itab').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        document.querySelectorAll('.ipane').forEach(function (p) { p.classList.remove('active'); });
        $('ipane-' + tab).classList.add('active');
    };
    var anon = $('anon-cb');
    if (anon) anon.addEventListener('change', function () { $('name-fields').style.display = this.checked ? 'none' : ''; });

    /* ── Gece modu: bilinçli verilmiş PARLAK renkleri koru ──
       post.css koyu temada satır içi renkleri tema rengine çevirir (siyah yazı görünmez olmasın diye).
       Kırmızı/mavi gibi koyu zeminde de okunabilen renkler ise burada işaretlenip korunur. */
    (function markColors() {
        var body = document.querySelector('.post-body');
        if (!body) return;
        var probe = document.createElement('span'); probe.style.display = 'none'; document.body.appendChild(probe);
        function lum(c) {
            probe.style.color = ''; probe.style.color = c;
            var m = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g);
            if (!m) return 0;
            var v = m.slice(0, 3).map(function (x) { x = x / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
            return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
        }
        body.querySelectorAll('font[color], [style*="color"]').forEach(function (el) {
            var c = el.getAttribute('color') || el.style.color;
            if (!c || /^(inherit|initial|currentcolor)$/i.test(c)) return;
            if (lum(c) >= 0.18) { el.style.setProperty('--yk-renk', c); el.classList.add('yk-renk'); }
        });
        // Satır içi arka planı GERÇEKTEN renkli olanları sınıflandır (açık zemin → koyu metin; beyaz → şeffaf)
        body.querySelectorAll('[style*="background"], [bgcolor]').forEach(function (el) {
            var bg = getComputedStyle(el).backgroundColor;
            var m = bg && bg.match(/[\d.]+/g);
            if (!m || (m.length > 3 && +m[3] < 0.5)) return;          // şeffaf / yarı saydam
            var l = lum(bg);
            if (l > 0.92) el.classList.add('yk-beyaz-zemin');
            else if (l > 0.4) el.classList.add('yk-acik-zemin');
        });
        probe.remove();
    })();

    /* ── Onaylı yorumlar + soru-cevaplar ── */
    fetch('../comments.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : []; }).then(function (all) {
        var mine = (all || []).filter(function (c) { return c.postSlug === POST_SLUG && c.status !== 'pending'; });
        var yorumlar = mine.filter(function (c) { return c.type === 'yorum'; });
        if (yorumlar.length) {
            $('cmts-sec').style.display = '';
            $('cmt-count').textContent = yorumlar.length;
            $('cmts-list').innerHTML = yorumlar.map(function (c) {
                var init = c.anonymous ? '?' : (c.authorName || 'A').charAt(0).toUpperCase();
                var name = c.anonymous ? 'Anonim' : (c.authorName || 'Okuyucu');
                return '<div class="cmt-item"><div class="cmt-avatar">' + esc(init) + '</div><div class="cmt-bubble">' +
                    '<div class="cmt-meta"><span class="cmt-author">' + esc(name) + '</span><span>·</span><span>' + esc(fmtDate(c.date)) + '</span></div>' +
                    '<div class="cmt-text">' + esc(c.text) + '</div></div></div>';
            }).join('');
        }
        var sorular = mine.filter(function (c) { return !c.type || c.type === 'soru'; });
        if (sorular.length) {
            $('qa-h').style.display = 'block';
            $('qa-list').innerHTML = sorular.map(function (c) {
                return '<div class="qa-item">' +
                    '<div class="qa-q"><span class="qa-ico">S:</span><span>' + esc(c.question) + '</span></div>' +
                    '<div class="qa-a"><span class="qa-ico">C:</span><span>' + esc(c.answer) + '</span></div>' +
                    (c.askerName ? '<div class="qa-asker">— ' + esc(c.askerName) + '</div>' : '') + '</div>';
            }).join('');
        }
    }).catch(function () {});

    /* ── Form gönderimi (Gelen Kutusu Worker'ı) ── */
    function send(form, fd, okHtml, btnText) {
        var btn = form.querySelector('.if-submit');
        btn.textContent = 'Gönderiliyor…'; btn.disabled = true;
        var hp = form.querySelector('[name=website]'); fd.append('website', hp ? hp.value : '');
        fetch(SUBMIT_ENDPOINT, { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } }).then(function (r) {
            if (!r.ok) throw new Error();
            form.innerHTML = '<p class="if-ok">' + okHtml + '</p>';
        }).catch(function () { btn.textContent = btnText; btn.disabled = false; alert('Bir hata oluştu, lütfen tekrar deneyin.'); });
    }
    var yf = $('yorum-form');
    if (yf) yf.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var f = ev.target, isAnon = anon && anon.checked;
        var ad = (f.querySelector('[name=ad]') || {}).value || '', soyad = (f.querySelector('[name=soyad]') || {}).value || '';
        ad = ad.trim(); soyad = soyad.trim();
        var email = f.querySelector('[name=email]').value.trim(), yorum = f.querySelector('[name=yorum]').value.trim();
        if (!isAnon && (!ad || !soyad)) { alert('Lütfen adınızı ve soyadınızı girin.'); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { alert('Lütfen geçerli bir e-posta adresi girin.'); return; }
        if (!yorum) return;
        var fd = new FormData();
        fd.append('_subject', 'Yeni Yorum — ' + PT); fd.append('tip', 'yorum'); fd.append('slug', POST_SLUG); fd.append('yazi', PT);
        fd.append('ad', isAnon ? 'Anonim' : (ad + ' ' + soyad)); fd.append('email', email); fd.append('yorum', yorum);
        if (isAnon) fd.append('anonim', 'true');
        send(f, fd, '✓ Yorumunuz bize ulaştı, teşekkürler! Değerlendirdikten sonra yazının altında paylaşılacaktır.', 'Yorum Gönder');
    });
    var sf = $('soru-form');
    if (sf) sf.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var f = ev.target, soru = f.querySelector('[name=soru]').value.trim();
        if (!soru) return;
        var fd = new FormData();
        fd.append('_subject', 'Yeni Soru — ' + PT); fd.append('tip', 'soru'); fd.append('slug', POST_SLUG); fd.append('yazi', PT);
        fd.append('ad', f.querySelector('[name=ad]').value.trim()); fd.append('email', f.querySelector('[name=email]').value.trim()); fd.append('soru', soru);
        send(f, fd, '✓ Sorunuz bize ulaştı, teşekkürler! Uygun görülürse yanıtıyla birlikte bu sayfada paylaşılacaktır.', 'Soru Gönder');
    });
})();
