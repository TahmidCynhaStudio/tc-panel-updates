/* UI motion: button ripples, success / error feedback, filled sliders, number pops. Pure decoration. */
(function () {
  var last = null;

  // ripple from the click point on any button
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest(".btn, .seg button, .motions button, .menu button, .icons button, .looks button, .kits button, .chips .btn");
    if (!b) { return; }
    if (b.classList.contains("btn")) { last = b; }
    var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, w = document.createElement("span");
    w.className = "ripple";
    w.style.width = w.style.height = s + "px";
    w.style.left = (e.clientX - r.left - s / 2) + "px";
    w.style.top = (e.clientY - r.top - s / 2) + "px";
    b.appendChild(w);
    setTimeout(function () { w.remove(); }, 650);
  });

  // when a preset finishes, the button that started it flashes (ok) or shakes (error)
  function watchToast() {
    var t = document.getElementById("toast");
    if (!t) { return; }
    new MutationObserver(function () {
      t.classList.remove("in"); void t.offsetWidth; t.classList.add("in");
      if (!last || !document.body.contains(last)) { return; }
      var b = last, cls = t.classList.contains("err") ? "shake" : (t.classList.contains("ok") ? "done" : "");
      if (!cls) { return; }
      b.classList.remove("done", "shake"); void b.offsetWidth; b.classList.add(cls);
      setTimeout(function () { b.classList.remove(cls); }, 900);
    }).observe(t, { childList: true, characterData: true, subtree: true });
  }

  // sliders: amber fill up to the thumb
  function fillRange(r) {
    var min = +r.min || 0, max = +r.max || 100, p = max > min ? (r.value - min) / (max - min) * 100 : 0;
    r.style.setProperty("--p", p + "%");
  }
  function fillAll(root) { Array.prototype.forEach.call((root || document).querySelectorAll('input[type="range"]'), fillRange); }
  document.addEventListener("input", function (e) {
    if (e.target.type === "range") {
      fillRange(e.target);
      var o = e.target.nextElementSibling;
      if (o && o.tagName === "OUTPUT") { o.classList.remove("pop"); void o.offsetWidth; o.classList.add("pop"); }
    }
  });

  function start() {
    watchToast();
    fillAll();
    // forms are built and refilled by main.js: keep slider fills in step
    var pending = false;
    new MutationObserver(function () {
      if (pending) { return; }
      pending = true;
      requestAnimationFrame(function () { pending = false; fillAll(); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); } else { start(); }
})();
