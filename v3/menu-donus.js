// Menüden (?menu=1) açılan sayfaya "Menü" düğmesi koyar. Karekodla gelen seyirci bunu görmez.
if (new URLSearchParams(location.search).has("menu")) {
  const a = document.createElement("a");
  a.id = "menuDon"; a.href = "menu.html"; a.textContent = "‹ Menü";
  a.style.cssText = "position:fixed;z-index:20;left:calc(env(safe-area-inset-left) + 12px);top:calc(env(safe-area-inset-top) + 10px);padding:10px 16px;border-radius:10px;background:rgba(20,14,20,.88);border:1px solid rgba(255,255,255,.35);color:#fff;text-decoration:none;font:700 15px Roboto,sans-serif;transition:opacity .3s";
  document.body.append(a);
  document.documentElement.classList.add("menuden");
}
