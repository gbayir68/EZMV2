// Üç sayfanın ortak kodu: tarih işleri ve veri bağlantısı.
// Adresin sonuna ?demo=1 eklenince Firebase'e hiç bağlanmaz; aynı tarayıcıdaki
// V3 sekmeleri kendi aralarında çalışır (prova ve deneme için).

const FIREBASE = {
  apiKey: "AIzaSyAD-hUt58-Iu9_SXCDFgYhxGFB3wfrelUw",
  authDomain: "ezmv2-278c3.firebaseapp.com",
  databaseURL: "https://ezmv2-278c3-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "ezmv2-278c3",
  appId: "1:456434178795:web:2690fb0b1e7e587985bcae"
};
const SDK = "https://www.gstatic.com/firebasejs/11.6.1/";
const KOK = "ezmv3"; // V2'nin verisi "ezmv2" altında; ikisi karışmaz.

// Firebase > Authentication'da açılan tek kullanıcının adresi. Gerçek bir posta kutusu değildir.
export const KONSOL_KULLANICI = "konsol@ezmv2-278c3.firebaseapp.com";
export const DEMO = new URLSearchParams(location.search).has("demo");

export const AYLAR = ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
const GUNLER = ["Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"];
const iki = (n) => String(n).padStart(2, "0");

const sade = (x) => x.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (h) => ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" })[h]);
/** "Ekim", "ekim", "eki", "agustos" → 1–12; bulunamazsa 0 */
const ayNo = (x) => (x.length < 3 ? 0 : AYLAR.findIndex((ad) => sade(ad).startsWith(sade(x))) + 1);

/** 12101995, 121095, 12.10.1995, 12 10 95, "12 Ekim 1995", 1995-10-12 → {iso, gun, ay, yil, haftaGunu, uzun}; geçersizse null */
export function tarihOku(metin) {
  if (typeof metin !== "string") return null;
  const t = metin.trim();
  let y, a, g, m;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))) [y, a, g] = m.slice(1).map(Number);
  else if ((m = /^(\d{2})(\d{2})(\d{4}|\d{2})$/.exec(t) || /^(\d{1,2})[^\da-zçğıöşü]+(\d{1,2})[^\da-zçğıöşü]+(\d{4}|\d{2})$/i.exec(t))) [g, a, y] = m.slice(1).map(Number);
  else if ((m = /^(\d{1,2})[\s./-]*([a-zçğıöşüİ]+)[\s./-]*(\d{4}|\d{2})$/i.exec(t))) { g = +m[1]; a = ayNo(m[2]); y = +m[3]; if (!a) return null; }
  else return null;
  if (y < 100) y += 1900;
  if (y < 1990 || y > 1999) return null;
  const d = new Date(Date.UTC(y, a - 1, g));
  if (d.getUTCMonth() !== a - 1 || d.getUTCDate() !== g) return null;
  return {
    iso: `${y}-${iki(a)}-${iki(g)}`, gun: String(g), ay: AYLAR[a - 1], yil: String(y),
    haftaGunu: GUNLER[d.getUTCDay()], uzun: `${g} ${AYLAR[a - 1]} ${y}`
  };
}

/**
 * Tarih kutusu: rakam yazıldıkça gün, ay adı ve yıla çevirir. 12101995 → "12 Ekim 1995", 4798 → "4 Temmuz 1998".
 * Nokta ve bölü yazılsa da olur. Harfle yazmaya başlanırsa karışmaz. Son rakam yazılınca tamam() çağrılır.
 */
export function tarihKutusu(kutu, tamam) {
  let once = ""; // GGAAYYYY rakamları
  const goster = (r) => {
    const g = r.slice(0, 2), a = r.slice(2, 4), y = r.slice(4);
    if (g.length < 2) return g;
    return a.length < 2 ? `${g} ${a}` : `${Number(g)} ${AYLAR[a - 1]} ${y}`;
  };
  // Sırayla ekler; olamayacak rakamı (45. gün, 13. ay, 2005) almaz.
  const ekle = (r, h) => {
    const n = r.length, x = r + h;
    if (n === 0) return h > "3" ? "0" + h : x;
    if (n === 1) return +x >= 1 && +x <= 31 ? x : r;
    if (n === 2) return h > "1" ? r + "0" + h : x;
    if (n === 3) return +x.slice(2) >= 1 && +x.slice(2) <= 12 ? x : r;
    if (n === 4 && h === "9") return r + "199";
    return n < 8 && ("199".startsWith(x.slice(4)) || n === 7) ? x : r;
  };
  kutu.addEventListener("input", (e) => {
    const v = kutu.value;
    if (!v.trim()) { once = ""; return; }
    let r;
    if (/^delete/.test(e.inputType || "") && once) {
      r = once.slice(0, -1);
      if (r.length === 1 && r === "0") r = "";              // kendiliğinden eklenen sıfırlar da gitsin
      if (r.length === 3 && r[2] === "0") r = r.slice(0, 2);
    } else {
      const m = /^\s*(\d{1,2})\s*([^\d\s./-]+)\s*(\d*)\D*$/.exec(v), a = m && AYLAR.indexOf(m[2]) + 1;
      if (m && !a) { once = ""; return; }                    // elle ay adı yazılıyor
      const t = tarihOku(v);
      if (t) r = t.iso.slice(8) + t.iso.slice(5, 7) + t.iso.slice(0, 4);
      else {
        r = "";
        for (const h of (a ? iki(m[1]) + iki(a) + m[3] : v)) {
          if (/\d/.test(h)) r = ekle(r, h);
          else if (/[./-]/.test(h) && (r === "1" || r === "2" || r === "3")) r = "0" + r;
          else if (/[./-]/.test(h) && r.length === 3 && r[2] === "1") r = r.slice(0, 2) + "01";
          else if (/[^\s./-]/.test(h)) { once = ""; return; }
        }
      }
    }
    const bitti = r.length === 8 && r !== once;
    once = r;
    kutu.value = goster(r);
    kutu.setSelectionRange(kutu.value.length, kutu.value.length);
    if (bitti && tamam) tamam();
  });
}

