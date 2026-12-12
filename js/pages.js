// Page logic: home, films, frames, roll, contact.
(() => {
  const page = document.body.dataset.page;
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const getJSON = async u => { try { const r = await fetch(u, { cache: "no-cache" }); if (!r.ok) throw 0; return await r.json(); } catch { return []; } };
  const pad = n => String(n).padStart(2, "0");
  let films = [], rolls = [];

  /* ---------- films ---------- */
  function filmCard(f) {
    const b = el("button", "card");
    b.type = "button";
    b.innerHTML = `<span class="thumb"><img loading="lazy" alt="" src="${media(`video/${f.slug}/${f.poster || "poster.webp"}`)}" onerror="this.classList.add('missing')"></span>
      <span class="cap"><strong>${esc(loc(f, "title"))}</strong><span>${esc(loc(f, "role"))}${f.year ? `, ${esc(f.year)}` : ""}</span></span>`;
    b.onclick = () => openFilm(f);
    return b;
  }
  let fd;
  function openFilm(f) {
    if (!fd) {
      fd = el("dialog"); fd.id = "film-dlg";
      fd.innerHTML = `<button class="x" type="button" aria-label="${esc(t("close"))}">✕</button><video controls playsinline preload="metadata"></video><div class="body"><h3></h3><p class="sub"></p><p class="desc"></p></div>`;
      document.body.append(fd);
      $(".x", fd).onclick = () => fd.close();
      fd.addEventListener("click", e => { if (e.target === fd) fd.close(); });
      fd.addEventListener("close", () => { const v = $("video", fd); v.pause(); v.removeAttribute("src"); v.load(); history.replaceState(null, "", location.pathname); });
    }
    const v = $("video", fd);
    v.poster = media(`video/${f.slug}/${f.poster || "poster.webp"}`);
    v.src = media(`video/${f.slug}/${f.video || f.slug + ".mp4"}`);
    $("h3", fd).textContent = loc(f, "title");
    $(".sub", fd).textContent = [loc(f, "role"), f.year].filter(Boolean).join(", ");
    $(".desc", fd).textContent = loc(f, "description");
    $(".desc", fd).hidden = !loc(f, "description");
    $(".x", fd).setAttribute("aria-label", t("close"));
    history.replaceState(null, "", `?film=${encodeURIComponent(f.slug)}`);
    fd.showModal();
  }
  function renderFilmGrid(target, list) {
    target.replaceChildren();
    if (!list.length) { target.append(el("p", "empty", esc(t("noFilms")))); return; }
    const g = el("div", "grid"); list.forEach(f => g.append(filmCard(f))); target.append(g);
  }

  /* ---------- rolls ---------- */
  function rollRow(r) {
    const a = el("a", "roll"); a.href = `/roll.html?r=${encodeURIComponent(r.slug)}`;
    const thumbs = r.frames.slice(0, 6).map(fr => `<img loading="lazy" alt="" src="${media(`photo/${r.slug}/t/${fr.f}.webp`)}" style="--ar:${fr.w}/${fr.h}">`).join("");
    a.innerHTML = `<span class="no">${esc(r.no)}</span>
      <span class="meta"><strong>${esc(loc(r, "title"))}</strong><span>${[r.stock, r.camera, r.year].filter(Boolean).map(esc).join(", ")}</span><span>${esc(t("frameCount").replace("{n}", r.frames.length))}</span></span>
      <span class="mini">${thumbs}</span>`;
    return a;
  }
  function renderRolls(target, list) {
    target.replaceChildren();
    if (!list.length) { target.append(el("p", "empty", esc(t("noFrames")))); return; }
    list.forEach(r => target.append(rollRow(r)));
  }

  /* ---------- lightbox ---------- */
  let lb, cur = { r: null, i: 0 };
  function openLB(r, i) {
    if (!lb) {
      lb = el("dialog", "lb");
      lb.innerHTML = `<button class="x" type="button"></button><button class="nav prev" type="button">←</button><img alt=""><button class="nav next" type="button">→</button><p class="count"></p>`;
      document.body.append(lb);
      $(".x", lb).onclick = () => lb.close();
      $(".prev", lb).onclick = () => step(-1);
      $(".next", lb).onclick = () => step(1);
      lb.addEventListener("click", e => { if (e.target === lb) lb.close(); });
      lb.addEventListener("keydown", e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
    }
    cur = { r, i }; showLB(); lb.showModal();
  }
  const frameSrc = (r, i) => media(`photo/${r.slug}/${r.frames[i].f}.webp`);
  function showLB() {
    const { r, i } = cur, n = r.frames.length;
    $("img", lb).src = frameSrc(r, i);
    $(".count", lb).textContent = `${i + 1} / ${n}   ${r.stock || ""}`;
    $(".x", lb).setAttribute("aria-label", t("close")); $(".x", lb).textContent = "✕";
    $(".prev", lb).setAttribute("aria-label", t("prev")); $(".next", lb).setAttribute("aria-label", t("next"));
    [i - 1, i + 1].forEach(k => { if (r.frames[k]) new Image().src = frameSrc(r, k); });
  }
  function step(d) { const n = cur.r.frames.length; cur.i = (cur.i + d + n) % n; showLB(); }

  /* ---------- roll page ---------- */
  let view = "strip";
  function renderRoll() {
    const root = $("#roll"); const slug = new URLSearchParams(location.search).get("r");
    const r = rolls.find(x => x.slug === slug);
    if (!r) { root.innerHTML = `<p class="empty">${esc(t("notFound"))} <a href="/frames.html">${esc(t("allRolls"))}</a></p>`; return; }
    document.title = `${loc(r, "title")} – ${SITE.name[lang]}`;
    const meta = [["stock", r.stock], ["camera", r.camera], ["place", loc(r, "location") || r.location], ["year", r.year]].filter(m => m[1]);
    root.innerHTML = `<div class="page-head"><a class="back" href="/frames.html">← ${esc(t("allRolls"))}</a>
      <div class="roll-head"><div><h1>${esc(r.no)}  ${esc(loc(r, "title"))}</h1>
        <dl>${meta.map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        ${loc(r, "note") ? `<p>${esc(loc(r, "note"))}</p>` : ""}</div>
      <div class="seg"><button type="button" data-v="strip">${esc(t("strip"))}</button><button type="button" data-v="sheet">${esc(t("sheet"))}</button></div></div></div>
      <div id="stage"></div><p class="hint" style="padding:0 var(--pad) 3rem">${esc(t("drag"))}</p>`;
    const stage = $("#stage", root);
    const draw = () => {
      root.querySelectorAll("[data-v]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === view));
      stage.replaceChildren(view === "strip" ? strip(r) : sheet(r));
    };
    root.querySelectorAll("[data-v]").forEach(b => b.onclick = () => { view = b.dataset.v; draw(); });
    draw();
  }
  function strip(r) {
    const s = el("div", "strip"), reel = el("div", "reel"); s.append(reel);
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { setTimeout(() => e.target.classList.add("dev"), 150); io.unobserve(e.target); } }), { threshold: .25 });
    r.frames.forEach((fr, i) => {
      const b = el("button", "f"); b.type = "button"; b.style.setProperty("--ar", `${fr.w}/${fr.h}`);
      b.innerHTML = `<img loading="lazy" draggable="false" alt="" src="${media(`photo/${r.slug}/${fr.f}.webp`)}"><i>▸ ${pad(i + 1)}   ${esc(r.stock || "")}   ${i + 1}A</i>`;
      b.onclick = () => { if (!s.moved) openLB(r, i); };
      reel.append(b); io.observe(b);
    });
    // drag to scroll (mouse) + wheel maps to horizontal
    let down = false, x0 = 0, s0 = 0; s.moved = false;
    s.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; down = true; s.moved = false; x0 = e.clientX; s0 = s.scrollLeft; });
    addEventListener("pointermove", e => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 5) { s.moved = true; s.classList.add("drag"); } s.scrollLeft = s0 - dx; });
    addEventListener("pointerup", () => { if (!down) return; down = false; s.classList.remove("drag"); setTimeout(() => s.moved = false, 0); });
    s.addEventListener("wheel", e => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = s.scrollWidth - s.clientWidth;
      if ((e.deltaY > 0 && s.scrollLeft < max - 1) || (e.deltaY < 0 && s.scrollLeft > 0)) { e.preventDefault(); s.scrollLeft += e.deltaY; }
    }, { passive: false });
    return s;
  }
  function sheet(r) {
    const g = el("div", "sheet");
    r.frames.forEach((fr, i) => {
      const b = el("button"); b.type = "button";
      b.innerHTML = `<img loading="lazy" alt="" src="${media(`photo/${r.slug}/t/${fr.f}.webp`)}"><i>${pad(i + 1)}</i>`;
      b.onclick = () => openLB(r, i); g.append(b);
    });
    return g;
  }

  /* ---------- contact ---------- */
  function renderContact() {
    $("#about").innerHTML = `<img alt="${esc(SITE.name[lang])}" src="${media("attachments/profile.jpg")}" onerror="this.style.visibility='hidden'">
      <div><p>${esc(SITE.bio[lang])}</p>${contactIcons()}<p class="mail">${esc(t("email"))}: ${esc(SITE.email)}</p></div>`;
  }

  /* ---------- home hero ---------- */
  function renderHero() {
    const h = $("#hero");
    if (!h.dataset.ready) {
      h.dataset.ready = 1;
      const v = el("video"); v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.preload = "auto";
      v.setAttribute("aria-hidden", "true"); v.poster = media("attachments/hero.jpg"); v.src = media("attachments/hero.mp4");
      v.addEventListener("canplay", () => v.classList.add("on"), { once: true });
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { v.autoplay = false; v.addEventListener("loadeddata", () => v.classList.add("on")); }
      h.prepend(v);
    }
    $("h1", h).textContent = SITE.name[lang]; $("p", h).textContent = SITE.title[lang];
  }

  /* ---------- boot ---------- */
  async function boot() {
    if (["home", "films"].includes(page)) films = await getJSON("/data/films.json");
    if (["home", "frames", "roll"].includes(page)) rolls = await getJSON("/data/rolls.json");
    const draw = () => {
      if (page === "home") {
        renderHero();
        const feat = films.filter(f => f.featured); renderFilmGrid($("#home-films"), (feat.length ? feat : films).slice(0, 3));
        renderRolls($("#home-rolls"), rolls.slice(-3).reverse());
      }
      if (page === "films") renderFilmGrid($("#film-list"), films);
      if (page === "frames") renderRolls($("#roll-list"), rolls);
      if (page === "roll") renderRoll();
      if (page === "contact") renderContact();
    };
    draw(); addEventListener("langchange", draw);
    const q = new URLSearchParams(location.search).get("film");
    if (q) { const f = films.find(x => x.slug === q); if (f) openFilm(f); }
  }
  document.addEventListener("DOMContentLoaded", boot);
})();
