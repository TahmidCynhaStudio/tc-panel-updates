/* Tahmid Cynha Motion Toolkit - panel logic.
   One panel for every client: presets read the ACTIVE CLIENT (brand kit), text looks come from the Looks library,
   icons from the built-in set, "My icons" (pasted SVG/PNG) or the client's icon folder. */
(function () {
  "use strict";
  var cep = window.__adobe_cep__;
  var nodeReq = (window.cep_node && window.cep_node.require) || (typeof window.require === "function" ? window.require : null);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uid(p) { return (p || "x") + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
  function escHTML(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function store(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { toast("Could not save (storage full?)", "err"); } }
  function load(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }

  /* ================= clients (brand kits) ================= */
  var DEFAULT_KITS = [
    { id: "tc", name: "Tahmid Cynha", primary: "#8444F3", secondary: "#FFFFFF", accent: "#A97BFF", text: "#FFFFFF", onPrimary: "#FFFFFF", dark: "#1A0F2E", card: "#FFFFFF", pin: "#8444F3", grad1: "#A97BFF", grad2: "#8444F3", gradAngle: 90, fontDisplay: "Montserrat-ExtraBold", fontBody: "Montserrat-SemiBold" }
  ];
  /* sample clients shipped in older versions: removed on start unless someone edited them */
  var OLD_SAMPLE_KITS = [
    { id: "leonard", name: "Leonard Investments", primary: "#23A9E1", secondary: "#FFFFFF", accent: "#2ECC71", text: "#FFFFFF", onPrimary: "#FFFFFF", dark: "#0F2230", card: "#FFFFFF", pin: "#E53935", grad1: "#23A9E1", grad2: "#7FD3F7", gradAngle: 90, fontDisplay: "Poppins-ExtraBoldItalic", fontBody: "Poppins-Bold" },
    { id: "chapman", name: "Chapman Estates", primary: "#CBA62E", secondary: "#000000", accent: "#22E35C", text: "#FFFFFF", onPrimary: "#000000", dark: "#000000", card: "#FFFDF0", pin: "#E53935", grad1: "#F5DC5A", grad2: "#CBA62E", gradAngle: 90, fontDisplay: "HelveticaNeue-Bold", fontBody: "HelveticaNeue-Medium" },
    { id: "pime", name: "Pime Investments", primary: "#6F7D58", secondary: "#6A4F48", accent: "#FFFFFF", text: "#FFFFFF", onPrimary: "#FFFFFF", dark: "#3B2A25", card: "#DCD2C8", pin: "#E53935", grad1: "#6F7D58", grad2: "#A9B98F", gradAngle: 90, fontDisplay: "Montserrat-BlackItalic", fontBody: "Montserrat-SemiBold" }
  ];
  var KIT_FIELDS = [
    ["name", "Client name", "text"],
    ["primary", "Primary (boxes, big text)", "color"], ["secondary", "Secondary", "color"], ["accent", "Accent (pills)", "color"],
    ["text", "Text colour", "color"], ["onPrimary", "Text on primary box", "color"], ["dark", "Dark (hook box)", "color"],
    ["card", "Card background", "color"], ["pin", "Map pin", "color"],
    ["grad1", "Client gradient start", "color"], ["grad2", "Client gradient end", "color"], ["gradAngle", "Gradient angle", "range", 0, 360, 5],
    ["fontDisplay", "Display font (titles)", "font"], ["fontBody", "Body font (captions)", "font"], ["fontHand", "Handwriting font (doodle text)", "font"], ["logo", "Logo file (path, for Logo outro / watermark)", "text"]
  ];
  var LS = { favs: "tc.favs.v1", recent: "tc.recent.v1", prefs: "tc.prefs.v1", kits: "tc.kits.v2", active: "tc.active.v2", looks: "tc.looks.v1", icons: "tc.myicons.v1", mine: "tc.mypresets.v1", defs: "tc.carddefaults.v1" };
  var kits = load(LS.kits), active = localStorage.getItem(LS.active);
  if (!Array.isArray(kits) || !kits.length) { kits = clone(DEFAULT_KITS); }
  function kitById(id) { for (var i = 0; i < kits.length; i++) { if (kits[i].id === id) { return kits[i]; } } return null; }
  if (!kitById(active)) { active = kits[0].id; }
  function kit() { return kitById(active) || kits[0]; }
  function saveKits() { store(LS.kits, kits); localStorage.setItem(LS.active, active); }

  /* ================= gradient looks ================= */
  var DEFAULT_LOOKS = [
    { id: "amber", name: "TC Amber", stops: ["#FFF1C1", "#FFC23A", "#FF7A00"], angle: 90, glow: true, proGlow: true, glowRadius: 28, glowIntensity: 1, glowThreshold: 45 },
    { id: "lime", name: "Lime Glow", stops: ["#F6FFC2", "#D7FF3B", "#A4E000"], angle: 90, glow: true, proGlow: true, halo: true, haloColor: "#C8FF2E", glowRadius: 28, glowIntensity: 1.1, glowThreshold: 40 },
    { id: "green", name: "Toxic Green", stops: ["#EAFFDC", "#5BFF4F", "#16B82A"], angle: 90, glow: true, glowRadius: 35, glowIntensity: 1.2, glowThreshold: 40 },
    { id: "insta", name: "Insta Pop", stops: ["#FFD84D", "#FF4FA0", "#A35BFF"], angle: 0, glow: true, glowRadius: 18, glowIntensity: 0.7, glowThreshold: 50 },
    { id: "ice", name: "Ice Blue", stops: ["#FFFFFF", "#9AD8FF", "#2F7BFF"], angle: 90, glow: true, glowRadius: 28, glowIntensity: 1, glowThreshold: 45 },
    { id: "gold", name: "Gold", stops: ["#FFF6C2", "#F5C842", "#B07A12"], angle: 90, glow: false },
    { id: "fire", name: "Fire", stops: ["#FFE66B", "#FF8A00", "#FF2D55"], angle: 90, glow: true, glowRadius: 25, glowIntensity: 1, glowThreshold: 45 },
    { id: "chrome", name: "Chrome", stops: ["#FFFFFF", "#9AA3AE", "#F4F6F8"], angle: 90, glow: false, extrude: true, extrudeColor: "#1B1D22" },
    { id: "neonred", name: "Neon Red", stops: ["#FFC2C2", "#FF3030", "#D10000"], angle: 90, glow: true, neon: true, glowRadius: 25, glowIntensity: 1.3, glowThreshold: 35 },
    { id: "whiteglow", name: "White Glow", stops: ["#FFFFFF", "#FFFFFF"], angle: 90, glow: true, glowRadius: 22, glowIntensity: 0.7, glowThreshold: 60 },
    { id: "cyan", name: "Electric Cyan", stops: ["#E6FFFF", "#3DF2FF", "#0091FF"], angle: 90, glow: true, proGlow: true, glowRadius: 26, glowIntensity: 1.1, glowThreshold: 40 },
    { id: "pink", name: "Hot Pink", stops: ["#FFE0F0", "#FF4FB8", "#C2008A"], angle: 90, glow: true, neon: true, glowRadius: 24, glowIntensity: 1.1, glowThreshold: 40 },
    { id: "sunset", name: "Sunset", stops: ["#FFE29A", "#FF8A3D", "#FF3D6E"], angle: 0, glow: true, glowRadius: 20, glowIntensity: 0.8, glowThreshold: 50 },
    { id: "goldshine", name: "Gold Shine", stops: ["#FFF6C2", "#F5C842", "#B07A12"], angle: 90, glow: true, shine: true, glowRadius: 14, glowIntensity: 0.6, glowThreshold: 60 }
  ];
  var looks = load(LS.looks);
  if (!Array.isArray(looks) || !looks.length) { looks = clone(DEFAULT_LOOKS); }
  (function migrate() {
    var have = {}, changed = false;
    looks = looks.filter(function (l) { var keep = !(l.id === "purple" && l.name === "TC Purple"); if (!keep) { changed = true; } return keep; });
    looks.forEach(function (l) { have[l.id] = 1; });
    DEFAULT_LOOKS.forEach(function (l) { if (!have[l.id]) { looks.push(clone(l)); changed = true; } });
    if (changed) { store(LS.looks, looks); }
    if (Array.isArray(kits) && !localStorage.getItem("tc.samples.gone")) {
      var same = function (k, d) { return Object.keys(d).every(function (f) { return String(k[f]) === String(d[f]); }); };
      var n0 = kits.length;
      kits = kits.filter(function (k) { return !OLD_SAMPLE_KITS.some(function (d) { return d.id === k.id && same(k, d); }); });
      if (!kits.length) { kits = clone(DEFAULT_KITS); }
      if (!kitById(active)) { active = kits[0].id; }
      if (kits.length !== n0) { store(LS.kits, kits); localStorage.setItem(LS.active, active); }
      localStorage.setItem("tc.samples.gone", "1");
    }
    (kits || []).forEach(function (k) { if (k.id === "tc" && (String(k.primary).toUpperCase() === "#FFA51F" || String(k.primary).toUpperCase() === "#F7B72D")) { var d = DEFAULT_KITS[0]; ["primary", "accent", "onPrimary", "dark", "pin", "grad1", "grad2"].forEach(function (f) { k[f] = d[f]; }); store(LS.kits, kits); } });
  })();
  var pickedLook = looks[0].id;
  function saveLooks() { store(LS.looks, looks); }
  function kitLook() { var k = kit(); return { id: "kit", name: "Client gradient (" + k.name + ")", stops: [k.grad1, k.grad2], angle: k.gradAngle, glow: false }; }
  function lookById(id) { if (id === "kit") { return kitLook(); } for (var i = 0; i < looks.length; i++) { if (looks[i].id === id) { return looks[i]; } } return null; }
  function lookCSS(lk) {
    var st = (lk.stops || ["#FFFFFF", "#FFFFFF"]).slice(0), mid = st[Math.floor(st.length / 2)];
    if (st.length === 1) { st.push(st[0]); }
    var f = [];
    if (lk.extrude) { f.push("drop-shadow(2px 3px 0 " + (lk.extrudeColor || "#000") + ")"); }
    if (lk.glow) {
      var r = Math.max(2, (lk.glowRadius || 30) / 4), a = Math.min(1, 0.35 + (lk.glowIntensity || 1) * 0.35);
      f.push("drop-shadow(0 0 " + r.toFixed(1) + "px " + rgba(mid, a) + ")");
      if (lk.neon || lk.proGlow) { f.push("drop-shadow(0 0 " + (r * 3).toFixed(1) + "px " + rgba(mid, a * 0.7) + ")"); }
      if (lk.halo) { f.push("drop-shadow(0 0 " + (r * 2).toFixed(1) + "px " + rgba(lk.haloColor || mid, 0.8) + ")"); }
    }
    return "background-image:linear-gradient(" + (90 + Number(lk.angle || 0)) + "deg," + st.join(",") + ");" + (f.length ? "filter:" + f.join(" ") + ";" : "");
  }

  /* ================= colour helpers ================= */
  function normHex(h) { h = String(h || "").trim(); if (h[0] !== "#") { h = "#" + h; } if (/^#[0-9a-f]{3}$/i.test(h)) { h = "#" + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; } return /^#[0-9a-f]{6}$/i.test(h) ? h.toUpperCase() : null; }
  function rgba(h, a) { h = normHex(h) || "#FFFFFF"; var n = parseInt(h.slice(1), 16); return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  function mixHex(a, b) { a = normHex(a) || "#FFFFFF"; b = normHex(b) || "#FFFFFF"; var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), o = "#", s; for (s = 16; s >= 0; s -= 8) { o += ("0" + Math.round(((x >> s & 255) + (y >> s & 255)) / 2).toString(16)).slice(-2); } return o.toUpperCase(); }
  function applyTheme() {
    var k = kit();
    document.documentElement.style.setProperty("--client", k.primary);
    $("#kitDots").innerHTML = k.avatar ? '<img class="kav" src="' + k.avatar + '" alt="">' : "";
  }

  /* ================= After Effects bridge ================= */
  var hostReady = false;
  function esc(s) { return s.replace(/[\u007f-￿]/g, function (c) { return "\\u" + ("000" + c.charCodeAt(0).toString(16)).slice(-4); }); }
  function evalHost(code, cb) { if (!cep) { cb && cb("PREVIEW"); return; } cep.evalScript(code, function (r) { cb && cb(r); }); }
  function extPath() {
    var p = decodeURI(cep.getSystemPath("extension"));
    return /^Win/i.test(navigator.platform) ? p.replace(/^file:\/{3}/, "") : p.replace(/^file:\/{2}/, "");
  }
  function ensureHost(cb) {
    if (!cep || hostReady) { cb(); return; }
    evalHost("typeof TC", function (r) {
      if (r === "object") { hostReady = true; cb(); return; }
      var f = (extPath() + "/jsx/host.jsx").replace(/\\/g, "/");
      evalHost('$.evalFile(new File("' + f.replace(/"/g, '\\"') + '"));typeof TC', function (r2) {
        hostReady = r2 === "object";
        if (!hostReady) { toast("Could not load jsx/host.jsx: " + r2, "err"); }
        cb();
      });
    });
  }
  function run(name, payload, done) {
    payload = payload || {};
    payload.kit = kit();
    if (!cep) { toast("Preview mode: “" + name + "” runs inside After Effects.", "ok"); if (done) { done(""); } return; }
    ensureHost(function () {
      evalHost("TC.run(" + JSON.stringify(name) + "," + esc(JSON.stringify(payload)) + ")", function (r) {
        r = r == null ? "" : String(r);
        if (r === "EvalScript error.") { r = "ERR: script error (is a composition open?)"; }
        if (/^ERR:/.test(r)) { toast(r.replace(/^ERR:\s*/, ""), "err"); }
        else if (done) { done(r); }
        else { toast(r || "Done", "ok"); }
      });
    });
  }
  var toastT;
  function toast(msg, kind) {
    var t = $("#toast");
    t.textContent = msg; t.className = "toast " + (kind || "");
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = "toast"; }, 6000);
  }
  // two-step confirm on a button (no browser dialogs inside After Effects)
  function confirmBtn(btn, fn) {
    if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; fn(); return; }
    btn.dataset.label = btn.textContent; btn.dataset.armed = "1"; btn.textContent = "Click again";
    setTimeout(function () { if (btn.dataset.armed) { delete btn.dataset.armed; btn.textContent = btn.dataset.label; } }, 3000);
  }

  /* ================= form builder ================= */
  var ANIM = ["pop", "slide", "fade", "blur", "letters", "type", "words", "flicker", "none"];
  var OUT = ["none", "fade", "pop"];
  var COMMON = [["anim", "Animation in", "sel", ANIM], ["out", "Animation out", "sel", OUT], ["speed", "In speed (s)", "range", 0.15, 1.2, 0.05], ["dur", "Duration (s)", "range", 0.5, 8, 0.25]];
  var FINISH = [["look", "Gradient look", "look"], ["shadow", "Drop shadow", "tog"]];

  var PRESETS = {
    caption: { title: "Caption", hint: "Subtitle-style line.", fields: [["text", "Text", "area"], ["size", "Size", "range", 30, 120, 1], ["y", "Height % from top", "range", 5, 95, 1], ["color", "Text colour", "color", "text"], ["caps", "ALL CAPS", "tog"], ["bar", "Box behind", "tog"], ["barOpacity", "Box opacity", "range", 10, 100, 5]].concat(COMMON, FINISH),
      def: { text: "This is a 3 bedroom house", size: 64, y: 62, bar: false, barOpacity: 60, anim: "pop", speed: 0.35, dur: 2 } },
    banner: { title: "Skewed banner", hint: "One line per row, each in its own slanted box.", fields: [["text", "Lines", "area"], ["size", "Size", "range", 30, 120, 1], ["y", "First line height %", "range", 5, 95, 1], ["skew", "Box skew", "range", -30, 30, 1], ["round", "Box corner", "range", 0, 40, 1], ["color", "Text colour", "color", "onPrimary"], ["caps", "ALL CAPS", "tog"]].concat(COMMON, FINISH),
      def: { text: "THIS PROPERTY\nGENERATES\n£1,000/MONTH", size: 60, y: 55, skew: -14, round: 0, caps: true, anim: "slide", speed: 0.4, dur: 3 } },
    headline: { title: "Duo headline", hint: "White line on top, glowing gradient line under it (HOW TO / USE AI).", fields: [["top", "Top line", "text"], ["bottom", "Bottom line (gradient)", "text"], ["size", "Size", "range", 40, 240, 2], ["ratio", "Top line size %", "range", 40, 110, 1], ["y", "Height %", "range", 5, 95, 1], ["topColor", "Top line colour", "color", "text"], ["topGlow", "Soft glow on top line", "tog"], ["caps", "ALL CAPS", "tog"], ["look", "Bottom line look", "look"], ["anim", "Animation in", "sel", ANIM], ["stagger", "Delay 2nd line (s)", "range", 0, 0.6, 0.02], ["out", "Animation out", "sel", OUT], ["speed", "In speed (s)", "range", 0.15, 1.2, 0.05], ["dur", "Duration (s)", "range", 0.5, 8, 0.25], ["shadow", "Drop shadow", "tog"]],
      def: { top: "HOW TO", bottom: "USE AI", size: 110, ratio: 72, y: 45, topGlow: true, caps: true, look: "lime", anim: "pop", stagger: 0.12, speed: 0.35, dur: 2.5 } },
    twoTier: { title: "Big + small", hint: "Huge number or word with a small line under it.", fields: [["big", "Big text", "text"], ["small", "Small text", "text"], ["size", "Size", "range", 60, 260, 2], ["y", "Height %", "range", 5, 95, 1], ["color", "Big text colour", "color", "primary"], ["caps", "ALL CAPS", "tog"]].concat(COMMON, FINISH),
      def: { big: "£11,940", small: "a year", size: 130, y: 50, anim: "letters", speed: 0.4, dur: 2.5 } },
    kinetic: { title: "Kinetic word", hint: "Big word with small words tucked top-left and bottom-right.", fields: [["small1", "Small top-left", "text"], ["big", "Big word", "text"], ["small2", "Small bottom-right", "text"], ["size", "Size", "range", 60, 300, 2], ["y", "Height %", "range", 5, 95, 1], ["color", "Big word colour", "color", "primary"], ["caps", "ALL CAPS", "tog"]].concat(COMMON, FINISH),
      def: { small1: "this is", big: "THINK", small2: "a prime example", size: 150, y: 22, caps: true, anim: "letters", speed: 0.45, dur: 2.5 } },
    neon: { title: "Neon box", hint: "Word in a glowing outline box that flickers on (FAKE).", fields: [["text", "Text", "text"], ["color", "Neon colour", "color"], ["textWhite", "White text", "tog"], ["size", "Size", "range", 30, 200, 2], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["round", "Corner", "range", 0, 60, 1], ["fillOpacity", "Box fill %", "range", 0, 60, 1], ["wide", "Extra wide glow", "tog"], ["caps", "ALL CAPS", "tog"]].concat(COMMON),
      def: { text: "FAKE", color: "#FF3030", size: 90, x: 50, y: 45, round: 8, fillOpacity: 12, wide: true, caps: true, anim: "flicker", speed: 0.4, dur: 2 } },
    hook: { title: "Hook title", hint: "Question at the top in a dark rounded box.", fields: [["text", "Text", "area"], ["size", "Size", "range", 24, 90, 1], ["y", "Height %", "range", 3, 60, 1], ["color", "Box colour", "color", "dark"]].concat(COMMON),
      def: { text: "Best property\ninvestment strategy?", size: 44, y: 14, anim: "pop", speed: 0.35, dur: 3 } },
    pill: { title: "Pill tag", hint: "Small rounded label for one word.", fields: [["text", "Text", "text"], ["size", "Size", "range", 18, 80, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["color", "Pill colour", "color", "accent"]].concat(COMMON),
      def: { text: "only", size: 34, x: 50, y: 50, anim: "pop", speed: 0.3, dur: 2 } },
    list: { title: "List / checklist", hint: "One item per line, revealed one by one.", fields: [["title", "Title (optional)", "text"], ["items", "Items", "area"], ["bullet", "Bullet", "sel", ["✓ ", "◆ ", "● ", "— ", ""]], ["align", "Align", "sel", ["center", "left", "right"]], ["bars", "Bar behind each", "tog"], ["size", "Size", "range", 24, 90, 1], ["x", "X %", "range", 0, 100, 1], ["y", "First item Y %", "range", 5, 95, 1], ["stagger", "Gap between items (s)", "range", 0.1, 1.5, 0.05], ["color", "Title colour", "color", "primary"], ["caps", "ALL CAPS", "tog"]].concat(COMMON, [["shadow", "Drop shadow", "tog"]]),
      def: { title: "", items: "Capital growth\nCash flow\nHands-off", bullet: "✓ ", align: "center", size: 44, x: 50, y: 40, stagger: 0.4, anim: "type", speed: 0.4, dur: 4 } },
    funnel: { title: "Funnel", hint: "Stacked glowing trapezoids (VIEWS / FOLLOWS / SALES).", fields: [["items", "Rows", "area"], ["c1", "Row 1 colour", "color"], ["c2", "Row 2 colour", "color"], ["c3", "Row 3 colour", "color"], ["size", "Size", "range", 30, 120, 1], ["width", "Width", "range", 3, 12, 0.5], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["glow", "Glow", "tog"], ["textGlow", "Text glow", "tog"], ["caps", "ALL CAPS", "tog"], ["stagger", "Row delay (s)", "range", 0, 0.6, 0.02], ["anim", "Animation in", "sel", ANIM], ["speed", "In speed (s)", "range", 0.15, 1.2, 0.05], ["dur", "Duration (s)", "range", 0.5, 8, 0.25]],
      def: { items: "VIEWS\nFOLLOWS\nSALES", c1: "#2F7BFF", c2: "#8444F3", c3: "#22C55E", size: 60, width: 7, x: 50, y: 50, glow: true, textGlow: true, caps: true, stagger: 0.15, anim: "pop", speed: 0.35, dur: 3 } },
    counter: { title: "Number counter", hint: "Counts up to the value. Change the number later on the “Count” effect.", fields: [["label", "Small label above (optional)", "text"], ["prefix", "Prefix", "text"], ["value", "Value", "text"], ["suffix", "Suffix", "text"], ["from", "Count from", "num"], ["decimals", "Decimals", "sel", ["0", "1", "2"]], ["commas", "Thousand commas", "tog"], ["countDur", "Count time (s)", "range", 0.2, 3, 0.1], ["style", "Style", "sel", ["plain", "box", "blur"]], ["skew", "Box skew", "range", -30, 30, 1], ["size", "Size", "range", 50, 260, 2], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["color", "Number colour", "color", "primary"], ["anim", "Animation in", "sel", ANIM], ["out", "Animation out", "sel", OUT], ["dur", "Duration (s)", "range", 0.5, 8, 0.25]].concat(FINISH),
      def: { prefix: "£", value: "107,000", suffix: "", from: 0, decimals: "0", commas: true, countDur: 0.9, style: "plain", skew: -14, size: 120, x: 50, y: 50, anim: "pop", dur: 3 } },
    icon: { title: "Icon options", hint: "Pick an icon above, set the look, then add it.", fields: [["badge", "Badge", "sel", ["square", "circle", "none"]], ["size", "Size", "range", 40, 400, 2], ["bgColor", "Badge colour", "color", "primary"], ["glyphColor", "Icon colour", "color", "onPrimary"], ["keepColors", "Keep original colours (my icons)", "tog"], ["filled", "Filled (built-in)", "tog"], ["weight", "Line weight (built-in)", "range", 2, 16, 1], ["border", "Badge border", "tog"], ["borderColor", "Border colour", "color", "secondary"], ["tint", "Tint PNG files", "tog"], ["glow", "Glow", "tog"], ["shadow", "Drop shadow", "tog"], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1]].concat(COMMON),
      def: { badge: "square", size: 150, keepColors: false, filled: false, weight: 8, x: 50, y: 55, anim: "pop", speed: 0.35, dur: 2 },
      buttons: [["Add icon", "addIcon"], ["Badge selected layers", "badgeSelected", "ghost"]] },
    card: { title: "Card background", hint: "Full-screen card for numbers/checklists.", fields: [["style", "Style", "sel", ["glow", "paper", "solid"]], ["bg", "Card colour", "color", "card"], ["glowColor", "Glow colour", "color", "primary"], ["shade", "Paper shade", "color", "secondary"], ["anim", "Animation in", "sel", ["fade", "slide", "none"]], ["dur", "Duration (s)", "range", 0.5, 10, 0.25]],
      def: { style: "glow", anim: "fade", dur: 3 } },
    cta: { title: "Link below (CTA)", hint: "Ending call-to-action with a bouncing arrow.", fields: [["text", "Text", "area"], ["size", "Size", "range", 50, 220, 2], ["y", "Height %", "range", 5, 95, 1], ["color", "Text colour", "color", "primary"], ["caps", "ALL CAPS", "tog"], ["outline", "Outline", "tog"], ["arrow", "Arrow", "tog"], ["anim", "Animation in", "sel", ANIM], ["dur", "Duration (s)", "range", 0.5, 8, 0.25]].concat(FINISH),
      def: { text: "LINK\nBELOW", size: 120, y: 58, caps: true, arrow: true, anim: "letters", dur: 3 } },
    follow: { title: "Follow button", hint: "Button that gets “clicked” and switches text + colour.", fields: [["before", "Before", "text"], ["after", "After", "text"], ["clickAt", "Click at (s)", "range", 0.2, 3, 0.05], ["afterColor", "After colour", "color", "primary"], ["size", "Size", "range", 20, 90, 1], ["y", "Height %", "range", 5, 95, 1], ["dur", "Duration (s)", "range", 0.5, 8, 0.25]],
      def: { before: "FOLLOW", after: "FOLLOWING", clickAt: 0.9, size: 42, y: 70, dur: 2.5 } },
    pin: { title: "Map pin + label", hint: "Pin drops in, area name types on under it.", fields: [["label", "Label", "text"], ["color", "Pin colour", "color", "pin"], ["size", "Pin size", "range", 30, 200, 2], ["labelSize", "Label size", "range", 20, 120, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["caps", "ALL CAPS", "tog"], ["anim", "Label animation", "sel", ANIM], ["dur", "Duration (s)", "range", 0.5, 8, 0.25]].concat(FINISH),
      def: { label: "NORTH EAST", size: 70, labelSize: 48, x: 50, y: 30, caps: true, anim: "letters", dur: 2.5 } },
    handwrite: { title: "Handwritten text", hint: "Writes itself on, letter by letter, like a pen. One line per row. Start a line with <b>_</b> to underline it, <b>+</b> for bigger, <b>-</b> for smaller.", fields: [["text", "Lines", "area"], ["font", "Handwriting font (empty = client)", "font"], ["size", "Size", "range", 24, 200, 1], ["cps", "Writing speed (letters/s)", "range", 4, 40, 1], ["gap", "Pause between lines (s)", "range", 0, 1, 0.02], ["align", "Align", "sel", ["left", "center", "right"]], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["tilt", "Tilt", "range", -20, 20, 1], ["color", "Ink colour", "color", "text"], ["boil", "Hand-drawn wobble (boil)", "tog"], ["shadow", "Drop shadow", "tog"], ["hold", "Stay on screen after writing (s)", "range", 0.25, 8, 0.25], ["out", "Animation out", "sel", ["none", "fade"]]],
      def: { text: "you must\nhave\n_seen", size: 80, cps: 14, gap: 0.08, align: "left", x: 22, y: 22, tilt: -4, boil: true, hold: 2.5, out: "fade" } },
    doodle: { title: "Doodle options", hint: "Pick a doodle above. It draws itself on. Turn on “Attach to selected” to underline / circle / point at the selected text layer(s).", fields: [["attach", "Attach to selected layers", "tog"], ["color", "Colour", "color", "text"], ["width", "Line width", "range", 2, 30, 1], ["size", "Size (when not attached)", "range", 40, 900, 5], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["rot", "Rotation", "range", -180, 180, 1], ["drawDur", "Draw time (s)", "range", 0.1, 2, 0.05], ["delay", "Delay after text (s)", "range", 0, 3, 0.05], ["boil", "Hand-drawn wobble (boil)", "tog"], ["erase", "Erase itself at the end", "tog"], ["dur", "Duration (s)", "range", 0.5, 10, 0.25]],
      def: { attach: false, width: 7, size: 300, x: 50, y: 50, rot: 0, drawDur: 0.45, delay: 0.3, boil: true, erase: false, dur: 2.5 },
      buttons: [["Add doodle", "doodle"]] },
    srtCaptions: { title: "Auto captions (SRT / transcript)", hint: "Paste an .srt (from Premiere, CapCut, Descript, Whisper…) or click Load .srt file. Plain text without times is spread out from the playhead at the words-per-second speed. Style: <b>plain</b> = the line, <b>word</b> = word-by-word pop, <b>glow</b> = Glow stack per line (big glowing word = the longest word, or mark one with <b>*</b>).", fields: [["text", "SRT or transcript", "area"], ["style", "Style", "sel", ["plain", "word", "glow"]], ["group", "Words at a time (word style)", "range", 1, 4, 1], ["mode", "Make (plain / word)", "sel", ["one", "layers"]], ["maxWords", "Max words on screen (0 = whole line)", "range", 0, 12, 1], ["wps", "Words per second (plain text)", "range", 0.5, 6, 0.1], ["fromPlayhead", "SRT starts at the playhead (else at 0:00)", "tog"], ["font", "Font (empty = client body font)", "font"], ["size", "Size", "range", 24, 160, 1], ["y", "Height % from top", "range", 5, 95, 1], ["color", "Text colour", "color", "text"], ["caps", "ALL CAPS", "tog"], ["bar", "Box behind", "tog"], ["barOpacity", "Box opacity", "range", 10, 100, 5], ["anim", "Animation in", "sel", ANIM], ["speed", "In speed (s)", "range", 0.05, 1, 0.05]].concat(FINISH),
      def: { text: "1\n00:00:00,000 --> 00:00:01,800\nThis is how I made my first\n\n2\n00:00:01,800 --> 00:00:03,500\n£10,000 from property", style: "plain", group: 1, mode: "one", maxWords: 3, wps: 2.5, fromPlayhead: false, size: 64, y: 72, caps: true, bar: false, barOpacity: 70, anim: "pop", speed: 0.2 }, buttons: [["Add captions", "srtCaptions"], ["Load .srt file…", "pickSrt", "ghost"]] },
    wordCaptions: { title: "Word-by-word captions", hint: "One text layer that flips through your words, 1–3 at a time, with a pop. Paste the spoken line.", fields: [["text", "Spoken text", "area"], ["group", "Words at a time", "range", 1, 4, 1], ["fit", "Fit to a duration (else words/sec)", "tog"], ["wps", "Words per second", "range", 0.5, 6, 0.1], ["dur", "Total duration (s)", "range", 0.5, 20, 0.25], ["font", "Font (empty = handwriting/body)", "font"], ["size", "Size", "range", 24, 160, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["color", "Text colour", "color", "text"], ["caps", "ALL CAPS", "tog"], ["pop", "Pop on each word", "tog"], ["popFrom", "Pop from scale %", "range", 40, 100, 1], ["boil", "Hand-drawn wobble (boil)", "tog"]].concat(FINISH),
      def: { text: "you must have seen these hand drawn videos everywhere", group: 1, fit: false, wps: 2.6, dur: 3, size: 64, x: 50, y: 70, pop: true, popFrom: 75 } },
    impact: { title: "Impact frame", hint: "2–4 frame black-and-white flash with speed lines and shake, for a hit or a beat drop. Put the play-head on the hit.", fields: [["frames", "Length (frames)", "range", 1, 12, 1], ["style", "Look", "sel", ["bw", "invert", "tint", "paper"]], ["level", "Threshold (contrast)", "range", 20, 230, 1], ["lines", "Speed lines (0 = none)", "range", 0, 120, 2], ["gapSize", "Empty centre size %", "range", 30, 200, 5], ["lineColor", "Line colour", "color"], ["x", "Centre X %", "range", 0, 100, 1], ["y", "Centre Y %", "range", 0, 100, 1], ["ring", "Shock rings", "tog"], ["ringSize", "Ring size %", "range", 10, 120, 1], ["flicker", "Flicker (invert every frame)", "tog"], ["shake", "Shake", "tog"], ["shakeAmt", "Shake amount", "range", 5, 120, 1]],
      def: { frames: 3, style: "bw", level: 110, lines: 40, gapSize: 100, lineColor: "#000000", x: 50, y: 40, ring: false, ringSize: 45, flicker: true, shake: true, shakeAmt: 30 },
      buttons: [["Add impact frame", "impact"]] },
    glowStack: { title: "Glow stack", hint: "Small words around one big glowing word, each line pops in as it is spoken. Start the big line with <b>*</b>. Small lines above it hug its left edge, lines below hug its right edge.", fields: [["text", "Lines (* = big word)", "area"], ["size", "Big word size", "range", 60, 280, 2], ["ratio", "Small words size %", "range", 18, 60, 1], ["gap", "Delay per line (s)", "range", 0, 1.2, 0.05], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["color", "Big word colour", "color", "primary"], ["smallColor", "Small words colour", "color", "text"], ["caps", "Big word ALL CAPS", "tog"], ["look", "Big word glow look", "look"], ["bigAnim", "Big word in", "sel", ["blur", "pop", "letters", "fade", "slide", "flicker"]], ["smallAnim", "Small words in", "sel", ["type", "words", "fade", "pop", "blur"]], ["speed", "In speed (s)", "range", 0.15, 1.2, 0.05], ["dur", "Duration (s)", "range", 0.5, 10, 0.25], ["out", "Animation out", "sel", OUT], ["shadow", "Drop shadow", "tog"]],
      def: { text: "If the\n*Prospects\nmeet you", size: 140, ratio: 32, gap: 0.3, x: 50, y: 30, caps: false, look: "lime", bigAnim: "blur", smallAnim: "type", speed: 0.35, dur: 3, out: "fade", shadow: true } },
    liquidGlass: { title: "Liquid glass", hint: "Apple-style liquid glass: the video behind is blurred and slightly magnified, with a soft tint, a bright rim and a sheen. Use it as a pill, card or circle, with a label, or turn on “Behind selected layer” to put it behind a text/icon. Move or scale it with the “Glass Control” null.", fields: [["attach", "Behind selected layer", "tog"], ["pad", "Padding (behind layer)", "range", 0, 120, 1], ["shape", "Shape", "sel", ["pill", "card", "circle"]], ["w", "Width %", "range", 5, 100, 1], ["h", "Height %", "range", 2, 80, 0.5], ["round", "Corner radius (card)", "range", 0, 200, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["blur", "Frost (blur)", "range", 0, 120, 1], ["refraction", "Lens / refraction", "range", 0, 100, 1], ["light", "Brighten behind", "range", -30, 40, 1], ["tint", "Tint colour", "color"], ["tintOpacity", "Tint strength %", "range", 0, 60, 1], ["rim", "Bright rim", "tog"], ["sheen", "Top sheen", "tog"], ["shadow", "Soft shadow", "tog"], ["text", "Label (optional)", "text"], ["textSize", "Label size", "range", 16, 160, 1], ["textColor", "Label colour", "color", "text"], ["caps", "Label ALL CAPS", "tog"], ["anim", "Animation in", "sel", ["pop", "fade", "none"]], ["speed", "In speed (s)", "range", 0.1, 1.2, 0.05], ["dur", "Duration (s)", "range", 0.5, 20, 0.25], ["out", "Animation out", "sel", OUT]],
      def: { attach: false, pad: 30, shape: "pill", w: 70, h: 9, round: 48, x: 50, y: 50, blur: 40, refraction: 35, light: 10, tint: "#FFFFFF", tintOpacity: 12, rim: true, sheen: true, shadow: true, text: "Liquid glass", textSize: 64, caps: false, anim: "pop", speed: 0.4, dur: 3, out: "fade" }, buttons: [["Add liquid glass", "liquidGlass"]] },
    focusRing: { title: "Glow ring", hint: "Thin glowing circle around a face or object. Turn on “Attach” and select a layer to centre it on that layer.", fields: [["attach", "Attach to selected layer", "tog"], ["size", "Size % of frame", "range", 10, 120, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["color", "Ring colour", "color"], ["width", "Line width", "range", 1, 20, 0.5], ["double", "Second thin ring", "tog"], ["glow", "Glow", "tog"], ["glowSize", "Glow size", "range", 5, 100, 1], ["drift", "Slow breathing", "tog"], ["speed", "In speed (s)", "range", 0.15, 1.5, 0.05], ["dur", "Duration (s)", "range", 0.5, 10, 0.25], ["out", "Animation out", "sel", OUT]],
      def: { attach: false, size: 55, x: 50, y: 35, color: "#FFF4E0", width: 4, double: true, glow: true, glowSize: 30, drift: true, speed: 0.5, dur: 2.5, out: "fade" }, buttons: [["Add glow ring", "focusRing"]] },
    notify: { title: "Notification bubble", hint: "Small pill message that pops in with a wobble (“Please turn it off”).", fields: [["text", "Text", "text"], ["font", "Font (empty = body)", "font"], ["size", "Size", "range", 14, 90, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["color", "Bubble colour", "color"], ["textColor", "Text colour", "color"], ["opacity", "Bubble opacity", "range", 20, 100, 1], ["gradientBox", "Gradient bubble", "tog"], ["glow", "Glow", "tog"], ["shadow", "Drop shadow", "tog"], ["wobble", "Wobble in", "tog"], ["tilt", "Tilt", "range", -20, 20, 1], ["speed", "In speed (s)", "range", 0.15, 1.2, 0.05], ["dur", "Duration (s)", "range", 0.5, 10, 0.25], ["out", "Animation out", "sel", OUT]],
      def: { text: "Please turn it off", size: 28, x: 62, y: 23, color: "#D9737D", textColor: "#FFFFFF", opacity: 92, gradientBox: true, glow: false, shadow: true, wobble: true, tilt: -4, speed: 0.35, dur: 2.5, out: "pop" } },
    recFrame: { title: "Camera REC frame", hint: "Viewfinder overlay: corner brackets, blinking REC dot, crosshair and optional running timecode.", fields: [["label", "Label", "text"], ["color", "Line colour", "color"], ["dotColor", "Dot colour", "color"], ["margin", "Margin %", "range", 1, 15, 0.5], ["len", "Corner length %", "range", 3, 25, 0.5], ["width", "Line width", "range", 1, 12, 0.5], ["textSize", "Text size", "range", 1, 6, 0.1], ["blink", "Blinking dot", "tog"], ["timecode", "Running timecode", "tog"], ["cross", "Crosshair", "tog"], ["shadow", "Drop shadow", "tog"], ["dur", "Duration (s)", "range", 0.5, 60, 0.5]],
      def: { label: "REC", color: "#FFFFFF", dotColor: "#FF2D2D", margin: 5, len: 9, width: 3, textSize: 2.6, blink: true, timecode: false, cross: true, shadow: false, dur: 5 }, buttons: [["Add REC frame", "recFrame"]] },
    alerts: { title: "Alert bars", hint: "Dark glass bars with an icon that slide in one by one. One bar per line. Start a line with <b>!</b> warning, <b>x</b> cross, <b>v</b> tick, <b>i</b> info (then a space).", fields: [["items", "Bars", "area"], ["icon", "Default icon", "sel", ["!", "x", "v", "i"]], ["color", "Bar colour", "color"], ["dark", "Dark side", "color"], ["textColor", "Text colour", "color"], ["font", "Font (empty = body)", "font"], ["size", "Text size", "range", 14, 80, 1], ["width", "Bar width %", "range", 30, 95, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["stagger", "Delay between bars (s)", "range", 0, 2, 0.05], ["slide", "Slide distance", "range", 0, 400, 5], ["opacity", "Bar opacity", "range", 20, 100, 1], ["glow", "Glow", "tog"], ["dur", "Duration (s)", "range", 0.5, 12, 0.25], ["out", "Animation out", "sel", OUT]],
      def: { items: "! what to say?\nx how it turns to revenue?", icon: "!", color: "#C8102E", dark: "#1B0B0E", textColor: "#FFFFFF", size: 30, width: 62, x: 50, y: 58, stagger: 0.6, slide: 80, opacity: 92, glow: true, dur: 4, out: "fade" }, buttons: [["Add alert bars", "alerts"]] },
    tiles: { title: "Glass icon tiles", hint: "Row of frosted tiles with an icon and a label (PLAN / SHOOT / SCRIPT). One tile per line: <b>LABEL | icon name</b>. Icon names: built-in (pen, camera, document, send, play, mic, chart, money, …) or any of My icons.", fields: [["items", "Tiles", "area"], ["size", "Tile size", "range", 60, 320, 2], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["color", "Glass tint", "color"], ["opacity", "Glass opacity", "range", 20, 100, 1], ["iconColor", "Icon colour", "color"], ["keepColors", "Keep my-icon colours", "tog"], ["textColor", "Label colour", "color"], ["caps", "ALL CAPS labels", "tog"], ["highlight", "Highlight tile # (0 = none)", "range", 0, 8, 1], ["stagger", "Delay between tiles (s)", "range", 0, 1.5, 0.05], ["anim", "Animation in", "sel", ANIM], ["speed", "In speed (s)", "range", 0.15, 1.2, 0.05], ["shadow", "Drop shadow", "tog"], ["dur", "Duration (s)", "range", 0.5, 12, 0.25], ["out", "Animation out", "sel", OUT]],
      def: { items: "PLAN | pen\nSHOOT | camera\nSCRIPT | document", size: 160, x: 50, y: 66, color: "#5A1E14", opacity: 78, iconColor: "#FFFFFF", keepColors: true, textColor: "#FFFFFF", caps: true, highlight: 3, stagger: 0.35, anim: "pop", speed: 0.4, shadow: true, dur: 4, out: "fade" }, buttons: [["Add tiles", "tiles"]] },
    message: { title: "Message bar", hint: "Round avatar + gradient bar + typed message (“value…”). Select a photo / footage layer first to use it as the avatar.", fields: [["text", "Message", "text"], ["font", "Font", "font"], ["size", "Size", "range", 16, 100, 1], ["cps", "Typing speed (letters/s)", "range", 4, 40, 1], ["width", "Bar width %", "range", 30, 95, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["c1", "Bar colour", "color"], ["c2", "Bar dark side", "color"], ["textColor", "Text colour", "color"], ["avatar", "Avatar", "tog"], ["avatarColor", "Avatar colour (no photo)", "color"], ["dots", "Typing dots first", "tog"], ["dotsDur", "Dots time (s)", "range", 0.2, 3, 0.1], ["glow", "Glow", "tog"], ["dur", "Duration (s)", "range", 0.5, 12, 0.25], ["out", "Animation out", "sel", OUT]],
      def: { text: "value...", font: "Georgia-Italic", size: 42, cps: 12, width: 62, x: 54, y: 78, c1: "#7FB83A", c2: "#17240F", textColor: "#FFFFFF", avatar: true, avatarColor: "#D9D9D9", dots: true, dotsDur: 0.8, glow: true, dur: 3, out: "fade" }, buttons: [["Add message bar", "message"]] },
    glitch: { title: "Glitch / RGB split", hint: "Red + cyan copies jump around the text on random frames, with sliced displacement. Use on selected layers, or make new glitch text.", fields: [["newText", "Make new text (else: selected layers)", "tog"], ["text", "Text (new)", "text"], ["size", "Size (new)", "range", 40, 260, 2], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["color", "Text colour", "color", "text"], ["caps", "ALL CAPS", "tog"], ["look", "Look (new)", "look"], ["amount", "Split distance", "range", 2, 60, 1], ["rate", "Glitches per second", "range", 2, 30, 1], ["chance", "How often %", "range", 5, 100, 1], ["slice", "Slice size", "range", 5, 200, 5], ["burst", "Only at start + end", "tog"], ["c1", "Colour A", "color"], ["c2", "Colour B", "color"], ["dur", "Duration (new, s)", "range", 0.5, 10, 0.25]],
      def: { newText: true, text: "GLITCH", size: 130, x: 50, y: 45, caps: true, look: "none", amount: 14, rate: 12, chance: 35, slice: 40, burst: false, c1: "#FF1F4B", c2: "#00E5FF", dur: 2.5 }, buttons: [["Add glitch", "glitch"]] },
    ticker: { title: "Money ticker + chart", hint: "Counter that rolls up, with a chart line drawing itself under it. Edit the number later on the “Count” effect.", fields: [["label", "Small label (optional)", "text"], ["prefix", "Prefix", "text"], ["value", "Value", "text"], ["suffix", "Suffix", "text"], ["from", "Count from", "num"], ["decimals", "Decimals", "sel", ["0", "1", "2"]], ["commas", "Thousand commas", "tog"], ["countDur", "Count time (s)", "range", 0.2, 3, 0.1], ["size", "Number size", "range", 50, 260, 2], ["x", "X %", "range", 0, 100, 1], ["y", "Number Y %", "range", 0, 100, 1], ["color", "Number colour", "color", "primary"], ["look", "Number look", "look"], ["trend", "Chart goes", "sel", ["up", "down"]], ["chartColor", "Chart colour", "color"], ["chartY", "Chart Y %", "range", 0, 100, 1], ["chartW", "Chart width %", "range", 20, 100, 1], ["chartH", "Chart height %", "range", 5, 50, 1], ["points", "Chart points", "range", 3, 20, 1], ["lineW", "Line width", "range", 2, 24, 1], ["area", "Shaded area", "tog"], ["glow", "Chart glow", "tog"], ["anim", "Number in", "sel", ANIM], ["dur", "Duration (s)", "range", 0.5, 10, 0.25], ["out", "Animation out", "sel", OUT]],
      def: { prefix: "£", value: "11,940", suffix: "", from: 0, decimals: "0", commas: true, countDur: 1.2, size: 130, x: 50, y: 40, look: "none", trend: "up", chartColor: "#22E35C", chartY: 62, chartW: 70, chartH: 16, points: 9, lineW: 8, area: true, glow: true, anim: "pop", dur: 3.5, out: "fade" }, buttons: [["Add ticker", "ticker"]] },
    steps: { title: "Progress steps", hint: "Step 1 → 2 → 3: a line fills up and each circle lights up in turn. One step per line.", fields: [["items", "Steps", "area"], ["size", "Circle size", "range", 30, 160, 2], ["labelSize", "Label size %", "range", 20, 80, 1], ["width", "Width %", "range", 20, 95, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["per", "Time per step (s)", "range", 0.1, 2, 0.05], ["color", "Done colour", "color", "primary"], ["baseColor", "Empty colour", "color"], ["numColor", "Number colour", "color", "onPrimary"], ["checks", "Ticks instead of numbers", "tog"], ["caps", "ALL CAPS labels", "tog"], ["glow", "Glow when done", "tog"], ["dur", "Duration (s)", "range", 0.5, 12, 0.25]],
      def: { items: "Plan\nShoot\nEdit\nPost", size: 70, labelSize: 40, width: 78, x: 50, y: 50, per: 0.6, baseColor: "#3A3B44", checks: false, caps: true, glow: true, dur: 4 }, buttons: [["Add steps", "steps"]] },
    social: { title: "Social proof card", hint: "Tweet, Instagram comment, Google review or WhatsApp message that pops in.", fields: [["style", "Style", "sel", ["tweet", "comment", "review", "whatsapp"]], ["dark", "Dark mode", "tog"], ["name", "Name", "text"], ["handle", "Handle", "text"], ["text", "Message", "area"], ["stars", "Stars (review)", "range", 1, 5, 1], ["likes", "Likes", "text"], ["reposts", "Reposts (tweet)", "text"], ["time", "Time", "text"], ["verified", "Verified tick (tweet)", "tog"], ["avatarColor", "Avatar colour", "color", "primary"], ["size", "Text size", "range", 18, 70, 1], ["width", "Width %", "range", 40, 98, 1], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["shadow", "Drop shadow", "tog"], ["anim", "Animation in", "sel", ANIM], ["speed", "In speed (s)", "range", 0.15, 1.2, 0.05], ["dur", "Duration (s)", "range", 0.5, 12, 0.25], ["out", "Animation out", "sel", OUT]],
      def: { style: "tweet", dark: false, name: "Sarah M", handle: "@sarah.invests", text: "This changed how I invest. Wish I'd found it sooner!", stars: 5, likes: "12.4K", reposts: "2,301", time: "9:41 AM", verified: true, size: 34, width: 80, x: 50, y: 50, shadow: true, anim: "pop", speed: 0.4, dur: 3.5, out: "fade" }, buttons: [["Add card", "social"]] },
    beforeAfter: { title: "Before / After", hint: "Select 2 footage layers (the upper one = AFTER). A divider sweeps across; change it later with the “Split” slider.", fields: [["from", "Start at %", "range", 0, 100, 1], ["to", "Sweep to %", "range", 0, 100, 1], ["end", "Settle at %", "range", 0, 100, 1], ["sweep", "Sweep time (s)", "range", 0.2, 4, 0.1], ["color", "Divider colour", "color"], ["width", "Divider width", "range", 1, 20, 1], ["handle", "Round handle", "tog"], ["labels", "BEFORE / AFTER labels", "tog"], ["label0", "Left label", "text"], ["label1", "Right label", "text"], ["labelY", "Label Y %", "range", 0, 100, 1]],
      def: { from: 100, to: 0, end: 50, sweep: 1, color: "#FFFFFF", width: 6, handle: true, labels: true, label0: "BEFORE", label1: "AFTER", labelY: 12 }, buttons: [["Make before / after", "beforeAfter"]] },
    route: { title: "Map route", hint: "A dashed route draws itself from A to B, with pins, labels and a travelling dot. Put it over a map image.", fields: [["label1", "Start label", "text"], ["label2", "End label", "text"], ["x1", "Start X %", "range", 0, 100, 1], ["y1", "Start Y %", "range", 0, 100, 1], ["x2", "End X %", "range", 0, 100, 1], ["y2", "End Y %", "range", 0, 100, 1], ["curve", "Curve", "range", -60, 60, 1], ["draw", "Draw time (s)", "range", 0.2, 4, 0.1], ["color", "Route colour", "color"], ["width", "Line width", "range", 2, 24, 1], ["dashed", "Dashed", "tog"], ["dot", "Travelling dot", "tog"], ["dotColor", "Dot colour", "color"], ["glow", "Glow", "tog"], ["pinSize", "Pin size", "range", 30, 150, 2], ["labelSize", "Label size", "range", 16, 90, 1], ["dur", "Duration (s)", "range", 0.5, 12, 0.25]],
      def: { label1: "LONDON", label2: "MANCHESTER", x1: 30, y1: 68, x2: 66, y2: 30, curve: 25, draw: 1.2, color: "#FFFFFF", width: 8, dashed: true, dot: true, dotColor: "#F7B72D", glow: true, pinSize: 60, labelSize: 38, dur: 3.5 }, buttons: [["Add route", "route"]] },
    highlight: { title: "Highlighter marker", hint: "Select text layer(s): a marker swipes in behind the words, like a highlighter pen.", fields: [["color", "Marker colour", "color"], ["opacity", "Opacity", "range", 20, 100, 1], ["height", "Height %", "range", 20, 100, 1], ["full", "Full height", "tog"], ["pad", "Extra width", "range", 0, 60, 1], ["tilt", "Tilt", "range", -8, 8, 0.5], ["round", "Corner", "range", 0, 40, 1], ["rough", "Rough edge", "tog"], ["delay", "Delay after text (s)", "range", 0, 2, 0.05], ["draw", "Swipe time (s)", "range", 0.1, 1.5, 0.05]],
      def: { color: "#FFE45C", opacity: 85, height: 55, full: false, pad: 14, tilt: -1.5, round: 6, rough: true, delay: 0.15, draw: 0.35 }, buttons: [["Highlight selected", "highlight"]] },
    emoji: { title: "Emoji pop", hint: "Emojis pop in around a point and float up. Paste emojis separated by spaces. Needs a colour-emoji font in After Effects (2023 or newer).", fields: [["items", "Emojis", "text"], ["font", "Emoji font", "font"], ["size", "Size", "range", 30, 300, 2], ["x", "X %", "range", 0, 100, 1], ["y", "Y %", "range", 0, 100, 1], ["spread", "Spread %", "range", 0, 60, 1], ["stagger", "Delay between (s)", "range", 0, 0.6, 0.02], ["float", "Float up", "tog"], ["rise", "Float speed", "range", 0, 200, 5], ["wobble", "Wobble", "range", 0, 30, 1], ["speed", "Pop speed (s)", "range", 0.15, 1, 0.05], ["dur", "Duration (s)", "range", 0.5, 8, 0.25], ["out", "Animation out", "sel", OUT]],
      def: { items: "\uD83D\uDD25 \uD83D\uDCB0 \u2705", font: (/^Win/i.test(navigator.platform) ? "SegoeUIEmoji" : "AppleColorEmoji"), size: 110, x: 50, y: 45, spread: 22, stagger: 0.12, float: true, rise: 40, wobble: 8, speed: 0.35, dur: 2.5, out: "fade" }, buttons: [["Add emojis", "emoji"]] },
    punchZoom: { title: "Punchline zoom", hint: "Smooth push-in at the playhead for the key line, with a short shake. Select the footage layer to zoom only the footage (text stays still).", fields: [["zoom", "Zoom %", "range", 102, 200, 1], ["zoomIn", "Zoom time (s)", "range", 0.05, 1.5, 0.05], ["hold", "Hold (s)", "range", 0.1, 6, 0.1], ["back", "Zoom back out", "tog"], ["x", "Focus X %", "range", 0, 100, 1], ["y", "Focus Y %", "range", 0, 100, 1], ["shake", "Shake on impact", "tog"], ["shakeAmt", "Shake amount", "range", 2, 60, 1]],
      def: { zoom: 125, zoomIn: 0.25, hold: 1.2, back: true, x: 50, y: 40, shake: true, shakeAmt: 12 }, buttons: [["Add punchline zoom", "punchZoom"]] },
    grade: { title: "Colour grade", hint: "One adjustment layer over the whole comp. Lower its opacity to soften. Select the footage layer to grade only below text.", fields: [["look", "Look", "sel", ["teal", "warm", "cool", "clean", "moody", "bw", "client"]], ["amount", "Strength %", "range", 10, 100, 1], ["vignette", "Add vignette", "tog"]],
      def: { look: "teal", amount: 100, vignette: false }, buttons: [["Add grade", "grade"]] },
    logo: { title: "Logo outro / watermark", hint: "Uses the selected logo layer, or the client's logo file (Clients page), or asks for a file.", fields: [["mode", "Type", "sel", ["watermark", "outro"]], ["corner", "Watermark corner", "sel", ["top-right", "top-left", "bottom-right", "bottom-left"]], ["size", "Logo width %", "range", 5, 90, 1], ["opacity", "Watermark opacity", "range", 10, 100, 1], ["margin", "Margin %", "range", 0, 15, 0.5], ["fromHere", "Watermark from playhead", "tog"], ["title", "Outro title (empty = client name)", "text"], ["handle", "Outro handle / website", "text"], ["y", "Outro logo Y %", "range", 10, 90, 1], ["bg", "Outro background", "tog"], ["bgColor", "Background colour", "color", "dark"], ["color", "Title colour", "color", "text"], ["look", "Title look", "look"], ["glow", "Logo glow", "tog"], ["dur", "Outro duration (s)", "range", 0.5, 10, 0.25]],
      def: { mode: "watermark", corner: "top-right", size: 16, opacity: 70, margin: 5, fromHere: false, title: "", handle: "@yourhandle", y: 42, bg: true, look: "none", glow: true, dur: 3 }, buttons: [["Add logo", "logo"], ["Choose logo file…", "pickLogo", "ghost"]] },
    deepGlow: { title: "Deep glow", hint: "Rich, soft glow that spreads far, like the Deep Glow plugin. Uses the real Deep Glow plugin if it is installed, otherwise builds it from stacked glows. Select layers (or nothing = whole comp).", fields: [["radius", "Radius", "range", 5, 300, 1], ["exposure", "Exposure / strength", "range", 0.1, 4, 0.05], ["threshold", "Threshold % (lower = more glows)", "range", 0, 100, 1], ["tint", "Tint the glow", "tog"], ["color", "Tint colour", "color", "primary"], ["quality", "Quality (built-in)", "sel", ["best", "fast"]], ["usePlugin", "Use Deep Glow plugin if installed", "tog"]],
      def: { radius: 60, exposure: 1, threshold: 40, tint: false, quality: "best", usePlugin: true }, buttons: [["Add deep glow", "deepGlow"]] },
    batch: { title: "Batch style", hint: "Select many layers (e.g. all captions): same font, size, colour, look and animation in one click. Each layer animates at its own start.", fields: [["font", "Font (empty = keep)", "font"], ["size", "Font size (0 = keep)", "range", 0, 200, 1], ["setColor", "Change colour", "tog"], ["color", "Colour", "color", "text"], ["caps", "Make ALL CAPS", "tog"], ["look", "Look", "look"], ["shadow", "Drop shadow", "tog"], ["anim", "Animation in", "sel", ANIM], ["speed", "In speed (s)", "range", 0.15, 1.2, 0.05], ["usePlayhead", "Start at playhead (staggered)", "tog"], ["stagger", "Stagger (s)", "range", 0, 1, 0.02], ["out", "Animation out", "sel", OUT]],
      def: { font: "", size: 0, setColor: false, caps: false, look: "none", shadow: false, anim: "pop", speed: 0.35, usePlayhead: false, stagger: 0.1, out: "none" }, buttons: [["Style selected layers", "batch"]] },
    safeZones: { title: "Instagram safe zones", hint: "Guide layer (does not render) showing where the IG buttons cover the video.", fields: [], def: {}, noMine: true }
  };

  function swGrad(st) { st = (st || ["#FFFFFF"]).filter(function (c) { return normHex(c); }); if (st.length < 2) { st = [st[0] || "#FFFFFF", st[0] || "#FFFFFF"]; } return "linear-gradient(135deg," + st.join(",") + ")"; }
  function lookOptions(v) {
    var o = '<option value="none"' + (!v || v === "none" ? " selected" : "") + ">None (plain colour)</option>";
    o += '<option value="kit" data-sw="' + swGrad(kitLook().stops) + '"' + (v === "kit" ? " selected" : "") + ">Client gradient</option>";
    looks.forEach(function (l) { o += '<option value="' + escHTML(l.id) + '" data-sw="' + swGrad(l.stops) + '"' + (l.id === v ? " selected" : "") + ">" + escHTML(l.name) + "</option>"; });
    return o;
  }
  function fieldHTML(pid, f, val) {
    var key = f[0], label = f[1], type = f[2], id = pid + "-" + key, v = val === undefined ? "" : val;
    var attr = 'data-key="' + key + '" data-type="' + type + '" id="' + id + '"';
    if (type === "tog") { return '<label class="tg f"><input type="checkbox" ' + attr + (v ? " checked" : "") + '><span>' + label + "</span></label>"; }
    var inner;
    if (type === "area") { inner = "<textarea " + attr + ' rows="3">' + escHTML(v) + "</textarea>"; }
    else if (type === "sel") { inner = "<select " + attr + ">" + f[3].map(function (o) { return '<option value="' + escHTML(o) + '"' + (String(o) === String(v) ? " selected" : "") + ">" + escHTML(String(o).trim() || "none") + "</option>"; }).join("") + "</select>"; }
    else if (type === "look") { inner = "<select " + attr + ">" + lookOptions(v) + "</select>"; }
    else if (type === "range") { inner = '<div class="rv"><input type="range" ' + attr + ' min="' + f[3] + '" max="' + f[4] + '" step="' + f[5] + '" value="' + v + '"><output>' + v + "</output></div>"; }
    else if (type === "num") { inner = '<input type="number" ' + attr + ' value="' + v + '">'; }
    else if (type === "color") { inner = '<div class="col"><input type="color" value="' + (normHex(v) || "#FFFFFF") + '" tabindex="-1"><input type="text" ' + attr + (f[3] ? ' data-kitkey="' + f[3] + '"' : "") + ' value="' + (v || "") + '" maxlength="7"></div>'; }
    else if (type === "font") { inner = '<input type="text" list="fontList" ' + attr + ' value="' + escHTML(v) + '" spellcheck="false">'; }
    else { inner = '<input type="text" ' + attr + ' value="' + escHTML(v) + '">'; }
    return '<label class="f' + (type === "area" || type === "font" ? " wide" : "") + '"><span>' + label + "</span>" + inner + "</label>";
  }
  function wire(root) {
    $$("input[type=range]", root).forEach(function (r) { if (r.dataset.w) { return; } r.dataset.w = 1; r.addEventListener("input", function () { r.nextElementSibling.textContent = r.value; }); });
    $$(".col", root).forEach(function (box) {
      if (box.dataset.w) { return; } box.dataset.w = 1;
      var pick = box.children[0], txt = box.children[1];
      pick.addEventListener("input", function () { txt.value = pick.value.toUpperCase(); txt.dataset.touched = "1"; txt.dispatchEvent(new Event("change", { bubbles: true })); });
      txt.addEventListener("input", function () { var h = normHex(txt.value); if (h) { pick.value = h; txt.dataset.touched = "1"; } });
      txt.addEventListener("blur", function () { var h = normHex(txt.value); txt.value = h || pick.value.toUpperCase(); });
    });
  }
  function setColor(input, hex) { input.value = hex; input.previousElementSibling.value = normHex(hex) || "#FFFFFF"; }
  function syncKitColors(root, force) {
    var k = kit();
    $$("input[data-kitkey]", root || document).forEach(function (i) {
      if (i.closest("#kitEditor")) { return; }
      if (force || !i.dataset.touched) { setColor(i, k[i.dataset.kitkey] || "#FFFFFF"); delete i.dataset.touched; }
    });
  }
  function readForm(root) {
    var p = {}, k = kit();
    $$("[data-key]", root).forEach(function (el) {
      var key = el.dataset.key, t = el.dataset.type, v;
      if (t === "tog") { v = el.checked; }
      else if (t === "range" || t === "num") { v = parseFloat(el.value); if (isNaN(v)) { v = undefined; } }
      else if (t === "color") { v = normHex(el.value) || (el.dataset.kitkey ? k[el.dataset.kitkey] : "#FFFFFF"); }
      else { v = el.value; }
      p[key] = v;
    });
    var cEl = $('[data-key="color"]', root);
    if (p.color && cEl) { p.useColor = !cEl.dataset.kitkey || p.color.toUpperCase() !== String(k[cEl.dataset.kitkey] || "").toUpperCase(); }
    if (p.decimals !== undefined) { p.decimals = parseInt(p.decimals, 10) || 0; }
    if (p.look !== undefined && p.look !== "none") { p.lookData = lookById(p.look); }
    return p;
  }
  function setForm(root, vals) {
    $$("[data-key]", root).forEach(function (el) {
      var key = el.dataset.key, t = el.dataset.type;
      if (!(key in vals)) { return; }
      var v = vals[key];
      if (t === "tog") { el.checked = !!v; }
      else if (t === "color") { setColor(el, v); el.dataset.touched = "1"; }
      else if (t === "range") { el.value = v; el.nextElementSibling.textContent = v; }
      else if (t === "look") { el.innerHTML = lookOptions(v); }
      else { el.value = v; }
    });
  }
  function refreshLookSelects() { $$('select[data-type="look"]').forEach(function (s) { var v = s.value; s.innerHTML = lookOptions(v); if (!s.value) { s.value = "none"; } }); }

  /* ----- save buttons + "saved" status ----- */
  function saveBar(id) { return '<span class="savebar"><small class="saved" id="saved-' + id + '">All changes saved</small><button class="btn small" data-save>Save</button><button class="btn ghost small" data-saveas>Save as new</button></span>'; }
  function savedNote(id) { var el = $("#saved-" + id); if (!el) { return; } var d = new Date(); el.textContent = "Saved ✓ " + ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2); el.classList.add("flash"); setTimeout(function () { el.classList.remove("flash"); }, 900); }
  var cardDefs = load(LS.defs) || {};
  function cleanVals(el) {
    var vals = readForm(el); delete vals.lookData; delete vals.useColor;
    $$("input[data-kitkey]", el).forEach(function (i) { if (!i.dataset.touched) { delete vals[i.dataset.key]; } });
    return vals;
  }

  /* ----- "My presets": save any form as a named preset (text, colours, look, timing) ----- */
  var mine = load(LS.mine) || {};
  function mineRow(pid) {
    var list = mine[pid] || [];
    return '<span class="lbl">My presets</span>' + list.map(function (m, i) { return '<span class="chip" data-mi="' + i + '">' + escHTML(m.name) + '<i data-del="' + i + '" title="Delete">×</i></span>'; }).join("") +
      '<input type="text" placeholder="Name…" data-mname><button class="btn ghost small" data-msave>Save</button>';
  }

  function presetCard(pid, opts) {
    var P = PRESETS[pid], d = P.def || {}, el = document.createElement("div");
    el.className = "card"; el.dataset.preset = pid;
    var html = '<div class="card-h"><b>' + P.title + '</b><span class="hr"><small class="kitname">' + escHTML(kit().name) + '</small>' + (pid === "safeZones" ? "" : '<button class="star' + (favs.indexOf(pid) >= 0 ? " on" : "") + '" data-star title="Star: keep it on the Starred page">' + (favs.indexOf(pid) >= 0 ? "★" : "☆") + "</button>") + "</span></div>";
    if (PV[pid] && prefs.preview !== false) { html += '<div class="pv" data-pv></div>'; }
    if (P.hint) { html += '<p class="hint">' + P.hint + "</p>"; }
    if (!P.noMine) { html += '<div class="mine">' + mineRow(pid) + "</div>"; }
    if (P.fields.length) { html += '<div class="grid">' + P.fields.map(function (f) { return fieldHTML(pid, f, d[f[0]]); }).join("") + "</div>"; }
    var btns = P.buttons || [[(opts && opts.label) || "Apply", pid]];
    html += '<div class="apply">' + btns.map(function (b) { return '<button class="btn ' + (b[2] || "") + '" data-run="' + b[1] + '">' + b[0] + "</button>"; }).join("") +
      (P.fields.length ? '<button class="btn ghost small" data-savedef title="Save these settings: the card opens like this next time">Save</button><button class="btn ghost small" data-reset title="Back to factory settings + client colours">Reset</button>' : "") + "</div>";
    el.innerHTML = html;
    wire(el);
    if (cardDefs[pid]) { setForm(el, cardDefs[pid]); }
    if ($("[data-pv]", el)) { var pvT; var pvGo = function () { clearTimeout(pvT); pvT = setTimeout(function () { pvRender(el, pid); }, 60); }; el.addEventListener("input", pvGo); el.addEventListener("change", pvGo); el._pv = pvGo; setTimeout(function () { pvRender(el, pid); }, 0); }
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button,.chip,i"); if (!b) { return; }
      if (b.hasAttribute("data-star")) { toggleFav(pid); return; }
      if (b.hasAttribute("data-del")) {
        e.stopPropagation();
        mine[pid].splice(+b.dataset.del, 1); store(LS.mine, mine); $(".mine", el).innerHTML = mineRow(pid); return;
      }
      if (b.classList.contains("chip")) {
        var m = mine[pid][+b.dataset.mi]; syncKitColors(el, true); setForm(el, m.vals);
        $("[data-mname]", el).value = m.name; $("[data-msave]", el).textContent = "Update";
        $$(".chip", el).forEach(function (x) { x.classList.toggle("on", x === b); });
        toast("Loaded “" + m.name + "”. Edit it, then click Update to save the changes.", "ok"); return;
      }
      if (b.hasAttribute("data-savedef")) { cardDefs[pid] = cleanVals(el); store(LS.defs, cardDefs); toast("Saved. “" + P.title + "” will open with these settings next time.", "ok"); return; }
      if (b.hasAttribute("data-msave")) {
        var nm = $("[data-mname]", el).value.trim();
        if (!nm) { toast("Type a name for the preset first", "err"); $("[data-mname]", el).focus(); return; }
        var vals = cleanVals(el);
        mine[pid] = (mine[pid] || []).filter(function (x) { return x.name !== nm; }).concat([{ name: nm, vals: vals }]);
        store(LS.mine, mine); $(".mine", el).innerHTML = mineRow(pid); toast("Saved preset “" + nm + "”", "ok"); return;
      }
      if (b.hasAttribute("data-reset")) {
        if (cardDefs[pid] && !b.dataset.armed) { confirmBtn(b, function () {}); toast("Click Reset again to forget your saved settings for this card", ""); return; }
        if (b.dataset.armed) { delete b.dataset.armed; }
        delete cardDefs[pid]; store(LS.defs, cardDefs);
        var fresh = presetCard(pid, opts); fresh.hidden = el.hidden; el.replaceWith(fresh); syncKitColors(fresh, true); return; }
      if (b.dataset.run) {
        var p = readForm(el);
        if (pid === "funnel") { p.colors = [p.c1, p.c2, p.c3]; }
        if (b.dataset.run === "addIcon") { addIcon(p); return; }
        if (b.dataset.run === "doodle") { var dd = window.TC_DOODLES[pickedDoodle]; p.parts = dd.parts; p.kind = pickedDoodle; p.name = dd.name; if (pickedDoodle === "strike" && !$('[data-key="color"]', el).dataset.touched) { p.color = "#FF2D2D"; } }
        if (b.dataset.run === "tiles") { p.tiles = tileList(p.items); }
        if (b.dataset.run === "handwrite") { p.underParts = window.TC_DOODLES.underline.parts; }
        if (b.dataset.run === "pickSrt") { if (!cep) { toast("Runs inside After Effects. Paste the SRT text here instead.", ""); return; } run("pickSrt", {}, function (r) { if (!r) { return; } var ta = $('[data-key="text"]', el); ta.value = r; ta.dispatchEvent(new Event("input", { bubbles: true })); toast("Loaded " + (r.match(/-->/g) || []).length + " subtitle line(s). Click Add captions.", "ok"); }); return; }
        if (b.dataset.run === "pickLogo") { run("pickLogo", {}, function (r) { if (!r) { return; } kit().logo = r; saveKits(); buildKitEditor(); toast("Logo saved for " + kit().name + ": " + r.split(/[\\/]/).pop(), "ok"); }); return; }
        runPreset(pid, b.dataset.run, p);
      }
    });
    return el;
  }

  /* ================= pages ================= */
  var TEXT_TYPES = [["glowStack", "Glow stack"], ["deepGlow", "Deep glow"], ["glitch", "Glitch"], ["caption", "Caption"], ["banner", "Banner"], ["headline", "Duo headline"], ["twoTier", "Big + small"], ["kinetic", "Kinetic"], ["neon", "Neon box"], ["hook", "Hook"], ["pill", "Pill"], ["list", "List"], ["funnel", "Funnel"]];
  function buildText() {
    var seg = $("#textSeg"), box = $("#textForms");
    seg.innerHTML = TEXT_TYPES.map(function (t, i) { return '<button data-t="' + t[0] + '"' + (i ? "" : ' class="on"') + ">" + t[1] + "</button>"; }).join("");
    TEXT_TYPES.forEach(function (t, i) { var c = presetCard(t[0]); c.hidden = i > 0; box.appendChild(c); });
    seg.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      $$("button", seg).forEach(function (x) { x.classList.toggle("on", x === b); });
      $$(".card", box).forEach(function (c) { c.hidden = c.dataset.preset !== b.dataset.t; });
    });
  }
  function buildNumbers() { $("#numberForms").appendChild(presetCard("counter", { label: "Add counter" })); $("#numberForms").appendChild(presetCard("ticker")); $("#numberForms").appendChild(presetCard("steps")); }
  function tileList(text) {
    return String(text || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      var bits = l.split("|"), label = bits[0].trim(), nm = (bits[1] || "").trim().toLowerCase(), t = { label: label };
      if (nm) {
        var bk = Object.keys(window.TC_ICONS).filter(function (k) { return k.toLowerCase() === nm; })[0];
        if (bk) { t.parts = window.TC_ICONS[bk]; }
        else { var mi = myIcons.filter(function (ic) { return ic.parts && String(ic.name).toLowerCase() === nm; })[0]; if (mi) { t.parts = mi.parts; t.custom = true; } }
        if (!t.parts) { toast("No icon called “" + nm + "”: tile “" + label + "” gets no icon", "err"); }
      }
      return t;
    });
  }
  function buildUI() {
    var box = $("#uiForms"), seg = $("#uiSeg");
    var tabs = [["liquidGlass", "Liquid glass"], ["focusRing", "Glow ring"], ["notify", "Notification"], ["alerts", "Alert bars"], ["tiles", "Glass tiles"], ["message", "Message bar"], ["recFrame", "REC frame"], ["social", "Social proof"], ["beforeAfter", "Before / After"], ["route", "Map route"]];
    seg.innerHTML = tabs.map(function (t, i) { return '<button data-t="' + t[0] + '"' + (i ? "" : ' class="on"') + ">" + t[1] + "</button>"; }).join("");
    tabs.forEach(function (t, i) { var c = presetCard(t[0], { label: "Add" }); c.hidden = i > 0; box.appendChild(c); });
    seg.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      $$("button", seg).forEach(function (x) { x.classList.toggle("on", x === b); });
      $$(".card[data-preset]", box).forEach(function (c) { c.hidden = c.dataset.preset !== b.dataset.t; });
    });
  }
  var pickedDoodle = "underline";
  function buildFx() {
    var box = $("#fxForms"), seg = $("#fxSeg"), grid = $("#doodleGrid");
    var tabs = [["handwrite", "Handwritten"], ["doodle", "Doodles"], ["srtCaptions", "Auto captions"], ["wordCaptions", "Word captions"], ["impact", "Impact frame"], ["highlight", "Highlighter"], ["emoji", "Emoji pop"]];
    seg.innerHTML = tabs.map(function (t, i) { return '<button data-t="' + t[0] + '"' + (i ? "" : ' class="on"') + ">" + t[1] + "</button>"; }).join("");
    tabs.forEach(function (t, i) { var c = presetCard(t[0], { label: "Add" }); c.hidden = i > 0; box.appendChild(c); });
    function paintGrid() {
      grid.innerHTML = Object.keys(window.TC_DOODLES).map(function (k) {
        var d = window.TC_DOODLES[k];
        return '<button data-id="' + k + '" title="' + d.name + '"' + (k === pickedDoodle ? ' class="on"' : "") + ">" + window.tcIconSVG(d.parts, "currentColor", 6) + "</button>";
      }).join("");
      $("#doodlePicked").textContent = window.TC_DOODLES[pickedDoodle].name;
    }
    paintGrid();
    grid.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) { return; } pickedDoodle = b.dataset.id; paintGrid(); });
    seg.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      $$("button", seg).forEach(function (x) { x.classList.toggle("on", x === b); });
      $$(".card[data-preset]", box).forEach(function (c) { c.hidden = c.dataset.preset !== b.dataset.t; });
      $("#doodlePick").hidden = b.dataset.t !== "doodle";
    });
  }
  function buildCards() {
    ["card", "cta", "follow", "pin", "safeZones"].forEach(function (id) { $("#cardForms").appendChild(presetCard(id, { label: id === "safeZones" ? "Add guide layer" : "Add" })); });
  }

  /* ---------------- looks page ---------------- */
  var LOOK_FIELDS = [["name", "Look name", "text"], ["three", "3 colours", "tog"], ["c1", "Colour 1 (top / left)", "color"], ["c2", "Colour 2 (middle)", "color"], ["c3", "Colour 3 (bottom / right)", "color"],
    ["angle", "Direction (0 = left→right, 90 = top→bottom)", "range", 0, 360, 5], ["glow", "Glow", "tog"], ["neon", "Double neon glow", "tog"], ["glowRadius", "Glow size", "range", 5, 90, 1],
    ["glowIntensity", "Glow strength", "range", 0.2, 3, 0.1], ["glowThreshold", "Glow threshold (lower = more glow)", "range", 0, 100, 1], ["proGlow", "Pro glow (tight + wide layers)", "tog"], ["halo", "Coloured halo", "tog"], ["haloColor", "Halo colour", "color"], ["pulse", "Glow pulse (breathing)", "tog"], ["shine", "Light sweep (shine)", "tog"], ["extrude", "3D edge (hard shadow)", "tog"], ["extrudeColor", "Edge colour", "color"]];
  function buildLookList() {
    $("#lookList").innerHTML = looks.map(function (l) {
      return '<button data-id="' + escHTML(l.id) + '"' + (l.id === pickedLook ? ' class="on"' : "") + '><span class="lk" style="' + lookCSS(l) + '">' + escHTML(l.name.split(" ")[0]) + "</span><small>" + escHTML(l.name) + "</small></button>";
    }).join("");
  }
  function buildLookEditor() {
    var l = lookById(pickedLook), ed = $("#lookEditor");
    if (!l) { ed.innerHTML = '<p class="hint">Make a new look.</p>'; return; }
    var st = l.stops || ["#FFFFFF", "#FFFFFF"];
    var vals = { name: l.name, three: st.length > 2, c1: st[0], c2: st.length > 2 ? st[1] : mixHex(st[0], st[st.length - 1]), c3: st[st.length - 1], angle: l.angle || 0, glow: !!l.glow, neon: !!l.neon,
      glowRadius: l.glowRadius || 30, glowIntensity: l.glowIntensity || 1, glowThreshold: l.glowThreshold == null ? 45 : l.glowThreshold, extrude: !!l.extrude, extrudeColor: l.extrudeColor || "#000000", proGlow: !!l.proGlow, halo: !!l.halo, haloColor: l.haloColor || (st[1] || st[0]), pulse: !!l.pulse, shine: !!l.shine };
    ed.innerHTML = '<div class="card-h"><b>Edit look</b>' + saveBar("look") + "</div>" +
      '<div class="lookstage"><span class="lk" id="lookStage" contenteditable="true" spellcheck="false">YOUR TEXT</span></div>' +
      '<div class="grid">' + LOOK_FIELDS.map(function (f) { return fieldHTML("look", f, vals[f[0]]); }).join("") + "</div>" +
      '<div class="apply"><button class="btn" data-lookapply>Apply to selected layers</button><button class="btn ghost" data-lookhead>Use in Duo headline</button></div>';
    wire(ed);
    paintStage();
  }
  function paintStage() { var l = lookById(pickedLook), s = $("#lookStage"); if (l && s) { s.setAttribute("style", lookCSS(l)); } }
  function lookFromEditor() {
    var p = readForm($("#lookEditor")), l = lookById(pickedLook);
    if (!l) { return; }
    l.name = (p.name || "").trim() || "Untitled";
    l.stops = p.three ? [p.c1, p.c2, p.c3] : [p.c1, p.c3];
    l.angle = p.angle; l.glow = p.glow; l.neon = p.neon; l.glowRadius = p.glowRadius; l.glowIntensity = p.glowIntensity; l.glowThreshold = p.glowThreshold; l.extrude = p.extrude; l.extrudeColor = p.extrudeColor; l.proGlow = p.proGlow; l.halo = p.halo; l.haloColor = p.haloColor; l.pulse = p.pulse; l.shine = p.shine;
    saveLooks(); savedNote("look"); paintStage(); buildLookList(); refreshLookSelects();
  }
  function wireLooks() {
    $("#lookList").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) { return; } pickedLook = b.dataset.id; buildLookList(); buildLookEditor(); });
    var ed = $("#lookEditor");
    ed.addEventListener("input", function (e) { if (e.target.dataset && e.target.dataset.key) { lookFromEditor(); } });
    ed.addEventListener("change", function (e) { if (e.target.dataset && e.target.dataset.key) { lookFromEditor(); } });
    ed.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      if (b.hasAttribute("data-save")) { lookFromEditor(); toast("Look “" + lookById(pickedLook).name + "” saved", "ok"); return; }
      if (b.hasAttribute("data-saveas")) { lookFromEditor(); $("#lookDup").click(); toast("Saved as a new look. Rename it above.", "ok"); return; }
      if (b.hasAttribute("data-lookapply")) { run("styleSelected", { lookData: lookById(pickedLook) }); }
      if (b.hasAttribute("data-lookhead")) {
        goPage("text"); $('#textSeg [data-t="headline"]').click();
        var s = $('#textForms [data-preset="headline"] select[data-type="look"]'); if (s) { s.value = pickedLook; }
      }
    });
    $("#lookNew").addEventListener("click", function () { var l = { id: uid("l"), name: "New look", stops: ["#FFFFFF", "#8444F3"], angle: 90, glow: true, glowRadius: 30, glowIntensity: 1, glowThreshold: 45 }; looks.push(l); pickedLook = l.id; saveLooks(); buildLookList(); buildLookEditor(); refreshLookSelects(); });
    $("#lookDup").addEventListener("click", function () { var l = clone(lookById(pickedLook)); l.id = uid("l"); l.name += " copy"; looks.push(l); pickedLook = l.id; saveLooks(); buildLookList(); buildLookEditor(); refreshLookSelects(); });
    $("#lookDel").addEventListener("click", function () {
      if (looks.length < 2) { toast("Keep at least one look.", "err"); return; }
      confirmBtn(this, function () { looks = looks.filter(function (l) { return l.id !== pickedLook; }); pickedLook = looks[0].id; saveLooks(); buildLookList(); buildLookEditor(); refreshLookSelects(); });
    });
  }

  /* ---------------- icons page ---------------- */
  var myIcons = load(LS.icons) || [];
  var iconTab = "builtin", picked = { tab: "builtin", id: "house" }, editingId = null, pendingSvg = null;
  function saveIcons() { store(LS.icons, myIcons); }
  function myIcon(id) { for (var i = 0; i < myIcons.length; i++) { if (myIcons[i].id === id) { return myIcons[i]; } } return null; }
  function fileURL(p) { return "file://" + (/^[a-z]:/i.test(p) ? "/" : "") + encodeURI(p.replace(/\\/g, "/")).replace(/#/g, "%23"); }
  function iconThumb(ic) {
    if (ic.kind === "file") { return /\.(png|jpe?g|svg|gif|webp)$/i.test(ic.path) ? '<img src="' + fileURL(ic.path) + '" alt="">' : "<small>" + escHTML(ic.name.slice(0, 6)) + "</small>"; }
    return window.tcIconSVG(ic.parts, ic.multi ? null : "currentColor", 8, ic.multi);
  }
  function syncIconTabs() { $$("#iconTabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === iconTab); }); }
  function buildIconGrid() {
    var grid = $("#iconGrid"), html;
    if (iconTab === "builtin") {
      html = Object.keys(window.TC_ICONS).map(function (n) { return '<button data-id="' + n + '" title="' + n + '"' + (picked.tab === "builtin" && picked.id === n ? ' class="on"' : "") + ">" + window.tcIconSVG(window.TC_ICONS[n], "currentColor", 8) + "</button>"; }).join("");
    } else {
      html = myIcons.length ? myIcons.map(function (ic) { return '<button data-id="' + ic.id + '" title="' + escHTML(ic.name) + '"' + (picked.tab === "mine" && picked.id === ic.id ? ' class="on"' : "") + ">" + iconThumb(ic) + "</button>"; }).join("")
        : '<p class="empty">No icons yet. Paste SVG code below or use “Import files”.</p>';
    }
    grid.innerHTML = html;
    $("#myIconTools").hidden = !(iconTab === "mine" && picked.tab === "mine" && myIcon(picked.id));
  }
  function pickedName() { return picked.tab === "builtin" ? picked.id : ((myIcon(picked.id) || {}).name || ""); }
  function addIcon(p) {
    if (picked.tab === "builtin") { p.parts = window.TC_ICONS[picked.id]; p.name = picked.id; run("icon", p); return; }
    var ic = myIcon(picked.id);
    if (!ic) { toast("Pick an icon first", "err"); return; }
    p.name = ic.name;
    if (ic.kind === "file") { p.path = ic.path; run("importIcon", p); return; }
    p.parts = ic.parts; p.custom = true; run("icon", p);
  }
  function showSvgPreview(res, name) {
    var pv = $("#svgPrev");
    if (!res) { pv.classList.remove("on"); pv.innerHTML = ""; return; }
    pv.classList.add("on");
    var n = res.parts.reduce(function (a, p) { return a + p.paths.length; }, 0);
    pv.innerHTML = '<div class="ic">' + window.tcIconSVG(res.parts, res.multi ? null : "#FFFFFF", 8, res.multi) + "</div><div><b>" + escHTML(name || "icon") + "</b><br><small>" + n + " path(s), " +
      (res.multi ? res.colors.length + " colours (turn on “Keep original colours” to keep them)" : "single colour → takes the icon colour") + "</small></div>";
  }
  function parseSvgBox() {
    var code = $("#svgCode").value.trim();
    if (!code) { pendingSvg = null; showSvgPreview(null); return; }
    try { pendingSvg = window.tcSvgToIcon(code); showSvgPreview(pendingSvg, $("#svgName").value); }
    catch (e) { pendingSvg = null; showSvgPreview(null); toast(e.message, "err"); }
  }
  function iconsDir() {
    if (!nodeReq) { return null; }
    var path = nodeReq("path"), os = nodeReq("os"), fs = nodeReq("fs"), d = path.join(os.homedir(), "Documents", "Tahmid Cynha", "Icons");
    try { fs.mkdirSync(d, { recursive: true }); } catch (e) {}
    return d;
  }
  function addFileIcon(path, name) {
    var ic = { id: uid("i"), name: name || path.split(/[\\/]/).pop().replace(/\.[^.]+$/, ""), kind: "file", path: path };
    myIcons.push(ic); saveIcons(); picked = { tab: "mine", id: ic.id }; iconTab = "mine"; syncIconTabs(); buildIconGrid(); $("#iconPicked").textContent = ic.name;
  }
  function savePngBlob(blob) {
    var dir = iconsDir(); if (!dir) { toast("PNG paste works inside After Effects.", "err"); return; }
    blob.arrayBuffer().then(function (buf) {
      var path = nodeReq("path").join(dir, "paste-" + Date.now() + ".png");
      nodeReq("fs").writeFileSync(path, Buffer.from(buf));
      addFileIcon(path, $("#svgName").value.trim() || "pasted icon"); toast("PNG icon saved to My icons", "ok");
    });
  }
  function clipboardText() {
    return new Promise(function (resolve) {
      var viaNode = function () {
        if (!nodeReq) { resolve(""); return; }
        try {
          var cp = nodeReq("child_process");
          resolve(/^Win/i.test(navigator.platform) ? cp.execFileSync("powershell", ["-NoProfile", "-Command", "Get-Clipboard -Raw"], { encoding: "utf8" }) : cp.execFileSync("pbpaste", [], { encoding: "utf8" }));
        } catch (e) { resolve(""); }
      };
      if (navigator.clipboard && navigator.clipboard.readText) { navigator.clipboard.readText().then(function (t) { if (t) { resolve(t); } else { viaNode(); } }, viaNode); } else { viaNode(); }
    });
  }
  function clipboardImageToFile() {
    var dir = iconsDir(); if (!dir) { return false; }
    var path = nodeReq("path").join(dir, "paste-" + Date.now() + ".png"), cp = nodeReq("child_process"), fs = nodeReq("fs");
    try {
      if (/^Win/i.test(navigator.platform)) {
        cp.execFileSync("powershell", ["-NoProfile", "-STA", "-Command", "Add-Type -AssemblyName System.Windows.Forms; $i=[Windows.Forms.Clipboard]::GetImage(); if($i){$i.Save('" + path.replace(/'/g, "''") + "',[System.Drawing.Imaging.ImageFormat]::Png)}"]);
      } else {
        cp.execFileSync("osascript", ["-e", "set f to open for access (POSIX file \"" + path + "\") with write permission", "-e", "write (the clipboard as «class PNGf») to f", "-e", "close access f"]);
      }
    } catch (e) { try { fs.unlinkSync(path); } catch (e1) {} return false; }
    if (fs.existsSync(path) && fs.statSync(path).size > 0) { addFileIcon(path, $("#svgName").value.trim() || "pasted icon"); return true; }
    try { fs.unlinkSync(path); } catch (e2) {}
    return false;
  }
  function buildIcons() {
    buildIconGrid();
    $("#iconForms").appendChild(presetCard("icon"));
    $("#iconTabs").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) { return; } iconTab = b.dataset.tab; syncIconTabs(); buildIconGrid(); });
    $("#iconGrid").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      picked = { tab: iconTab, id: b.dataset.id }; buildIconGrid(); $("#iconPicked").textContent = pickedName();
    });
    $("#iconEdit").addEventListener("click", function () {
      var ic = myIcon(picked.id); if (!ic) { return; }
      if (ic.kind === "file") { toast("PNG/file icons can be renamed or deleted. Edit the file itself to change it.", "err"); return; }
      editingId = ic.id; $("#svgName").value = ic.name; $("#svgCode").value = ic.svg || ""; $("#importTitle").textContent = "Edit: " + ic.name; $("#svgSave").textContent = "Save changes";
      parseSvgBox(); $("#iconImport").scrollIntoView({ behavior: "smooth" });
    });
    $("#iconRename").addEventListener("click", function () {
      var ic = myIcon(picked.id); if (!ic) { return; }
      var inp = $("#svgName"); inp.value = ic.name; inp.focus(); inp.select();
      toast("Type the new name in “Icon name” and press Enter", "ok");
      inp.onkeydown = function (e) { if (e.key === "Enter") { ic.name = inp.value.trim() || ic.name; saveIcons(); buildIconGrid(); $("#iconPicked").textContent = ic.name; inp.onkeydown = null; inp.value = ""; toast("Renamed", "ok"); } };
    });
    $("#iconDel").addEventListener("click", function () {
      confirmBtn(this, function () { myIcons = myIcons.filter(function (x) { return x.id !== picked.id; }); saveIcons(); picked = { tab: "builtin", id: "house" }; buildIconGrid(); $("#iconPicked").textContent = "house"; });
    });
    var code = $("#svgCode"), t;
    code.addEventListener("input", function () { clearTimeout(t); t = setTimeout(parseSvgBox, 250); });
    $("#svgName").addEventListener("input", function () { if (pendingSvg) { showSvgPreview(pendingSvg, $("#svgName").value); } });
    code.addEventListener("paste", function (e) {
      var items = (e.clipboardData && e.clipboardData.items) || [], i;
      for (i = 0; i < items.length; i++) { if (/^image\//.test(items[i].type)) { e.preventDefault(); savePngBlob(items[i].getAsFile()); return; } }
    });
    $("#svgPaste").addEventListener("click", function () {
      clipboardText().then(function (txt) {
        if (/<svg[\s>]/i.test(txt || "")) { code.value = txt.trim(); parseSvgBox(); toast("SVG pasted. Check the name and click “Add to My icons”.", "ok"); return; }
        if (clipboardImageToFile()) { toast("PNG icon saved to My icons", "ok"); return; }
        toast(cep ? "Clipboard has no SVG code or image." : "Preview mode: paste with Cmd/Ctrl+V into the SVG box.", "err");
      });
    });
    $("#svgSave").addEventListener("click", function () {
      parseSvgBox();
      if (!pendingSvg) { toast("Paste SVG code first", "err"); return; }
      var name = $("#svgName").value.trim() || "icon " + (myIcons.length + 1), ic;
      if (editingId && (ic = myIcon(editingId))) { ic.name = name; ic.svg = code.value.trim(); ic.parts = pendingSvg.parts; ic.multi = pendingSvg.multi; }
      else { ic = { id: uid("i"), name: name, kind: "svg", svg: code.value.trim(), parts: pendingSvg.parts, multi: pendingSvg.multi }; myIcons.push(ic); }
      saveIcons(); editingId = null; $("#svgSave").textContent = "Add to My icons"; $("#importTitle").textContent = "Add your own icon";
      code.value = ""; $("#svgName").value = ""; pendingSvg = null; showSvgPreview(null);
      iconTab = "mine"; picked = { tab: "mine", id: ic.id }; syncIconTabs(); buildIconGrid(); $("#iconPicked").textContent = ic.name;
      $("#page-icons").scrollTop = 0; toast("“" + ic.name + "” is in My icons. Click “Add icon” to put it in the comp.", "ok");
    });
    $("#svgFiles").addEventListener("click", function () {
      run("pickFiles", {}, function (r) {
        if (!r) { return; }
        r.split("\n").forEach(function (line) {
          var a = line.split("|"), name = a[0].replace(/\.[^.]+$/, ""), path = a.slice(1).join("|");
          if (/\.svg$/i.test(a[0])) {
            run("readFile", { path: path }, function (txt) {
              try { var res = window.tcSvgToIcon(txt); myIcons.push({ id: uid("i"), name: name, kind: "svg", svg: txt, parts: res.parts, multi: res.multi }); saveIcons(); iconTab = "mine"; syncIconTabs(); buildIconGrid(); }
              catch (e) { addFileIcon(path, name); }
            });
          } else { addFileIcon(path, name); }
        });
        toast("Imported into My icons", "ok");
      });
    });
    $("#pickFolder").addEventListener("click", function () { run("pickFolder", {}, function (path) { if (path) { kit().iconFolder = path; saveKits(); loadFolder(); } }); });
    $("#refreshFolder").addEventListener("click", loadFolder);
    $("#folderGrid").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      var p = readForm($('#iconForms [data-preset="icon"]')); p.path = b.dataset.path; run("importIcon", p);
    });
  }
  function loadFolder() {
    var k = kit(), grid = $("#folderGrid"), info = $("#folderPath");
    grid.innerHTML = "";
    if (!k.iconFolder) { info.textContent = "No folder for " + k.name + ". Put this client's icons in a folder and choose it."; return; }
    info.textContent = k.iconFolder;
    run("listFiles", { path: k.iconFolder }, function (r) {
      if (!r) { info.textContent = k.iconFolder + " (no PNG/SVG/AI/PSD files found)"; return; }
      grid.innerHTML = r.split("\n").map(function (line) {
        var a = line.split("|"), name = a[0], path = a.slice(1).join("|");
        var img = /\.(png|jpe?g|svg|gif|webp)$/i.test(name) ? '<img src="' + fileURL(path) + '" alt="">' : "";
        return '<button data-path="' + escHTML(path) + '" title="' + escHTML(name) + '">' + img + "<span>" + escHTML(name) + "</span></button>";
      }).join("");
    });
  }

  /* ---------------- keyframes page ---------------- */
  var ease = { out: 33, inn: 33 };
  var MOTIONS = [["fade", "Fade"], ["pop", "Pop"], ["scale", "Scale"], ["elastic", "Elastic"], ["stretch", "Squash"], ["fromLeft", "From ←"], ["fromRight", "From →"], ["fromTop", "From ↑"], ["fromBottom", "From ↓"], ["bounce", "Bounce drop"], ["blur", "Blur"], ["blurSlide", "Blur + rise"], ["rotate", "Rotate"], ["spin", "Spin"], ["swing", "Swing"], ["flicker", "Flicker"], ["zoom", "Zoom (push)"], ["pulse", "Pulse"], ["shake", "Shake"]];
  var EASES = [["Easy ease", 33, 33], ["Smooth", 70, 70], ["Fast start, soft land", 5, 90], ["Soft start, fast end", 90, 5], ["Strong", 95, 95], ["Linear-ish", 0.1, 0.1]];
  var motion = "pop";
  function card(title, hint, body) { return '<div class="card"><div class="card-h"><b>' + title + "</b></div>" + (hint ? '<p class="hint">' + hint + "</p>" : "") + body + "</div>"; }
  function buildKeys() {
    var box = $("#keyForms");
    box.innerHTML =
      card("Quick keyframes", "Select layers, park the playhead, pick a move. <b>in</b> starts at the playhead, <b>out</b> ends at it, <b>both</b> adds the in here and the out at the layer’s end. Real keyframes: edit them after like any other.",
        '<div class="motions" id="motions">' + MOTIONS.map(function (m) { return '<button data-m="' + m[0] + '"' + (m[0] === motion ? ' class="on"' : "") + ">" + m[1] + "</button>"; }).join("") + "</div>" +
        '<div class="grid">' + fieldHTML("qk", ["dir", "Direction", "sel", ["in", "out", "both"]], "in") + fieldHTML("qk", ["frames", "Length (frames)", "range", 2, 60, 1], 10) +
        fieldHTML("qk", ["distance", "Slide distance (px)", "range", 20, 1200, 10], 200) + fieldHTML("qk", ["angle", "Rotate (°)", "range", -360, 360, 5], 90) +
        fieldHTML("qk", ["zoom", "Zoom %", "range", 101, 200, 1], 120) + fieldHTML("qk", ["blur", "Blur amount", "range", 5, 150, 5], 40) + fieldHTML("qk", ["stagger", "Stagger (frames per layer)", "range", 0, 20, 1], 0) + fieldHTML("qk", ["shake", "Shake amount (px)", "range", 2, 120, 1], 30) + "</div>" +
        '<button class="btn" data-k="quick">Add keyframes</button>') +
      card("Keyframe at playhead", "Adds a keyframe with the current value on the selected layers.",
        '<div class="chips"><button class="btn ghost small" data-add="position">Position</button><button class="btn ghost small" data-add="scale">Scale</button><button class="btn ghost small" data-add="rotation">Rotation</button><button class="btn ghost small" data-add="opacity">Opacity</button><button class="btn ghost small" data-add="anchor">Anchor</button><button class="btn small" data-add="all">All 4</button></div>') +
      card("Ease graph", "Drag the orange handles or pick a preset. Quick keyframes use this ease; “Apply” sets it on selected keyframes.",
        '<canvas class="graph" id="graph"></canvas><div class="chips">' + EASES.map(function (e, i) { return '<button class="btn ghost small" data-e="' + i + '">' + e[0] + "</button>"; }).join("") + "</div>" +
        '<div class="grid">' + fieldHTML("eg", ["out", "Out influence % (start)", "range", 0.1, 100, 0.1], ease.out) + fieldHTML("eg", ["inn", "In influence % (landing)", "range", 0.1, 100, 0.1], ease.inn) + "</div>" +
        '<button class="btn" data-k="ease">Apply ease to selected keyframes</button>') +
      card("Keyframe tools", "Select keyframes in the timeline. Linear / Hold / Auto / Ease also work on a whole property: select it (e.g. click “Scale”) to change all its keys.",
        '<div class="chips"><button class="btn ghost small" data-i="linear">Linear</button><button class="btn ghost small" data-i="hold">Hold</button><button class="btn ghost small" data-i="auto">Auto bezier</button><button class="btn ghost small" data-k="reverse">Reverse</button><button class="btn ghost small" data-k="move">Move to playhead</button><button class="btn ghost small danger" data-k="delete">Delete keys</button></div>' +
        '<div class="grid">' + fieldHTML("sk", ["pct", "Retime selected keys %", "range", 10, 400, 5], 50) + '</div><button class="btn ghost" data-k="stretch">Retime keys (50% = twice as fast)</button>' +
        '<div class="grid">' + fieldHTML("ex", ["freq", "Wiggle per second", "range", 0.2, 10, 0.1], 2) + fieldHTML("ex", ["amp", "Wiggle amount", "range", 1, 200, 1], 20) + fieldHTML("ex", ["loop", "Loop type", "sel", ["cycle", "pingpong", "offset", "continue"]], "cycle") + "</div>" +
        '<div class="chips"><button class="btn ghost small" data-x="wiggle">Add wiggle</button><button class="btn ghost small" data-x="loop">Add loop</button><button class="btn ghost small" data-x="clear">Remove expression</button></div>' +
        '<div class="grid">' + fieldHTML("os", ["amp", "Bounce amount", "range", 0.01, 0.2, 0.01], 0.06) + fieldHTML("os", ["freq", "Bounce speed", "range", 0.5, 6, 0.1], 2.5) + fieldHTML("os", ["decay", "Bounce decay", "range", 1, 12, 0.5], 6) + "</div>" +
        '<button class="btn ghost" data-k="overshoot">Add bounce / overshoot</button>');
    wire(box);
    var cards = $$(".card", box);
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      if (b.dataset.m) { motion = b.dataset.m; $$("#motions button").forEach(function (x) { x.classList.toggle("on", x === b); }); return; }
      if (b.dataset.e) { var E = EASES[+b.dataset.e]; setEase(E[1], E[2]); return; }
      if (b.dataset.add) { run("addKeyHere", { props: b.dataset.add === "all" ? ["position", "scale", "rotation", "opacity"] : [b.dataset.add] }); return; }
      if (b.dataset.i) { run("keyInterp", { type: b.dataset.i }); return; }
      if (b.dataset.x) { run("expr", { kind: b.dataset.x, freq: +$("#ex-freq").value, amp: +$("#ex-amp").value, loop: $("#ex-loop").value }); return; }
      var k = b.dataset.k;
      if (k === "quick") { var q = readForm(cards[0]); q.motion = motion; q.outInf = ease.out; q.inInf = ease.inn; run("quickKeys", q); }
      if (k === "ease") { run("easeKeys", { inf: ease.inn, outInf: ease.out }); }
      if (k === "reverse") { run("reverseKeys", {}); }
      if (k === "move") { run("moveKeys", {}); }
      if (k === "delete") { run("deleteKeys", {}); }
      if (k === "stretch") { run("stretchKeys", { pct: +$("#sk-pct").value }); }
      if (k === "overshoot") { run("overshoot", { amp: +$("#os-amp").value, freq: +$("#os-freq").value, decay: +$("#os-decay").value }); }
    });
    $("#eg-out").addEventListener("input", function () { ease.out = +this.value; drawGraph(); });
    $("#eg-inn").addEventListener("input", function () { ease.inn = +this.value; drawGraph(); });
    var cv = $("#graph"), drag = 0;
    function relX(e) { var r = cv.getBoundingClientRect(); return e.clientX - r.left; }
    function move(e) {
      var g = geo(), x = (relX(e) - g.x0) / (g.x1 - g.x0); x = Math.max(0.001, Math.min(1, x));
      if (drag === 1) { setEase(Math.round(x * 1000) / 10, ease.inn); } else { setEase(ease.out, Math.round((1 - x) * 1000) / 10); }
    }
    cv.addEventListener("pointerdown", function (e) { var g = geo(), x = relX(e); drag = Math.abs(x - g.h1x) <= Math.abs(x - g.h2x) ? 1 : 2; try { cv.setPointerCapture(e.pointerId); } catch (er) {} move(e); });
    cv.addEventListener("pointermove", function (e) { if (drag) { move(e); } });
    cv.addEventListener("pointerup", function () { drag = 0; });
    window.addEventListener("resize", drawGraph);
  }
  function setEase(o, i) {
    ease.out = Math.max(0.1, Math.min(100, o)); ease.inn = Math.max(0.1, Math.min(100, i));
    var a = $("#eg-out"), b = $("#eg-inn");
    if (a) { a.value = ease.out; a.nextElementSibling.textContent = ease.out; b.value = ease.inn; b.nextElementSibling.textContent = ease.inn; }
    drawGraph();
  }
  function geo() { var cv = $("#graph"), w = cv.clientWidth || 300, h = cv.clientHeight || 170, x0 = 18, x1 = w - 18; return { w: w, h: h, x0: x0, x1: x1, y0: h - 18, y1: 18, h1x: x0 + (x1 - x0) * ease.out / 100, h2x: x1 - (x1 - x0) * ease.inn / 100 }; }
  function drawGraph() {
    var cv = $("#graph"); if (!cv || !cv.clientWidth) { return; }
    var g = geo(), dpr = window.devicePixelRatio || 1, c = cv.getContext("2d"), i;
    cv.width = g.w * dpr; cv.height = g.h * dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, g.w, g.h);
    c.strokeStyle = "#24252c"; c.lineWidth = 1;
    for (i = 0; i <= 4; i++) { var y = g.y1 + (g.y0 - g.y1) * i / 4, x = g.x0 + (g.x1 - g.x0) * i / 4; c.beginPath(); c.moveTo(g.x0, y); c.lineTo(g.x1, y); c.stroke(); c.beginPath(); c.moveTo(x, g.y1); c.lineTo(x, g.y0); c.stroke(); }
    c.strokeStyle = "rgba(255,255,255,.3)"; c.beginPath(); c.moveTo(g.x0, g.y0); c.lineTo(g.h1x, g.y0); c.moveTo(g.x1, g.y1); c.lineTo(g.h2x, g.y1); c.stroke();
    var grd = c.createLinearGradient(g.x0, 0, g.x1, 0); var cs = getComputedStyle(document.documentElement), a1 = cs.getPropertyValue("--acc").trim() || "#8444F3", a2 = cs.getPropertyValue("--acc2").trim() || "#A97BFF", ar = cs.getPropertyValue("--acc-rgb").trim() || "132,68,243"; grd.addColorStop(0, a2); grd.addColorStop(1, a1);
    c.strokeStyle = grd; c.lineWidth = 3; c.shadowColor = "rgba(" + ar + ",.8)"; c.shadowBlur = 10;
    c.beginPath(); c.moveTo(g.x0, g.y0); c.bezierCurveTo(g.h1x, g.y0, g.h2x, g.y1, g.x1, g.y1); c.stroke(); c.shadowBlur = 0;
    [[g.h1x, g.y0], [g.h2x, g.y1]].forEach(function (p) { c.fillStyle = a1; c.beginPath(); c.arc(p[0], p[1], 6, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); });
    c.fillStyle = "#fff"; [[g.x0, g.y0], [g.x1, g.y1]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 3.5, 0, 7); c.fill(); });
  }

  /* ---------------- tools page ---------------- */
  function buildTools() {
    var box = $("#toolForms");
    box.appendChild(presetCard("deepGlow"));
    box.appendChild(presetCard("batch"));
    box.insertAdjacentHTML("beforeend",
      card("Punch-in zoom", "Select the talking-head layer, park the playhead, click. Click again later to zoom back out.",
        '<div class="grid">' + fieldHTML("pz", ["zoom", "Zoom %", "range", 105, 160, 1], 120) + '</div><button class="btn" data-tool="punchIn">Toggle punch-in here</button>') +
      card("Animate selected layers", "Give your own layers the same in/out animations as the presets.",
        '<div class="grid">' + fieldHTML("as", ["anim", "In", "sel", ANIM], "pop") + fieldHTML("as", ["out", "Out", "sel", OUT], "none") + fieldHTML("as", ["speed", "Speed (s)", "range", 0.15, 1.2, 0.05], 0.4) + fieldHTML("as", ["stagger", "Stagger (s)", "range", 0, 1, 0.05], 0) + '</div><button class="btn" data-tool="animateSelected">Animate selected</button>') +
      card("Sequence layers", "Offset selected layers one after another.",
        '<div class="grid">' + fieldHTML("sq", ["frames", "Frames apart", "range", 1, 30, 1], 3) + '</div><button class="btn" data-tool="sequence">Sequence</button>') +
      card("Client finish", "Apply the client's look to any selected layer.",
        '<div class="row2"><button class="btn" data-tool="kitGradient">Client gradient</button><button class="btn ghost" data-tool="boxSelected">Box behind text</button></div>' +
        '<div class="grid">' + fieldHTML("rc", ["color", "Recolour to", "color", "primary"], kit().primary) + '</div><button class="btn ghost" data-tool="recolorSelected">Recolour selected (text / shapes)</button>' +
        '<div class="row2"><button class="btn ghost" data-tool="fontDisplay">Display font</button><button class="btn ghost" data-tool="fontBody">Body font</button></div>') +
      card("Text behind the person", "Select the talking-head footage. A copy goes on top of everything: Roto Brush the person on that copy and every text sits behind them.",
        '<button class="btn" data-tool="behindSubject">Make cutout copy</button>') +
      card("Transitions & camera", "Park the playhead on the cut / hit.",
        '<div class="grid">' + fieldHTML("bt", ["frames", "Length (frames)", "range", 2, 30, 1], 10) + fieldHTML("bt", ["blur", "Blur", "range", 10, 150, 5], 60) + fieldHTML("bt", ["zoom", "Zoom %", "range", 100, 160, 1], 115) + fieldHTML("bt", ["flash", "Exposure flash", "tog"], false) + '</div>' +
        '<div class="row2"><button class="btn" data-tool="blurTransition">Blur / zoom transition</button><button class="btn ghost" data-tool="flash">White flash</button></div>' +
        '<div class="grid">' + fieldHTML("cs", ["amount", "Shake amount", "range", 5, 120, 1], 25) + fieldHTML("cs", ["freq", "Shake speed", "range", 2, 30, 1], 12) + fieldHTML("cs", ["dur", "Shake time (s)", "range", 0.1, 3, 0.05], 0.6) + '</div>' +
        '<div class="row2"><button class="btn ghost" data-tool="camShake">Camera shake (fades out)</button><button class="btn ghost" data-tool="vignette">Vignette</button></div>') +
      card("Layer utilities", "",
        '<div class="row2"><button class="btn ghost" data-tool="anchorCenter">Anchor to centre</button><button class="btn ghost" data-tool="safeZones">IG safe zones</button></div>'));
    wire(box);
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b || !b.dataset.tool) { return; }
      var p = readForm(b.closest(".card")), t = b.dataset.tool;
      if (t === "fontDisplay" || t === "fontBody") { run("fontSelected", { font: kit()[t] }); return; }
      if (t === "kitGradient") { run("styleSelected", { lookData: kitLook() }); return; }
      if (t === "recolorSelected") { run(t, { color: p.color }); return; }
      if (t === "boxSelected") { run(t, { color: kit().primary, padX: 24, padY: 10, skew: 0 }); return; }
      run(t, p);
    });
  }

  /* ---------------- clients page ---------------- */
  function buildKitSelect() { $("#kitSelect").innerHTML = kits.map(function (k) { return '<option value="' + k.id + '"' + (k.avatar ? ' data-sw="url(' + k.avatar + ') center/cover no-repeat"' : "") + (k.id === active ? " selected" : "") + ">" + escHTML(k.name) + "</option>"; }).join(""); }
  function buildKitList() {
    $("#kitList").innerHTML = kits.map(function (k) {
      return '<button data-id="' + k.id + '"' + (k.id === active ? ' class="on"' : "") + '>' + (k.avatar ? '<img class="kav" src="' + k.avatar + '" alt="">' : "") + '<b>' + escHTML(k.name) + "</b><small>" + escHTML(k.fontDisplay) + "</small></button>";
    }).join("");
  }
  function buildKitEditor() {
    var k = kit(), ed = $("#kitEditor");
    ed.innerHTML = '<div class="card-h"><b>Edit client</b>' + saveBar("kit") + '</div>' +
      '<div class="kavrow">' + (k.avatar ? '<img class="kav big" src="' + k.avatar + '" alt="">' : '<span class="kav big empty">+</span>') +
      '<span class="kavtxt"><b>Client picture</b><small>' + (k.avatar ? "Shows next to the client name." : "Optional: logo or photo. Shows next to the client name.") + "</small></span>" +
      '<button class="btn small" data-avpick>' + (k.avatar ? "Change" : "Add picture") + "</button>" + (k.avatar ? '<button class="btn ghost small" data-avdel>Remove</button>' : "") +
      '<input type="file" accept="image/*" data-avfile hidden></div>' +
      '<div class="gradprev"></div><div class="grid">' +
      KIT_FIELDS.map(function (f) { return fieldHTML("kit", f[2] === "color" ? [f[0], f[1], "color", f[0]] : f, k[f[0]]); }).join("") + "</div>";
    wire(ed);
    if (!ed.dataset.wired) {
      ed.dataset.wired = "1"; ed.addEventListener("input", kitSave); ed.addEventListener("change", kitSave);
      ed.addEventListener("change", function (e) {
        if (!e.target.hasAttribute || !e.target.hasAttribute("data-avfile") || !e.target.files[0]) { return; }
        var f = e.target.files[0], rd = new FileReader();
        rd.onload = function () {
          var img = new Image();
          img.onload = function () {
            var S = 128, cv = document.createElement("canvas"), cx = cv.getContext("2d"), sc = Math.max(S / img.width, S / img.height);
            cv.width = cv.height = S;
            cx.drawImage(img, (S - img.width * sc) / 2, (S - img.height * sc) / 2, img.width * sc, img.height * sc);
            kit().avatar = cv.toDataURL("image/png"); saveKits(); refreshAvatar(); toast("Picture added to " + kit().name, "ok");
          };
          img.onerror = function () { toast("That file is not a picture", "err"); };
          img.src = rd.result;
        };
        rd.readAsDataURL(f);
      });
      ed.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) { return; }
        if (b.hasAttribute("data-avpick")) { $("[data-avfile]", ed).click(); return; }
        if (b.hasAttribute("data-avdel")) { delete kit().avatar; saveKits(); refreshAvatar(); toast("Picture removed", "ok"); return; }
        if (b.hasAttribute("data-save")) { saveKits(); savedNote("kit"); toast("Client “" + kit().name + "” saved", "ok"); }
        if (b.hasAttribute("data-saveas")) { saveKits(); $("#kitDup").click(); toast("Saved as a new client. Rename it below.", "ok"); }
      });
    }
    paintGradPreviews();
  }
  function refreshAvatar() { applyTheme(); buildKitSelect(); buildKitList(); buildKitEditor(); savedNote("kit"); }
  function kitSave(e) {
    var el = e.target; if (!el.dataset || !el.dataset.key || el.hasAttribute("data-avfile")) { return; }
    var key = el.dataset.key, t = el.dataset.type, v = el.value;
    if (t === "color") { v = normHex(v); if (!v) { return; } }
    if (t === "range") { v = parseFloat(v); }
    if (key === "name") { v = v.trim() || "Untitled"; }
    kit()[key] = v; saveKits(); savedNote("kit");
    applyTheme(); paintGradPreviews();
    if (key === "name" || t === "color") { buildKitSelect(); buildKitList(); $$(".kitname").forEach(function (s) { s.textContent = kit().name; }); }
    syncKitColors(null, false);
  }
  function paintGradPreviews() { var css = lookCSS(kitLook()).replace(/filter:[^;]*;/, ""); $$(".gradprev").forEach(function (g) { g.setAttribute("style", css); }); }
  function switchKit(id) {
    active = id; saveKits();
    applyTheme(); buildKitSelect(); buildKitList(); buildKitEditor();
    syncKitColors(null, true);
    $$(".kitname").forEach(function (s) { s.textContent = kit().name; });
    if (typeof pvAll === "function") { pvAll(); }
    loadFolder();
    toast("Client: " + kit().name, "ok");
  }
  function wireKits() {
    $("#kitSelect").addEventListener("change", function (e) { switchKit(e.target.value); });
    $("#kitList").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { switchKit(b.dataset.id); } });
    $("#kitNew").addEventListener("click", function () { var k = clone(DEFAULT_KITS[0]); k.id = uid("k"); k.name = "New client"; kits.push(k); switchKit(k.id); $("#kit-name").select(); });
    $("#kitDup").addEventListener("click", function () { var k = clone(kit()); k.id = uid("k"); k.name += " copy"; kits.push(k); switchKit(k.id); });
    $("#kitDel").addEventListener("click", function () {
      if (kits.length < 2) { toast("Keep at least one client.", "err"); return; }
      confirmBtn(this, function () { kits = kits.filter(function (k) { return k.id !== active; }); switchKit(kits[0].id); });
    });
    $("#kitExport").addEventListener("click", function () {
      var data = JSON.stringify({ app: "Tahmid Cynha Motion", version: 2, kits: kits, looks: looks, icons: myIcons.filter(function (i) { return i.kind === "svg"; }), presets: mine }, null, 1);
      if (!cep) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], { type: "application/json" })); a.download = "tahmid-cynha-kit.json"; a.click(); return; }
      run("saveText", { content: data });
    });
    $("#kitImport").addEventListener("click", function () {
      var take = function (txt) {
        if (!txt) { return; }
        try {
          var d = JSON.parse(txt), n = 0;
          var merge = function (list, into, ok) { (list || []).forEach(function (x) { if (!ok(x)) { return; } var at = -1; into.forEach(function (y, i) { if (y.id === x.id) { at = i; } }); if (at >= 0) { into[at] = x; } else { into.push(x); } n++; }); };
          merge(Array.isArray(d) ? d : d.kits, kits, function (k) { if (!k || !k.name || !k.primary) { return false; } if (!k.id) { k.id = uid("k"); } return true; });
          merge(d.looks, looks, function (l) { return l && l.id && l.stops; });
          merge(d.icons, myIcons, function (i) { return i && i.id && i.parts; });
          if (d.presets) { Object.keys(d.presets).forEach(function (pid) { var have = mine[pid] || []; mine[pid] = have.concat((d.presets[pid] || []).filter(function (m) { return !have.some(function (x) { return x.name === m.name; }); })); }); store(LS.mine, mine); }
          saveKits(); saveLooks(); saveIcons(); switchKit(active); buildLookList(); refreshLookSelects(); buildIconGrid();
          toast(n + " item(s) imported", "ok");
        } catch (e) { toast("Not a valid Tahmid Cynha kit file", "err"); }
      };
      if (!cep) { var i = document.createElement("input"); i.type = "file"; i.accept = ".json"; i.onchange = function () { i.files[0].text().then(take); }; i.click(); return; }
      run("openText", {}, take);
    });
    $("#kitReset").addEventListener("click", function () {
      confirmBtn(this, function () { kits = clone(DEFAULT_KITS); looks = clone(DEFAULT_LOOKS); pickedLook = looks[0].id; saveLooks(); buildLookList(); buildLookEditor(); refreshLookSelects(); switchKit(kits[0].id); });
    });
  }

  /* ---------------- fonts, shortcuts, nav ---------------- */
  function loadFonts() {
    if (!cep) { $("#fontList").innerHTML = ["Poppins-ExtraBoldItalic", "Poppins-Bold", "Montserrat-ExtraBold", "Montserrat-BlackItalic", "Montserrat-SemiBold", "HelveticaNeue-Bold"].map(function (f) { return '<option value="' + f + '">'; }).join(""); return; }
    run("listFonts", {}, function (r) {
      if (!r) { return; }
      var seen = {};
      $("#fontList").innerHTML = r.split("\n").map(function (l) { var a = l.split("|"); if (seen[a[0]]) { return ""; } seen[a[0]] = 1; return '<option value="' + escHTML(a[0]) + '">' + escHTML(a[1] || "") + "</option>"; }).join("");
    });
  }
  function keyShortcuts() {
    // lets Cmd/Ctrl + A, C, V, X, Z reach the text boxes inside After Effects
    if (!cep || !cep.registerKeyEventsInterest) { return; }
    var mac = /Mac/i.test(navigator.platform);
    var ev = mac ? [0, 6, 7, 8, 9].map(function (k) { return { keyCode: k, metaKey: true }; }) : [65, 67, 86, 88, 90].map(function (k) { return { keyCode: k, ctrlKey: true }; });
    try { cep.registerKeyEventsInterest(JSON.stringify(ev)); } catch (e) {}
  }
  function goPage(name) {
    $$("#menu button").forEach(function (x) { x.classList.toggle("on", x.dataset.page === name); });
    $$(".page").forEach(function (p) { p.classList.toggle("on", p.id === "page-" + name); });
    if (name === "keys") { drawGraph(); }
  }
  $("#menu").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { goPage(b.dataset.page); } });


  /* ================= v3: starred, recent, search, live preview, sound, team sync, QC ================= */
  var prefs = load(LS.prefs) || {};
  function savePrefs() { store(LS.prefs, prefs); }
  var favs = load(LS.favs) || [];
  var recent = load(LS.recent) || [];
  function titleOf(pid) { return (PRESETS[pid] && PRESETS[pid].title) || pid; }

  function toggleFav(pid) {
    var i = favs.indexOf(pid);
    if (i >= 0) { favs.splice(i, 1); toast("Removed from Starred", ""); } else { favs.push(pid); toast("★ " + titleOf(pid) + " is on the Starred page", "ok"); }
    store(LS.favs, favs);
    $$("[data-star]").forEach(function (b) { var c = b.closest("[data-preset]"); if (!c) { return; } var on = favs.indexOf(c.dataset.preset) >= 0; b.classList.toggle("on", on); b.textContent = on ? "★" : "☆"; });
    buildFav();
  }
  function cleanPayload(p) { var o = {}, k; for (k in p) { if (p.hasOwnProperty(k) && k !== "kit") { o[k] = p[k]; } } return o; }
  function runPreset(pid, name, p) {
    recent = recent.filter(function (r) { return !(r.pid === pid && r.name === name); });
    recent.unshift({ pid: pid, name: name, title: titleOf(pid), p: cleanPayload(p), t: Date.now() });
    recent = recent.slice(0, 10); store(LS.recent, recent); buildRecent();
    run(name, p, function (r) { toast(r || "Done", "ok"); autoSfx(name, p); });
  }

  /* ---------- Starred page ---------- */
  function buildFav() {
    var box = $("#favForms"); if (!box) { return; }
    box.innerHTML = "";
    if (!favs.length) { box.innerHTML = '<div class="card"><div class="card-h"><b>Starred</b></div><p class="hint">Click the ☆ on any preset card to keep it here. Your most-used presets, all on one page.</p></div>'; return; }
    favs.forEach(function (pid) { if (PRESETS[pid]) { box.appendChild(presetCard(pid)); } });
    syncKitColors(box, true);
  }
  function ago(t) { var s = Math.round((Date.now() - t) / 1000); return s < 60 ? "just now" : s < 3600 ? Math.round(s / 60) + " min ago" : s < 86400 ? Math.round(s / 3600) + " h ago" : Math.round(s / 86400) + " d ago"; }
  function buildRecent() {
    var box = $("#recentList"); if (!box) { return; }
    if (!recent.length) { box.innerHTML = '<p class="hint">Presets you add show up here. Run them again in one click (with the current client).</p>'; return; }
    box.innerHTML = recent.map(function (r, i) {
      var txt = r.p.text || r.p.big || r.p.top || r.p.items || r.p.label || r.p.value || "";
      return '<div class="rec"><span><b>' + escHTML(r.title) + '</b><small>' + escHTML(String(txt).split("\n")[0].slice(0, 40)) + " · " + ago(r.t) + '</small></span><button class="btn small" data-again="' + i + '">Run again</button><button class="btn ghost small" data-open="' + i + '">Open</button></div>';
    }).join("");
  }
  function wireRecent() {
    $("#recentList").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      var r = recent[+(b.dataset.again || b.dataset.open)]; if (!r) { return; }
      if (b.dataset.again !== undefined) { run(r.name, JSON.parse(JSON.stringify(r.p)), function (x) { toast(x || "Done", "ok"); autoSfx(r.name, r.p); }); return; }
      var card = openCard(r.pid); if (card) { setForm(card, r.p); if (card._pv) { card._pv(); } toast("Loaded “" + r.title + "”. Change it and click Add.", "ok"); }
    });
    $("#recentClear").addEventListener("click", function () { recent = []; store(LS.recent, recent); buildRecent(); });
  }

  /* ---------- open any card: page + tab + scroll + flash ---------- */
  function openCard(pid, cardEl) {
    var card = cardEl || $$(".page:not(#page-fav) .card[data-preset=\"" + pid + "\"]")[0];
    if (!card) { return null; }
    var page = card.closest(".page"); goPage(page.id.replace("page-", ""));
    var seg = $(".seg", page);
    if (seg && card.dataset.preset) { var tb = $('[data-t="' + card.dataset.preset + '"]', seg); if (tb) { tb.click(); } }
    setTimeout(function () { card.scrollIntoView({ behavior: "smooth", block: "start" }); card.classList.remove("flashme"); void card.offsetWidth; card.classList.add("flashme"); }, 60);
    return card;
  }

  /* ---------- search ---------- */
  var searchPop = null, searchHits = [], searchAt = 0;
  function searchIndex() {
    var out = [];
    $$(".page:not(#page-fav) .card").forEach(function (c) {
      var h = $(".card-h b", c); if (!h) { return; }
      var page = c.closest(".page"), pname = $('#menu [data-page="' + page.id.replace("page-", "") + '"] span');
      out.push({ el: c, title: h.textContent, page: pname ? pname.textContent : "", text: (h.textContent + " " + (($(".hint", c) || {}).textContent || "") + " " + (pname ? pname.textContent : "")).toLowerCase() });
    });
    MOTIONS.forEach(function (m) { out.push({ el: $("#motions").closest(".card"), title: "Keyframe: " + m[1], page: "Keyframes", text: ("keyframe motion " + m[0] + " " + m[1]).toLowerCase(), motion: m[0] }); });
    looks.forEach(function (l) { out.push({ look: l.id, title: "Look: " + l.name, page: "Gradient Looks", text: ("look gradient glow " + l.name).toLowerCase() }); });
    return out;
  }
  function closeSearch() { if (searchPop) { searchPop.remove(); searchPop = null; } }
  function showSearch() {
    var q = $("#search").value.trim().toLowerCase(); closeSearch();
    if (!q) { return; }
    var words = q.split(/\s+/);
    searchHits = searchIndex().filter(function (x) { return words.every(function (w) { return x.text.indexOf(w) >= 0; }); })
      .sort(function (a, b) { return (b.title.toLowerCase().indexOf(q) === 0) - (a.title.toLowerCase().indexOf(q) === 0); }).slice(0, 12);
    searchAt = 0;
    var r = $("#search").getBoundingClientRect();
    searchPop = document.createElement("div"); searchPop.className = "ddpop searchpop";
    searchPop.style.left = r.left + "px"; searchPop.style.top = (r.bottom + 4) + "px"; searchPop.style.minWidth = Math.max(r.width, 240) + "px"; searchPop.style.maxHeight = (window.innerHeight - r.bottom - 12) + "px";
    searchPop.innerHTML = searchHits.length ? searchHits.map(function (h, i) { return '<div class="ddi' + (i ? "" : " hot") + '" data-i="' + i + '"><span>' + escHTML(h.title) + '</span><small>' + escHTML(h.page) + "</small></div>"; }).join("") : '<div class="ddi"><span>Nothing found</span></div>';
    searchPop.addEventListener("mousedown", function (e) { e.preventDefault(); var t = e.target.closest("[data-i]"); if (t) { pickSearch(+t.dataset.i); } });
    document.body.appendChild(searchPop);
  }
  function pickSearch(i) {
    var h = searchHits[i]; if (!h) { return; }
    closeSearch(); $("#search").value = ""; $("#search").blur();
    if (h.look) { goPage("looks"); var lb = $('#lookList [data-id="' + h.look + '"]'); if (lb) { lb.click(); } return; }
    if (h.motion) { var mb = $('#motions [data-m="' + h.motion + '"]'); if (mb) { mb.click(); } }
    openCard(h.el.dataset.preset, h.el);
  }
  function wireSearch() {
    var inp = $("#search");
    inp.addEventListener("input", showSearch);
    inp.addEventListener("focus", showSearch);
    inp.addEventListener("blur", function () { setTimeout(closeSearch, 120); });
    inp.addEventListener("keydown", function (e) {
      if (!searchPop) { return; }
      var items = $$(".ddi[data-i]", searchPop);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); searchAt = Math.max(0, Math.min(items.length - 1, searchAt + (e.key === "ArrowDown" ? 1 : -1))); items.forEach(function (x, j) { x.classList.toggle("hot", j === searchAt); }); if (items[searchAt]) { items[searchAt].scrollIntoView({ block: "nearest" }); } }
      else if (e.key === "Enter") { e.preventDefault(); pickSearch(searchAt); }
      else if (e.key === "Escape") { closeSearch(); inp.blur(); }
    });
    document.addEventListener("keydown", function (e) { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); inp.focus(); inp.select(); } }, true);
  }

  /* ---------- live preview ---------- */
  var PV = {};
  ["glowStack", "glitch", "caption", "banner", "headline", "twoTier", "kinetic", "neon", "hook", "pill", "list", "funnel", "counter", "ticker", "cta", "follow", "pin", "handwrite", "wordCaptions", "notify", "alerts", "social", "message", "emoji", "steps", "highlight"].forEach(function (k) { PV[k] = 1; });
  function kitFonts() {
    var k = kit(), st = $("#kitFontFaces");
    if (!st) { st = document.createElement("style"); st.id = "kitFontFaces"; document.head.appendChild(st); }
    st.textContent = '@font-face{font-family:"KDisp";src:local("' + (k.fontDisplay || "Poppins-Bold") + '")}@font-face{font-family:"KBody";src:local("' + (k.fontBody || "Poppins-Medium") + '")}@font-face{font-family:"KHand";src:local("' + (k.fontHand || "Caveat-Bold") + '")}';
  }
  function chars(t, cls) { return String(t).split("").map(function (ch, i) { return '<i style="--i:' + i + '">' + (ch === " " ? "&nbsp;" : escHTML(ch)) + "</i>"; }).join(""); }
  function pvRender(el, pid) {
    var box = $("[data-pv]", el); if (!box) { return; }
    var v = readForm(el), k = kit(), L = [], an = v.anim || v.bigAnim || "pop", caps = function (t) { return v.caps ? String(t).toUpperCase() : String(t); };
    var bigCss = v.look && v.look !== "none" && lookById(v.look) ? lookCSS(lookById(v.look)) : "color:" + (v.color || k.primary) + ";";
    var lines = function (t) { return String(t || "").split("\n").filter(function (x) { return x.trim(); }); };
    var boxCss = "background:" + (pid === "hook" ? (v.color || k.dark) : pid === "notify" ? (v.color || "#D9737D") : pid === "alerts" ? "linear-gradient(90deg," + (v.dark || "#1B0B0E") + "," + (v.color || "#C8102E") + ")" : k.primary) + ";color:" + (pid === "hook" || pid === "notify" || pid === "alerts" ? "#fff" : k.onPrimary) + ";";
    if (pid === "glowStack") { lines(v.text).forEach(function (t) { var big = t.trim().charAt(0) === "*"; L.push({ t: big ? caps(t.trim().slice(1)) : t, c: big ? "b" : "s" }); }); }
    else if (pid === "headline") { L = [{ t: caps(v.top), c: "s w" }, { t: caps(v.bottom), c: "b" }]; }
    else if (pid === "kinetic") { L = [{ t: v.small1, c: "s l" }, { t: caps(v.big), c: "b" }, { t: v.small2, c: "s r" }]; }
    else if (pid === "twoTier") { L = [{ t: caps(v.big), c: "b" }, { t: v.small, c: "s" }]; }
    else if (pid === "counter" || pid === "ticker") { if (v.label) { L.push({ t: v.label, c: "s" }); } L.push({ t: (v.prefix || "") + (v.value || "0") + (v.suffix || ""), c: "b count" }); if (pid === "ticker") { L.push({ t: "", c: "chart " + (v.trend === "down" ? "down" : "up") }); } }
    else if (pid === "list") { if (v.title) { L.push({ t: caps(v.title), c: "m" }); } lines(v.items).forEach(function (t) { L.push({ t: (v.bullet || "") + caps(t), c: "s list" + (v.bars ? " box" : "") }); }); }
    else if (pid === "banner" || pid === "funnel") { lines(v.items || v.text).forEach(function (t) { L.push({ t: caps(t), c: "m box skew" }); }); }
    else if (pid === "hook" || pid === "alerts") { lines(v.items || v.text).forEach(function (t) { L.push({ t: t.replace(/^[!xvi?]\s/i, pid === "alerts" ? "⚠ " : ""), c: "m box" }); }); }
    else if (pid === "pill" || pid === "notify" || pid === "follow") { L = [{ t: v.text || v.before, c: "m box pill" }]; }
    else if (pid === "caption") { L = [{ t: caps(v.text), c: "m" + (v.bar ? " box" : "") }]; }
    else if (pid === "neon") { L = [{ t: caps(v.text), c: "b neon" }]; }
    else if (pid === "handwrite") { lines(v.text).forEach(function (t) { var u = t.charAt(0) === "_"; L.push({ t: t.replace(/^[_+\-]+/, ""), c: "hand" + (u ? " ul" : "") }); }); an = "type"; }
    else if (pid === "wordCaptions") { L = [{ t: caps(String(v.text || "").split(/\s+/).slice(0, Math.max(1, v.group || 1)).join(" ")), c: "b" }]; an = "pop"; }
    else if (pid === "social") { L = [{ t: v.text, c: "card " + (v.dark ? "dark" : "") + " " + (v.style || "") }]; }
    else if (pid === "message") { L = [{ t: v.text, c: "msg" }]; an = "type"; }
    else if (pid === "emoji") { L = [{ t: v.items, c: "b emo" }]; }
    else if (pid === "steps") { L = [{ t: lines(v.items).join("  ●  "), c: "s steps" }]; an = "fade"; }
    else if (pid === "highlight") { L = [{ t: "highlight this", c: "m hl" }]; an = "none"; }
    else if (pid === "glitch") { L = [{ t: caps(v.text), c: "b glitch" }]; }
    else if (pid === "cta") { lines(v.text).forEach(function (t) { L.push({ t: caps(t), c: "b" }); }); }
    else if (pid === "pin") { L = [{ t: "📍", c: "m" }, { t: caps(v.label), c: "m" }]; }
    var perChar = an === "letters" || an === "type";
    box.innerHTML = '<div class="pvst pv-' + an + '">' + L.map(function (l, i) {
      var style = l.c.indexOf("b") === 0 ? bigCss : l.c.indexOf("box") >= 0 ? boxCss : l.c.indexOf("hl") >= 0 ? "" : "color:" + (v.smallColor || v.textColor || k.text) + ";";
      if (l.c.indexOf("neon") >= 0) { style = "color:#fff;border-color:" + (v.color || "#FF3030") + ";box-shadow:0 0 12px " + (v.color || "#FF3030") + ",inset 0 0 10px " + (v.color || "#FF3030") + ";"; }
      if (l.c.indexOf("hl") >= 0) { style = "--hl:" + (v.color || "#FFE45C") + ";"; }
      return '<div class="pvl ' + l.c + '" style="--l:' + i + '"><span style="' + style + '">' + (perChar ? chars(l.t) : escHTML(l.t)) + "</span></div>";
    }).join("") + "</div>";
  }
  function pvAll() { kitFonts(); $$(".card[data-preset]").forEach(function (c) { if (c._pv) { c._pv(); } }); }

  /* ---------- sound ---------- */
  var SFX_GROUPS = [
    ["Pops & clicks", [["pop", "Pop"], ["popui", "UI pop"], ["popjug", "Jug pop"], ["popcartoon", "Cartoon pop"], ["popmouth", "Mouth pop"], ["popbubble", "Bubble pop"], ["popsynth", "Synth pop"], ["popsmall", "Small pop"], ["softpop", "Soft pop"], ["brightpop", "Bright pop"], ["surprisepop", "Surprise pop"], ["click", "Click"], ["switch", "Switch"], ["snap", "Snap"], ["bubble", "Bubble"]]],
    ["Whoosh & transitions", [["whoosh", "Whoosh"], ["fastwhoosh", "Fast whoosh"], ["swoosh", "Swoosh"], ["whip", "Whip"], ["slice", "Slice"], ["swipe", "Swipe"], ["magicswoosh", "Magic swish"], ["zoom", "Zoom"], ["rewind", "Rewind"], ["flashback", "Flashback"], ["drumwhoosh", "Drum whoosh"], ["deepwhoosh", "Deep whoosh"], ["bubbletrans", "Bubble transition"], ["laserpass", "Laser pass"], ["belltrans", "Bell transition"], ["revtrans", "Reverse transition"]]],
    ["Risers & booms", [["riser", "Riser"], ["riser2", "Sci-fi riser"], ["reverseboom", "Reverse boom"], ["revealer", "Revealer"], ["impact", "Impact"], ["boom", "Deep boom"], ["vineboom", "Vine boom"], ["cinemaboom", "Cinematic boom"], ["trailerboom", "Trailer boom"], ["bassdrop", "Bass drop"], ["punch", "Punch"]]],
    ["Cinematic", [["slam", "Cinematic slam"], ["futureboom", "Futuristic boom"], ["bellimpact", "Bell impact"], ["cymbal", "Cymbal crash"], ["thunder", "Thunder crack"], ["transriser", "Transition riser"]]],
    ["UI & phone", [["ding", "Ding"], ["notification", "Notification"], ["chat", "Chat message"], ["swipeding", "Swipe + ding"], ["check", "Tick"], ["glitch", "Glitch"], ["camera", "Camera"], ["shutter", "Shutter"], ["typing", "Typewriter"], ["keyboard", "Keyboard"]]],
    ["Tech & glitch", [["glitch2", "Short glitch"], ["zap", "Electric zap"], ["error", "Error beep"], ["data", "Data / computer"], ["scanner", "Scanner"], ["mouseclick", "Mouse click"], ["phonetap", "Phone tap"], ["slate", "Film slate"]]],
    ["Money & success", [["coin", "Cha-ching"], ["kaching", "Cash register"], ["success", "Success"], ["correct", "Correct"], ["wrong", "Wrong"], ["tada", "Ta-da"], ["levelup", "Level up"], ["sparkle", "Sparkle"], ["magic", "Magic"], ["shine", "Anime shine"], ["highlight", "Highlight"], ["idea", "Idea bell"], ["twinkle", "Twinkle"], ["coin8bit", "8-bit coin"], ["applause", "Applause"]]],
    ["Memes & reactions", [["scratch", "Record scratch"], ["bruh", "Bruh"], ["badumtss", "Ba dum tss"], ["animewow", "Anime wow"], ["crickets", "Crickets"], ["gasp", "Crowd gasp"], ["cheer", "Crowd cheer"], ["drumroll", "Drum roll"], ["heartbeat", "Heartbeat"]]],
    ["Cartoon & comedy", [["boing", "Boing"], ["bonk", "Bonk"], ["anvil", "Anvil drop"], ["cartoonhit", "Cartoon hit"], ["spring", "Spring whizz"], ["awkward", "Awkward"], ["sadtrombone", "Sad trombone"], ["wow", "Wow"], ["rizz", "Rizz"], ["cartoonlaugh", "Cartoon laugh"], ["audiencelaugh", "Audience laugh"]]],
    ["Paper & time", [["paper", "Paper flip"], ["pageturn", "Page turn"], ["marker", "Marker"], ["clock", "Clock ticking"], ["countdown", "Countdown"]]]
  ];
  var SFX = []; SFX_GROUPS.forEach(function (g) { SFX = SFX.concat(g[1]); });
  var SFX_FOR = { liquidGlass: "bubbletrans", counter: "kaching", ticker: "coin", follow: "click", impact: "cinemaboom", glitch: "glitch", recFrame: "camera", alerts: "notification", notify: "notification", steps: "check", tiles: "pop", message: "typing", punchZoom: "vineboom", focusRing: "sparkle", social: "notification", emoji: "pop", highlight: "highlight", route: "whoosh", beforeAfter: "swipe", icon: "pop", doodle: "swoosh", handwrite: "paper", glowStack: "softpop", neon: "switch", cta: "click", logo: "sparkle", blurTransition: "whoosh", flash: "camera", camShake: "punch" };
  var SFX_ANIM = { pop: "pop", slide: "whoosh", blur: "swoosh", letters: "swoosh", flicker: "glitch", words: "softpop", type: "typing" };
  function sfxPath(n) { return (cep ? extPath() : "") + "/sfx/" + n + ".wav"; }
  /* one sound at a time: ▶ plays, ⏸ pauses, ■ stops all */
  var sfxNow = null, sfxBtn = null;
  function sfxIcon(b, playing) { if (b) { b.textContent = playing ? "⏸" : "▶"; b.title = playing ? "Pause" : "Listen"; b.classList.toggle("playing", playing); } }
  function stopSfx() { if (sfxNow) { sfxNow.pause(); sfxNow.currentTime = 0; } sfxIcon(sfxBtn, false); sfxNow = null; sfxBtn = null; }
  function playSfx(n, b) {
    if (sfxBtn === b && sfxNow) {
      if (sfxNow.paused) { sfxNow.play(); sfxIcon(b, true); } else { sfxNow.pause(); sfxIcon(b, false); }
      return;
    }
    stopSfx();
    try {
      var a = new Audio("sfx/" + n + ".wav"); a.volume = 0.7;
      a.addEventListener("ended", function () { if (sfxNow === a) { sfxIcon(sfxBtn, false); sfxNow = null; sfxBtn = null; } });
      sfxNow = a; sfxBtn = b; a.play(); sfxIcon(b, true);
    } catch (e) {}
  }
  function autoSfx(name, p) {
    if (!prefs.autoSfx || !cep) { return; }
    var n = SFX_FOR[name] || SFX_ANIM[p.anim || p.bigAnim] || "";
    if (n) { run("sfx", { path: sfxPath(n), db: prefs.sfxDb || -6 }, function () {}); }
  }

  /* ---------- Finish page ---------- */
  function buildFinish() {
    var box = $("#finishForms");
    var sfx = document.createElement("div"); sfx.className = "card";
    sfx.innerHTML = '<div class="card-h"><b>Sound effects</b><small>click ▶ to listen</small></div><p class="hint">Adds the sound at the playhead (in a “TC SFX” folder). Turn on <b>Auto</b> to drop a matching sound with every preset (pop, whoosh, coin…).</p>' +
      '<div class="sfxtop"><input type="text" class="sfxfind" id="sfxFind" placeholder="Filter sounds… (boom, pop, cash)"><button class="btn ghost small" id="sfxStop" title="Stop all sounds">■ Stop</button></div>' + SFX_GROUPS.map(function (g) { return '<div class="sfxg"><h4>' + g[0] + '</h4><div class="sfx">' + g[1].map(function (x) { return '<div class="sfxi" data-name="' + (x[0] + " " + x[1] + " " + g[0]).toLowerCase() + '"><button class="btn ghost small" data-play="' + x[0] + '" title="Listen">▶</button><button class="btn small" data-sfx="' + x[0] + '">' + x[1] + "</button></div>"; }).join("") + "</div></div>"; }).join("") +
      '<div class="grid">' + fieldHTML("sx", ["autoSfx", "Auto sound with presets", "tog"], !!prefs.autoSfx) + fieldHTML("sx", ["sfxDb", "Volume (dB)", "range", -30, 6, 1], prefs.sfxDb == null ? -6 : prefs.sfxDb) + "</div>";
    box.appendChild(sfx); wire(sfx);
    sfx.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) { return; }
      if (b.dataset.play) { playSfx(b.dataset.play, b); return; }
      if (b.id === "sfxStop") { stopSfx(); return; }
      if (b.dataset.sfx) { run("sfx", { path: sfxPath(b.dataset.sfx), db: +$("#sx-sfxDb").value }); }
    });
    $("#sfxFind").addEventListener("input", function () { var q = this.value.trim().toLowerCase(); $$(".sfxg", sfx).forEach(function (g) { var any = false; $$(".sfxi", g).forEach(function (i) { var on = !q || i.dataset.name.indexOf(q) >= 0; i.hidden = !on; any = any || on; }); g.hidden = !any; }); });
    sfx.addEventListener("change", function (e) { if (e.target.id === "sfxFind") { return; } prefs.autoSfx = $("#sx-autoSfx").checked; prefs.sfxDb = +$("#sx-sfxDb").value; savePrefs(); });
    ["punchZoom", "grade", "logo"].forEach(function (pid) { box.appendChild(presetCard(pid)); });
    var qc = document.createElement("div"); qc.className = "card"; qc.id = "qcCard";
    qc.innerHTML = '<div class="card-h"><b>QC check before render</b><small>active comp</small></div><p class="hint">Finds text under the Instagram buttons / caption, off-screen or touching the edge, empty text, missing fonts and footage, double spaces, repeated words and common typos. Click a problem to jump to that layer.</p>' +
      '<div class="grid">' + fieldHTML("qc", ["safe", "Safe-zone + edge check", "tog"], true) + fieldHTML("qc", ["spell", "Spelling checks", "tog"], true) + '</div><button class="btn" id="qcRun">Run QC check</button><div id="qcOut" class="qcout"></div>';
    box.appendChild(qc); wire(qc);
    $("#qcRun").addEventListener("click", function () {
      if (!cep) { $("#qcOut").innerHTML = '<p class="hint">Runs inside After Effects.</p>'; return; }
      run("qc", { safe: $("#qc-safe").checked, spell: $("#qc-spell").checked }, function (r) {
        var rows = String(r || "").split("\n"), head = rows.shift() || "", n = parseInt(head.split("|")[1], 10) || 0;
        if (!n) { $("#qcOut").innerHTML = '<div class="qcok">✓ All clear: nothing to fix</div>'; toast("QC: all clear", "ok"); return; }
        $("#qcOut").innerHTML = '<div class="qchead">' + n + " thing(s) to check</div>" + rows.map(function (x) { var a = x.split("|"); return '<button class="qcrow" data-layer="' + a[0] + '"><b>#' + a[0] + " " + escHTML(a[1]) + "</b><span>" + escHTML(a.slice(2).join("|")) + "</span></button>"; }).join("");
        toast("QC: " + n + " thing(s) to check", "err");
      });
    });
    $("#qcOut").addEventListener("click", function (e) { var b = e.target.closest("[data-layer]"); if (b) { run("selectLayer", { index: +b.dataset.layer }); } });
  }

  /* ---------- team folder sync ---------- */
  function bundle() { return { app: "Tahmid Cynha Motion", version: 3, stamp: Date.now(), kits: kits, looks: looks, icons: myIcons.filter(function (i) { return i.kind === "svg"; }), presets: mine, defaults: cardDefs }; }
  function mergeBundle(d) {
    var n = 0;
    var merge = function (list, into, ok) { (list || []).forEach(function (x) { if (!ok(x)) { return; } var at = -1; into.forEach(function (y, i) { if (y.id === x.id) { at = i; } }); if (at >= 0) { into[at] = x; } else { into.push(x); } n++; }); };
    merge(d.kits, kits, function (k) { return k && k.id && k.name && k.primary; });
    merge(d.looks, looks, function (l) { return l && l.id && l.stops; });
    merge(d.icons, myIcons, function (i) { return i && i.id && i.parts; });
    if (d.presets) { Object.keys(d.presets).forEach(function (pid) { var have = mine[pid] || []; mine[pid] = have.concat((d.presets[pid] || []).filter(function (m) { return !have.some(function (x) { return x.name === m.name; }); })); }); store(LS.mine, mine); }
    if (d.defaults) { Object.keys(d.defaults).forEach(function (pid) { cardDefs[pid] = d.defaults[pid]; }); store(LS.defs, cardDefs); }
    saveKits(); saveLooks(); saveIcons(); switchKit(active); buildLookList(); refreshLookSelects(); buildIconGrid();
    return n;
  }
  function libPath() { return prefs.syncFolder ? prefs.syncFolder.replace(/[\\\/]+$/, "") + "/TahmidCynha-library.json" : ""; }
  function syncStatus(msg) { var s = $("#syncStatus"); if (s) { s.textContent = msg || (prefs.syncFolder ? "Team folder: " + prefs.syncFolder + (prefs.syncStamp ? " · last sync " + ago(prefs.syncStamp) : "") : "No team folder yet."); } }
  function syncPull(quiet) {
    if (!libPath()) { if (!quiet) { toast("Choose the team folder first", "err"); } return; }
    if (!cep) { toast("Team sync runs inside After Effects", ""); return; }
    run("readPath", { path: libPath() }, function (txt) {
      if (!txt) { if (!quiet) { toast("No library in the team folder yet. Click “Publish to team” first.", "err"); } return; }
      try {
        var d = JSON.parse(txt);
        if (quiet && prefs.syncStamp && d.stamp && d.stamp <= prefs.syncStamp) { return; }
        var n = mergeBundle(d); prefs.syncStamp = d.stamp || Date.now(); savePrefs(); syncStatus();
        toast("Team library: " + n + " item(s) updated", "ok");
      } catch (e) { toast("The team library file is damaged", "err"); }
    });
  }
  function syncPush() {
    if (!libPath()) { toast("Choose the team folder first", "err"); return; }
    if (!cep) { toast("Team sync runs inside After Effects", ""); return; }
    var b = bundle();
    run("writePath", { path: libPath(), content: JSON.stringify(b) }, function () { prefs.syncStamp = b.stamp; savePrefs(); syncStatus(); toast("Published to the team folder", "ok"); });
  }
  function buildSync() {
    var c = document.createElement("div"); c.className = "card";
    c.innerHTML = '<div class="card-h"><b>Team folder sync</b><small>Google Drive / Dropbox / shared folder</small></div><p class="hint">Pick a folder everyone has (e.g. a shared Google Drive folder). <b>Publish</b> saves clients, looks, my icons, my presets and saved card settings there. Everyone else clicks <b>Get latest</b>, or turns on auto-update when the panel opens.</p>' +
      '<p class="hint" id="syncStatus"></p><div class="row3"><button class="btn ghost" id="syncPick">Choose folder</button><button class="btn" id="syncPush">Publish to team</button><button class="btn ghost" id="syncPull">Get latest</button></div>' +
      '<div class="grid">' + fieldHTML("sy", ["auto", "Auto-update when the panel opens", "tog"], !!prefs.syncAuto) + "</div>";
    $("#page-kits").appendChild(c); wire(c); syncStatus();
    $("#syncPick").addEventListener("click", function () { if (!cep) { toast("Runs inside After Effects", ""); return; } run("pickFolder", {}, function (f) { if (f) { prefs.syncFolder = f; savePrefs(); syncStatus(); syncPull(true); } }); });
    $("#syncPush").addEventListener("click", syncPush);
    $("#syncPull").addEventListener("click", function () { syncPull(false); });
    $("#sy-auto").addEventListener("change", function () { prefs.syncAuto = this.checked; savePrefs(); });
  }

  /* ---------- preview on/off ---------- */
  function wirePreviewToggle() {
    var b = $("#pvToggle");
    var paint = function () { b.classList.toggle("on", prefs.preview !== false); b.title = prefs.preview !== false ? "Live previews on (click to hide)" : "Live previews off (click to show)"; };
    paint();
    b.addEventListener("click", function () { prefs.preview = prefs.preview === false; savePrefs(); paint(); $$("[data-pv]").forEach(function (x) { x.hidden = prefs.preview === false; }); if (prefs.preview !== false) { pvAll(); } });
  }

  /* ---------- panel (UI) colour: each person picks their own ---------- */
  var UI_DEFAULT = "#8444F3";
  var UI_SWATCHES = ["#8444F3", "#F7B72D", "#FF6A3D", "#FF3B6B", "#E040FB", "#5B6CFF", "#2F9BFF", "#00C2D1", "#1ED38A", "#8BD448", "#FFFFFF", "#B0B3C0"];
  function hexRgb(h) { h = String(h).replace("#", ""); if (h.length === 3) { h = h.replace(/./g, "$&$&"); } var n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function rgbHex(r) { return "#" + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? "0" : "") + v.toString(16); }).join("").toUpperCase(); }
  function mixC(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function hueOf(r) { var R = r[0] / 255, G = r[1] / 255, B = r[2] / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn, h = 0; if (!d) { return { h: 0, s: 0 }; } if (mx === R) { h = ((G - B) / d) % 6; } else if (mx === G) { h = (B - R) / d + 2; } else { h = (R - G) / d + 4; } return { h: (h * 60 + 360) % 360, s: d / (1 - Math.abs(mx + mn - 1) || 1) }; }
  function lum(r) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r[0]) + 0.7152 * f(r[1]) + 0.0722 * f(r[2]); }
  function validHex(h) { return /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(h).trim()); }
  function applyUiColor(hex) {
    if (!validHex(hex)) { hex = UI_DEFAULT; }
    hex = rgbHex(hexRgb(hex));
    var r = hexRgb(hex), st = document.documentElement.style, base = hueOf(hexRgb(UI_DEFAULT)), me = hueOf(r);
    st.setProperty("--acc", hex);
    st.setProperty("--acc2", rgbHex(mixC(r, [255, 255, 255], 0.3)));
    st.setProperty("--acc3", rgbHex(mixC(r, [0, 0, 0], 0.2)));
    st.setProperty("--acc-rgb", r.join(","));
    st.setProperty("--on-acc", lum(r) > 0.45 ? "#15131C" : "#FFFFFF");
    if (typeof drawGraph === "function") { try { drawGraph(); } catch (e) {} }
    return hex;
  }
  var uiPop = null;
  function closeUiPop(revert) { if (!uiPop) { return; } if (revert) { applyUiColor(prefs.uiColor || UI_DEFAULT); } uiPop.remove(); uiPop = null; $("#uiColorBtn").classList.remove("on"); }
  function openUiPop() {
    if (uiPop) { closeUiPop(true); return; }
    var cur = prefs.uiColor || UI_DEFAULT, pick = cur, b = $("#uiColorBtn"), r = b.getBoundingClientRect();
    uiPop = document.createElement("div"); uiPop.className = "uipop";
    uiPop.innerHTML = '<h4>Panel colour</h4><p>Only changes how the panel looks on this computer. Client colours stay the same.</p>' +
      '<div class="uisw">' + UI_SWATCHES.map(function (c) { return '<button data-c="' + c + '" style="background:' + c + '" title="' + c + '"></button>'; }).join("") + "</div>" +
      '<div class="uicustom"><input type="color" id="uiCol"><input type="text" id="uiHex" maxlength="7" spellcheck="false"></div>' +
      '<div class="uirow"><button class="btn" id="uiSave">Save</button><button class="btn ghost" id="uiReset">Reset</button><button class="btn ghost" id="uiCancel">Cancel</button></div><div class="uinote" id="uiNote"></div>';
    document.body.appendChild(uiPop);
    uiPop.style.top = (r.bottom + 6) + "px"; uiPop.style.left = Math.max(8, Math.min(r.right - 260, window.innerWidth - 268)) + "px";
    b.classList.add("on");
    var paint = function (hex, from) {
      pick = applyUiColor(hex);
      if (from !== "col") { $("#uiCol").value = pick.toLowerCase(); }
      if (from !== "hex") { $("#uiHex").value = pick; }
      $$(".uisw button", uiPop).forEach(function (x) { x.classList.toggle("on", x.dataset.c === pick); });
      $("#uiNote").textContent = pick === (prefs.uiColor || UI_DEFAULT) ? "Saved ✓" : "Not saved yet: click Save to keep it";
    };
    paint(cur);
    uiPop.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) { return; }
      if (t.dataset.c) { paint(t.dataset.c); }
      else if (t.id === "uiSave") { prefs.uiColor = pick; savePrefs(); paint(pick); toast("Panel colour saved", "ok"); setTimeout(function () { closeUiPop(false); }, 500); }
      else if (t.id === "uiReset") { paint(UI_DEFAULT); }
      else if (t.id === "uiCancel") { closeUiPop(true); }
    });
    $("#uiCol").addEventListener("input", function () { paint(this.value, "col"); });
    $("#uiHex").addEventListener("input", function () { var v = this.value.trim(); if (v.charAt(0) !== "#") { v = "#" + v; } if (/^#[0-9a-f]{6}$/i.test(v)) { paint(v, "hex"); } });
  }
  function wireUiColor() {
    applyUiColor(prefs.uiColor || UI_DEFAULT);
    $("#uiColorBtn").addEventListener("click", function (e) { e.stopPropagation(); openUiPop(); });
    document.addEventListener("mousedown", function (e) { if (uiPop && !uiPop.contains(e.target) && !$("#uiColorBtn").contains(e.target)) { closeUiPop(true); } }, true);
    document.addEventListener("keydown", function (e) { if (uiPop && e.key === "Escape") { closeUiPop(true); } });
  }

  /* ================= auto-update from the website (cPanel) ================= */
  var nodeReq = (window.cep_node && window.cep_node.require) || window.require || null;
  var UPD = { url: String(window.TC_UPDATE_URL || "").replace(/\/?$/, "/"), local: null, remote: null, busy: false, later: null };
  if (!window.TC_UPDATE_URL) { UPD.url = ""; }
  function nodeOk() { try { return !!(cep && nodeReq && nodeReq("fs")); } catch (e) { return false; } }
  function verCmp(a, b) { a = String(a || "0").split("."); b = String(b || "0").split("."); for (var i = 0; i < 3; i++) { var d = (parseInt(a[i], 10) || 0) - (parseInt(b[i], 10) || 0); if (d) { return d > 0 ? 1 : -1; } } return 0; }
  function httpGet(url, cb, hops) {
    var https = nodeReq("https"), http = nodeReq("http"), mod = /^https:/i.test(url) ? https : http, done = false;
    var fin = function (err, buf) { if (!done) { done = true; cb(err, buf); } };
    var req = mod.get(url, { headers: { "Cache-Control": "no-cache", "User-Agent": "TC-Panel-Updater" } }, function (res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && (hops || 0) < 5) { res.resume(); httpGet(nodeReq("url").resolve(url, res.headers.location), fin, (hops || 0) + 1); return; }
      if (res.statusCode !== 200) { res.resume(); fin(new Error("HTTP " + res.statusCode + " for " + url)); return; }
      var parts = []; res.on("data", function (c) { parts.push(c); }); res.on("end", function () { fin(null, nodeReq("buffer").Buffer.concat(parts)); }); res.on("error", fin);
    });
    req.setTimeout(30000, function () { req.abort(); fin(new Error("Timed out: " + url)); });
    req.on("error", fin);
  }
  function rmTree(p) { var fs = nodeReq("fs"), path = nodeReq("path"); try { if (fs.statSync(p).isDirectory()) { fs.readdirSync(p).forEach(function (n) { rmTree(path.join(p, n)); }); fs.rmdirSync(p); } else { fs.unlinkSync(p); } } catch (e) {} }
  function sha1(buf) { return nodeReq("crypto").createHash("sha1").update(buf).digest("hex"); }
  function mkdirp(dir) { var fs = nodeReq("fs"), path = nodeReq("path"); if (fs.existsSync(dir)) { return; } mkdirp(path.dirname(dir)); fs.mkdirSync(dir); }
  function extDir() { return extPath().replace(/\//g, nodeReq("path").sep); }
  function localVersion() {
    try { return JSON.parse(nodeReq("fs").readFileSync(nodeReq("path").join(extDir(), "version.json"), "utf8")); } catch (e) { return { version: "0.0.0" }; }
  }
  function fileUrl(rel, v) { return UPD.url + "files/" + rel.split("/").map(encodeURIComponent).join("/") + "?v=" + encodeURIComponent(v); }
  function updBar(html, kind) {
    var bar = $("#updBar");
    if (!html) { if (bar) { bar.remove(); } return; }
    if (!bar) { bar = document.createElement("div"); bar.id = "updBar"; $(".top").insertAdjacentElement("afterend", bar); }
    bar.className = "updbar " + (kind || ""); bar.innerHTML = html;
  }
  function updStatus(msg) { var s = $("#updStatus"); if (s) { s.textContent = msg; } }
  function checkUpdate(manual) {
    if (!UPD.url) { if (manual) { toast("Updates are not set up yet (run publish-update.command once)", "err"); } updStatus("Not set up yet."); return; }
    if (!nodeOk()) { if (manual) { toast("Update check runs inside After Effects", ""); } return; }
    if (UPD.busy) { return; }
    UPD.local = localVersion();
    updStatus("Checking…");
    httpGet(UPD.url + "update.json?t=" + Date.now(), function (err, buf) {
      if (err) { updStatus("Could not reach the update server: " + err.message); if (manual) { toast("Could not check for updates (no internet?)", "err"); } return; }
      var r; try { r = JSON.parse(buf.toString("utf8")); } catch (e) { updStatus("Update file on the server is damaged."); return; }
      UPD.remote = r;
      var newer = verCmp(r.version, UPD.local.version) > 0;
      updStatus("Installed: v" + UPD.local.version + " · Latest: v" + r.version + " · checked " + new Date().toLocaleTimeString());
      if (!newer) { updBar(""); if (manual) { toast("You have the latest version (v" + UPD.local.version + ")", "ok"); } return; }
      if (prefs.autoUpdate) { applyUpdate(); return; }
      if (!manual && UPD.later === r.version) { return; }
      updBar('<span class="ui"><b>Update available: v' + escHTML(r.version) + "</b><small>" + escHTML(r.notes || "") + '</small></span><button class="btn small" id="updNow">Update now</button><button class="btn ghost small" id="updLater">Later</button>', "new");
      $("#updNow").onclick = applyUpdate;
      $("#updLater").onclick = function () { UPD.later = r.version; updBar(""); };
    });
  }
  function applyUpdate() {
    var r = UPD.remote; if (!r || UPD.busy) { return; }
    var fs = nodeReq("fs"), path = nodeReq("path"), root = extDir(), tmp = path.join(root, ".update-tmp");
    var need = Object.keys(r.files || {}).filter(function (rel) {
      var p = path.join(root, rel);
      try { return sha1(fs.readFileSync(p)) !== r.files[rel].sha1; } catch (e) { return true; }
    });
    UPD.busy = true;
    var total = need.length, got = 0, failed = null, active = 0, queue = need.slice();
    var show = function () { updBar('<span class="ui"><b>Updating to v' + escHTML(r.version) + "…</b><small>" + got + " / " + total + ' files</small></span><div class="updprog"><i style="width:' + (total ? Math.round(got / total * 100) : 100) + '%"></i></div>', "busy"); };
    show();
    var finish = function () {
      if (failed) { UPD.busy = false; updBar('<span class="ui"><b>Update failed</b><small>' + escHTML(failed) + '</small></span><button class="btn small" id="updRetry">Try again</button>', "err"); $("#updRetry").onclick = applyUpdate; return; }
      try {
        need.forEach(function (rel) { var dst = path.join(root, rel); mkdirp(path.dirname(dst)); var src = path.join(tmp, rel); try { fs.unlinkSync(dst); } catch (e) {} fs.renameSync(src, dst); });
        fs.writeFileSync(path.join(root, "version.json"), JSON.stringify({ version: r.version, notes: r.notes || "" }));
        rmTree(tmp);
      } catch (e) { UPD.busy = false; updBar('<span class="ui"><b>Update failed</b><small>' + escHTML(e.message) + "</small></span>", "err"); return; }
      UPD.busy = false;
      if (r.restart) { updBar('<span class="ui"><b>Updated to v' + escHTML(r.version) + "</b><small>Restart After Effects to finish the update.</small></span>", "ok"); return; }
      updBar('<span class="ui"><b>Updated to v' + escHTML(r.version) + "</b><small>Reloading…</small></span>", "ok");
      var hf = (extPath() + "/jsx/host.jsx").replace(/\\/g, "/");
      evalHost('$.evalFile(new File("' + hf.replace(/"/g, '\\"') + '"));typeof TC', function () { setTimeout(function () { location.reload(); }, 600); });
    };
    if (!total) { finish(); return; }
    var next = function () {
      if (failed) { return; }
      if (!queue.length) { if (!active) { finish(); } return; }
      var rel = queue.shift(); active++;
      httpGet(fileUrl(rel, r.version), function (err, buf) {
        active--;
        if (!err && sha1(buf) !== r.files[rel].sha1) { err = new Error("Download check failed for " + rel); }
        if (err) { if (!failed) { failed = err.message; if (!active) { finish(); } } return; }
        try { var t = path.join(tmp, rel); mkdirp(path.dirname(t)); fs.writeFileSync(t, buf); } catch (e) { failed = e.message; if (!active) { finish(); } return; }
        got++; show(); next();
      });
    };
    for (var i = 0; i < 4; i++) { next(); }
  }
  function buildUpdateCard() {
    var c = document.createElement("div"); c.className = "card";
    c.innerHTML = '<div class="card-h"><b>Panel updates</b><small id="updVer"></small></div><p class="hint">New versions come from the website automatically. When one is ready, a bar appears at the top: click <b>Update now</b>. Turn on auto-update to install it without asking.</p>' +
      '<p class="hint" id="updStatus"></p><div class="row3"><button class="btn" id="updCheck">Check for updates</button></div>' +
      '<div class="grid">' + fieldHTML("up", ["auto", "Install updates automatically", "tog"], !!prefs.autoUpdate) + "</div>";
    $("#page-kits").appendChild(c); wire(c);
    var lv = nodeOk() ? localVersion().version : "";
    $("#updVer").textContent = lv ? "installed v" + lv : "";
    updStatus(UPD.url ? (nodeOk() ? "" : "Checks run inside After Effects.") : "Not set up yet.");
    $("#updCheck").addEventListener("click", function () { checkUpdate(true); });
    $("#up-auto").addEventListener("change", function () { prefs.autoUpdate = this.checked; savePrefs(); toast(this.checked ? "Updates will install automatically" : "You will be asked before updating", "ok"); });
  }
  function startUpdates() {
    buildUpdateCard();
    if (!UPD.url || !nodeOk()) { return; }
    try { nodeReq("fs").readdirSync(nodeReq("path").join(extDir(), ".update-tmp")); } catch (e) {}
    setTimeout(function () { checkUpdate(false); }, 2500);
    setInterval(function () { checkUpdate(false); }, 60 * 60 * 1000);
  }

  /* ---------------- start ---------------- */
  applyTheme();
  buildKitSelect(); buildKitList(); buildKitEditor(); wireKits();
  buildLookList(); buildLookEditor(); wireLooks();
  buildText(); buildNumbers(); buildIcons(); buildKeys(); kitFonts(); buildCards(); buildFx(); buildUI(); buildTools(); buildFinish(); buildFav(); buildRecent(); wireRecent(); wireSearch(); buildSync(); wirePreviewToggle(); wireUiColor(); startUpdates();
  syncKitColors(null, true); paintGradPreviews();
  keyShortcuts();
  $("#mode").textContent = cep ? "" : "preview";
  if (cep) { ensureHost(function () { loadFonts(); loadFolder(); if (prefs.syncAuto) { syncPull(true); } }); } else { loadFonts(); loadFolder(); }
  toast(cep ? "Ready. Client: " + kit().name : "Preview mode (open inside After Effects to apply presets)");
})();