export function rastgeleTarih() {
  const bas = Date.UTC(1990, 0, 1), gun = 86400000;
  const adet = (Date.UTC(1999, 11, 31) - bas) / gun + 1;
  return new Date(bas + Math.floor(Math.random() * adet) * gun).toISOString().slice(0, 10);
}

export function ayarDuzelt(a) {
  a = a || {};
  return {
    mod: ["rastgele", "liste", "sira"].includes(a.mod) ? a.mod : "rastgele",
    tarihler: Object.values(a.tarihler || {}).filter((t) => tarihOku(t)),
    plan: typeof a.plan === "string" ? a.plan : "",
    seyirciAcik: a.seyirciAcik !== false,
    sahne: ["otomatik", "karekodsuz", "karekod", "afis"].includes(a.sahne) ? a.sahne : "otomatik"
  };
}
export function durumDuzelt(d) {
  d = d || {};
  const t = d.kilitli ? tarihOku(d.tarih) : null;
  return { kilitli: Boolean(t), tarih: t ? t.iso : null, sira: Number.isInteger(d.sira) && d.sira >= 0 ? d.sira : 0, no: d.no || null };
}

// Kip ya da liste her değiştiğinde yeni bir "plan" numarası hem ayara hem durumun no alanına ("plan.seçim") yazılır.
// Seçim, sunucudaki durumla aynı işlemde denetlenir: telefonun bildiği plan eskiyse (uykudan uyanmış telefon gibi)
// seçim yapılmaz, yeni ayar gelince tekrar denenir. Böylece hazırlanan sıra bozulamaz.
const planNo = (no) => (no && no.includes(".") ? no.split(".")[0] : "");
const secimNo = (no) => (no ? no.slice(no.indexOf(".") + 1) : "");
/** Aynı seçimi tanımak için; liste düzenlenince değişmez, böylece sahnedeki tarih yeniden dönmez. */
export const secimKimligi = (durum) => secimNo(durum.no) + durum.tarih;
const yeniNo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Kilit açıksa yeni durumu üretir; kilitliyse ya da ayar eskiyse undefined (işlem iptal). Tarih ve sıra tek işlemde değişir. */
function secim(eski, ayar, no) {
  const d = durumDuzelt(eski);
  if (d.kilitli || planNo(d.no) !== ayar.plan) return undefined;
  const n = ayar.tarihler.length;
  let tarih, sira = d.sira;
  if (ayar.mod === "liste" && n) tarih = ayar.tarihler[Math.floor(Math.random() * n)];
  else if (ayar.mod === "sira" && n) { tarih = ayar.tarihler[sira % n]; sira = (sira % n + 1) % n; }
  else tarih = rastgeleTarih();
  return { kilitli: true, tarih, sira, no: ayar.plan ? `${ayar.plan}.${no}` : no };
}

