/* skin.js - UI style switch (LIQUID | GLASS | BRUTAL), themes, custom colors.
   Load in <head> AFTER the stylesheets so the saved style is applied before first paint. */
(() => {
"use strict";
const root = document.documentElement;
const UIS = [["liquid", "LIQUID"], ["glassm", "GLASS"], ["brutal", "BRUTAL"]];
const THEMES = [["classic", "#0A84FF", "#BF5AF2", "#FF375F"], ["aurora", "#7c6cff", "#35c4ff", "#ff6fd8"], ["sunset", "#ff7a59", "#ffc371", "#ff4d8d"],
  ["ocean", "#1fc8db", "#2f6bff", "#7be0ff"], ["mint", "#3ddc97", "#1aa6b7", "#b4f46b"], ["rose", "#ff5fa2", "#b266ff", "#ffa6c9"],
  ["ios", "#0a84ff", "#bf5af2", "#ff375f"], ["midnight", "#4b5cff", "#00d4ff", "#9b5de5"], ["peach", "#ffb37b", "#ff8fab", "#ffd6a5"],
  ["lavender", "#b794f6", "#7dd3fc", "#f0abfc"], ["amber", "#ffcc4d", "#ff8a3d", "#ffe29a"]];
const VARS = ["--a", "--b", "--c", "--bg"];
const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

const mem = {};
const store = {
  get(k) { try { const v = localStorage.getItem(k); return v === null ? (mem[k] ?? null) : v; } catch (e) { return mem[k] ?? null; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } },
  del(k) { delete mem[k]; try { localStorage.removeItem(k); } catch (e) { /* blocked */ } }
};
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const cv = (n) => getComputedStyle(root).getPropertyValue(n).trim();
function lum(hex) {
  let h = hex.replace("#", "").trim();
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return 0;
  const c = [0, 2, 4].map((i) => { const v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/* ---- restore saved choice immediately (before first paint) ---- */
const sUI = store.get("ui"), sTh = store.get("uiTheme");
root.dataset.ui = UIS.some((u) => u[0] === sUI) ? sUI : "liquid";
root.dataset.theme = THEMES.some((t) => t[0] === sTh) ? sTh : "classic";
try {
  const c = JSON.parse(store.get("uiColors") || "null");
  if (c) VARS.forEach((v) => { if (/^#[0-9a-f]{6}$/i.test(c[v] || "")) root.style.setProperty(v, c[v]); });
} catch (e) { /* ignore */ }

let sw, segs = [], dots = [], inputs = {}, card, cbtn;
function sync() {
  root.dataset.cbg = lum(cv("--bg")) > 0.4 ? "light" : "dark";
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = cv("--bg") || "#05060F";
  if (!sw) return;
  const cur = root.dataset.ui, custom = !!store.get("uiColors");
  segs.forEach((b, i) => { const on = b.dataset.ui === cur; b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1; if (on) sw.style.setProperty("--i", i); });
  dots.forEach((d) => d.classList.toggle("on", !custom && d.dataset.t === root.dataset.theme));
  VARS.forEach((v) => { const h = cv(v); if (/^#[0-9a-f]{6}$/i.test(h) && document.activeElement !== inputs[v]) inputs[v].value = h.toLowerCase(); });
}
sync();

/* ---- actions ---- */
function clearCustom() { VARS.forEach((v) => root.style.removeProperty(v)); store.del("uiColors"); }
function setTheme(name) { root.dataset.theme = name; store.set("uiTheme", name); clearCustom(); sync(); }
function setColor(v, val) {
  root.style.setProperty(v, val);
  const o = {}; VARS.forEach((x) => { o[x] = cv(x); });
  store.set("uiColors", JSON.stringify(o)); sync();
}
function burst(x, y) {
  ["", "b2"].forEach((c) => {
    const b = el("span", "ui-burst" + (c ? " " + c : ""));
    b.style.left = x + "px"; b.style.top = y + "px";
    b.addEventListener("animationend", () => b.remove()); document.body.append(b);
  });
}
function setUI(next, seg) {
  if (next === root.dataset.ui) return;
  const r = seg.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const run = () => { root.dataset.ui = next; store.set("ui", next); sync(); };
  if (reduced) { run(); return; }
  sw.classList.add("moving"); setTimeout(() => sw.classList.remove("moving"), 600);
  burst(x, y);
  if (document.startViewTransition) {
    const t = document.startViewTransition(run);
    t.ready.then(() => {
      const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.animate({ clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + rad + "px at " + x + "px " + y + "px)"] },
        { duration: 800, easing: "cubic-bezier(.2,.8,.2,1)", pseudoElement: "::view-transition-new(root)" });
    }).catch(() => {});
  } else {
    const s = el("div", "ui-sweep"); s.addEventListener("animationend", () => s.remove()); document.body.append(s); run();
  }
}
function kbd(e) {
  const i = segs.indexOf(document.activeElement); if (i < 0) return;
  let n = -1;
  if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % 3;
  else if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i + 2) % 3;
  else if (e.key === "Home") n = 0; else if (e.key === "End") n = 2; else return;
  e.preventDefault(); segs[n].focus(); setUI(segs[n].dataset.ui, segs[n]);
}

/* ---- build the controls ---- */
function build() {
  const app = document.getElementById("app"); if (!app) return;
  const bar = el("div", "ui-bar");
  sw = el("div", "ui-switch"); sw.setAttribute("role", "radiogroup"); sw.setAttribute("aria-label", "Interface style");
  sw.append(el("span", "ui-thumb"));
  segs = UIS.map((u) => {
    const b = el("button", "ui-seg", u[1]); b.type = "button"; b.setAttribute("role", "radio"); b.dataset.ui = u[0];
    b.addEventListener("click", () => setUI(u[0], b)); sw.append(b); return b;
  });
  sw.addEventListener("keydown", kbd);
  cbtn = el("button", "ibtn ui-cbtn", "🎨"); cbtn.type = "button"; cbtn.setAttribute("aria-label", "Themes and colors"); cbtn.setAttribute("aria-expanded", "false");
  card = el("div", "ui-card glass dark"); card.hidden = true;
  card.append(el("h3", null, "Themes"));
  const dr = el("div", "ui-dots");
  THEMES.forEach((t) => {
    const d = el("button", "ui-dot"); d.type = "button"; d.dataset.t = t[0]; d.setAttribute("aria-label", t[0] + " theme");
    d.style.background = "linear-gradient(135deg," + t[1] + "," + t[2] + " 60%," + t[3] + ")";
    d.addEventListener("click", () => setTheme(t[0])); dr.append(d); dots.push(d);
  });
  card.append(dr, el("h3", null, "Colors"));
  const ir = el("div", "ui-inputs");
  [["--a", "Accent 1"], ["--b", "Accent 2"], ["--c", "Accent 3"], ["--bg", "Background"]].forEach((p) => {
    const w = el("label", "ui-in"), i = el("input"); i.type = "color"; i.setAttribute("aria-label", p[1]);
    i.addEventListener("input", () => setColor(p[0], i.value)); w.append(i, el("span", null, p[1])); ir.append(w); inputs[p[0]] = i;
  });
  const rs = el("button", "ui-reset", "Reset"); rs.type = "button";
  rs.addEventListener("click", () => { clearCustom(); sync(); });
  card.append(ir, el("div", "ui-prev"), rs);
  bar.append(sw, cbtn, card);
  app.insertBefore(bar, app.firstChild);
  const close = () => { card.hidden = true; cbtn.setAttribute("aria-expanded", "false"); };
  cbtn.addEventListener("click", () => { card.hidden = !card.hidden; cbtn.setAttribute("aria-expanded", String(!card.hidden)); sync(); });
  document.addEventListener("pointerdown", (e) => { if (!card.hidden && !card.contains(e.target) && !cbtn.contains(e.target)) close(); }, { passive: true });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
  sync();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();
