// Shared: language, header, footer, icons, helpers.
const L = {
  en: { films:"Films", frames:"Frames", contact:"Contact", skip:"Skip to content",
    selectedFilms:"Selected films", latestRolls:"Latest rolls", seeAll:"See all",
    filmsIntro:"Music videos, short films and commercial work. Select a film to watch it here.",
    framesIntro:"Scanned negatives, one roll at a time, kept as they came back from the lab.",
    contactIntro:"For projects, collaborations or just to say hello.",
    noFilms:"Films are being added. Check back soon.", noFrames:"Rolls are being scanned and added. Check back soon.",
    close:"Close", prev:"Previous frame", next:"Next frame", strip:"Film strip", sheet:"Contact sheet",
    allRolls:"All rolls", frameCount:"{n} frames", stock:"Film", camera:"Camera", place:"Location", year:"Year",
    notFound:"This roll could not be found.", copied:"Email address copied", copyEmail:"Copy email address",
    drag:"Drag or scroll sideways. Select a frame to enlarge it.", role:"Role", email:"Email" },
  bg: { films:"Филми", frames:"Кадри", contact:"Контакти", skip:"Към съдържанието",
    selectedFilms:"Избрани филми", latestRolls:"Последни ролки", seeAll:"Виж всички",
    filmsIntro:"Музикални клипове, късометражни филми и реклами. Изберете филм, за да го гледате тук.",
    framesIntro:"Сканирани негативи, ролка по ролка, както са се върнали от лабораторията.",
    contactIntro:"За проекти, сътрудничество или просто да се поздравим.",
    noFilms:"Филмите се добавят. Заповядайте отново скоро.", noFrames:"Ролките се сканират и добавят. Заповядайте отново скоро.",
    close:"Затвори", prev:"Предишен кадър", next:"Следващ кадър", strip:"Лента", sheet:"Контактен лист",
    allRolls:"Всички ролки", frameCount:"{n} кадъра", stock:"Филм", camera:"Камера", place:"Място", year:"Година",
    notFound:"Ролката не е намерена.", copied:"Имейл адресът е копиран", copyEmail:"Копирай имейл адреса",
    drag:"Плъзнете или превъртете настрани. Изберете кадър, за да го увеличите.", role:"Роля", email:"Имейл" }
};
let lang = (() => { try { return localStorage.getItem("lang") || "en"; } catch { return "en"; } })();
const t = k => (L[lang] && L[lang][k]) || L.en[k] || k;
const loc = (o, f) => (lang === "bg" && o[f + "_bg"]) || o[f] || "";
const media = p => `${SITE.media}/${p}`;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

const svg = b => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const ICON = {
  instagram: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".8" fill="currentColor"/>'),
  imdb: svg('<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><text x="12" y="14.8" text-anchor="middle" font-size="6.2" font-family="Arial,sans-serif" font-weight="700" fill="currentColor" stroke="none">IMDb</text>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7.5 8 6 8-6"/>'),
  youtube: svg('<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l5-2.8z" fill="currentColor"/>')
};

function contactIcons() {
  const a = (href, icon, label) => `<li><a href="${esc(href)}" target="_blank" rel="noopener" aria-label="${label}">${ICON[icon]}</a></li>`;
  return `<ul class="icons">${a(SITE.instagram,"instagram","Instagram")}${a(SITE.imdb,"imdb","IMDb")}
    <li><button type="button" data-copy aria-label="${esc(t("copyEmail"))}" title="${esc(t("copyEmail"))}">${ICON.mail}</button></li>
    ${a(SITE.youtube,"youtube","YouTube")}</ul>`;
}

function toast(msg) {
  const el = document.getElementById("toast"); el.textContent = msg; el.classList.add("on");
  clearTimeout(toast.id); toast.id = setTimeout(() => el.classList.remove("on"), 2200);
}
async function copyEmail() {
  try { await navigator.clipboard.writeText(SITE.email); }
  catch { const i = document.createElement("input"); i.value = SITE.email; document.body.append(i); i.select(); document.execCommand("copy"); i.remove(); }
  toast(t("copied"));
}

function layout() {
  const p = document.body.dataset.page;
  const nav = [["films","/films.html"],["frames","/frames.html"],["contact","/contact.html"]];
  document.getElementById("top").innerHTML =
    `<a class="brand" href="/" data-brand></a><nav aria-label="Main"><ul>${nav.map(([k,h]) =>
      `<li><a href="${h}" data-i18n="${k}"${(p===k||(p==="roll"&&k==="frames"))?' aria-current="page"':""}></a></li>`).join("")}</ul>
      <div class="lang" role="group" aria-label="Language"><button data-lang="en">EN</button><button data-lang="bg">BG</button></div></nav>`;
  document.getElementById("foot").innerHTML = `<span data-copy-line></span><span data-icons></span>`;
  const onScroll = () => document.getElementById("top").classList.toggle("solid", scrollY > 40);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-lang]"); if (b) setLang(b.dataset.lang);
    if (e.target.closest("[data-copy]")) copyEmail();
  });
  applyLang(false);
}
function applyLang(fire = true) {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach(n => n.textContent = t(n.dataset.i18n));
  document.querySelector("[data-brand]").textContent = SITE.name[lang];
  document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  document.querySelector("[data-copy-line]").textContent = `© ${new Date().getFullYear()} ${SITE.name[lang]}`;
  document.querySelector("[data-icons]").innerHTML = contactIcons();
  if (fire) dispatchEvent(new Event("langchange"));
}
function setLang(l) { lang = l; try { localStorage.setItem("lang", l); } catch {} applyLang(); }
document.addEventListener("DOMContentLoaded", layout);