/** islem(sec) → sunucudaki son durum. Ayar eskiyse yenisini bekleyip yeniden dener. */
async function secimYap(ayarAl, islem) {
  const no = yeniNo();
  for (let i = 0; i < 20; i++) {
    const d = durumDuzelt(await islem((e) => secim(e, ayarAl(), no)));
    if (d.kilitli) return;
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("ayar güncellenemedi");
}

async function firebaseDepo() {
  const [A, D] = await Promise.all([import(SDK + "firebase-app.js"), import(SDK + "firebase-database.js")]);
  const app = A.initializeApp(FIREBASE);
  const db = D.getDatabase(app);
  const yol = (p) => D.ref(db, p ? `${KOK}/${p}` : KOK);
  let kimlik; // giriş modülü yalnızca konsolda yüklenir
  const giris = async () => {
    if (!kimlik) { const M = await import(SDK + "firebase-auth.js"); kimlik = { M, auth: M.getAuth(app) }; }
    return kimlik;
  };
  return {
    durumIzle: (f, h) => D.onValue(yol("durum"), (s) => f(durumDuzelt(s.val())), h),
    ayarIzle: (f, h) => D.onValue(yol("ayar"), (s) => f(ayarDuzelt(s.val())), h),
    baglantiIzle: (f) => D.onValue(D.ref(db, ".info/connected"), (s) => f(Boolean(s.val()))),
    sec: (ayarAl) => secimYap(ayarAl, async (f) => (await D.runTransaction(yol("durum"), f, { applyLocally: false })).snapshot.val()),
    yaz: (degisen) => D.update(yol(""), degisen),
    girisIzle: async (f) => { const { M, auth } = await giris(); M.onAuthStateChanged(auth, (u) => f(Boolean(u))); },
    girisYap: async (sifre) => { const { M, auth } = await giris(); await M.signInWithEmailAndPassword(auth, KONSOL_KULLANICI, sifre); },
    cikis: async () => { const { M, auth } = await giris(); await M.signOut(auth); }
  };
}

function demoDepo() {
  const AD = "ezmv3-demo", dinleyen = [];
  const oku = () => { try { return JSON.parse(localStorage.getItem(AD)) || {}; } catch { return {}; } };
  const yay = () => dinleyen.forEach((f) => f());
  const kaydet = (v) => { localStorage.setItem(AD, JSON.stringify(v)); yay(); };
  addEventListener("storage", (e) => { if (e.key === AD) yay(); });
  const izle = (al) => (f) => {
    let son;
    const g = () => { const v = al(oku()), s = JSON.stringify(v); if (s !== son) { son = s; f(v); } };
    dinleyen.push(g); g();
  };
  return {
    durumIzle: izle((v) => durumDuzelt(v.durum)),
    ayarIzle: izle((v) => ayarDuzelt(v.ayar)),
    baglantiIzle: (f) => f(true),
    sec: (ayarAl) => secimYap(ayarAl, async (f) => { const v = oku(), y = f(v.durum); if (y) kaydet({ ...v, durum: y }); return y || v.durum; }),
    yaz: async (degisen) => {
      const v = oku();
      for (const [p, deger] of Object.entries(degisen)) { const [a, b] = p.split("/"); v[a] = { ...v[a], [b]: deger }; }
      kaydet(v);
    },
    girisIzle: async (f) => f(true), girisYap: async () => {}, cikis: async () => {}
  };
}

export const depoAc = () => (DEMO ? Promise.resolve(demoDepo()) : firebaseDepo());
const onEk = (durum) => { const p = planNo(durum && durum.no); return p ? p + "." : ""; };
export const kilitle = (iso, durum) => ({ "durum/kilitli": true, "durum/tarih": iso, "durum/no": onEk(durum) + yeniNo() });
export const serbest = (durum) => ({ "durum/kilitli": false, "durum/tarih": null, "durum/no": onEk(durum) || null });
/** Kip veya liste değişikliğine yeni plan numarası ekler. */
export function planla(degisen, durum) {
  const p = yeniNo();
  return { ...degisen, "ayar/plan": p, "durum/no": `${p}.${secimNo(durum && durum.no)}` };
}

/** Çarkları döndürür; gün → ay → yıl → haftanın günü sırasıyla durur. Telefon ve sahne aynı süreyi kullanır. İptal işlevi döner. */
export function carkDondur({ gun, ay, yil, haftaGunu }, t, bitti) {
  const isler = [];
  const rast = [() => String(1 + Math.floor(Math.random() * 31)), () => AYLAR[Math.floor(Math.random() * 12)], () => String(1990 + Math.floor(Math.random() * 10))];
  [[gun, t.gun, 850], [ay, t.ay, 1450], [yil, t.yil, 2100]].forEach(([el, son, sure], i) => {
    el.className = el.className.replace(" durdu", "") + " donuyor";
    el.textContent = rast[i]();
    const d = setInterval(() => { el.textContent = rast[i](); }, 55 + i * 10);
    isler.push(d, setTimeout(() => { clearInterval(d); el.textContent = son; el.className = el.className.replace(" donuyor", " durdu"); }, sure));
  });
  isler.push(setTimeout(() => { haftaGunu.textContent = t.haftaGunu; haftaGunu.classList.add("gorunur"); bitti && bitti(); }, 2500));
  return () => isler.forEach((x) => { clearInterval(x); clearTimeout(x); });
}

/** Sayfa adresinden seyirci adresini bulur. */
export const seyirciAdresi = () => new URL("./", location.href.split(/[?#]/)[0]).href;
