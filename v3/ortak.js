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

/** "1995-10-12" veya "12.10.1995" → {iso, gun, ay, yil, haftaGunu, uzun}; geçersizse null */
export function tarihOku(metin) {
  if (typeof metin !== "string") return null;
  const t = metin.trim();
  let y, a, g, m;
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))) [y, a, g] = m.slice(1).map(Number);
  else if ((m = /^(\d{1,2})[./\- ](\d{1,2})[./\- ](\d{4})$/.exec(t))) [g, a, y] = m.slice(1).map(Number);
  else return null;
  if (y < 1990 || y > 1999) return null;
  const d = new Date(Date.UTC(y, a - 1, g));
  if (d.getUTCMonth() !== a - 1 || d.getUTCDate() !== g) return null;
  return {
    iso: `${y}-${iki(a)}-${iki(g)}`, gun: String(g), ay: AYLAR[a - 1], yil: String(y),
    haftaGunu: GUNLER[d.getUTCDay()], uzun: `${g} ${AYLAR[a - 1]} ${y}`
  };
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
    seyirciAcik: a.seyirciAcik !== false,
    sahne: ["otomatik", "karekodsuz", "karekod", "afis"].includes(a.sahne) ? a.sahne : "otomatik"
  };
}
export function durumDuzelt(d) {
  d = d || {};
  const t = d.kilitli ? tarihOku(d.tarih) : null;
  return { kilitli: Boolean(t), tarih: t ? t.iso : null, sira: Number.isInteger(d.sira) && d.sira >= 0 ? d.sira : 0, no: d.no || null };
}

const yeniNo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** Kilit açıksa yeni durumu üretir, kilitliyse undefined (işlem iptal). Tarih ve sıra tek işlemde değişir. */
function secim(eski, ayar, no) {
  const d = durumDuzelt(eski);
  if (d.kilitli) return undefined;
  const n = ayar.tarihler.length;
  let tarih, sira = d.sira;
  if (ayar.mod === "liste" && n) tarih = ayar.tarihler[Math.floor(Math.random() * n)];
  else if (ayar.mod === "sira" && n) { tarih = ayar.tarihler[sira % n]; sira = (sira % n + 1) % n; }
  else tarih = rastgeleTarih();
  return { kilitli: true, tarih, sira, no };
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
    sec: async (ayar) => { const no = yeniNo(); await D.runTransaction(yol("durum"), (e) => secim(e, ayar, no), { applyLocally: false }); },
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
    sec: async (ayar) => { const v = oku(), y = secim(v.durum, ayar, yeniNo()); if (y) kaydet({ ...v, durum: y }); },
    yaz: async (degisen) => {
      const v = oku();
      for (const [p, deger] of Object.entries(degisen)) { const [a, b] = p.split("/"); v[a] = { ...v[a], [b]: deger }; }
      kaydet(v);
    },
    girisIzle: async (f) => f(true), girisYap: async () => {}, cikis: async () => {}
  };
}

export const depoAc = () => (DEMO ? Promise.resolve(demoDepo()) : firebaseDepo());
export const kilitle = (iso) => ({ "durum/kilitli": true, "durum/tarih": iso, "durum/no": yeniNo() });
export const serbest = () => ({ "durum/kilitli": false, "durum/tarih": null, "durum/no": null });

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
