/* SVG -> After Effects shape data.
   Paste SVG code from Flaticon, Iconify, Figma, Illustrator etc. The code is parsed (never executed),
   only drawing elements are kept, and every shape becomes bezier paths on the -50..50 icon grid. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var SHAPES = { path: 1, rect: 1, circle: 1, ellipse: 1, line: 1, polyline: 1, polygon: 1 };
  var KEEP = { svg: 1, g: 1 };
  var ATTRS = ["d", "x", "y", "width", "height", "rx", "ry", "cx", "cy", "r", "x1", "y1", "x2", "y2", "points", "transform",
    "fill", "stroke", "stroke-width", "fill-rule", "opacity", "fill-opacity", "stroke-opacity", "display", "visibility", "style"];
  var STYLE_KEYS = { fill: 1, stroke: 1, "stroke-width": 1, "fill-rule": 1, opacity: 1, "fill-opacity": 1, "stroke-opacity": 1, display: 1, visibility: 1 };

  function parseDecl(txt) {
    var o = {};
    String(txt || "").split(";").forEach(function (d) {
      var i = d.indexOf(":"); if (i < 0) { return; }
      var k = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim();
      if (STYLE_KEYS[k]) { o[k] = v; }
    });
    return o;
  }
  function parseCSS(txt) {
    var map = {};
    String(txt).replace(/\/\*[\s\S]*?\*\//g, "").replace(/([^{}]+)\{([^}]*)\}/g, function (_, sel, body) {
      sel.split(",").forEach(function (s) {
        var m = /^\s*(?:[a-z]+)?\.([\w-]+)\s*$/i.exec(s);
        if (m) { map[m[1]] = Object.assign(map[m[1]] || {}, parseDecl(body)); }
      });
    });
    return map;
  }

  // ---- build a clean copy (only drawing elements + safe attributes) ----
  function sanitize(src) {
    var doc = new DOMParser().parseFromString(String(src).trim(), "image/svg+xml");
    var root = doc.documentElement;
    if (!root || root.localName !== "svg" || doc.getElementsByTagName("parsererror").length) { throw new Error("That is not valid SVG code. Copy the SVG (not the PNG)."); }
    var css = {}, grads = {};
    Array.prototype.forEach.call(doc.getElementsByTagName("style"), function (s) { Object.assign(css, parseCSS(s.textContent)); });
    Array.prototype.forEach.call(doc.querySelectorAll("linearGradient,radialGradient"), function (g) {
      var st = g.querySelector("stop");
      var col = st && (st.getAttribute("stop-color") || parseDecl(st.getAttribute("style"))["stop-color"]);
      if (!col && st) { var sd = String(st.getAttribute("style") || "").match(/stop-color\s*:\s*([^;]+)/); col = sd && sd[1]; }
      if (g.id) { grads[g.id] = col || "#000000"; }
    });
    var out = document.createElementNS(NS, "svg");
    var vb = (root.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    var box = vb.length === 4 && vb.every(isFinite) && vb[2] > 0 && vb[3] > 0 ? vb : null;
    if (!box) {
      var w = parseFloat(root.getAttribute("width")), h = parseFloat(root.getAttribute("height"));
      if (w > 0 && h > 0) { box = [0, 0, w, h]; }
    }
    function fixPaint(v) {
      if (!v) { return v; }
      var m = /url\(\s*['"]?#([^'")\s]+)/.exec(v);
      return m ? (grads[m[1]] || "#000000") : v;
    }
    function copy(from, to) {
      Array.prototype.forEach.call(from.children, function (el) {
        var tag = el.localName;
        if (!SHAPES[tag] && !KEEP[tag]) { return; }
        var n = document.createElementNS(NS, tag === "svg" ? "g" : tag), style = {};
        (el.getAttribute("class") || "").split(/\s+/).forEach(function (c) { if (css[c]) { Object.assign(style, css[c]); } });
        Object.assign(style, parseDecl(el.getAttribute("style")));
        ATTRS.forEach(function (a) {
          if (a === "style") { return; }
          var v = el.getAttribute(a);
          if (v !== null && !(a in style)) { n.setAttribute(a, a === "fill" || a === "stroke" ? fixPaint(v) : v); }
        });
        Object.keys(style).forEach(function (k) { n.setAttribute(k, k === "fill" || k === "stroke" ? fixPaint(style[k]) : style[k]); });
        if (tag === "svg") {
          var x = parseFloat(el.getAttribute("x")) || 0, y = parseFloat(el.getAttribute("y")) || 0;
          if (x || y) { n.setAttribute("transform", "translate(" + x + " " + y + ")"); }
        }
        to.appendChild(n);
        if (!SHAPES[tag]) { copy(el, n); }
      });
    }
    // root presentation attributes (fill="none" stroke="currentColor" etc.)
    var rootStyle = Object.assign({}, parseDecl(root.getAttribute("style")));
    ["fill", "stroke", "stroke-width", "fill-rule"].forEach(function (a) { var v = root.getAttribute(a); if (v !== null && !(a in rootStyle)) { rootStyle[a] = v; } });
    var top = document.createElementNS(NS, "g");
    Object.keys(rootStyle).forEach(function (k) { top.setAttribute(k, fixPaint(rootStyle[k])); });
    out.appendChild(top);
    copy(root, top);
    return { svg: out, box: box };
  }

  // ---- path data -> absolute cubic subpaths ----
  function Scanner(d) { this.s = d; this.i = 0; }
  Scanner.prototype.ws = function () { while (this.i < this.s.length && /[\s,]/.test(this.s[this.i])) { this.i++; } };
  Scanner.prototype.cmd = function () { this.ws(); var c = this.s[this.i]; if (c && /[MmLlHhVvCcSsQqTtAaZz]/.test(c)) { this.i++; return c; } return null; };
  Scanner.prototype.more = function () { this.ws(); return this.i < this.s.length && /[-+.\d]/.test(this.s[this.i]); };
  Scanner.prototype.num = function () {
    this.ws();
    var m = /^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(this.s.slice(this.i));
    if (!m) { throw new Error("Bad path data"); }
    this.i += m[0].length; return parseFloat(m[0]);
  };
  Scanner.prototype.flag = function () { this.ws(); var c = this.s[this.i++]; if (c !== "0" && c !== "1") { throw new Error("Bad arc flag"); } return c === "1"; };

  function arcToCubics(x1, y1, rx, ry, phi, fa, fs, x2, y2) {
    if (!rx || !ry) { return [[x1, y1, x2, y2, x2, y2]]; }
    rx = Math.abs(rx); ry = Math.abs(ry);
    var sin = Math.sin(phi * Math.PI / 180), cos = Math.cos(phi * Math.PI / 180);
    var dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
    var x1p = cos * dx + sin * dy, y1p = -sin * dx + cos * dy;
    var lam = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry);
    if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
    var num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p, den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    var co = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
    var cxp = co * rx * y1p / ry, cyp = -co * ry * x1p / rx;
    var cx = cos * cxp - sin * cyp + (x1 + x2) / 2, cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
    function ang(ux, uy, vx, vy) { var a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; }
    var t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    var dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!fs && dt > 0) { dt -= 2 * Math.PI; } else if (fs && dt < 0) { dt += 2 * Math.PI; }
    var n = Math.ceil(Math.abs(dt) / (Math.PI / 2)), out = [], i, d = dt / n, k = 4 / 3 * Math.tan(d / 4);
    function pt(t) { var ex = Math.cos(t) * rx, ey = Math.sin(t) * ry; return [cos * ex - sin * ey + cx, sin * ex + cos * ey + cy]; }
    function dv(t) { var ex = -Math.sin(t) * rx, ey = Math.cos(t) * ry; return [cos * ex - sin * ey, sin * ex + cos * ey]; }
    for (i = 0; i < n; i++) {
      var a = t1 + i * d, b = a + d, p0 = pt(a), p1 = pt(b), d0 = dv(a), d1 = dv(b);
      out.push([p0[0] + k * d0[0], p0[1] + k * d0[1], p1[0] - k * d1[0], p1[1] - k * d1[1], p1[0], p1[1]]);
    }
    return out;
  }

  function pathToSubs(d) {
    var sc = new Scanner(d), subs = [], cur = null, x = 0, y = 0, sx = 0, sy = 0, lc = null, lq = null, c, prev = "";
    function start(nx, ny) { cur = { v: [{ p: [nx, ny], hi: [nx, ny], ho: [nx, ny] }], closed: false }; subs.push(cur); x = sx = nx; y = sy = ny; }
    function ensure() { if (!cur) { start(x, y); } }
    function line(nx, ny) { ensure(); cur.v.push({ p: [nx, ny], hi: [nx, ny], ho: [nx, ny] }); x = nx; y = ny; }
    function cubic(c1x, c1y, c2x, c2y, nx, ny) { ensure(); cur.v[cur.v.length - 1].ho = [c1x, c1y]; cur.v.push({ p: [nx, ny], hi: [c2x, c2y], ho: [nx, ny] }); x = nx; y = ny; lc = [c2x, c2y]; }
    while (sc.i < d.length) {
      c = sc.cmd();
      if (!c) { if (sc.more() && prev) { c = prev === "M" ? "L" : (prev === "m" ? "l" : prev); } else { sc.i++; continue; } }
      var rel = c === c.toLowerCase() && c !== "z" && c !== "Z", C = c.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
      if (C === "Z") {
        if (cur) {
          var v = cur.v, f = v[0], l = v[v.length - 1];
          if (v.length > 1 && Math.abs(f.p[0] - l.p[0]) < 1e-6 && Math.abs(f.p[1] - l.p[1]) < 1e-6) { f.hi = l.hi; v.pop(); }
          cur.closed = true; x = sx; y = sy; cur = null;
        }
        lc = lq = null; prev = c; continue;
      }
      do {
        ox = rel ? x : 0; oy = rel ? y : 0;
        if (C === "M") { start(sc.num() + ox, sc.num() + oy); C = "L"; lc = lq = null; }
        else if (C === "L") { line(sc.num() + ox, sc.num() + oy); lc = lq = null; }
        else if (C === "H") { line(sc.num() + ox, y); lc = lq = null; }
        else if (C === "V") { line(x, sc.num() + oy); lc = lq = null; }
        else if (C === "C") { var a1 = sc.num() + ox, a2 = sc.num() + oy, a3 = sc.num() + ox, a4 = sc.num() + oy; cubic(a1, a2, a3, a4, sc.num() + ox, sc.num() + oy); lq = null; }
        else if (C === "S") { var r1 = lc ? [2 * x - lc[0], 2 * y - lc[1]] : [x, y], s3 = sc.num() + ox, s4 = sc.num() + oy; cubic(r1[0], r1[1], s3, s4, sc.num() + ox, sc.num() + oy); lq = null; }
        else if (C === "Q" || C === "T") {
          var qx, qy;
          if (C === "Q") { qx = sc.num() + ox; qy = sc.num() + oy; } else { qx = lq ? 2 * x - lq[0] : x; qy = lq ? 2 * y - lq[1] : y; }
          var ex = sc.num() + ox, ey = sc.num() + oy;
          cubic(x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), ex + 2 / 3 * (qx - ex), ey + 2 / 3 * (qy - ey), ex, ey);
          lq = [qx, qy]; lc = null;
        } else if (C === "A") {
          var rx = sc.num(), ry = sc.num(), rot = sc.num(), fa = sc.flag(), fs = sc.flag(), ax = sc.num() + ox, ay = sc.num() + oy;
          arcToCubics(x, y, rx, ry, rot, fa, fs, ax, ay).forEach(function (q) { cubic(q[0], q[1], q[2], q[3], q[4], q[5]); });
          lc = lq = null;
        }
        prev = c;
      } while (sc.more());
    }
    return subs.filter(function (s) { return s.v.length > 1 || s.closed; });
  }

  function shapeToD(el) {
    var g = function (a) { return parseFloat(el.getAttribute(a)) || 0; }, t = el.localName;
    if (t === "path") { return el.getAttribute("d") || ""; }
    if (t === "line") { return "M" + g("x1") + " " + g("y1") + "L" + g("x2") + " " + g("y2"); }
    if (t === "polyline" || t === "polygon") {
      var n = (el.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number);
      if (n.length < 4) { return ""; }
      var d = "M" + n[0] + " " + n[1], i;
      for (i = 2; i + 1 < n.length; i += 2) { d += "L" + n[i] + " " + n[i + 1]; }
      return d + (t === "polygon" ? "Z" : "");
    }
    if (t === "circle" || t === "ellipse") {
      var cx = g("cx"), cy = g("cy"), rx = t === "circle" ? g("r") : g("rx"), ry = t === "circle" ? g("r") : g("ry");
      if (t === "ellipse" && !el.hasAttribute("ry")) { ry = rx; } if (t === "ellipse" && !el.hasAttribute("rx")) { rx = ry; }
      return "M" + (cx - rx) + " " + cy + "A" + rx + " " + ry + " 0 1 0 " + (cx + rx) + " " + cy + "A" + rx + " " + ry + " 0 1 0 " + (cx - rx) + " " + cy + "Z";
    }
    if (t === "rect") {
      var x = g("x"), y = g("y"), w = g("width"), h = g("height"), r1 = el.hasAttribute("rx") ? g("rx") : g("ry"), r2 = el.hasAttribute("ry") ? g("ry") : r1;
      r1 = Math.min(r1, w / 2); r2 = Math.min(r2, h / 2);
      if (!r1 || !r2) { return "M" + x + " " + y + "H" + (x + w) + "V" + (y + h) + "H" + x + "Z"; }
      return "M" + (x + r1) + " " + y + "H" + (x + w - r1) + "A" + r1 + " " + r2 + " 0 0 1 " + (x + w) + " " + (y + r2) + "V" + (y + h - r2) +
        "A" + r1 + " " + r2 + " 0 0 1 " + (x + w - r1) + " " + (y + h) + "H" + (x + r1) + "A" + r1 + " " + r2 + " 0 0 1 " + x + " " + (y + h - r2) +
        "V" + (y + r2) + "A" + r1 + " " + r2 + " 0 0 1 " + (x + r1) + " " + y + "Z";
    }
    return "";
  }

  function toHex(c) {
    if (!c || c === "none" || /^url/.test(c)) { return null; }
    var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?/.exec(c);
    if (!m) { return null; }
    if (m[4] !== undefined && parseFloat(m[4]) === 0) { return null; }
    return "#" + [m[1], m[2], m[3]].map(function (v) { var h = Math.round(+v).toString(16); return h.length < 2 ? "0" + h : h; }).join("").toUpperCase();
  }
  function r2(n) { return Math.round(n * 100) / 100; }

  window.tcSvgToIcon = function (src) {
    var res = sanitize(src), holder = document.createElement("div");
    holder.style.cssText = "position:fixed;left:-20000px;top:0;width:10px;height:10px;overflow:hidden;color:#000";
    res.svg.setAttribute("width", "10"); res.svg.setAttribute("height", "10"); res.svg.style.overflow = "visible";
    holder.appendChild(res.svg); document.body.appendChild(holder);
    var parts = [], all = [], colors = {};
    try {
      Array.prototype.forEach.call(res.svg.querySelectorAll("path,rect,circle,ellipse,line,polyline,polygon"), function (el) {
        var cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") { return; }
        var fill = toHex(cs.fill), strokeC = toHex(cs.stroke), sw = parseFloat(cs.strokeWidth) || 0;
        if (!fill && !(strokeC && sw > 0)) { return; }
        if (el.localName === "line" || el.localName === "polyline") { fill = null; if (!strokeC) { return; } }
        var op = parseFloat(cs.opacity) * parseFloat(cs.fillOpacity || 1), a = el.parentNode;
        while (a && a !== res.svg) { if (a.getAttribute) { op *= parseFloat(getComputedStyle(a).opacity) || 1; } a = a.parentNode; }
        if (op <= 0.01) { return; }
        var m = el.getCTM() || { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
        var T = function (p) { return [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f]; };
        var subs = pathToSubs(shapeToD(el));
        if (!subs.length) { return; }
        subs.forEach(function (s) { s.v.forEach(function (v) { v.p = T(v.p); v.hi = T(v.hi); v.ho = T(v.ho); all.push(v.p); }); });
        if (fill) { colors[fill] = 1; } if (strokeC) { colors[strokeC] = 1; }
        parts.push({ subs: subs, fill: fill, stroke: strokeC && sw > 0 ? strokeC : null, sw: sw * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), rule: cs.fillRule === "evenodd" ? "evenodd" : "nonzero", op: Math.min(1, op) });
      });
    } finally { holder.remove(); }
    if (!parts.length) { throw new Error("No drawable shapes found in this SVG."); }
    // fit: keep the designer's viewBox padding when there is one, else fit the drawing
    var box = res.box;
    if (!box) {
      var xs = all.map(function (p) { return p[0]; }), ys = all.map(function (p) { return p[1]; });
      var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
      box = [x0, y0, Math.max.apply(null, xs) - x0 || 1, Math.max.apply(null, ys) - y0 || 1];
    }
    var k = 100 / Math.max(box[2], box[3]), cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2;
    var N = function (p) { return [r2((p[0] - cx) * k), r2((p[1] - cy) * k)]; };
    var out = [];
    parts.forEach(function (pt) {
      var paths = pt.subs.map(function (s) {
        var v = [], ii = [], oo = [];
        s.v.forEach(function (q) { var P = N(q.p), I = N(q.hi), O = N(q.ho); v.push(P); ii.push([r2(I[0] - P[0]), r2(I[1] - P[1])]); oo.push([r2(O[0] - P[0]), r2(O[1] - P[1])]); });
        return { v: v, i: ii, o: oo, c: s.closed };
      });
      var last = out[out.length - 1];
      // merge neighbours with the same paint to keep the shape layer light
      if (last && last.fill === pt.fill && last.stroke === pt.stroke && last.rule === "nonzero" && pt.rule === "nonzero" && last.op === pt.op && Math.abs(last.sw - pt.sw * k) < 0.01) {
        last.paths = last.paths.concat(paths);
      } else {
        out.push({ t: "g", paths: paths, fill: pt.fill, stroke: pt.stroke, sw: r2(pt.sw * k), rule: pt.rule, op: r2(pt.op) });
      }
    });
    return { parts: out, multi: Object.keys(colors).length > 1, colors: Object.keys(colors) };
  };
})();
