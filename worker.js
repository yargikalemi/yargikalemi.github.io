/**
 * Yargı Kalemi — Gelen Kutusu Worker (Cloudflare Workers)
 * ------------------------------------------------------------------
 * Ziyaretçilerin gönderdiği soru/yorumları GÜVENLE comments.json'a
 * "status: pending" (beklemede) olarak ekler. GitHub token burada,
 * sunucu tarafında gizli secret olarak durur — public repo'ya sızmaz.
 *
 * Admin panelinde "Gelen Kutusu" sekmesinde görünür; onaylanınca
 * status: "published" olur ve sitede yayımlanır.
 *
 * Gerekli ortam değişkenleri (Cloudflare → Settings → Variables):
 *   GH_TOKEN        (secret)  → repo yetkili Personal Access Token
 *   GH_REPO                   → ör. yargikalemi/yargikalemi.github.io
 *   ALLOWED_ORIGIN            → ör. https://yargikalemi.com  (virgülle birden fazla yazılabilir)
 *   FORMSPREE_URL   (ops.)    → e-posta bildirimi için Formspree adresi
 *   PRIVATE_REPO    (ops.)    → okuyucu e-postalarının saklandığı GİZLİ depo (varsayılan: <sahip>/yargikalemi-gizli)
 *
 * 2026-12 güncellemesi:
 *   - Yalnızca izinli sitelerden (Origin) gelen istekler kabul edilir → doğrudan bot/spam istekleri reddedilir
 *   - Aynı anda gelen gönderilerde çakışma olursa 4 kez artan beklemeyle yeniden denenir (önceden 1 kez)
 *   - Kayıt kimlikleri benzersiz (aynı milisaniyede gelen iki gönderi çakışmaz)
 *   - Aşırı büyük gövdeler reddedilir
 *   - KVKK: okuyucu e-postaları herkese açık comments.json'a YAZILMAZ; gizli depoya (iletisim.json) yazılır.
 *     Gizli depoya erişilemezse e-posta hiçbir yere kaydedilmez (yalnızca e-posta bildiriminde gider).
 */

const GH_API = 'https://api.github.com';
const DEFAULT_ORIGINS = ['https://yargikalemi.com', 'https://www.yargikalemi.com', 'https://yargikalemi.github.io'];
const MAX_BODY = 20000; // bayt

export default {
  async fetch(request, env) {
    const allowed = new Set([
      ...DEFAULT_ORIGINS,
      ...String(env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean),
    ]);
    const origin = request.headers.get('Origin') || '';
    const originOk = allowed.has('*') || allowed.has(origin);
    const cors = {
      'Access-Control-Allow-Origin': originOk ? origin : [...allowed][0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Accept',
      'Vary': 'Origin',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== 'POST') {
      return json({ ok: false, error: 'method' }, 405, cors);
    }
    // Tarayıcılar sitelerarası POST'ta Origin başlığını her zaman gönderir; yoksa/yabancıysa bot isteğidir
    if (!originOk) {
      return json({ ok: false, error: 'origin' }, 403, cors);
    }
    const len = parseInt(request.headers.get('content-length') || '0', 10);
    if (len > MAX_BODY) {
      return json({ ok: false, error: 'too_large' }, 413, cors);
    }

    // ---- Gövdeyi oku (JSON veya form-encoded) ----
    let data = {};
    try {
      const ct = request.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        data = await request.json();
      } else {
        const fd = await request.formData();
        for (const [k, v] of fd.entries()) data[k] = typeof v === 'string' ? v : '';
      }
    } catch {
      return json({ ok: false, error: 'body' }, 400, cors);
    }

    // ---- Honeypot (basit bot/spam koruması) ----
    if (data.website || data._gotcha) {
      return json({ ok: true }, 200, cors); // sessizce yut
    }

    const tip = (data.tip === 'yorum') ? 'yorum' : 'soru';
    const slug = String(data.slug || '').slice(0, 200);
    const title = String(data.yazi || '').slice(0, 300);
    let email = String(data.email || '').slice(0, 160).trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) email = '';
    const isAnon = data.anonim === 'true' || data.anonim === true || data.anonim === 'on';
    const id = Date.now() + '-' + Math.random().toString(36).slice(2, 8);

    let entry;
    if (tip === 'yorum') {
      const text = String(data.yorum || '').trim().slice(0, 2000);
      if (!text) return json({ ok: false, error: 'empty' }, 400, cors);
      entry = {
        id,
        type: 'yorum',
        status: 'pending',
        postSlug: slug,
        postTitle: title,
        anonymous: isAnon,
        authorName: isAnon ? '' : String(data.ad || '').slice(0, 120).trim(),
        text,
        date: new Date().toISOString(),
      };
    } else {
      const question = String(data.soru || '').trim().slice(0, 1500);
      if (!question) return json({ ok: false, error: 'empty' }, 400, cors);
      entry = {
        id,
        type: 'soru',
        status: 'pending',
        postSlug: slug,
        postTitle: title,
        askerName: String(data.ad || '').slice(0, 120).trim(),
        question,
        answer: '',
        date: new Date().toISOString(),
      };
    }

    // ---- comments.json'a ekle (çakışmada artan beklemeyle 4 kez dene) ----
    let saved = false;
    for (let attempt = 0; attempt < 4 && !saved; attempt++) {
      try { await appendComment(env, entry); saved = true; }
      catch (e) {
        if (attempt < 3) await sleep(300 * (attempt + 1) + Math.floor(Math.random() * 300));
      }
    }
    if (!saved) return json({ ok: false, error: 'github' }, 502, cors);

    // ---- E-posta: yalnızca GİZLİ depoya (herkese açık dosyaya asla) ----
    if (email) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try { await saveContact(env, id, email); break; }
        catch (e) { if (attempt < 2) await sleep(300 * (attempt + 1)); }
      }
    }

    // ---- Opsiyonel e-posta bildirimi ----
    if (env.FORMSPREE_URL) {
      try {
        const fd = new FormData();
        fd.append('_subject', (tip === 'yorum' ? 'Yeni Yorum (beklemede) — ' : 'Yeni Soru (beklemede) — ') + title);
        fd.append('tip', tip);
        fd.append('yazi', title);
        fd.append('icerik', entry.text || entry.question || '');
        if (email) fd.append('email', email);
        await fetch(env.FORMSPREE_URL, { method: 'POST', body: fd, headers: { Accept: 'application/json' } });
      } catch { /* bildirim başarısız olsa da kayıt eklendi */ }
    }

    return json({ ok: true }, 200, cors);
  },
};

