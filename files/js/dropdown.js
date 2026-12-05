/* Custom dropdowns: every <select> in the panel gets a styled button + menu.
   The real <select> stays (hidden) and keeps its value, so all form code works unchanged. */
(function () {
  var P = HTMLSelectElement.prototype;
  var dVal = Object.getOwnPropertyDescriptor(P, "value"), dIdx = Object.getOwnPropertyDescriptor(P, "selectedIndex");
  var openSel = null, pop = null, active = -1;

  function paint(sel) {
    var b = sel._ddBtn; if (!b) { return; }
    var o = sel.options[sel.selectedIndex], sw = b.querySelector(".dd-sw"), s = o && o.getAttribute("data-sw");
    b.querySelector(".dd-t").textContent = o ? o.textContent : "";
    sw.hidden = !s; sw.style.background = s || "";
  }
  function enhance(sel) {
    if (sel._ddBtn || sel.multiple) { return; }
    var b = document.createElement("button");
    b.type = "button"; b.className = "dd-btn";
    b.innerHTML = '<i class="dd-sw" hidden></i><span class="dd-t"></span>';
    if (sel.getAttribute("aria-label")) { b.setAttribute("aria-label", sel.getAttribute("aria-label")); }
    b.setAttribute("aria-haspopup", "listbox");
    sel.parentNode.insertBefore(b, sel.nextSibling);
    sel.classList.add("dd-native");
    sel._ddBtn = b;
    Object.defineProperty(sel, "value", { configurable: true, get: function () { return dVal.get.call(this); }, set: function (v) { dVal.set.call(this, v); paint(this); } });
    Object.defineProperty(sel, "selectedIndex", { configurable: true, get: function () { return dIdx.get.call(this); }, set: function (v) { dIdx.set.call(this, v); paint(this); } });
    sel.addEventListener("change", function () { paint(sel); });
    new MutationObserver(function () { paint(sel); }).observe(sel, { childList: true, subtree: true, attributes: true, characterData: true });
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); if (openSel === sel) { close(); } else { open(sel); } });
    b.addEventListener("keydown", function (e) {
      if (openSel) { return; }
      if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " ") { e.preventDefault(); open(sel); }
    });
    paint(sel);
  }
  function mark(i) {
    var items = pop.querySelectorAll(".ddi"), k;
    for (k = 0; k < items.length; k++) { items[k].classList.toggle("hot", k === i); }
    active = i;
    if (items[i]) { items[i].scrollIntoView({ block: "nearest" }); }
  }
  function choose(i) {
    var sel = openSel; close();
    if (!sel || i < 0) { return; }
    if (sel.selectedIndex !== i) {
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event("input", { bubbles: true }));
      sel.dispatchEvent(new Event("change", { bubbles: true }));
    }
    sel._ddBtn.focus();
  }
  function open(sel) {
    close();
    var b = sel._ddBtn, r = b.getBoundingClientRect(), i, o, it, s;
    pop = document.createElement("div");
    pop.className = "ddpop"; pop.setAttribute("role", "listbox");
    for (i = 0; i < sel.options.length; i++) {
      o = sel.options[i];
      it = document.createElement("div");
      it.className = "ddi" + (i === sel.selectedIndex ? " on" : "");
      it.setAttribute("role", "option"); it.dataset.i = i;
      s = o.getAttribute("data-sw");
      it.innerHTML = (s ? '<i class="dd-sw"></i>' : "") + "<span></span>";
      it.querySelector("span").textContent = o.textContent;
      if (s) { it.querySelector(".dd-sw").style.background = s; }
      pop.appendChild(it);
    }
    document.body.appendChild(pop);
    var w = Math.max(r.width, 150), vh = window.innerHeight, below = vh - r.bottom - 8, above = r.top - 8;
    pop.style.minWidth = w + "px";
    pop.style.left = Math.max(6, Math.min(r.left, window.innerWidth - pop.offsetWidth - 6)) + "px";
    if (below >= Math.min(pop.scrollHeight, 220) || below >= above) { pop.style.top = (r.bottom + 4) + "px"; pop.style.maxHeight = Math.max(120, below) + "px"; }
    else { pop.style.maxHeight = Math.max(120, above) + "px"; pop.style.top = Math.max(6, r.top - 4 - Math.min(pop.scrollHeight, above)) + "px"; }
    openSel = sel; b.classList.add("open");
    mark(sel.selectedIndex);
    pop.addEventListener("mousedown", function (e) { e.preventDefault(); });
    pop.addEventListener("click", function (e) { var t = e.target.closest(".ddi"); if (t) { choose(+t.dataset.i); } });
    pop.addEventListener("mousemove", function (e) { var t = e.target.closest(".ddi"); if (t && +t.dataset.i !== active) { mark(+t.dataset.i); } });
  }
  function close() {
    if (pop) { pop.remove(); pop = null; }
    if (openSel) { openSel._ddBtn.classList.remove("open"); openSel = null; }
    active = -1;
  }
  document.addEventListener("mousedown", function (e) { if (pop && !pop.contains(e.target) && !(openSel && openSel._ddBtn.contains(e.target))) { close(); } }, true);
  document.addEventListener("keydown", function (e) {
    if (!pop) { return; }
    var n = openSel.options.length;
    if (e.key === "ArrowDown") { e.preventDefault(); mark(Math.min(n - 1, active + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); mark(Math.max(0, active - 1)); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
    else if (e.key === "Escape" || e.key === "Tab") { var s = openSel; close(); if (e.key === "Escape") { e.preventDefault(); s._ddBtn.focus(); } }
  }, true);
  window.addEventListener("resize", close);
  document.addEventListener("scroll", function (e) { if (pop && !pop.contains(e.target)) { close(); } }, true);

  function scan(root) {
    if (root.tagName === "SELECT") { enhance(root); return; }
    if (root.querySelectorAll) { Array.prototype.forEach.call(root.querySelectorAll("select"), enhance); }
  }
  function start() {
    scan(document.body);
    new MutationObserver(function (ms) { ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) { scan(n); } }); }); })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); } else { start(); }
})();