async function appendComment(env, entry) {
  const repo = env.GH_REPO;
  const url = `${GH_API}/repos/${repo}/contents/comments.json`;
  const headers = {
    'Authorization': `token ${env.GH_TOKEN}`,
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'yk-inbox-worker',
  };

  // Mevcut dosyayı oku (1 MB üstünde Contents API içeriği boş döner → Blob API)
  let items = [];
  let sha = '';
  const r = await fetch(url, { headers });
  if (r.ok) {
    const d = await r.json();
    sha = d.sha;
    let raw = d.content;
    if (!raw && d.sha) {
      const b = await fetch(`${GH_API}/repos/${repo}/git/blobs/${d.sha}`, { headers });
      if (!b.ok) throw new Error('blob ' + b.status);
      raw = (await b.json()).content;
    }
    try { items = JSON.parse(decodeB64(raw)); } catch { items = []; }
    if (!Array.isArray(items)) items = [];
  } else if (r.status !== 404) {
    throw new Error('read ' + r.status);
  }

  items.push(entry);

  const body = {
    message: (entry.type === 'yorum' ? 'Yeni yorum (beklemede): ' : 'Yeni soru (beklemede): ') + entry.id,
    content: encodeB64(JSON.stringify(items, null, 2)),
  };
  if (sha) body.sha = sha;

  const w = await fetch(url, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!w.ok) throw new Error('write ' + w.status);
}

async function saveContact(env, id, email) {
  const repo = env.PRIVATE_REPO || (String(env.GH_REPO || '').split('/')[0] + '/yargikalemi-gizli');
  const url = `${GH_API}/repos/${repo}/contents/iletisim.json`;
  const headers = { 'Authorization': `token ${env.GH_TOKEN}`, 'Accept': 'application/vnd.github+json', 'User-Agent': 'yk-inbox-worker' };
  let map = {}, sha = '';
  const r = await fetch(url, { headers });
  if (r.ok) {
    const d = await r.json(); sha = d.sha;
    try { map = JSON.parse(decodeB64(d.content)) || {}; } catch { map = {}; }
  } else if (r.status !== 404) throw new Error('contacts read ' + r.status);
  map[id] = email;
  const body = { message: 'İletişim: ' + id, content: encodeB64(JSON.stringify(map, null, 2)) };
  if (sha) body.sha = sha;
  const w = await fetch(url, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!w.ok) throw new Error('contacts write ' + w.status);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function decodeB64(b64) {
  const clean = (b64 || '').replace(/\n/g, '');
  const bin = atob(clean);
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  return new TextDecoder('utf-8').decode(bytes);
}

function encodeB64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors },
  });
}
