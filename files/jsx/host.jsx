/*  Tahmid Cynha Motion Toolkit - After Effects host script
    ExtendScript (ES3). Keep this file ASCII only.
    Every preset receives a payload object "p" from the panel:
      p.kit   = active brand kit (colors, fonts, gradient)
      p.*     = options of that preset
*/
var TC = (function () {
    var T = {};

    /* ---------- basics ---------- */
    function comp() {
        var c = app.project.activeItem;
        if (!(c && c instanceof CompItem)) { throw new Error("Open a composition first (click the timeline)."); }
        return c;
    }
    function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
    function rgb(hex) {
        hex = String(hex || "#ffffff").replace("#", "");
        if (hex.length === 3) { hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2); }
        return [parseInt(hex.substr(0, 2), 16) / 255, parseInt(hex.substr(2, 2), 16) / 255, parseInt(hex.substr(4, 2), 16) / 255];
    }
    function lum(hex) { var c = rgb(hex); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
    function q(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r/g, "").replace(/\n/g, "\\r") + '"'; }
    function upper(s, on) { return on ? String(s).toUpperCase() : String(s); }
    function trim(s) { return String(s).replace(/^\s+|\s+$/g, ""); }
    function lines(s) {
        var a = String(s || "").replace(/\r/g, "").split("\n"), out = [], i;
        for (i = 0; i < a.length; i++) { if (trim(a[i]) !== "") { out.push(trim(a[i])); } }
        return out;
    }
    function selectedLayers(c) {
        var s = c.selectedLayers;
        if (!s || s.length === 0) { throw new Error("Select one or more layers first."); }
        return s;
    }
    function setSpan(L, t0, dur) {
        L.startTime = 0;
        L.inPoint = t0;
        L.outPoint = Math.min(t0 + dur, L.containingComp.duration);
    }
    function tag(L, name) { try { L.name = "TC | " + name; } catch (e) {} }

    /* ---------- keyframes ---------- */
    function easeDims(prop) {
        var t = prop.propertyValueType;
        if (t === PropertyValueType.ThreeD) { return 3; }
        if (t === PropertyValueType.TwoD) { return 2; }
        return 1;
    }
    function easeKey(prop, k, inInf, outInf) {
        var n = easeDims(prop), a = [], b = [], i;
        for (i = 0; i < n; i++) { a.push(new KeyframeEase(0, Math.max(0.1, inInf))); b.push(new KeyframeEase(0, Math.max(0.1, outInf))); }
        try { prop.setTemporalEaseAtKey(k, a, b); } catch (e) {}
    }
    function keys(prop, times, values, inf) {
        var i, k;
        inf = inf || 75;
        for (i = 0; i < times.length; i++) {
            k = prop.addKey(times[i]);
            prop.setValueAtKey(k, values[i]);
        }
        for (i = 1; i <= prop.numKeys; i++) { easeKey(prop, i, inf, inf); }
    }
    function fx(L, match, name) {
        var e = L.property("ADBE Effect Parade").addProperty(match);
        if (name) { try { e.name = name; } catch (er) {} }
        return e;
    }

    /* ---------- text ---------- */
    function makeText(c, str, o) {
        var L = c.layers.addText(str);
        var tp = L.property("ADBE Text Properties").property("ADBE Text Document");
        var td = tp.value;
        try { td.resetCharStyle(); } catch (e0) {}
        if (o.font) { try { td.font = o.font; } catch (e1) {} }
        td.fontSize = o.size || 72;
        td.applyFill = true;
        td.fillColor = rgb(o.color || "#ffffff");
        td.applyStroke = !!o.stroke;
        if (o.stroke) { td.strokeColor = rgb(o.stroke); td.strokeWidth = o.strokeWidth || 4; try { td.strokeOverFill = false; } catch (e2) {} }
        td.justification = o.just === "left" ? ParagraphJustification.LEFT_JUSTIFY : (o.just === "right" ? ParagraphJustification.RIGHT_JUSTIFY : ParagraphJustification.CENTER_JUSTIFY);
        if (o.tracking !== undefined) { td.tracking = o.tracking; }
        if (o.leading) { try { td.autoLeading = false; td.leading = o.leading; } catch (e3) {} }
        tp.setValue(td);
        return L;
    }
    function rect(L, t) { return L.sourceRectAtTime(t === undefined ? L.inPoint : t, false); }
    // live anchor: keeps the layer centred on its own text even when the text changes
    function liveAnchor(L, mode) {
        var y = mode === "top" ? "r.top" : (mode === "bottom" ? "r.top+r.height" : "r.top+r.height/2");
        var x = mode === "left" ? "r.left" : (mode === "right" ? "r.left+r.width" : "r.left+r.width/2");
        L.transform.anchorPoint.expression = "var r=sourceRectAtTime(time,false);[" + x + "," + y + "]";
    }
    function place(c, L, x, y) { L.transform.position.setValue([c.width * x, c.height * y]); }
    function shadow(L, k) {
        var e = fx(L, "ADBE Drop Shadow", "TC Shadow");
        e.property("ADBE Drop Shadow-0001").setValue(rgb(k.dark || "#000000"));
        e.property("ADBE Drop Shadow-0002").setValue(90);
        e.property("ADBE Drop Shadow-0003").setValue(160);
        e.property("ADBE Drop Shadow-0004").setValue(6);
        e.property("ADBE Drop Shadow-0005").setValue(14);
    }
    // gradient inside the text: Ramp (2 colours) or Ramp + Tritone (3 colours), then matte back to the text
    function gradient(L, c1, c2, angle, c3) {
        var a = num(angle, 0) * Math.PI / 180;
        var cs = Math.cos(a).toFixed(4), sn = Math.sin(a).toFixed(4), tt = null;
        var g = fx(L, "ADBE Ramp", "TC Gradient");
        g.property("ADBE Ramp-0001").expression = "var r=sourceRectAtTime(time,false);[r.left+r.width/2-r.width/2*" + cs + ",r.top+r.height/2-r.height/2*" + sn + "]";
        g.property("ADBE Ramp-0003").expression = "var r=sourceRectAtTime(time,false);[r.left+r.width/2+r.width/2*" + cs + ",r.top+r.height/2+r.height/2*" + sn + "]";
        if (c3) {
            g.property("ADBE Ramp-0002").setValue([0, 0, 0]);
            g.property("ADBE Ramp-0004").setValue([1, 1, 1]);
            try {
                tt = fx(L, "ADBE Tritone", "TC Gradient Colours");
                tt.property("ADBE Tritone-0003").setValue(rgb(c1));
                tt.property("ADBE Tritone-0002").setValue(rgb(c2));
                tt.property("ADBE Tritone-0001").setValue(rgb(c3));
            } catch (e) {
                try { if (tt) { tt.remove(); } } catch (e2) {}
                g.property("ADBE Ramp-0002").setValue(rgb(c1));
                g.property("ADBE Ramp-0004").setValue(rgb(c3));
            }
        } else {
            g.property("ADBE Ramp-0002").setValue(rgb(c1));
            g.property("ADBE Ramp-0004").setValue(rgb(c2));
        }
        var m = fx(L, "ADBE Set Matte3", "TC Gradient Matte");
        m.property("ADBE Set Matte3-0001").setValue(L.index);
        m.property("ADBE Set Matte3-0002").setValue(4);
    }
    function lighten(hex, amt) {
        var c = rgb(hex), i, out = "#", v;
        for (i = 0; i < 3; i++) { v = Math.round((c[i] + (1 - c[i]) * amt) * 255); out += (v < 16 ? "0" : "") + v.toString(16); }
        return out;
    }
    function stripTC(L) {
        var fp = L.property("ADBE Effect Parade"), i;
        for (i = fp.numProperties; i >= 1; i--) {
            if (/^TC (Gradient|Glow|Neon|Shadow|Extrude|Shine)/.test(fp.property(i).name)) { fp.property(i).remove(); }
        }
    }
    function glowFx(L, radius, intensity, threshold, name) {
        var g = fx(L, "ADBE Glo2", name || "TC Glow");
        try { g.property("ADBE Glo2-0002").setValue(threshold); } catch (e1) {}
        try { g.property("ADBE Glo2-0003").setValue(radius); } catch (e2) {}
        try { g.property("ADBE Glo2-0004").setValue(intensity); } catch (e3) {}
        return g;
    }
    // a "look" = gradient stops + glow + extrude, made in the panel's Looks page
    function applyLook(L, lk, size) {
        if (!lk) { return; }
        var st = lk.stops || [], sz = num(size, 100) / 100;
        if (st.length >= 3) { gradient(L, st[0], st[1], lk.angle, st[2]); }
        else if (st.length === 2 && String(st[0]).toUpperCase() !== String(st[1]).toUpperCase()) { gradient(L, st[0], st[1], lk.angle); }
        else if (st.length && isText(L)) {
            var tp = L.property("ADBE Text Properties").property("ADBE Text Document"), td = tp.value;
            td.applyFill = true; td.fillColor = rgb(st[0]);
            if (tp.numKeys === 0 && !tp.expressionEnabled) { tp.setValue(td); }
        }
        if (lk.extrude) {
            var e = fx(L, "ADBE Drop Shadow", "TC Extrude");
            e.property("ADBE Drop Shadow-0001").setValue(rgb(lk.extrudeColor || "#000000"));
            e.property("ADBE Drop Shadow-0002").setValue(255);
            e.property("ADBE Drop Shadow-0003").setValue(165);
            e.property("ADBE Drop Shadow-0004").setValue(Math.max(2, 7 * sz));
            e.property("ADBE Drop Shadow-0005").setValue(0);
        }
        if (lk.glow) {
            glowFx(L, num(lk.glowRadius, 30) * sz, num(lk.glowIntensity, 1), num(lk.glowThreshold, 45));
            if (lk.neon) { glowFx(L, num(lk.glowRadius, 30) * sz * 3, num(lk.glowIntensity, 1) * 0.6, num(lk.glowThreshold, 45), "TC Glow Wide"); }
        }
        lookExtras(L, lk, sz);
    }
    function subgroup(g, name) {
        var s2 = vecs(g).addProperty("ADBE Vector Group");
        try { s2.name = name; } catch (e) {}
        return s2;
    }

    /* ---------- shapes ---------- */
    function shapeLayer(c, name) {
        var S = c.layers.addShape();
        tag(S, name);
        return S;
    }
    function group(S, name) {
        var g = S.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
        try { g.name = name; } catch (e) {}
        return g;
    }
    function vecs(g) { return g.property("ADBE Vectors Group"); }
    function fill(g, hex, op) {
        var f = vecs(g).addProperty("ADBE Vector Graphic - Fill");
        f.property("ADBE Vector Fill Color").setValue(rgb(hex));
        if (op !== undefined) { f.property("ADBE Vector Fill Opacity").setValue(op); }
        return f;
    }
    function stroke(g, hex, w) {
        var s = vecs(g).addProperty("ADBE Vector Graphic - Stroke");
        s.property("ADBE Vector Stroke Color").setValue(rgb(hex));
        s.property("ADBE Vector Stroke Width").setValue(w);
        try { s.property("ADBE Vector Stroke Line Cap").setValue(2); s.property("ADBE Vector Stroke Line Join").setValue(2); } catch (e) {}
        return s;
    }
    function addRect(g, size, pos, round) {
        var r = vecs(g).addProperty("ADBE Vector Shape - Rect");
        r.property("ADBE Vector Rect Size").setValue(size);
        if (pos) { r.property("ADBE Vector Rect Position").setValue(pos); }
        r.property("ADBE Vector Rect Roundness").setValue(round || 0);
        return r;
    }
    function addEllipse(g, size, pos) {
        var e = vecs(g).addProperty("ADBE Vector Shape - Ellipse");
        e.property("ADBE Vector Ellipse Size").setValue(size);
        if (pos) { e.property("ADBE Vector Ellipse Position").setValue(pos); }
        return e;
    }
    function addPath(g, pts, closed, inT, outT, s) {
        var sh = new Shape(), v = [], it = [], ot = [], i;
        s = s || 1;
        for (i = 0; i < pts.length; i++) {
            v.push([pts[i][0] * s, pts[i][1] * s]);
            it.push(inT && inT[i] ? [inT[i][0] * s, inT[i][1] * s] : [0, 0]);
            ot.push(outT && outT[i] ? [outT[i][0] * s, outT[i][1] * s] : [0, 0]);
        }
        sh.vertices = v; sh.inTangents = it; sh.outTangents = ot; sh.closed = !!closed;
        var p = vecs(g).addProperty("ADBE Vector Shape - Group");
        p.property("ADBE Vector Shape").setValue(sh);
        return p;
    }
    // box that follows its parent text layer (size + centre are live)
    function boxBehind(c, L, o) {
        var S = shapeLayer(c, (o.name || "Box"));
        var g = group(S, "Box");
        var px = num(o.padX, 22), py = num(o.padY, 10);
        var r = vecs(g).addProperty("ADBE Vector Shape - Rect");
        var centre = "var r=thisLayer.parent.sourceRectAtTime(time,false);[r.left+r.width/2,r.top+r.height/2]";
        r.property("ADBE Vector Rect Size").expression = "var r=thisLayer.parent.sourceRectAtTime(time,false);[r.width+" + (2 * px) + ",r.height+" + (2 * py) + "]";
        r.property("ADBE Vector Rect Position").expression = centre;
        r.property("ADBE Vector Rect Roundness").setValue(num(o.round, 0));
        if (o.border) { stroke(g, o.border, num(o.borderWidth, 3)); }
        fill(g, o.color, num(o.opacity, 100));
        var tr = g.property("ADBE Vector Transform Group");
        tr.property("ADBE Vector Anchor").expression = centre;
        tr.property("ADBE Vector Position").expression = centre;
        if (o.skew) { tr.property("ADBE Vector Skew").setValue(num(o.skew, 0)); }
        S.parent = L;
        S.transform.position.setValue([0, 0]);
        S.moveAfter(L);
        S.inPoint = L.inPoint; S.outPoint = L.outPoint;
        return S;
    }

    /* ---------- animation ---------- */
    function textAnimator(L, name, basedOn, shape) {
        var a = L.property("ADBE Text Properties").property("ADBE Text Animators").addProperty("ADBE Text Animator");
        try { a.name = name; } catch (e) {}
        var sel = a.property("ADBE Text Selectors").addProperty("ADBE Text Selector");
        var adv = sel.property("ADBE Text Range Advanced");
        try { adv.property("ADBE Text Range Type2").setValue(basedOn || 1); } catch (e1) {}
        try { adv.property("ADBE Text Range Shape").setValue(shape || 1); } catch (e2) {}
        return { anim: a, props: a.property("ADBE Text Animator Properties"), sel: sel };
    }
    function isText(L) { return L instanceof TextLayer; }

    function animIn(L, type, t0, d) {
        d = d || 0.4;
        var tf = L.transform, pos, v, a;
        if ((type === "letters" || type === "type" || type === "words") && !isText(L)) { type = "pop"; }
        if (type === "none") { return; }
        if (type === "flicker") {
            var ft = [0, 0.04, 0.08, 0.13, 0.18, 0.26], fv = [0, 100, 15, 100, 35, 100], fi, fk;
            for (fi = 0; fi < ft.length; fi++) { fk = tf.opacity.addKey(t0 + ft[fi] * d / 0.4); tf.opacity.setValueAtKey(fk, fv[fi]); }
            for (fi = 1; fi <= tf.opacity.numKeys; fi++) { tf.opacity.setInterpolationTypeAtKey(fi, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD); }
            return;
        }
        if (type === "fade") {
            keys(tf.opacity, [t0, t0 + d], [0, 100], 60);
        } else if (type === "pop") {
            keys(tf.scale, [t0, t0 + d * 0.6, t0 + d], [[0, 0, 100], [112, 112, 100], [100, 100, 100]], 70);
            keys(tf.opacity, [t0, t0 + d * 0.25], [0, 100], 40);
        } else if (type === "slide") {
            pos = tf.position.value;
            keys(tf.position, [t0, t0 + d], [[pos[0], pos[1] + 70], [pos[0], pos[1]]], 85);
            keys(tf.opacity, [t0, t0 + d * 0.6], [0, 100], 50);
        } else if (type === "blur") {
            v = fx(L, "ADBE Box Blur2", "TC Blur In");
            keys(v.property("ADBE Box Blur2-0001"), [t0, t0 + d], [30, 0], 80);
            keys(tf.opacity, [t0, t0 + d * 0.5], [0, 100], 50);
            keys(tf.scale, [t0, t0 + d], [[108, 108, 100], [100, 100, 100]], 80);
        } else if (type === "letters") {
            a = textAnimator(L, "TC Letters In", 1, 2);
            a.props.addProperty("ADBE Text Position 3D").setValue([0, 60, 0]);
            a.props.addProperty("ADBE Text Scale 3D").setValue([0, 0, 100]);
            a.props.addProperty("ADBE Text Rotation").setValue(-35);
            a.props.addProperty("ADBE Text Opacity").setValue(0);
            try { a.props.addProperty("ADBE Text Blur").setValue([12, 12]); } catch (e) {}
            keys(a.sel.property("ADBE Text Percent Start"), [t0, t0 + d * 1.6], [0, 100], 70);
        } else if (type === "type" || type === "words") {
            a = textAnimator(L, type === "words" ? "TC Word In" : "TC Type On", type === "words" ? 3 : 1, 1);
            a.props.addProperty("ADBE Text Opacity").setValue(0);
            keys(a.sel.property("ADBE Text Percent Start"), [t0, t0 + d * 1.5], [0, 100], 10);
        }
    }
    function animOut(L, type, t1, d) {
        d = d || 0.25;
        var tf = L.transform;
        if (!type || type === "none") { return; }
        if (type === "fade") {
            tf.opacity.setValueAtTime(t1 - d, tf.opacity.valueAtTime(t1 - d, false));
            keys(tf.opacity, [t1], [0], 60);
        } else if (type === "pop") {
            var s = tf.scale.valueAtTime(t1 - d, false);
            keys(tf.scale, [t1 - d, t1], [s, [0, 0, 100]], 70);
        }
    }
    function anim(list, p, t0, stagger) {
        var i, L, t;
        for (i = 0; i < list.length; i++) {
            L = list[i];
            t = t0 + (stagger || 0) * i;
            // boxes are parented to their text: they inherit position/scale, so only fade them
            if (L.parent) { animIn(L, "fade", t, num(p.speed, 0.4) * 0.5); }
            else { animIn(L, p.anim || "pop", t, num(p.speed, 0.4)); }
            if (p.out && p.out !== "none") { animOut(L, p.out, L.outPoint, 0.25); }
        }
    }

    /* ---------- presets: TEXT ---------- */
    function color(p, key) { return (p.color && p.useColor) ? p.color : p.kit[key]; }
    function textFinish(p, L) {
        if (p.lookData) { applyLook(L, p.lookData, num(p.size, 80)); }
        else if (p.gradient) { gradient(L, p.kit.grad1, p.kit.grad2, p.kit.gradAngle); }
        if (p.shadow) { shadow(L, p.kit); }
    }

    T.caption = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2);
        var L = makeText(c, upper(p.text || "Your caption", p.caps), { font: k.fontBody, size: num(p.size, 64), color: color(p, "text") });
        tag(L, "Caption"); setSpan(L, t0, dur); liveAnchor(L); place(c, L, 0.5, num(p.y, 62) / 100);
        textFinish(p, L);
        var list = [L];
        if (p.bar) { list.push(boxBehind(c, L, { name: "Caption Bar", color: k.primary, opacity: num(p.barOpacity, 60), padX: 14, padY: 4, round: 6 })); }
        anim(list, p, t0, 0);
        return "Caption added";
    };

    T.banner = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 3), ls = lines(p.text || "THIS PROPERTY\nGENERATES\n\u00A31,000/MONTH");
        var size = num(p.size, 60), y = num(p.y, 55) / 100, gap = size * 1.45, out = [], i, L, B;
        for (i = 0; i < ls.length; i++) {
            L = makeText(c, upper(ls[i], p.caps !== false), { font: k.fontDisplay, size: size, color: color(p, "onPrimary") });
            tag(L, "Banner " + (i + 1)); setSpan(L, t0 + i * 0.12, dur - i * 0.12); liveAnchor(L);
            L.transform.position.setValue([c.width / 2, c.height * y + i * gap]);
            textFinish(p, L);
            B = boxBehind(c, L, { name: "Banner Box " + (i + 1), color: k.primary, padX: 26, padY: 10, skew: num(p.skew, -14), round: num(p.round, 0) });
            out.push(L); out.push(B);
        }
        for (i = 0; i < out.length; i += 2) { anim([out[i], out[i + 1]], p, t0 + (i / 2) * 0.12, 0); }
        return ls.length + " banner line(s) added";
    };

    T.twoTier = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2.5), size = num(p.size, 130), y = num(p.y, 50) / 100;
        var big = makeText(c, upper(p.big || "\u00A311,940", p.caps), { font: k.fontDisplay, size: size, color: color(p, "primary"), tracking: -10 });
        tag(big, "Big"); setSpan(big, t0, dur); liveAnchor(big); place(c, big, 0.5, y);
        textFinish(p, big);
        var small = makeText(c, p.small || "a year", { font: k.fontBody, size: Math.round(size * 0.36), color: k.text });
        tag(small, "Small"); setSpan(small, t0 + 0.2, dur - 0.2); liveAnchor(small, "top");
        small.transform.position.setValue([c.width / 2, c.height * y + size * 0.45]);
        if (p.shadow) { shadow(small, k); }
        animIn(big, p.anim || "letters", t0, num(p.speed, 0.4));
        animIn(small, "fade", t0 + 0.25, 0.3);
        return "Big + small text added";
    };

    T.kinetic = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2.5), size = num(p.size, 150), y = num(p.y, 22) / 100;
        var big = makeText(c, upper(p.big || "THINK", p.caps), { font: k.fontDisplay, size: size, color: color(p, "primary"), tracking: -20 });
        tag(big, "Kinetic Big"); setSpan(big, t0, dur); liveAnchor(big); place(c, big, 0.5, y);
        textFinish(p, big);
        var r = rect(big, t0), w = r.width, h = r.height, list = [];
        var sSize = Math.round(size * 0.3);
        if (p.small1) {
            var a = makeText(c, p.small1, { font: k.fontBody, size: sSize, color: k.text, just: "left" });
            tag(a, "Kinetic Small A"); setSpan(a, t0 + 0.15, dur - 0.15); liveAnchor(a, "left");
            a.transform.position.setValue([c.width / 2 - w / 2 - 6, c.height * y - h / 2 + sSize * 0.2]);
            if (p.shadow) { shadow(a, k); }
            list.push(a);
        }
        if (p.small2) {
            var b = makeText(c, p.small2, { font: k.fontBody, size: sSize, color: k.text, just: "right" });
            tag(b, "Kinetic Small B"); setSpan(b, t0 + 0.3, dur - 0.3); liveAnchor(b, "right");
            b.transform.position.setValue([c.width / 2 + w / 2 + 6, c.height * y + h / 2 + sSize * 0.4]);
            if (p.shadow) { shadow(b, k); }
            list.push(b);
        }
        animIn(big, p.anim || "letters", t0, num(p.speed, 0.45));
        var i;
        for (i = 0; i < list.length; i++) { animIn(list[i], "type", t0 + 0.15 + i * 0.15, 0.3); }
        return "Kinetic text added";
    };

    T.hook = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 3);
        var L = makeText(c, p.text || "Best property\ninvestment strategy?", { font: k.fontDisplay, size: num(p.size, 44), color: "#ffffff", leading: num(p.size, 44) * 1.15 });
        tag(L, "Hook"); setSpan(L, t0, dur); liveAnchor(L); place(c, L, 0.5, num(p.y, 14) / 100);
        var B = boxBehind(c, L, { name: "Hook Box", color: p.useColor ? p.color : k.dark, padX: 26, padY: 14, round: 18 });
        anim([L, B], p, t0, 0);
        return "Hook title added";
    };

    T.pill = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2);
        var bg = p.useColor ? p.color : k.accent;
        var L = makeText(c, p.text || "only", { font: k.fontBody, size: num(p.size, 34), color: lum(bg) > 0.55 ? "#111111" : "#ffffff" });
        tag(L, "Pill"); setSpan(L, t0, dur); liveAnchor(L); place(c, L, num(p.x, 50) / 100, num(p.y, 50) / 100);
        var B = boxBehind(c, L, { name: "Pill Bg", color: bg, padX: 22, padY: 9, round: 200 });
        anim([L, B], p, t0, 0);
        return "Pill added";
    };

    T.list = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, ls = lines(p.items || "Capital growth\nCash flow\nHands-off"), size = num(p.size, 44);
        var gap = size * (p.bars ? 1.7 : 1.45), stg = num(p.stagger, 0.4), dur = num(p.dur, 4), x = num(p.x, 50) / 100, y = num(p.y, 40) / 100;
        var just = p.align || "center", i, L, B, made = 0;
        if (p.title) {
            var T0 = makeText(c, p.title, { font: k.fontDisplay, size: size * 1.3, color: color(p, "primary"), just: just });
            tag(T0, "List Title"); setSpan(T0, t0, dur); liveAnchor(T0, just === "center" ? undefined : just);
            T0.transform.position.setValue([c.width * x, c.height * y - gap * 1.2]);
            animIn(T0, p.anim || "slide", t0, 0.4);
            t0 += 0.3;
        }
        for (i = 0; i < ls.length; i++) {
            L = makeText(c, (p.bullet || "") + upper(ls[i], p.caps), { font: k.fontBody, size: size, color: p.bars ? k.onPrimary : k.text, just: just });
            tag(L, "List " + (i + 1)); setSpan(L, t0 + i * stg, dur - i * stg); liveAnchor(L, just === "center" ? undefined : just);
            L.transform.position.setValue([c.width * x, c.height * y + i * gap]);
            if (p.shadow) { shadow(L, k); }
            if (p.bars) {
                B = boxBehind(c, L, { name: "List Bar " + (i + 1), color: k.secondary, padX: 18, padY: 8, round: 10 });
                anim([L, B], { anim: p.anim === "type" ? "slide" : (p.anim || "slide"), speed: p.speed }, t0 + i * stg, 0);
            } else {
                animIn(L, p.anim || "type", t0 + i * stg, num(p.speed, 0.4));
            }
            made++;
        }
        return made + " list item(s) added";
    };

    /* ---------- presets: COUNTER ---------- */
    T.counter = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 3), cd = num(p.countDur, 0.9), size = num(p.size, 120);
        var style = p.style || "plain", y = num(p.y, 50) / 100;
        var col = style === "box" ? k.onPrimary : color(p, "primary");
        var L = makeText(c, (p.prefix || "") + (p.value || "0") + (p.suffix || ""), { font: k.fontDisplay, size: size, color: col, tracking: -10 });
        tag(L, "Counter"); setSpan(L, t0, dur); liveAnchor(L); place(c, L, num(p.x, 50) / 100, y);
        var cnt = fx(L, "ADBE Angle Control", "Count");
        var val = parseFloat(String(p.value).replace(/,/g, "")) || 0;
        keys(cnt.property("ADBE Angle Control-0001"), [t0, t0 + cd], [num(p.from, 0), val], 10);
        easeKey(cnt.property("ADBE Angle Control-0001"), 1, 10, 10);
        easeKey(cnt.property("ADBE Angle Control-0001"), 2, 90, 10);
        L.property("ADBE Text Properties").property("ADBE Text Document").expression =
            "var v=effect(\"Count\")(1).value;var d=" + num(p.decimals, 0) + ";var n=v.toFixed(d);" +
            (p.commas !== false ? "var a=n.split(\".\");a[0]=a[0].replace(/\\B(?=(\\d{3})+(?!\\d))/g,\",\");n=a.join(\".\");" : "") +
            q(p.prefix || "") + "+n+" + q(p.suffix || "");
        if (style !== "box") { textFinish(p, L); } else if (p.shadow) { shadow(L, k); }
        var list = [L];
        if (style === "box") { list.push(boxBehind(c, L, { name: "Counter Box", color: k.primary, padX: 30, padY: 12, skew: num(p.skew, -14) })); }
        if (style === "blur") {
            var b = fx(L, "ADBE Box Blur2", "TC Focus");
            keys(b.property("ADBE Box Blur2-0001"), [t0, t0 + cd], [25, 0], 80);
            keys(L.transform.opacity, [t0, t0 + 0.2], [0, 100], 40);
        } else {
            anim(list, { anim: p.anim || "pop", speed: 0.35, out: p.out }, t0, 0);
        }
        if (p.label) {
            var lab = makeText(c, p.label, { font: k.fontBody, size: Math.round(size * 0.3), color: k.text, just: "left" });
            tag(lab, "Counter Label"); setSpan(lab, t0, dur); liveAnchor(lab, "left");
            var r = rect(L, t0 + cd);
            lab.transform.position.setValue([c.width * num(p.x, 50) / 100 - r.width / 2, c.height * y - r.height / 2 - size * 0.12]);
            animIn(lab, "fade", t0, 0.3);
        }
        return "Counter added (edit the number on the \"Count\" effect)";
    };

    /* ---------- presets: ICONS ---------- */
    function drawGlyph(g, parts, s) {
        var i, pt;
        for (i = 0; i < parts.length; i++) {
            pt = parts[i];
            if (pt.t === "e") { addEllipse(g, [pt.s[0] * s, pt.s[1] * s], [pt.c[0] * s, pt.c[1] * s]); }
            else if (pt.t === "r") { addRect(g, [pt.s[0] * s, pt.s[1] * s], [pt.c[0] * s, pt.c[1] * s], (pt.r || 0) * s); }
            else { addPath(g, pt.v, pt.c, pt.i, pt.o, s); }
        }
    }
    // icons converted from SVG in the panel: each part keeps its own fill/stroke (or takes the icon colour)
    function drawCustom(gs, parts, s, p) {
        var i, j, pt, g, f, col;
        for (i = parts.length - 1; i >= 0; i--) {
            pt = parts[i];
            g = subgroup(gs, "Part " + (i + 1));
            for (j = 0; j < pt.paths.length; j++) { addPath(g, pt.paths[j].v, pt.paths[j].c, pt.paths[j].i, pt.paths[j].o, s); }
            if (pt.fill) {
                col = p.keepColors ? pt.fill : (p.glyphColor || "#ffffff");
                f = fill(g, col, Math.round(num(pt.op, 1) * 100));
                if (pt.rule === "evenodd") { try { f.property("ADBE Vector Fill Rule").setValue(2); } catch (e) {} }
            }
            if (pt.stroke) {
                col = p.keepColors ? pt.stroke : (p.glyphColor || "#ffffff");
                stroke(g, col, Math.max(0.5, num(pt.sw, 2) * s));
            }
        }
    }
    function badge(c, p, name) {
        var k = p.kit, size = num(p.size, 150), S = shapeLayer(c, name);
        if (p.badge !== "none") {
            var bg = group(S, "Badge");
            if (p.badge === "circle") { addEllipse(bg, [size, size], [0, 0]); }
            else { addRect(bg, [size, size], [0, 0], size * 0.24); }
            if (p.border) { stroke(bg, p.borderColor || k.secondary, Math.max(2, size * 0.03)); }
            fill(bg, p.bgColor || k.primary, 100);
        }
        return S;
    }
    T.icon = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2), size = num(p.size, 150);
        var S = badge(c, p, "Icon " + (p.name || ""));
        var gs = group(S, "Glyph");
        var gscale = (p.badge === "none" ? size : size * 0.58) / 100;
        if (p.custom) { drawCustom(gs, p.parts || [], gscale, p); }
        else {
            drawGlyph(gs, p.parts || [], gscale);
            if (p.filled) { fill(gs, p.glyphColor || "#ffffff", 100); }
            else { stroke(gs, p.glyphColor || "#ffffff", Math.max(2, num(p.weight, 8) * gscale)); }
        }
        gs.moveTo(1);
        setSpan(S, t0, dur);
        place(c, S, num(p.x, 50) / 100, num(p.y, 55) / 100);
        if (p.glow) {
            var gl = fx(S, "ADBE Glo2", "TC Glow");
            try { gl.property("ADBE Glo2-0003").setValue(20); gl.property("ADBE Glo2-0004").setValue(0.6); } catch (e) {}
        }
        if (p.shadow) { shadow(S, k); }
        anim([S], { anim: p.anim || "pop", speed: num(p.speed, 0.35), out: p.out }, t0, 0);
        return "Icon added";
    };
    T.badgeSelected = function (p) {
        var c = comp(), sel = selectedLayers(c), i, L, S;
        for (i = 0; i < sel.length; i++) {
            L = sel[i];
            S = badge(c, p, "Badge for " + L.name);
            S.inPoint = L.inPoint; S.outPoint = L.outPoint;
            S.transform.position.setValue(L.transform.position.value);
            S.moveAfter(L);
            L.parent = S;
            anim([S], { anim: p.anim || "pop", speed: num(p.speed, 0.35) }, L.inPoint, 0);
        }
        return sel.length + " layer(s) wrapped in a badge";
    };
    T.importIcon = function (p) {
        var c = comp(), f = new File(p.path);
        if (!f.exists) { throw new Error("File not found: " + p.path); }
        var io = new ImportOptions(f), it;
        try { it = app.project.importFile(io); } catch (e) { throw new Error("After Effects could not import this file type."); }
        var L = c.layers.add(it), t0 = c.time, dur = num(p.dur, 2), size = num(p.size, 150);
        setSpan(L, t0, dur);
        var target = p.badge === "none" ? size : size * 0.6, sc = 100 * target / Math.max(it.width, it.height);
        L.transform.scale.setValue([sc, sc, 100]);
        if (p.tint) {
            var tf = fx(L, "ADBE Fill", "TC Tint"), ti;
            for (ti = 1; ti <= tf.numProperties; ti++) {
                if (tf.property(ti).propertyValueType === PropertyValueType.COLOR) { tf.property(ti).setValue(rgb(p.glyphColor || "#ffffff")); break; }
            }
        }
        if (p.badge === "none") {
            place(c, L, num(p.x, 50) / 100, num(p.y, 55) / 100);
            anim([L], { anim: p.anim || "pop", speed: 0.35 }, t0, 0);
        } else {
            var S = badge(c, p, "Badge for " + it.name);
            setSpan(S, t0, dur);
            place(c, S, num(p.x, 50) / 100, num(p.y, 55) / 100);
            S.moveAfter(L);
            L.parent = S;
            L.transform.position.setValue([0, 0]);
            anim([S], { anim: p.anim || "pop", speed: 0.35 }, t0, 0);
        }
        return "Imported " + it.name;
    };
    T.pickFolder = function () { var f = Folder.selectDialog("Choose your icon folder"); return f ? f.fsName : ""; };
    T.listFiles = function (p) {
        var d = new Folder(typeof p === "string" ? p : p.path), a = d.getFiles(), out = [], i, n;
        for (i = 0; i < a.length; i++) {
            if (a[i] instanceof File) { n = a[i].displayName; if (/\.(png|jpe?g|svg|ai|psd|gif|webp)$/i.test(n) && n.charAt(0) !== ".") { out.push(n + "|" + a[i].fsName); } }
        }
        return out.join("\n");
    };

    /* ---------- presets: PIN / CARDS / ENDINGS ---------- */
    T.pin = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2.5), size = num(p.size, 70), x = num(p.x, 50) / 100, y = num(p.y, 30) / 100;
        var S = shapeLayer(c, "Pin"), g = group(S, "Pin"), s = size / 100;
        var dot = group(S, "Dot"); addEllipse(dot, [22 * s, 22 * s], [0, -62 * s]); fill(dot, "#ffffff", 100); dot.moveTo(1);
        addEllipse(g, [64 * s, 64 * s], [0, -62 * s]);
        addPath(g, [[-26, -44], [0, 0], [26, -44]], true, null, null, s);
        fill(g, p.useColor ? p.color : (k.pin || "#E53935"), 100);
        setSpan(S, t0, dur); place(c, S, x, y);
        var pos = S.transform.position.value;
        keys(S.transform.position, [t0, t0 + 0.3, t0 + 0.42, t0 + 0.5], [[pos[0], pos[1] - 140], [pos[0], pos[1]], [pos[0], pos[1] - 14], [pos[0], pos[1]]], 60);
        keys(S.transform.opacity, [t0, t0 + 0.12], [0, 100], 40);
        if (p.label) {
            var L = makeText(c, upper(p.label, p.caps), { font: k.fontDisplay, size: num(p.labelSize, 48), color: color(p, "text") });
            tag(L, "Pin Label"); setSpan(L, t0 + 0.35, dur - 0.35); liveAnchor(L, "top");
            L.transform.position.setValue([pos[0], pos[1] + 14]);
            textFinish({ gradient: p.gradient, lookData: p.lookData, shadow: p.shadow, size: num(p.labelSize, 48), kit: k }, L);
            animIn(L, p.anim || "letters", t0 + 0.35, 0.4);
        }
        return "Pin added";
    };

    T.card = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 3), bg = p.bg || k.card, glow = p.glowColor || k.primary, style = p.style || "glow";
        var base = c.layers.addSolid(rgb(bg), "TC | Card BG", c.width, c.height, c.pixelAspect);
        setSpan(base, t0, dur);
        var made = [base];
        if (style === "paper") {
            var pr = fx(base, "ADBE Ramp", "TC Paper Shade");
            pr.property("ADBE Ramp-0001").setValue([c.width * 0.35, c.height * 0.3]);
            pr.property("ADBE Ramp-0002").setValue(rgb(bg));
            pr.property("ADBE Ramp-0003").setValue([c.width * 1.15, c.height * 1.2]);
            pr.property("ADBE Ramp-0004").setValue(rgb(p.shade || k.secondary));
            pr.property("ADBE Ramp-0005").setValue(2);
        }
        if (style === "glow") {
            var top = fx(base, "ADBE Ramp", "TC Glow Top");
            top.property("ADBE Ramp-0001").setValue([c.width / 2, 0]);
            top.property("ADBE Ramp-0002").setValue(rgb(glow));
            top.property("ADBE Ramp-0003").setValue([c.width / 2, c.height * 0.42]);
            top.property("ADBE Ramp-0004").setValue(rgb(bg));
            top.property("ADBE Ramp-0005").setValue(2);
            {
                var bot = c.layers.addSolid(rgb(bg), "TC | Card Glow Bottom", c.width, c.height, c.pixelAspect);
                setSpan(bot, t0, dur);
                var r2 = fx(bot, "ADBE Ramp", "TC Glow Bottom");
                r2.property("ADBE Ramp-0001").setValue([c.width / 2, c.height]);
                r2.property("ADBE Ramp-0002").setValue(rgb(glow));
                r2.property("ADBE Ramp-0003").setValue([c.width / 2, c.height * 0.58]);
                r2.property("ADBE Ramp-0004").setValue(rgb(bg));
                r2.property("ADBE Ramp-0005").setValue(2);
                bot.blendingMode = lum(bg) > 0.5 ? BlendingMode.MULTIPLY : BlendingMode.SCREEN;
                made.push(bot);
            }
        }
        var i;
        for (i = 0; i < made.length; i++) {
            if (p.anim === "slide") {
                keys(made[i].transform.position, [t0, t0 + 0.35], [[c.width / 2, c.height * 1.5], [c.width / 2, c.height / 2]], 85);
            } else if (p.anim !== "none") {
                keys(made[i].transform.opacity, [t0, t0 + 0.2], [0, 100], 40);
            }
        }
        return "Card background added (put text/icons above it)";
    };

    T.cta = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 3), size = num(p.size, 120), y = num(p.y, 58) / 100;
        var L = makeText(c, upper(p.text || "LINK\nBELOW", p.caps !== false), { font: k.fontDisplay, size: size, color: color(p, "primary"), leading: size * 0.95, stroke: p.outline ? (k.text) : null, strokeWidth: 6 });
        tag(L, "CTA"); setSpan(L, t0, dur); liveAnchor(L); place(c, L, 0.5, y);
        textFinish(p, L);
        animIn(L, p.anim || "letters", t0, 0.45);
        if (p.arrow !== false) {
            var A = shapeLayer(c, "CTA Arrow"), g = group(A, "Arrow"), s = size / 100;
            addPath(g, [[0, -36], [0, 32]], false, null, null, s);
            addPath(g, [[-22, 10], [0, 32], [22, 10]], false, null, null, s);
            stroke(g, k.text, 9 * s);
            setSpan(A, t0 + 0.3, dur - 0.3);
            var r = rect(L, t0 + 1);
            A.transform.position.setValue([c.width / 2 + r.width * 0.32, c.height * y + r.height / 2 + size * 0.15]);
            A.transform.position.expression = "value+[0,Math.abs(Math.sin((time-inPoint)*5))*-22]";
            animIn(A, "pop", t0 + 0.3, 0.3);
        }
        return "CTA added";
    };

    T.follow = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2.5), sw = t0 + num(p.clickAt, 0.9);
        var a = p.before || "FOLLOW", b = p.after || "FOLLOWING";
        var L = makeText(c, a, { font: k.fontDisplay, size: num(p.size, 42), color: k.onPrimary });
        tag(L, "Follow Button"); setSpan(L, t0, dur); liveAnchor(L); place(c, L, 0.5, num(p.y, 70) / 100);
        L.property("ADBE Text Properties").property("ADBE Text Document").expression = "time<" + sw.toFixed(3) + "?" + q(a) + ":" + q(b);
        var B = boxBehind(c, L, { name: "Follow Bg", color: k.secondary, padX: 34, padY: 14, round: 14 });
        var cf = B.property("ADBE Root Vectors Group").property(1).property("ADBE Vectors Group").property("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color");
        var c2 = rgb(p.afterColor || k.primary);
        cf.expression = "time<" + sw.toFixed(3) + "?value:[" + c2[0].toFixed(3) + "," + c2[1].toFixed(3) + "," + c2[2].toFixed(3) + ",1]";
        animIn(L, "pop", t0, 0.35); animIn(B, "fade", t0, 0.2);
        keys(L.transform.scale, [sw - 0.06, sw, sw + 0.14], [[100, 100, 100], [88, 88, 100], [100, 100, 100]], 60);
        return "Follow button added (click switch at " + sw.toFixed(2) + "s)";
    };

    T.safeZones = function () {
        var c = comp(), S = shapeLayer(c, "Safe Zones (guide)"), W = c.width, H = c.height;
        var g = group(S, "Instagram UI");
        addRect(g, [W, H * 0.08], [0, -H / 2 + H * 0.04], 0);
        addRect(g, [W, H * 0.2], [0, H / 2 - H * 0.1], 0);
        addRect(g, [W * 0.14, H * 0.42], [W / 2 - W * 0.07, H * 0.14], 0);
        fill(g, "#ff3b30", 35);
        var t = group(S, "Text zone");
        addRect(t, [W * 0.84, H * 0.5], [0, -H * 0.02], 24);
        stroke(t, "#00e0a4", 4);
        S.transform.position.setValue([W / 2, H / 2]);
        S.guideLayer = true;
        S.locked = true;
        return "Guide layer added (does not render)";
    };

    /* ---------- tools ---------- */
    function eachSelectedProp(c, fn) {
        var props = selProps(c), i;
        for (i = 0; i < props.length; i++) { fn(props[i]); }
        return props.length;
    }
    T.easeKeys = function (p) {
        var c = comp(), inf = num(p.inf, 75), outInf = num(p.outInf, inf), n = 0;
        eachSelectedProp(c, function (pr) {
            var ks = keyList(pr), i;
            for (i = 0; i < ks.length; i++) { if (pr.keyInInterpolationType(ks[i]) !== KeyframeInterpolationType.BEZIER || pr.keyOutInterpolationType(ks[i]) !== KeyframeInterpolationType.BEZIER) { pr.setInterpolationTypeAtKey(ks[i], KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER); } easeKey(pr, ks[i], inf, outInf); n++; }
        });
        if (!n) { throw new Error("Select keyframes (or a keyed property) first."); }
        return n + " keyframe(s) eased";
    };
    T.overshoot = function (p) {
        var c = comp();
        var ex = "var amp=" + num(p.amp, 0.06) + ",freq=" + num(p.freq, 2.5) + ",decay=" + num(p.decay, 6) + ";var n=0,t=0;" +
            "if(numKeys>0){n=nearestKey(time).index;if(key(n).time>time){n--;}}" +
            "if(n>0){t=time-key(n).time;}" +
            "if(n>0&&t<2){var v=velocityAtTime(key(n).time-thisComp.frameDuration/10);value+v*amp*Math.sin(freq*t*2*Math.PI)/Math.exp(decay*t);}else{value;}";
        var n = eachSelectedProp(c, function (pr) { if (pr.canSetExpression) { pr.expression = ex; } });
        if (!n) { throw new Error("Select an animated property (e.g. Scale) first."); }
        return "Overshoot added to " + n + " property(ies)";
    };
    T.punchIn = function (p) {
        var c = comp(), sel = selectedLayers(c), z = num(p.zoom, 120), t = c.time, i, s, cur, k;
        for (i = 0; i < sel.length; i++) {
            s = sel[i].transform.scale;
            if (s.numKeys === 0) {
                k = s.addKey(Math.max(sel[i].inPoint, 0)); s.setValueAtKey(k, [100, 100, 100]);
            }
            cur = s.valueAtTime(t, false)[0];
            k = s.addKey(t);
            s.setValueAtKey(k, Math.abs(cur - 100) < 1 ? [z, z, 100] : [100, 100, 100]);
            for (k = 1; k <= s.numKeys; k++) { s.setInterpolationTypeAtKey(k, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD); }
        }
        return "Punch-in toggled at " + t.toFixed(2) + "s";
    };
    T.animateSelected = function (p) {
        var c = comp(), sel = selectedLayers(c), i;
        for (i = 0; i < sel.length; i++) {
            animIn(sel[i], p.anim || "pop", sel[i].inPoint + num(p.stagger, 0) * i, num(p.speed, 0.4));
            if (p.out && p.out !== "none") { animOut(sel[i], p.out, sel[i].outPoint, 0.25); }
        }
        return sel.length + " layer(s) animated";
    };
    T.sequence = function (p) {
        var c = comp(), sel = selectedLayers(c); if (sel.length < 2) { throw new Error("Select 2 or more layers."); } var gap = num(p.frames, 3) * c.frameDuration, i, base = sel[0].inPoint;
        for (i = 1; i < sel.length; i++) { sel[i].startTime += (base + gap * i) - sel[i].inPoint; }
        return sel.length + " layer(s) sequenced";
    };
    T.gradientSelected = function (p) {
        var c = comp(), sel = selectedLayers(c), i, n = 0;
        for (i = 0; i < sel.length; i++) { gradient(sel[i], p.c1 || p.kit.grad1, p.c2 || p.kit.grad2, p.angle !== undefined ? p.angle : p.kit.gradAngle); n++; }
        return "Gradient added to " + n + " layer(s)";
    };
    T.boxSelected = function (p) {
        var c = comp(), sel = selectedLayers(c), i, n = 0;
        for (i = 0; i < sel.length; i++) {
            if (isText(sel[i])) { boxBehind(c, sel[i], { name: "Box", color: p.color || p.kit.primary, padX: num(p.padX, 24), padY: num(p.padY, 10), skew: num(p.skew, 0), round: num(p.round, 0), opacity: num(p.opacity, 100) }); n++; }
        }
        if (!n) { throw new Error("Select text layers."); }
        return "Box added behind " + n + " text layer(s)";
    };
    function recolor(group, col) {
        var i, pr;
        for (i = 1; i <= group.numProperties; i++) {
            pr = group.property(i);
            if (pr.matchName === "ADBE Vector Fill Color") { pr.setValue(col); }
            else if (pr.numProperties) { recolor(pr, col); }
        }
    }
    T.recolorSelected = function (p) {
        var c = comp(), sel = selectedLayers(c), col = rgb(p.color), i, tp, td;
        for (i = 0; i < sel.length; i++) {
            if (isText(sel[i])) {
                tp = sel[i].property("ADBE Text Properties").property("ADBE Text Document");
                td = tp.value; td.applyFill = true; td.fillColor = col;
                if (tp.numKeys === 0 && !tp.expressionEnabled) { tp.setValue(td); } else { tp.setValueAtTime(c.time, td); }
            } else if (sel[i] instanceof ShapeLayer) {
                recolor(sel[i].property("ADBE Root Vectors Group"), col);
            }
        }
        return sel.length + " layer(s) recoloured";
    };
    T.fontSelected = function (p) {
        var c = comp(), sel = selectedLayers(c), i, tp, td, n = 0;
        for (i = 0; i < sel.length; i++) {
            if (isText(sel[i])) {
                tp = sel[i].property("ADBE Text Properties").property("ADBE Text Document");
                td = tp.value; td.font = p.font;
                if (tp.numKeys === 0 && !tp.expressionEnabled) { tp.setValue(td); } else { tp.setValueAtTime(c.time, td); }
                n++;
            }
        }
        return "Font set on " + n + " text layer(s)";
    };
    T.anchorCenter = function () {
        var c = comp(), sel = selectedLayers(c), i, L, r, a, n2, pos, sc;
        for (i = 0; i < sel.length; i++) {
            L = sel[i];
            r = L.sourceRectAtTime(c.time, false);
            a = L.transform.anchorPoint.value; pos = L.transform.position.value; sc = L.transform.scale.value;
            n2 = [r.left + r.width / 2, r.top + r.height / 2];
            if (L.transform.anchorPoint.numKeys === 0 && L.transform.position.numKeys === 0) {
                L.transform.anchorPoint.setValue([n2[0], n2[1], a[2] || 0].slice(0, a.length));
                L.transform.position.setValue([pos[0] + (n2[0] - a[0]) * sc[0] / 100, pos[1] + (n2[1] - a[1]) * sc[1] / 100].concat(pos.length > 2 ? [pos[2]] : []));
            }
        }
        return "Anchor centred on " + sel.length + " layer(s)";
    };


    /* ---------- presets: LOOK-BASED TEXT ---------- */
    T.headline = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2.5), size = num(p.size, 110), y = num(p.y, 45) / 100;
        var top = makeText(c, upper(p.top || "HOW TO", p.caps !== false), { font: k.fontDisplay, size: Math.round(size * num(p.ratio, 70) / 100), color: p.topColor || k.text, tracking: -10 });
        tag(top, "Headline Top"); setSpan(top, t0, dur); liveAnchor(top, "bottom");
        top.transform.position.setValue([c.width / 2, c.height * y - size * 0.02]);
        if (p.topGlow) { glowFx(top, size * 0.25, 0.6, 60); }
        var bot = makeText(c, upper(p.bottom || "USE AI", p.caps !== false), { font: k.fontDisplay, size: size, color: "#ffffff", tracking: -10 });
        tag(bot, "Headline Bottom"); setSpan(bot, t0 + 0.1, dur - 0.1); liveAnchor(bot, "top");
        bot.transform.position.setValue([c.width / 2, c.height * y + size * 0.02]);
        textFinish(p, bot);
        if (p.shadow) { shadow(top, k); }
        animIn(top, p.anim || "pop", t0, num(p.speed, 0.35));
        animIn(bot, p.anim2 || p.anim || "pop", t0 + num(p.stagger, 0.12), num(p.speed, 0.35));
        if (p.out && p.out !== "none") { animOut(top, p.out, top.outPoint, 0.25); animOut(bot, p.out, bot.outPoint, 0.25); }
        return "Headline added";
    };
    T.neon = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2), size = num(p.size, 90), col = p.color || "#FF3030";
        var L = makeText(c, upper(p.text || "FAKE", p.caps !== false), { font: k.fontDisplay, size: size, color: p.textWhite ? "#ffffff" : lighten(col, 0.15), tracking: 20 });
        tag(L, "Neon Text"); setSpan(L, t0, dur); liveAnchor(L); place(c, L, num(p.x, 50) / 100, num(p.y, 45) / 100);
        var B = boxBehind(c, L, { name: "Neon Box", color: col, opacity: num(p.fillOpacity, 12), padX: size * 0.3, padY: size * 0.12, round: num(p.round, 8), border: col, borderWidth: Math.max(3, size * 0.06) });
        glowFx(L, size * 0.3, 1.2, 35, "TC Neon Glow"); glowFx(B, size * 0.35, 1.4, 30, "TC Neon Glow");
        if (p.wide !== false) { glowFx(B, size * 1.1, 0.6, 30, "TC Neon Glow Wide"); }
        animIn(L, p.anim || "flicker", t0, num(p.speed, 0.4)); animIn(B, p.anim || "flicker", t0, num(p.speed, 0.4));
        if (p.out && p.out !== "none") { animOut(L, p.out, L.outPoint, 0.25); animOut(B, "fade", B.outPoint, 0.25); }
        return "Neon box added";
    };
    T.funnel = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 3), ls = lines(p.items || "VIEWS\nFOLLOWS\nSALES"), size = num(p.size, 60);
        var cols = p.colors && p.colors.length ? p.colors : ["#2F7BFF", "#8444F3", "#22C55E"];
        var w = size * num(p.width, 7), h = size * 1.6, kx = 0.8, gap = size * 0.15, y = c.height * num(p.y, 50) / 100 - (ls.length - 1) * (h + gap) / 2;
        var i, S, g, L, col, w2, made = 0;
        for (i = 0; i < ls.length; i++) {
            col = cols[i % cols.length]; w2 = w * kx;
            S = shapeLayer(c, "Funnel " + (i + 1)); g = group(S, "Trapezoid");
            addPath(g, [[-w / 2, -h / 2], [w / 2, -h / 2], [w2 / 2, h / 2], [-w2 / 2, h / 2]], true);
            stroke(g, lighten(col, 0.55), Math.max(2, size * 0.06));
            fill(g, col, 100);
            setSpan(S, t0 + i * num(p.stagger, 0.15), dur - i * num(p.stagger, 0.15));
            S.transform.position.setValue([c.width * num(p.x, 50) / 100, y + i * (h + gap)]);
            if (p.glow !== false) { glowFx(S, size * 0.5, 0.9, 40); }
            L = makeText(c, upper(ls[i], p.caps !== false), { font: k.fontDisplay, size: Math.round(size * (i === 0 ? 1 : 0.85)), color: "#ffffff", tracking: 10 });
            tag(L, "Funnel Text " + (i + 1)); liveAnchor(L);
            L.parent = S; L.transform.position.setValue([0, 0]); L.moveBefore(S);
            L.inPoint = S.inPoint; L.outPoint = S.outPoint;
            if (p.textGlow !== false) { glowFx(L, size * 0.2, 0.6, 60); }
            animIn(S, p.anim || "pop", S.inPoint, num(p.speed, 0.35));
            w = w2; made++;
        }
        return made + " funnel row(s) added";
    };
    T.styleSelected = function (p) {
        var c = comp(), sel = selectedLayers(c), i, L, sz, n = 0;
        for (i = 0; i < sel.length; i++) {
            L = sel[i];
            stripTC(L);
            sz = 100;
            if (isText(L)) { try { sz = L.property("ADBE Text Properties").property("ADBE Text Document").value.fontSize; } catch (e) {} }
            applyLook(L, p.lookData, sz);
            n++;
        }
        return "Look applied to " + n + " layer(s)";
    };


    /* ---------- HAND-DRAWN: doodles, handwritten text, word captions, impact frames ---------- */
    function scaleParts(parts, sx, sy) {
        var out = [], i, j, pt, v, ii, oo;
        for (i = 0; i < parts.length; i++) {
            pt = parts[i]; v = []; ii = []; oo = [];
            for (j = 0; j < pt.v.length; j++) {
                v.push([pt.v[j][0] * sx, pt.v[j][1] * sy]);
                ii.push(pt.i && pt.i[j] ? [pt.i[j][0] * sx, pt.i[j][1] * sy] : [0, 0]);
                oo.push(pt.o && pt.o[j] ? [pt.o[j][0] * sx, pt.o[j][1] * sy] : [0, 0]);
            }
            out.push({ v: v, i: ii, o: oo, c: pt.c });
        }
        return out;
    }
    function boilShape(g, amt) {
        try {
            var w = vecs(g).addProperty("ADBE Vector Filter - Roughen");
            w.property("ADBE Vector Roughen Size").setValue(amt);
            try { w.property("ADBE Vector Roughen Detail").setValue(3); } catch (e1) {}
            try { w.property("ADBE Vector Roughen Points").setValue(2); } catch (e2) {}
            try { w.property("ADBE Vector Temporal Freq").setValue(0); } catch (e3) {}
            try { w.property("ADBE Vector Random Seed").expression = "Math.floor(time*8)"; }
            catch (e4) { try { w.property("ADBE Vector Temporal Freq").setValue(8); } catch (e5) {} }
        } catch (e) {}
    }
    // one stroked doodle layer that draws itself on (Trim Paths) and can erase itself at the end
    function doodleLayer(c, name, parts, o) {
        var S = shapeLayer(c, name), g = group(S, "Doodle"), i;
        for (i = 0; i < parts.length; i++) { addPath(g, parts[i].v, parts[i].c, parts[i].i, parts[i].o, 1); }
        var tm = vecs(g).addProperty("ADBE Vector Filter - Trim");
        try { tm.property("ADBE Vector Trim Type").setValue(2); } catch (e0) {}
        var te = tm.property("ADBE Vector Trim End"), d = o.drawDur;
        te.setValueAtTime(o.t0, 0); te.setValueAtTime(o.t0 + d, 100);
        easeKey(te, 1, 60, 10); easeKey(te, 2, 70, 70);
        if (o.erase) {
            var ts = tm.property("ADBE Vector Trim Start"), t1 = o.t1 - d * 0.7;
            ts.setValueAtTime(t1, 0); ts.setValueAtTime(o.t1, 100); easeKey(ts, 1, 30, 60); easeKey(ts, 2, 70, 30);
        }
        if (o.boil) { boilShape(g, Math.max(1, o.width * 0.35)); }
        stroke(g, o.color || "#ffffff", o.width);
        S.inPoint = o.t0; S.outPoint = Math.min(o.t1, c.duration);
        return S;
    }
    function compRect(L, t) {
        var r = L.sourceRectAtTime(t, false), tf = L.transform, pos = tf.position.valueAtTime(t, false), a = tf.anchorPoint.valueAtTime(t, false), sc = tf.scale.valueAtTime(t, false);
        var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        return { x: pos[0] + (cx - a[0]) * sc[0] / 100, y: pos[1] + (cy - a[1]) * sc[1] / 100, w: r.width * sc[0] / 100, h: r.height * sc[1] / 100 };
    }
    T.doodle = function (p) {
        var c = comp(), t0 = c.time, dur = num(p.dur, 2.5), size = num(p.size, 300), parts = p.parts || [], kind = p.kind || "", made = 0, i;
        var o = { t0: t0, t1: t0 + dur, drawDur: num(p.drawDur, 0.45), color: p.color || "#ffffff", width: num(p.width, 6), boil: p.boil !== false, erase: !!p.erase };
        var targets = [];
        if (p.attach) {
            var sel = c.selectedLayers;
            for (i = 0; i < sel.length; i++) { targets.push(sel[i]); }
            if (!targets.length) { throw new Error("Select the text layer(s) to mark, or turn off \"Attach to selected\"."); }
        }
        if (!targets.length) {
            var S = doodleLayer(c, "Doodle " + (p.name || kind), scaleParts(parts, size / 100, size / 100), o);
            S.transform.position.setValue([c.width * num(p.x, 50) / 100, c.height * num(p.y, 50) / 100]);
            S.transform.rotation.setValue(num(p.rot, 0));
            return "Doodle added";
        }
        for (i = 0; i < targets.length; i++) {
            var L = targets[i], tt = Math.max(t0, L.inPoint), r = compRect(L, tt + 0.5), sx, sy, px = r.x, py = r.y, D;
            o.t0 = tt + num(p.delay, 0); o.t1 = Math.min(L.outPoint, o.t0 + dur);
            if (kind === "strike") { sx = r.w * 1.1 / 100; sy = Math.max(r.h, 40) * 0.5 / 100; py = r.y + r.h * 0.06; }
            else if (kind === "circle") { sx = r.w * 1.3 / 100; sy = r.h * 2.0 / 100; }
            else if (kind === "underline" || kind === "double" || kind === "zigzag" || kind === "scribble") { sx = r.w * 1.05 / 100; sy = Math.max(r.h, 40) / 100; py = r.y + r.h / 2 + o.width * 2 + r.h * 0.12; }
            else if (kind === "sparkle" || kind === "burst") { sx = sy = Math.max(r.w, r.h) * 1.6 / 100; }
            else { sx = sy = size / 100; px = r.x - r.w / 2 - size * 0.4; }
            D = doodleLayer(c, "Doodle " + (p.name || kind) + " - " + L.name, scaleParts(parts, sx, sy), o);
            D.transform.position.setValue([px, py]);
            D.moveBefore(L);
            if (!L.parent) { D.parent = L; }
            made++;
        }
        return made + " doodle(s) added";
    };

    function writeOn(L, t0, d) {
        var a = textAnimator(L, "TC Write On", 1, 1);
        a.props.addProperty("ADBE Text Opacity").setValue(0);
        var st = a.sel.property("ADBE Text Percent Start");
        st.setValueAtTime(t0, 0); st.setValueAtTime(t0 + d, 100);
        st.setInterpolationTypeAtKey(1, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
        st.setInterpolationTypeAtKey(2, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR);
    }
    function boilText(L) {
        try {
            var e = fx(L, "ADBE Turbulent Displace", "TC Boil");
            e.property(2).setValue(6); e.property(3).setValue(8);
            e.property(6).expression = "Math.floor(time*8)*40";
        } catch (er) {}
    }
    T.handwrite = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, raw = String(p.text || "you must\nhave\n_seen").replace(/\r/g, "").split("\n");
        var size = num(p.size, 70), cps = Math.max(2, num(p.cps, 14)), font = p.font || k.fontHand || "Caveat-Bold", just = p.align || "left";
        var N = c.layers.addNull(); tag(N, "Handwritten"); N.transform.anchorPoint.setValue([0, 0]);
        N.transform.position.setValue([c.width * num(p.x, 25) / 100, c.height * num(p.y, 20) / 100]);
        N.transform.rotation.setValue(num(p.tilt, -4));
        var y = 0, t = t0, i, ln, mult, under, L, r, dw, made = [], hold = num(p.hold, 2.5), allEnd;
        for (i = 0; i < raw.length; i++) {
            ln = raw[i]; under = false; mult = 1;
            if (/^\s*$/.test(ln)) { y += size * 0.5; continue; }
            if (ln.charAt(0) === "_") { under = true; ln = ln.substr(1); }
            while (ln.charAt(0) === "+") { mult *= 1.4; ln = ln.substr(1); }
            while (ln.charAt(0) === "-") { mult *= 0.6; ln = ln.substr(1); }
            ln = trim(ln);
            var sz = Math.round(size * mult);
            L = makeText(c, ln, { font: font, size: sz, color: p.color || "#ffffff", just: just, tracking: 0 });
            tag(L, "Hand " + (i + 1));
            liveAnchor(L, just === "center" ? undefined : just);
            L.parent = N;
            y += sz * 0.85;
            L.transform.position.setValue([0, y]);
            L.transform.rotation.setValue(0);
            y += sz * 0.12;
            dw = Math.max(0.15, ln.length / cps);
            writeOn(L, t, dw);
            if (p.boil) { boilText(L); }
            if (p.shadow) { shadow(L, k); }
            made.push({ L: L, end: t + dw, under: under, sz: sz, y: y });
            t += dw + num(p.gap, 0.08);
        }
        allEnd = t + hold;
        for (i = 0; i < made.length; i++) {
            made[i].L.inPoint = t0; made[i].L.outPoint = Math.min(allEnd, c.duration);
            if (p.out === "fade") { var op = made[i].L.transform.opacity; op.setValueAtTime(allEnd - 0.25, 100); op.setValueAtTime(allEnd, 0); }
            if (made[i].under && p.underParts) {
                r = made[i].L.sourceRectAtTime(made[i].end, false);
                var w = r.width, D = doodleLayer(c, "Hand underline", scaleParts(p.underParts, w * 1.05 / 100, made[i].sz / 100),
                    { t0: made[i].end, t1: allEnd, drawDur: 0.3, color: p.color || "#ffffff", width: Math.max(3, made[i].sz * 0.07), boil: !!p.boil });
                D.parent = N;
                var ax = just === "left" ? w / 2 : (just === "right" ? -w / 2 : 0);
                D.transform.position.setValue([ax, made[i].y + made[i].sz * 0.38]);
                D.transform.rotation.setValue(0);
                D.moveBefore(made[i].L);
            }
        }
        N.inPoint = t0; N.outPoint = Math.min(allEnd, c.duration);
        N.moveToBeginning();
        return made.length + " handwritten line(s) added (move/rotate the \"Handwritten\" null)";
    };

    T.wordCaptions = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, words = trim(String(p.text || "")).split(/\s+/), grp = Math.max(1, Math.round(num(p.group, 1))), chunks = [], i;
        if (!words.length || words[0] === "") { throw new Error("Type the caption text first."); }
        for (i = 0; i < words.length; i += grp) { chunks.push(upper(words.slice(i, i + grp).join(" "), p.caps)); }
        var d = p.fit ? num(p.dur, 3) / chunks.length : grp / Math.max(0.5, num(p.wps, 2.5)), arr = [];
        for (i = 0; i < chunks.length; i++) { arr.push(q(chunks[i])); }
        var L = makeText(c, chunks[0], { font: p.font || k.fontHand || k.fontBody, size: num(p.size, 56), color: color(p, "text") });
        tag(L, "Word Captions"); setSpan(L, t0, d * chunks.length); liveAnchor(L);
        place(c, L, num(p.x, 50) / 100, num(p.y, 72) / 100);
        L.property("ADBE Text Properties").property("ADBE Text Document").expression =
            "var w=[" + arr.join(",") + "];var d=" + d.toFixed(4) + ";var i=Math.floor((time-" + t0.toFixed(4) + ")/d);(i>=0&&i<w.length)?w[i]:\"\"";
        if (p.pop !== false) {
            var pf = num(p.popFrom, 75);
            L.transform.scale.expression = "var d=" + d.toFixed(4) + ";var tt=(time-" + t0.toFixed(4) + ")%d;var k=Math.min(1,tt/0.12);var s=" + pf + "+(100-" + pf + ")*(1-Math.pow(1-k,3));[s,s]";
        }
        if (p.boil) { boilText(L); }
        textFinish(p, L);
        return chunks.length + " caption step(s), " + d.toFixed(2) + "s each (edit words in the Source Text expression)";
    };

    T.impact = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, n = Math.max(1, Math.round(num(p.frames, 3))), d = n * c.frameDuration, st = p.style || "bw";
        var W = c.width, H = c.height, cx = W * num(p.x, 50) / 100, cy = H * num(p.y, 40) / 100, diag = Math.sqrt(W * W + H * H), i, a, r0;
        if (num(p.lines, 40) > 0) {
            var S = shapeLayer(c, "Impact Speed Lines"), g, cnt = Math.round(num(p.lines, 40)), wd;
            for (wd = 0; wd < 3; wd++) {
                g = group(S, "Lines " + (wd + 1));
                for (i = wd; i < cnt; i += 3) {
                    a = Math.random() * Math.PI * 2; r0 = diag * (0.22 + Math.random() * 0.25) * num(p.gapSize, 100) / 100;
                    addPath(g, [[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a) * diag, Math.sin(a) * diag]], false);
                }
                stroke(g, p.lineColor || "#000000", [3, 7, 14][wd] * W / 1080);
            }
            S.transform.position.setValue([cx, cy]);
            S.transform.rotation.expression = "seedRandom(timeToFrames(time),true);random(0,360)";
            S.inPoint = t0; S.outPoint = t0 + d;
        }
        if (p.ring) {
            var R = shapeLayer(c, "Impact Rings"), rg = group(R, "Rings"), rs = Math.min(W, H) * num(p.ringSize, 45) / 100;
            addEllipse(rg, [rs, rs], [0, 0]); addEllipse(rg, [rs * 1.25, rs * 1.25], [0, 0]);
            stroke(rg, p.lineColor || "#000000", 10 * W / 1080);
            R.transform.position.setValue([cx, cy]);
            R.transform.scale.expression = "var k=(time-inPoint)/Math.max(thisComp.frameDuration,outPoint-inPoint);[90+30*k,90+30*k]";
            R.inPoint = t0; R.outPoint = t0 + d;
        }
        var A = c.layers.addSolid([1, 1, 1], "TC | Impact Frame", W, H, c.pixelAspect);
        A.adjustmentLayer = true; A.inPoint = t0; A.outPoint = t0 + d;
        try { fx(A, "ADBE Black&White", "TC Impact B&W"); } catch (e1) {}
        var th = fx(A, "ADBE Threshold2", "TC Impact Threshold");
        try { th.property(1).setValue(num(p.level, 110)); } catch (e2) {}
        if (st === "tint" || st === "paper") {
            var tn = fx(A, "ADBE Tint", "TC Impact Tint");
            tn.property(1).setValue(rgb(st === "paper" ? "#1A1712" : (k.dark || "#000000")));
            tn.property(2).setValue(rgb(st === "paper" ? "#F2EBD3" : (k.primary || "#ffffff")));
        }
        if (st === "invert" || p.flicker) {
            var iv = fx(A, "ADBE Invert", "TC Impact Invert");
            try {
                if (p.flicker) { iv.property(2).expression = "Math.floor((time-inPoint)/thisComp.frameDuration)%2==" + (st === "invert" ? "1" : "0") + "?100:0"; }
            } catch (e3) {}
        }
        if (p.shake) {
            var tr = fx(A, "ADBE Geometry2", "TC Impact Shake");
            try {
                tr.property(2).expression = "seedRandom(timeToFrames(time),true);value+[random(-1,1),random(-1,1)]*" + Math.round(num(p.shakeAmt, 30) * W / 1080);
                tr.property(4).setValue(110);
            } catch (e4) {}
        }
        return "Impact frame added (" + n + " frames)";
    };

    /* ---------- keyframe tools ---------- */
    function tprop(L, which) {
        var tf = L.transform;
        if (which === "position") {
            if (tf.position.dimensionsSeparated) { return [tf.property("ADBE Position_0"), tf.property("ADBE Position_1")]; }
            return [tf.position];
        }
        if (which === "scale") { return [tf.scale]; }
        if (which === "rotation") { return [tf.property("ADBE Rotate Z")]; }
        if (which === "opacity") { return [tf.opacity]; }
        if (which === "anchor") { return [tf.anchorPoint]; }
        return [];
    }
    function keysEase(prop, times, vals, outI, inI) {
        var i, k, made = [];
        for (i = 0; i < times.length; i++) { k = prop.addKey(times[i]); prop.setValueAtKey(k, vals[i]); made.push(times[i]); }
        for (i = 0; i < made.length; i++) { k = prop.nearestKeyIndex(made[i]); easeKey(prop, k, inI, outI); }
    }
    function mul(v, m) { var o = [], i; for (i = 0; i < v.length; i++) { o.push(i === 2 && v.length === 3 && m === 0 ? v[2] : v[i] * m); } return o; }
    T.keyInterp = function (p) {
        var c = comp(), n = 0, type = p.type;
        eachSelectedProp(c, function (pr) {
            var ks = keyList(pr), i;
            for (i = 0; i < ks.length; i++) {
                if (type === "hold") { pr.setInterpolationTypeAtKey(ks[i], KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD); }
                else if (type === "linear") { pr.setInterpolationTypeAtKey(ks[i], KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); }
                else if (type === "auto") { pr.setInterpolationTypeAtKey(ks[i], KeyframeInterpolationType.BEZIER, KeyframeInterpolationType.BEZIER); try { pr.setTemporalAutoBezierAtKey(ks[i], true); } catch (e) {} }
                n++;
            }
        });
        if (!n) { throw new Error("Select keyframes (or a keyed property) first."); }
        return n + " keyframe(s) set to " + type;
    };
    T.reverseKeys = function () {
        var c = comp(), n = 0;
        eachSelectedProp(c, function (pr) {
            var ks = pr.selectedKeys, v = [], i;
            if (ks.length < 2) { return; }
            for (i = 0; i < ks.length; i++) { v.push(pr.keyValue(ks[i])); }
            for (i = 0; i < ks.length; i++) { pr.setValueAtKey(ks[i], v[ks.length - 1 - i]); }
            n += ks.length;
        });
        if (!n) { throw new Error("Select 2 or more keyframes on a property."); }
        return n + " keyframe(s) reversed";
    };
    T.expr = function (p) {
        var c = comp(), ex;
        if (p.kind === "wiggle") { ex = "wiggle(" + num(p.freq, 2) + "," + num(p.amp, 20) + ")"; }
        else if (p.kind === "loop") { ex = "loopOut(\"" + (p.loop || "cycle") + "\")"; }
        else if (p.kind === "clear") { ex = ""; }
        else { throw new Error("Unknown expression"); }
        var n = eachSelectedProp(c, function (pr) { if (pr.canSetExpression) { pr.expression = ex; } });
        if (!n) { throw new Error("Select a property (e.g. Position) in the timeline first."); }
        return (ex ? "Expression added to " : "Expression removed from ") + n + " property(ies)";
    };
    T.pickFiles = function () {
        var a = File.openDialog("Choose icons (SVG / PNG)", undefined, true), out = [], i;
        if (!a) { return ""; }
        if (!(a instanceof Array)) { a = [a]; }
        for (i = 0; i < a.length; i++) { out.push(a[i].displayName + "|" + a[i].fsName); }
        return out.join("\n");
    };
    T.readFile = function (p) {
        var f = new File(p.path);
        if (!f.exists) { throw new Error("File not found"); }
        f.encoding = "UTF-8"; f.open("r"); var s = f.read(); f.close();
        return s;
    };

    /* ---------- auto captions from SRT / transcript ---------- */
    function srtTime(s) {
        var m = String(s).replace(",", ".").match(/(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)/);
        if (!m) { return NaN; }
        return (m[1] ? parseFloat(m[1]) * 3600 : 0) + parseFloat(m[2]) * 60 + parseFloat(m[3]);
    }
    function parseCues(txt, maxWords, wps) {
        txt = String(txt || "").replace(/\r/g, "");
        var cues = [], blocks = txt.split(/\n\s*\n/), i, j, ls, arrow, t, body, words, n, k, st, en, part;
        for (i = 0; i < blocks.length; i++) {
            ls = blocks[i].split("\n"); arrow = -1;
            for (j = 0; j < ls.length; j++) { if (ls[j].indexOf("-->") >= 0) { arrow = j; break; } }
            if (arrow < 0) { continue; }
            t = ls[arrow].split("-->"); st = srtTime(t[0]); en = srtTime(t[1]);
            if (isNaN(st) || isNaN(en) || en <= st) { continue; }
            body = trim(ls.slice(arrow + 1).join(" ").replace(/<[^>]*>/g, "").replace(/\{[^}]*\}/g, "").replace(/\s+/g, " "));
            if (!body) { continue; }
            words = body.split(" ");
            n = maxWords > 0 ? Math.ceil(words.length / maxWords) : 1;
            for (k = 0; k < n; k++) {
                part = words.slice(Math.round(k * words.length / n), Math.round((k + 1) * words.length / n)).join(" ");
                cues.push({ s: st + (en - st) * k / n, e: st + (en - st) * (k + 1) / n, t: part });
            }
        }
        if (cues.length) { return { cues: cues, timed: true }; }
        words = trim(txt.replace(/\s+/g, " ")).split(" ");
        if (!words.length || words[0] === "") { return { cues: [], timed: false }; }
        n = Math.max(1, maxWords || 3); st = 0;
        for (k = 0; k < words.length; k += n) {
            part = words.slice(k, k + n);
            en = st + part.length / Math.max(0.5, wps || 2.5);
            cues.push({ s: st, e: en, t: part.join(" ") });
            st = en;
        }
        return { cues: cues, timed: false };
    }
    T.pickSrt = function () {
        var f = File.openDialog("Choose a subtitle / transcript file (.srt / .txt)");
        if (!f) { return ""; }
        f.encoding = "UTF-8"; f.open("r"); var s = f.read(); f.close();
        return s;
    };

    /* ---------- Liquid glass: frosted, slightly magnified panel with a bright rim ---------- */
    function setMatte(A, M) {
        try { A.setTrackMatte(M, TrackMatteType.ALPHA); return; } catch (e) {}
        M.moveBefore(A); A.trackMatteType = TrackMatteType.ALPHA;
    }
    T.liquidGlass = function (p) {
        var c = comp(), k = p.kit, sel = c.selectedLayers || [], t0 = c.time, dur = num(p.dur, 3), W = c.width, H = c.height;
        var shape = p.shape || "pill", w, h, cx, cy, tgt = null, made = [], i;
        if (p.attach && sel.length) {
            tgt = sel[0]; var tt = Math.max(c.time, tgt.inPoint), rr = compRect(tgt, tt), pad = num(p.pad, 30);
            w = rr.w + pad * 2; h = rr.h + pad * 1.2; cx = rr.x; cy = rr.y; t0 = tgt.inPoint; dur = tgt.outPoint - tgt.inPoint;
        } else {
            w = W * num(p.w, 70) / 100; h = H * num(p.h, 9) / 100; cx = W * num(p.x, 50) / 100; cy = H * num(p.y, 50) / 100;
        }
        if (shape === "circle") { w = h = Math.max(w, h); }
        var round = shape === "card" ? num(p.round, 48) : Math.min(w, h) / 2;
        function panel(name) { // a shape layer with the glass outline, centred on (cx, cy)
            var S = shapeLayer(c, name), g = group(S, "Glass");
            addRect(g, [w, h], [0, 0], round);
            S.transform.position.setValue([cx, cy]); setSpan(S, t0, dur); made.push(S);
            return { S: S, g: g };
        }
        // control null: move / scale the whole glass from here
        var N = c.layers.addNull(); tag(N, "Glass Control"); N.transform.position.setValue([cx, cy]); setSpan(N, t0, dur);
        try { N.transform.anchorPoint.setValue([50, 50]); } catch (e0) {}
        // 1 soft shadow under the glass
        var sh = null;
        if (p.shadow !== false) {
            sh = panel("Glass Shadow"); fill(sh.g, "#000000", 100); sh.S.transform.opacity.setValue(28);
            sh.S.transform.position.setValue([cx, cy + h * 0.12]);
            try { fx(sh.S, "ADBE Gaussian Blur 2", "TC Soft").property("ADBE Gaussian Blur 2-0001").setValue(Math.max(20, h * 0.35)); } catch (e1) {}
        }
        // 2 blur + lens on everything below, limited to the glass shape
        var A = adjLayer(c, "Glass Blur", t0, dur); made.push(A);
        var bl = fx(A, "ADBE Box Blur2", "TC Glass Blur"), blurAmt = num(p.blur, 40);
        bl.property("ADBE Box Blur2-0001").setValue(blurAmt);
        try { bl.property("ADBE Box Blur2-0002").setValue(3); bl.property("ADBE Box Blur2-0004").setValue(true); } catch (e2) {}
        if (num(p.refraction, 35) > 0) {
            try {
                var bu = fx(A, "ADBE Bulge", "TC Glass Lens");
                bu.property(1).setValue(w * 0.62); bu.property(2).setValue(h * 0.62);
                bu.property(3).expression = 'var n=thisComp.layer("' + N.name + '");n.toComp(n.anchorPoint)';
                bu.property(4).setValue(num(p.refraction, 35) / 100 * 1.2);
            } catch (e3) {}
        }
        try { var bc = fx(A, "ADBE Brightness & Contrast 2", "TC Glass Light"); bc.property(1).setValue(num(p.light, 10)); } catch (e4) {}
        try { var vb = fx(A, "ADBE Vibrance", "TC Glass Colour"); vb.property(1).setValue(25); } catch (e5) {}
        var M = panel("Glass Matte"); fill(M.g, "#FFFFFF", 100);
        setMatte(A, M.S);
        try { M.S.enabled = false; } catch (eM) {}
        // 3 tint
        var ti = panel("Glass Tint"); fill(ti.g, p.tint || "#FFFFFF", num(p.tintOpacity, 12));
        // 4 sheen: light from the top, fading down (added on top, black adds nothing)
        var sn = null;
        if (p.sheen !== false) {
            sn = panel("Glass Sheen"); fill(sn.g, "#FFFFFF", 100); gradient(sn.S, "#FFFFFF", "#000000", 90);
            sn.S.blendingMode = BlendingMode.ADD; sn.S.transform.opacity.setValue(22);
        }
        // 5 rim: thin bright edge, brightest top-left
        var rm = null;
        if (p.rim !== false) {
            rm = panel("Glass Rim"); stroke(rm.g, "#FFFFFF", Math.max(1.5, Math.min(w, h) * 0.02));
            gradient(rm.S, "#FFFFFF", "#3A3A3A", 45, "#FFFFFF");
            rm.S.blendingMode = BlendingMode.ADD; rm.S.transform.opacity.setValue(85);
        }
        // optional label
        var L = null;
        if (!tgt && trim(String(p.text || ""))) {
            L = makeText(c, upper(p.text, p.caps), { font: p.font || k.fontBody, size: num(p.textSize, Math.round(h * 0.38)), color: p.textColor || "#FFFFFF" });
            tag(L, "Glass Text"); setSpan(L, t0, dur); liveAnchor(L); L.transform.position.setValue([cx, cy]); made.push(L);
        }
        // everything rides on the control null (the blur layer stays full-frame; its lens follows the null)
        for (i = 0; i < made.length; i++) { if (made[i] !== A) { made[i].parent = N; } }
        if (tgt) {
            var order = [sh && sh.S, A, M.S, ti.S, sn && sn.S, rm && rm.S, N];
            for (i = 0; i < order.length; i++) { if (order[i]) { order[i].moveAfter(tgt); } }
        }
        // animation
        var sp = num(p.speed, 0.4), an = p.anim || "pop";
        if (an === "pop") {
            keys(N.transform.scale, [t0, t0 + sp], [[60, 60, 100], [100, 100, 100]], 85);
            N.transform.scale.expression = "var t=time-inPoint,k=Math.exp(-t*9)*Math.sin(t*22)*12;value+[k,k,0]";
        }
        if (an === "pop" || an === "fade") { keys(bl.property("ADBE Box Blur2-0001"), [t0, t0 + sp], [0, blurAmt], 60); }
        if (an === "fade" || an === "pop") {
            var fades = [sh && sh.S, ti.S, sn && sn.S, rm && rm.S, L], f, ov;
            for (i = 0; i < fades.length; i++) { f = fades[i]; if (!f) { continue; } ov = f.transform.opacity.value; keys(f.transform.opacity, [t0, t0 + sp * 0.7], [0, ov], 50); }
        }
        if (p.out && p.out !== "none") {
            var t1 = t0 + dur;
            keys(bl.property("ADBE Box Blur2-0001"), [t1 - 0.3, t1], [blurAmt, 0], 60);
            var outs = [sh && sh.S, ti.S, sn && sn.S, rm && rm.S, L];
            for (i = 0; i < outs.length; i++) { f = outs[i]; if (f) { ov = f.transform.opacity.valueAtTime(t1 - 0.31, false); keys(f.transform.opacity, [t1 - 0.3, t1], [ov, 0], 50); } }
            if (p.out === "pop") { keys(N.transform.scale, [t1 - 0.3, t1], [[100, 100, 100], [70, 70, 100]], 60); }
        }
        return "Liquid glass added" + (tgt ? " behind \u201C" + tgt.name + "\u201D" : "") + " (move / scale it with \u201CTC | Glass Control\u201D)";
    };

    /* SRT caption styles */
    function capClean(t) { return trim(String(t).replace(/\*/g, "")); }
    // split each cue into word groups; time is shared by word length so long words stay longer
    function wordCues(cues, grp) {
        var out = [], i, w, j, tot, acc, s0, part, len;
        for (i = 0; i < cues.length; i++) {
            w = capClean(cues[i].t).split(/\s+/); tot = 0;
            for (j = 0; j < w.length; j++) { tot += w[j].length + 2; }
            acc = 0;
            for (j = 0; j < w.length; j += grp) {
                part = w.slice(j, j + grp); len = 0;
                for (var m = 0; m < part.length; m++) { len += part[m].length + 2; }
                s0 = cues[i].s + (cues[i].e - cues[i].s) * acc / tot; acc += len;
                out.push({ s: s0, e: cues[i].s + (cues[i].e - cues[i].s) * acc / tot, t: part.join(" ") });
            }
        }
        return out;
    }
    // "*word" marks the big word, else the longest word is big; words before go above, after go below
    function stackLines(t) {
        var w = trim(String(t)).split(/\s+/), bi = -1, i, best = -1, L;
        for (i = 0; i < w.length; i++) { if (w[i].charAt(0) === "*") { bi = i; break; } }
        if (bi < 0) { for (i = 0; i < w.length; i++) { L = w[i].replace(/[^0-9A-Za-z\u00C0-\uFFFF\u00A3$%]/g, "").length; if (L > best) { best = L; bi = i; } } }
        var lines = [];
        if (bi > 0) { lines.push(capClean(w.slice(0, bi).join(" "))); }
        lines.push("*" + capClean(w[bi]));
        if (bi < w.length - 1) { lines.push(capClean(w.slice(bi + 1).join(" "))); }
        return lines.join("\n");
    }
    T.srtCaptions = function (p) {
        var c = comp(), k = p.kit, r = parseCues(p.text, Math.round(num(p.maxWords, 0)), num(p.wps, 2.5)), cues = r.cues, i, L, B, d, arr = [], base;
        if (!cues.length) { throw new Error("Paste SRT text or a transcript first (or click Load .srt file)."); }
        base = (!r.timed || p.fromPlayhead) ? c.time : 0;
        var font = p.font || k.fontBody, size = num(p.size, 64), y = num(p.y, 72) / 100, speed = num(p.speed, 0.25);
        var last = base + cues[cues.length - 1].e, style = p.style || "plain";
        if (style === "glow") {
            if (cues.length > 150) { throw new Error(cues.length + " captions is too many for Glow stack (max 150). Raise \u201CMax words on screen\u201D or split the SRT."); }
            var made = 0, gp, dd;
            for (i = 0; i < cues.length; i++) {
                dd = cues[i].e - cues[i].s;
                gp = { kit: k, text: stackLines(cues[i].t), t0: base + cues[i].s, dur: dd, size: Math.round(size * 1.6), ratio: 38,
                    gap: Math.min(0.12, dd / 6), x: 50, y: num(p.y, 72), color: k.primary, smallColor: color(p, "text"), caps: p.caps,
                    lookData: p.lookData, autoGlow: !p.lookData, bigAnim: p.anim === "none" ? "fade" : (p.anim === "pop" ? "pop" : "blur"),
                    smallAnim: "words", speed: Math.min(speed, dd / 3), out: "none", shadow: p.shadow };
                T.glowStack(gp); made += gp.made || 0;
            }
            return cues.length + " glow-stack caption(s) added (" + made + " layers)" + (last > c.duration ? " \u2014 note: captions run past the end of the comp" : "");
        }
        if (style === "word") { cues = wordCues(cues, Math.max(1, Math.round(num(p.group, 1)))); if (!p.anim || p.anim === "none") { p.anim = "pop"; } speed = Math.min(speed, 0.12); }
        for (i = 0; i < cues.length; i++) { cues[i].t = capClean(cues[i].t); }
        if (p.mode === "layers") {
            if (cues.length > 400) { throw new Error(cues.length + " captions is too many for one layer each. Use \u201COne layer\u201D mode."); }
            for (i = 0; i < cues.length; i++) {
                d = cues[i].e - cues[i].s;
                L = makeText(c, upper(cues[i].t, p.caps), { font: font, size: size, color: color(p, "text") });
                tag(L, "Caption " + (i + 1)); setSpan(L, base + cues[i].s, d); liveAnchor(L); place(c, L, 0.5, y);
                textFinish(p, L);
                if (p.bar) { B = boxBehind(c, L, { name: "Caption Bar " + (i + 1), color: k.primary, opacity: num(p.barOpacity, 70), padX: 16, padY: 6, round: 8 }); setSpan(B, base + cues[i].s, d); }
                if (p.anim && p.anim !== "none") { animIn(L, p.anim, base + cues[i].s, Math.min(speed, d / 3)); }
            }
        } else {
            for (i = 0; i < cues.length; i++) { arr.push("[" + (base + cues[i].s).toFixed(3) + "," + (base + cues[i].e).toFixed(3) + "," + q(upper(cues[i].t, p.caps)) + "]"); }
            L = makeText(c, upper(cues[0].t, p.caps), { font: font, size: size, color: color(p, "text") });
            tag(L, "Auto Captions"); setSpan(L, base + cues[0].s, last - base - cues[0].s); liveAnchor(L); place(c, L, 0.5, y);
            L.property("ADBE Text Properties").property("ADBE Text Document").expression =
                "var C=[" + arr.join(",") + "];var o=\"\";for(var i=0;i<C.length;i++){if(time>=C[i][0]&&time<C[i][1]){o=C[i][2];break;}}o";
            if (p.anim === "pop" || p.anim === "letters" || p.anim === "words") {
                L.transform.scale.expression = "var C=[" + (function () { var a = [], j; for (j = 0; j < cues.length; j++) { a.push((base + cues[j].s).toFixed(3)); } return a.join(","); })() +
                    "];var s0=-99;for(var i=0;i<C.length;i++){if(time>=C[i])s0=C[i];}var k=Math.min(1,(time-s0)/" + Math.max(0.05, speed).toFixed(3) + ");var s=80+20*(1-Math.pow(1-k,3));[s,s]";
            }
            textFinish(p, L);
            if (p.bar) { boxBehind(c, L, { name: "Caption Bar", color: k.primary, opacity: num(p.barOpacity, 70), padX: 16, padY: 6, round: 8 }); }
        }
        return cues.length + " caption(s) added" + (last > c.duration ? " \u2014 note: captions run past the end of the comp" : "");
    };

    /* ---------- Deep Glow: real plugin if installed, else a stacked-glow version ---------- */
    function findEffect(re) {
        var i, e, best = null;
        try { for (i = 0; i < app.effects.length; i++) { e = app.effects[i]; if (re.test(e.displayName)) { if (!best || /2/.test(e.displayName)) { best = e; } } } } catch (x) {}
        return best;
    }
    T.hasDeepGlow = function () { var e = findEffect(/^deep\s*glow/i); return e ? e.displayName : ""; };
    function setByName(eff, names, v) { var i; for (i = 0; i < names.length; i++) { try { var pr = eff.property(names[i]); if (pr) { pr.setValue(v); return true; } } catch (x) {} } return false; }
    T.deepGlow = function (p) {
        var c = comp(), Ls = [], made = "", i, j, L, e, g, n;
        for (i = 0; i < c.selectedLayers.length; i++) { Ls.push(c.selectedLayers[i]); }
        if (!Ls.length) { L = adjLayer(c, "Deep Glow", 0, c.duration); Ls = [L]; made = " (on a new adjustment layer, since nothing was selected)"; }
        var radius = num(p.radius, 60), expo = num(p.exposure, 1), thr = num(p.threshold, 40), plug = p.usePlugin !== false ? findEffect(/^deep\s*glow/i) : null;
        var tint = p.tint ? rgb(p.color || "#8444F3") : null;
        for (i = 0; i < Ls.length; i++) {
            L = Ls[i];
            // remove an earlier TC deep glow so clicking again replaces it
            for (j = L.Effects.numProperties; j >= 1; j--) { if (/^TC Deep Glow/.test(L.Effects.property(j).name)) { L.Effects.property(j).remove(); } }
            if (plug) {
                e = L.Effects.addProperty(plug.matchName); e.name = "TC Deep Glow";
                setByName(e, ["Radius"], radius * 4);
                setByName(e, ["Exposure"], expo);
                setByName(e, ["Threshold"], thr / 100);
                if (tint) { setByName(e, ["Tint"], true) || setByName(e, ["Enable Tint", "Use Tint"], true); setByName(e, ["Tint Color", "Color"], tint); }
                continue;
            }
            var radii = [0.12, 0.35, 1, 2.6, 6], amps = [0.9, 0.7, 0.55, 0.45, 0.35];
            n = p.quality === "fast" ? 3 : 5;
            for (j = 0; j < n; j++) {
                g = glowFx(L, Math.max(2, radius * radii[j]), expo * amps[j], thr, "TC Deep Glow " + (j + 1));
                if (tint) {
                    try { g.property(7).setValue(2); } catch (x1) {}
                    try { g.property(12).setValue(tint); } catch (x2) {}
                    try { g.property(13).setValue(rgb(lighten(p.color || "#8444F3", 0.45))); } catch (x3) {}
                }
            }
        }
        return (plug ? "Deep Glow plugin (" + plug.displayName + ")" : "Deep glow (built-in, " + n + " glow layers)") + " added to " + Ls.length + " layer(s)" + made;
    };

    /* ---------- keyframe tools v3 ---------- */
    function selProps(c) {
        var out = [], s = null, i, j, Ls, props;
        try { s = c.selectedProperties; } catch (e) { s = null; }
        if (s && s.length) {
            for (i = 0; i < s.length; i++) { if (s[i].propertyType === PropertyType.PROPERTY && s[i].canVaryOverTime) { out.push(s[i]); } }
        }
        if (!out.length) {
            Ls = c.selectedLayers;
            for (i = 0; i < Ls.length; i++) {
                props = Ls[i].selectedProperties;
                for (j = 0; j < props.length; j++) { if (props[j].propertyType === PropertyType.PROPERTY && props[j].canVaryOverTime) { out.push(props[j]); } }
            }
        }
        return out;
    }
    // selected keys of a property, or all of its keys when none are selected
    function keyList(pr) {
        var ks = pr.selectedKeys, out = [], i;
        if (ks && ks.length) { for (i = 0; i < ks.length; i++) { out.push(ks[i]); } return out; }
        for (i = 1; i <= pr.numKeys; i++) { out.push(i); }
        return out;
    }
    function posAxes(L) {
        var tf = L.transform;
        if (tf.position.dimensionsSeparated) { return { sep: true, x: tf.property("ADBE Position_0"), y: tf.property("ADBE Position_1") }; }
        return { sep: false, p: tf.position };
    }
    function scl(v, mx, my) { if (my === undefined) { my = mx; } return [v[0] * mx, v[1] * my, v.length > 2 ? v[2] : 100]; }
    // fr = fractions (0..1) of d, vals = values for the IN move; back = play it backwards (OUT move, ends hidden)
    function seq(prop, t0, d, fr, vals, back, oI, iI, mode) {
        var i, k, t, made = [];
        for (i = 0; i < fr.length; i++) {
            t = back ? t0 + d * (1 - fr[i]) : t0 + d * fr[i];
            k = prop.addKey(t); prop.setValueAtKey(k, vals[i]); made.push(t);
        }
        for (i = 0; i < made.length; i++) {
            k = prop.nearestKeyIndex(made[i]);
            if (mode === "linear") { prop.setInterpolationTypeAtKey(k, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); }
            else if (mode === "hold") { prop.setInterpolationTypeAtKey(k, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.HOLD); }
            else { easeKey(prop, k, iI, oI); }
            if (prop.isSpatial) { try { prop.setSpatialAutoBezierAtKey(k, false); prop.setSpatialTangentsAtKey(k, [0, 0], [0, 0]); } catch (e) { try { prop.setSpatialTangentsAtKey(k, [0, 0, 0], [0, 0, 0]); } catch (e2) {} } }
        }
    }
    function seqPos(L, t0, d, fr, offs, back, oI, iI, ref, mode) {
        var A = posAxes(L), i, vx = [], vy = [], vp = [], b, useX = false, useY = false;
        for (i = 0; i < offs.length; i++) { if (offs[i][0]) { useX = true; } if (offs[i][1]) { useY = true; } }
        if (A.sep) {
            var bx = A.x.valueAtTime(ref, false), by = A.y.valueAtTime(ref, false);
            for (i = 0; i < offs.length; i++) { vx.push(bx + offs[i][0]); vy.push(by + offs[i][1]); }
            if (useX) { seq(A.x, t0, d, fr, vx, back, oI, iI, mode); }
            if (useY) { seq(A.y, t0, d, fr, vy, back, oI, iI, mode); }
        } else {
            b = A.p.valueAtTime(ref, false);
            for (i = 0; i < offs.length; i++) { vp.push(b.length > 2 ? [b[0] + offs[i][0], b[1] + offs[i][1], b[2]] : [b[0] + offs[i][0], b[1] + offs[i][1]]); }
            seq(A.p, t0, d, fr, vp, back, oI, iI, mode);
        }
    }
    var KEY_ALIAS = { slideLeft: "fromLeft", slideRight: "fromRight", slideUp: "fromBottom", slideDown: "fromTop" };
    var KEY_ONEWAY = { zoom: 1, pulse: 1, shake: 1 };
    function motionKeys(L, m, t0, d, back, p, ref) {
        var tf = L.transform, oI = num(p.outInf, 33), iI = num(p.inInf, 33), dist = num(p.distance, 200), ang = num(p.angle, 90);
        var s = tf.scale.valueAtTime(ref, false), o = tf.opacity.valueAtTime(ref, false), rp = tf.property("ADBE Rotate Z"), r = rp.valueAtTime(ref, false), bl, i;
        function fadeIn(part) { seq(tf.opacity, t0, d, [0, part], [0, o], back, oI, iI); }
        if (m === "fade") { seq(tf.opacity, t0, d, [0, 1], [0, o], back, oI, iI); }
        else if (m === "scale") { seq(tf.scale, t0, d, [0, 1], [scl(s, 0), s], back, oI, iI); }
        else if (m === "pop") { seq(tf.scale, t0, d, [0, 0.6, 1], [scl(s, 0), scl(s, 1.12), s], back, oI, iI); fadeIn(0.25); }
        else if (m === "elastic") { seq(tf.scale, t0, d, [0, 0.35, 0.55, 0.75, 1], [scl(s, 0), scl(s, 1.18), scl(s, 0.92), scl(s, 1.04), s], back, oI, iI); fadeIn(0.2); }
        else if (m === "stretch") { seq(tf.scale, t0, d, [0, 0.35, 0.65, 1], [scl(s, 1.35, 0.6), scl(s, 0.88, 1.14), scl(s, 1.04, 0.97), s], back, oI, iI); fadeIn(0.2); }
        else if (m === "pulse") { seq(tf.scale, t0, d, [0, 0.5, 1], [s, scl(s, 1.15), s], false, oI, iI); }
        else if (m === "zoom") { seq(tf.scale, t0, d, [0, 1], [s, scl(s, num(p.zoom, 120) / 100)], false, oI, iI); }
        else if (m === "fromLeft" || m === "fromRight" || m === "fromTop" || m === "fromBottom") {
            var off = m === "fromLeft" ? [-dist, 0] : (m === "fromRight" ? [dist, 0] : (m === "fromTop" ? [0, -dist] : [0, dist]));
            seqPos(L, t0, d, [0, 1], [off, [0, 0]], back, oI, iI, ref); fadeIn(0.5);
        }
        else if (m === "bounce") {
            seqPos(L, t0, d, [0, 0.45, 0.62, 0.78, 0.88, 1], [[0, -dist], [0, 0], [0, -dist * 0.22], [0, 0], [0, -dist * 0.06], [0, 0]], back, oI, iI, ref); fadeIn(0.15);
        }
        else if (m === "rotate") { seq(rp, t0, d, [0, 1], [r + ang, r], back, oI, iI); fadeIn(0.4); }
        else if (m === "spin") { seq(rp, t0, d, [0, 1], [r - ang * 2, r], back, oI, iI); seq(tf.scale, t0, d, [0, 1], [scl(s, 0), s], back, oI, iI); }
        else if (m === "swing") { var a = ang / 3; seq(rp, t0, d, [0, 0.3, 0.55, 0.8, 1], [r + a, r - a * 0.6, r + a * 0.3, r - a * 0.1, r], back, oI, iI); }
        else if (m === "blur" || m === "blurSlide") {
            bl = fx(L, "ADBE Gaussian Blur 2", "TC Key Blur").property("ADBE Gaussian Blur 2-0001");
            seq(bl, t0, d, [0, 1], [num(p.blur, 40), 0], back, oI, iI); fadeIn(0.5);
            if (m === "blurSlide") { seqPos(L, t0, d, [0, 1], [[0, dist * 0.35], [0, 0]], back, oI, iI, ref); }
        }
        else if (m === "flicker") { seq(tf.opacity, t0, d, [0, 0.12, 0.24, 0.4, 0.55, 1], [0, o, o * 0.15, o, o * 0.4, o], back, oI, iI, "hold"); }
        else if (m === "shake") {
            var n = Math.max(4, Math.round(d / L.containingComp.frameDuration)), fr = [], offs = [], amt = num(p.shake, 30), k2;
            for (i = 0; i <= n; i++) {
                k2 = (1 - i / n) * amt;
                fr.push(i / n);
                offs.push(i === 0 || i === n ? [0, 0] : [(i % 2 ? 1 : -1) * k2 * (0.5 + Math.random() * 0.5), (Math.random() * 2 - 1) * k2]);
            }
            seqPos(L, t0, d, fr, offs, false, oI, iI, ref, "linear");
        }
        else { throw new Error("Unknown motion " + m); }
    }
    T.quickKeys = function (p) {
        var c = comp(), sel = selectedLayers(c), t = c.time, fd = c.frameDuration, d = Math.max(1, num(p.frames, 10)) * fd;
        var m = KEY_ALIAS[p.motion] || p.motion || "fade", dir = p.dir || "in", stag = num(p.stagger, 0) * fd, i, L, ta;
        if (KEY_ONEWAY[m]) { dir = "in"; }
        for (i = 0; i < sel.length; i++) {
            L = sel[i];
            if (dir === "in" || dir === "both") { ta = t + stag * i; motionKeys(L, m, ta, d, false, p, ta + d); }
            if (dir === "out") { ta = t - d - stag * i; motionKeys(L, m, ta, d, true, p, ta); }
            if (dir === "both") { ta = Math.max(t + d + stag * i, L.outPoint - d - stag * (sel.length - 1 - i)); motionKeys(L, m, ta, d, true, p, ta); }
        }
        return sel.length + " layer(s) keyed: " + m + " " + dir;
    };
    T.addKeyHere = function (p) {
        var c = comp(), sel = selectedLayers(c), t = c.time, list = p.props || ["position"], i, j, k, prs, n = 0;
        for (i = 0; i < sel.length; i++) {
            for (j = 0; j < list.length; j++) {
                prs = tprop(sel[i], list[j]);
                for (k = 0; k < prs.length; k++) {
                    if (prs[k] && prs[k].canVaryOverTime) { prs[k].setValueAtTime(t, prs[k].valueAtTime(t, true)); n++; }
                }
            }
        }
        if (!n) { throw new Error("Nothing to key on the selected layers."); }
        return n + " keyframe(s) added at " + t.toFixed(2) + "s";
    };
    function keyData(pr, k) {
        var o = { t: pr.keyTime(k), v: pr.keyValue(k), ii: pr.keyInInterpolationType(k), oi: pr.keyOutInterpolationType(k), ie: null, oe: null };
        try { o.ie = pr.keyInTemporalEase(k); o.oe = pr.keyOutTemporalEase(k); } catch (e) {}
        return o;
    }
    function putKey(pr, o, t) {
        var k = pr.addKey(t);
        pr.setValueAtKey(k, o.v);
        try { pr.setInterpolationTypeAtKey(k, o.ii, o.oi); } catch (e1) {}
        if (o.ie && o.oi === KeyframeInterpolationType.BEZIER) { try { pr.setTemporalEaseAtKey(k, o.ie, o.oe); } catch (e2) {} }
        return k;
    }
    // move the selected keyframes so the first one sits on the playhead (spacing is kept)
    T.moveKeys = function () {
        var c = comp(), props = selProps(c), i, j, ks, data, first = null, off, n = 0;
        for (i = 0; i < props.length; i++) { ks = props[i].selectedKeys; for (j = 0; j < ks.length; j++) { var tt = props[i].keyTime(ks[j]); if (first === null || tt < first) { first = tt; } } }
        if (first === null) { throw new Error("Select keyframes first."); }
        off = c.time - first;
        for (i = 0; i < props.length; i++) {
            ks = props[i].selectedKeys; data = [];
            for (j = 0; j < ks.length; j++) { data.push(keyData(props[i], ks[j])); }
            for (j = ks.length - 1; j >= 0; j--) { props[i].removeKey(ks[j]); }
            for (j = 0; j < data.length; j++) { putKey(props[i], data[j], data[j].t + off); n++; }
        }
        return n + " keyframe(s) moved to the playhead";
    };
    // stretch / squeeze the timing of the selected keys (100 = same, 50 = twice as fast)
    T.stretchKeys = function (p) {
        var c = comp(), props = selProps(c), f = num(p.pct, 100) / 100, i, j, ks, data, first, n = 0;
        for (i = 0; i < props.length; i++) {
            ks = props[i].selectedKeys; if (ks.length < 2) { continue; }
            data = []; for (j = 0; j < ks.length; j++) { data.push(keyData(props[i], ks[j])); }
            first = data[0].t;
            for (j = ks.length - 1; j >= 0; j--) { props[i].removeKey(ks[j]); }
            for (j = 0; j < data.length; j++) { putKey(props[i], data[j], first + (data[j].t - first) * f); n++; }
        }
        if (!n) { throw new Error("Select 2 or more keyframes on a property."); }
        return n + " keyframe(s) retimed to " + Math.round(f * 100) + "%";
    };
    T.deleteKeys = function () {
        var c = comp(), props = selProps(c), i, j, ks, n = 0;
        for (i = 0; i < props.length; i++) { ks = props[i].selectedKeys; for (j = ks.length - 1; j >= 0; j--) { props[i].removeKey(ks[j]); n++; } }
        if (!n) { throw new Error("Select keyframes first."); }
        return n + " keyframe(s) deleted";
    };

    /* ---------- glow pro (used by looks) ---------- */
    function haloFx(L, hex, radius, op) {
        var e = fx(L, "ADBE Drop Shadow", "TC Glow Halo");
        e.property("ADBE Drop Shadow-0001").setValue(rgb(hex));
        e.property("ADBE Drop Shadow-0002").setValue(Math.round(num(op, 200)));
        e.property("ADBE Drop Shadow-0004").setValue(0);
        e.property("ADBE Drop Shadow-0005").setValue(radius);
        return e;
    }
    function lookExtras(L, lk, sz) {
        var rad = num(lk.glowRadius, 30) * sz, fp, i, nm;
        if (lk.proGlow) {
            glowFx(L, rad * 0.35, num(lk.glowIntensity, 1) * 1.1, num(lk.glowThreshold, 45), "TC Glow Tight");
            glowFx(L, rad * 3.2, num(lk.glowIntensity, 1) * 0.45, Math.max(0, num(lk.glowThreshold, 45) - 10), "TC Glow Wide");
        }
        if (lk.halo) { haloFx(L, lk.haloColor || (lk.stops && lk.stops[1]) || "#FFFFFF", rad * 1.6, 210); }
        if (lk.pulse) {
            fp = L.property("ADBE Effect Parade");
            for (i = 1; i <= fp.numProperties; i++) {
                nm = fp.property(i).name;
                try {
                    if (/^TC Glow/.test(nm) && fp.property(i).matchName === "ADBE Glo2") { fp.property(i).property("ADBE Glo2-0004").expression = "value*(0.75+0.4*Math.sin((time-inPoint)*Math.PI*2*1.1))"; }
                    if (nm === "TC Glow Halo") { fp.property(i).property("ADBE Drop Shadow-0002").expression = "value*(0.7+0.3*Math.sin((time-inPoint)*Math.PI*2*1.1))"; }
                } catch (e) {}
            }
        }
        if (lk.shine) {
            try {
                var sw = fx(L, "CC Light Sweep", "TC Shine");
                sw.property(1).expression = "var r=sourceRectAtTime(time,false);var k=((time-inPoint)%2.2)/0.9;[r.left-r.width*0.3+k*r.width*1.6,r.top+r.height/2]";
                try { sw.property(2).setValue(-25); } catch (e1) {}
                try { sw.property(3).setValue(Math.max(20, rad * 1.2)); } catch (e2) {}
            } catch (e3) {}
        }
    }

    /* ---------- prime-style presets ---------- */
    // stacked caption: small words around one big glowing word (prefix the big line with *)
    T.glowStack = function (p) {
        var c = comp(), k = p.kit, t0 = p.t0 !== undefined ? num(p.t0, 0) : c.time, dur = num(p.dur, 3), S = num(p.size, 130), sm = Math.round(S * num(p.ratio, 32) / 100), gap = num(p.gap, 0.3);
        var raw = String(p.text || "If the\n*Prospects\nmeet you").replace(/\r/g, "").split("\n"), items = [], i, ln, big, L, maxW = 0, r;
        for (i = 0; i < raw.length; i++) { ln = trim(raw[i]); if (!ln) { continue; } big = ln.charAt(0) === "*"; if (big) { ln = trim(ln.substr(1)); } items.push({ t: upper(ln, big && p.caps), big: big }); }
        if (!items.length) { throw new Error("Type the lines first (start the big word with *)."); }
        var firstBig = -1, lastBig = -1;
        for (i = 0; i < items.length; i++) { if (items[i].big) { if (firstBig < 0) { firstBig = i; } lastBig = i; } }
        for (i = 0; i < items.length; i++) {
            ln = items[i];
            L = makeText(c, ln.t, { font: ln.big ? k.fontDisplay : k.fontBody, size: ln.big ? S : sm, color: ln.big ? color(p, "primary") : (p.smallColor || k.text), tracking: ln.big ? -25 : 0,
                just: ln.big || firstBig < 0 ? "center" : (i < firstBig ? "left" : "right") });
            tag(L, ln.big ? "Stack Big" : "Stack Small"); ln.L = L;
            if (ln.big) { r = rect(L, t0); maxW = Math.max(maxW, r.width); }
        }
        var y = 0, cx = c.width * num(p.x, 50) / 100, hgt = [];
        for (i = 0; i < items.length; i++) { items[i].h = items[i].big ? S * 0.8 : sm * 1.0; y += items[i].h; }
        var top = c.height * num(p.y, 45) / 100 - y / 2;
        y = top;
        for (i = 0; i < items.length; i++) {
            ln = items[i]; L = ln.L;
            liveAnchor(L, ln.big || firstBig < 0 ? undefined : (i < firstBig ? "left" : "right"));
            y += ln.h / 2;
            var x = cx;
            if (!ln.big && firstBig >= 0) { x = i < firstBig ? cx - maxW / 2 + S * 0.05 : cx + maxW / 2 - S * 0.05; }
            L.transform.position.setValue([x, y]);
            y += ln.h / 2;
            var ti = t0 + gap * i;
            setSpan(L, ti, Math.max(0.3, t0 + dur - ti));
            if (ln.big) {
                if (p.lookData) { applyLook(L, p.lookData, S); } else if (p.autoGlow) { glowFx(L, S * 0.18, 1.1, 30, "TC Glow"); glowFx(L, S * 0.6, 0.5, 20, "TC Glow Wide"); }
                if (p.shadow) { shadow(L, k); }
                animIn(L, p.bigAnim || "blur", ti, num(p.speed, 0.35));
            } else {
                if (p.shadow) { shadow(L, k); }
                animIn(L, p.smallAnim || "type", ti, num(p.speed, 0.35) * 0.7);
            }
            if (p.out && p.out !== "none") { animOut(L, p.out, L.outPoint, 0.25); }
        }
        p.made = items.length;
        return items.length + " stacked line(s) added";
    };

    // glowing ring (focus circle) around a face / object
    T.focusRing = function (p) {
        var c = comp(), t0 = c.time, dur = num(p.dur, 2.5), size = Math.min(c.width, c.height) * num(p.size, 55) / 100, cx = c.width * num(p.x, 50) / 100, cy = c.height * num(p.y, 35) / 100;
        if (p.attach && c.selectedLayers.length) { var rr0 = compRect(c.selectedLayers[0], Math.max(t0, c.selectedLayers[0].inPoint)); cx = rr0.x; cy = rr0.y; size = Math.max(rr0.w, rr0.h) * 1.15; }
        var S = shapeLayer(c, "Focus Ring"), g = group(S, "Ring"), w = num(p.width, 4);
        addEllipse(g, [size, size], [0, 0]);
        stroke(g, p.color || "#FFFFFF", w);
        if (p.double) { var g2 = group(S, "Ring 2"); addEllipse(g2, [size * 1.07, size * 1.07], [0, 0]); var s2 = stroke(g2, p.color || "#FFFFFF", Math.max(1, w * 0.4)); s2.property("ADBE Vector Stroke Opacity").setValue(45); }
        S.transform.position.setValue([cx, cy]);
        setSpan(S, t0, dur);
        if (p.glow !== false) { glowFx(S, num(p.glowSize, 30), 1.4, 15, "TC Glow"); glowFx(S, num(p.glowSize, 30) * 3, 0.6, 10, "TC Glow Wide"); }
        var sp = num(p.speed, 0.5);
        keys(S.transform.scale, [t0, t0 + sp], [[135, 135, 100], [100, 100, 100]], 85);
        keys(S.transform.opacity, [t0, t0 + sp * 0.6], [0, 100], 50);
        if (p.drift) { S.transform.scale.expression = "var s=value[0]*(1+0.025*Math.sin((time-inPoint)*2.4));[s,s]"; }
        if (p.out && p.out !== "none") { animOut(S, p.out, S.outPoint, 0.25); }
        return "Focus ring added";
    };

    // notification / chat bubble that pops in (e.g. "Please turn it off")
    T.notify = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 2.5), size = num(p.size, 28);
        var L = makeText(c, p.text || "Please turn it off", { font: p.font || k.fontBody, size: size, color: p.textColor || "#FFFFFF" });
        tag(L, "Notification"); setSpan(L, t0, dur); liveAnchor(L);
        place(c, L, num(p.x, 58) / 100, num(p.y, 23) / 100);
        var B = boxBehind(c, L, { name: "Notification Box", color: p.color || "#D9737D", padX: size * 0.9, padY: size * 0.45, round: size * 2, opacity: num(p.opacity, 92) });
        if (p.gradientBox) { gradient(B, lighten(p.color || "#D9737D", 0.25), p.color || "#D9737D", 0); }
        if (p.glow) { glowFx(B, 18, 0.5, 40, "TC Glow"); }
        if (p.shadow !== false) { shadow(B, k); }
        animIn(L, "pop", t0, num(p.speed, 0.35));
        if (p.wobble) { L.transform.property("ADBE Rotate Z").expression = "var t=time-inPoint;" + num(p.tilt, -4) + "+6*Math.sin(t*18)*Math.exp(-t*5)"; }
        else { L.transform.property("ADBE Rotate Z").setValue(num(p.tilt, -4)); }
        if (p.out && p.out !== "none") { animOut(L, p.out, L.outPoint, 0.25); }
        return "Notification added";
    };

    // camera viewfinder: corner brackets, blinking REC dot, optional timecode + crosshair
    T.recFrame = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 4), W = c.width, H = c.height, m = W * num(p.margin, 5) / 100, len = W * num(p.len, 9) / 100, w = num(p.width, 3) * W / 1080, col = p.color || "#FFFFFF";
        var S = shapeLayer(c, "REC Frame"), g = group(S, "Corners");
        addPath(g, [[m, m + len], [m, m], [m + len, m]], false);
        addPath(g, [[W - m - len, m], [W - m, m], [W - m, m + len]], false);
        addPath(g, [[m, H - m - len], [m, H - m], [m + len, H - m]], false);
        addPath(g, [[W - m - len, H - m], [W - m, H - m], [W - m, H - m - len]], false);
        if (p.cross !== false) { var cs = len * 0.25; addPath(g, [[W - m - len * 0.55 - cs, H - m - len * 0.55], [W - m - len * 0.55 + cs, H - m - len * 0.55]], false); addPath(g, [[W - m - len * 0.55, H - m - len * 0.55 - cs], [W - m - len * 0.55, H - m - len * 0.55 + cs]], false); }
        stroke(g, col, w);
        S.transform.anchorPoint.setValue([0, 0]); S.transform.position.setValue([0, 0]);
        setSpan(S, t0, dur);
        var ts = Math.round(W * num(p.textSize, 2.6) / 100), made = [S];
        var R = makeText(c, p.label || "REC", { font: k.fontBody, size: ts, color: col, just: "left" });
        tag(R, "REC Label"); setSpan(R, t0, dur); liveAnchor(R, "left");
        R.transform.position.setValue([m + len * 0.35 + ts * 0.9, m + len * 0.35]);
        made.push(R);
        var D = shapeLayer(c, "REC Dot"), dg = group(D, "Dot"); addEllipse(dg, [ts * 0.6, ts * 0.6], [0, 0]); fill(dg, p.dotColor || "#FF2D2D", 100);
        D.transform.position.setValue([m + len * 0.35 + ts * 0.35, m + len * 0.35]);
        setSpan(D, t0, dur);
        if (p.blink !== false) { D.transform.opacity.expression = "Math.floor((time-inPoint)*2)%2==0?100:0"; }
        made.push(D);
        if (p.timecode) {
            var TC = makeText(c, "00:00:00", { font: k.fontBody, size: ts, color: col, just: "right" });
            tag(TC, "REC Timecode"); setSpan(TC, t0, dur); liveAnchor(TC, "right");
            TC.transform.position.setValue([W - m - len * 0.35, m + len * 0.35]);
            TC.property("ADBE Text Properties").property("ADBE Text Document").expression =
                "var t=time-inPoint;var mm=Math.floor(t/60),ss=Math.floor(t%60),ff=Math.floor((t%1)/thisComp.frameDuration);function z(n){return(n<10?'0':'')+n;}z(mm)+':'+z(ss)+':'+z(ff)";
            made.push(TC);
        }
        var i;
        for (i = 0; i < made.length; i++) { keys(made[i].transform.opacity, [t0, t0 + 0.2], [0, 100], 40); if (i === 2 && p.blink !== false) { made[i].transform.opacity.expression = "(Math.floor((time-inPoint)*2)%2==0?1:0)*value"; } }
        if (p.shadow) { for (i = 0; i < made.length; i++) { shadow(made[i], k); } }
        return "Camera REC frame added";
    };

    function alertIcon(g, kind, s, colA) {
        var ig = subgroup(g, "Icon");
        if (kind === "!") {
            addPath(ig, [[0, -s * 0.5], [s * 0.55, s * 0.45], [-s * 0.55, s * 0.45]], true); fill(ig, colA, 100);
            var ex = subgroup(g, "Mark"); addRect(ex, [s * 0.12, s * 0.38], [0, -s * 0.02], s * 0.06); addEllipse(ex, [s * 0.14, s * 0.14], [0, s * 0.3]); fill(ex, "#FFFFFF", 100);
        } else if (kind === "x") {
            addPath(ig, [[-s * 0.35, -s * 0.35], [s * 0.35, s * 0.35]], false); addPath(ig, [[s * 0.35, -s * 0.35], [-s * 0.35, s * 0.35]], false); stroke(ig, "#FFFFFF", s * 0.16);
        } else if (kind === "v") {
            addPath(ig, [[-s * 0.38, 0], [-s * 0.1, s * 0.3], [s * 0.4, -s * 0.32]], false); stroke(ig, "#FFFFFF", s * 0.16);
        } else {
            addEllipse(ig, [s * 0.9, s * 0.9], [0, 0]); stroke(ig, "#FFFFFF", s * 0.1);
            var dot = subgroup(g, "Mark"); addRect(dot, [s * 0.11, s * 0.34], [0, s * 0.08], s * 0.05); addEllipse(dot, [s * 0.13, s * 0.13], [0, -s * 0.2]); fill(dot, "#FFFFFF", 100);
        }
        return ig;
    }
    // stacked warning / info bars ("what to say?", "how it turns to revenue?")
    T.alerts = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 4), size = num(p.size, 30), W = c.width * num(p.width, 62) / 100, h = size * 2.3, gapY = h * 0.3;
        var raw = String(p.items || "! what to say?\nx how it turns to revenue?").replace(/\r/g, "").split("\n"), list = [], i, ln, kind, B, gb, T2, ti, colA = p.color || "#C8102E";
        for (i = 0; i < raw.length; i++) {
            ln = trim(raw[i]); if (!ln) { continue; }
            kind = p.icon || "!";
            if (/^[!xvi?]\s/i.test(ln)) { kind = ln.charAt(0).toLowerCase(); ln = trim(ln.substr(2)); }
            list.push({ t: ln, k: kind === "?" ? "i" : kind });
        }
        var x = c.width * num(p.x, 50) / 100, y0 = c.height * num(p.y, 55) / 100 - (list.length * h + (list.length - 1) * gapY) / 2 + h / 2;
        for (i = 0; i < list.length; i++) {
            ti = t0 + num(p.stagger, 0.6) * i;
            B = shapeLayer(c, "Alert " + (i + 1));
            gb = group(B, "Bar"); addRect(gb, [W, h], [0, 0], h * 0.32); fill(gb, colA, 100);
            B.transform.position.setValue([x, y0 + i * (h + gapY)]);
            setSpan(B, ti, Math.max(0.3, t0 + dur - ti));
            gradient(B, p.dark || "#1B0B0E", colA, 0, p.three === false ? null : lighten(colA, 0.15));
            B.transform.opacity.setValue(num(p.opacity, 92));
            if (p.glow) { glowFx(B, 25, 0.5, 30, "TC Glow"); }
            var I = shapeLayer(c, "Alert Icon " + (i + 1)), ig = group(I, "Icon");
            alertIcon(ig, list[i].k, size * 1.05, lighten(colA, 0.2));
            I.parent = B; I.transform.position.setValue([-W / 2 + h * 0.55, 0]); setSpan(I, ti, Math.max(0.3, t0 + dur - ti));
            T2 = makeText(c, list[i].t, { font: p.font || k.fontBody, size: size, color: p.textColor || "#FFFFFF", just: "left" });
            tag(T2, "Alert Text " + (i + 1)); liveAnchor(T2, "left"); T2.parent = B; T2.transform.position.setValue([-W / 2 + h * 1.05, 0]);
            setSpan(T2, ti, Math.max(0.3, t0 + dur - ti));
            keys(B.transform.position, [ti, ti + 0.45], [[x - num(p.slide, 80), y0 + i * (h + gapY)], [x, y0 + i * (h + gapY)]], 85);
            keys(B.transform.opacity, [ti, ti + 0.25], [0, num(p.opacity, 92)], 50);
            animIn(T2, "type", ti + 0.2, 0.4);
            if (p.out && p.out !== "none") { animOut(B, p.out, B.outPoint, 0.25); }
        }
        return list.length + " alert bar(s) added";
    };

    // frosted glass icon tiles (PLAN / SHOOT / SCRIPT)
    T.tiles = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 4), Tz = num(p.size, 160), gap = Tz * 0.1, tl = p.tiles || [], n = tl.length, i, S, g, hi, ic, gs, Lb, ti, x0, y = c.height * num(p.y, 65) / 100;
        if (!n) { throw new Error("Add at least one tile."); }
        x0 = c.width * num(p.x, 50) / 100 - (n * Tz + (n - 1) * gap) / 2 + Tz / 2;
        var tint = p.color || "#5A1E14";
        for (i = 0; i < n; i++) {
            ti = t0 + num(p.stagger, 0.35) * i;
            S = shapeLayer(c, "Tile " + (i + 1) + " " + tl[i].label);
            hi = group(S, "Sheen"); addRect(hi, [Tz * 0.92, Tz * 0.42], [0, -Tz * 0.25], Tz * 0.16); fill(hi, "#FFFFFF", 7);
            g = group(S, "Tile"); addRect(g, [Tz, Tz * 1.08], [0, 0], Tz * 0.16);
            var st = stroke(g, "#FFFFFF", Math.max(1, Tz * 0.012)); st.property("ADBE Vector Stroke Opacity").setValue(28);
            fill(g, tint, num(p.opacity, 78));
            g.moveTo(2);
            if (tl[i].parts && tl[i].parts.length) {
                gs = group(S, "Icon");
                var gscale = Tz * 0.42 / 100;
                if (tl[i].custom) { drawCustom(gs, tl[i].parts, gscale, { keepColors: !!p.keepColors, glyphColor: p.iconColor || "#FFFFFF" }); }
                else { drawGlyph(gs, tl[i].parts, gscale); stroke(gs, p.iconColor || "#FFFFFF", Math.max(2, 7 * gscale)); }
                gs.property("ADBE Vector Transform Group").property("ADBE Vector Position").setValue([0, -Tz * 0.1]);
                gs.moveTo(1);
            }
            S.transform.position.setValue([x0 + i * (Tz + gap), y]);
            setSpan(S, ti, Math.max(0.3, t0 + dur - ti));
            if (p.shadow !== false) { shadow(S, k); }
            Lb = makeText(c, upper(tl[i].label, p.caps !== false), { font: k.fontBody, size: Math.round(Tz * 0.13), color: p.textColor || "#FFFFFF" });
            tag(Lb, "Tile Label " + (i + 1)); liveAnchor(Lb); Lb.parent = S; Lb.transform.position.setValue([0, Tz * 0.36]); setSpan(Lb, ti, Math.max(0.3, t0 + dur - ti));
            animIn(S, p.anim || "pop", ti, num(p.speed, 0.4));
            if (num(p.highlight, 0) === i + 1) {
                var th = ti + num(p.speed, 0.4) + 0.3, gl = glowFx(S, Tz * 0.25, 1.2, 30, "TC Glow Highlight");
                try { keys(gl.property("ADBE Glo2-0004"), [th, th + 0.25], [0, 1.4], 60); } catch (e) {}
                S.transform.scale.expression = "var t=time-" + th.toFixed(3) + ";var k=t<0?0:Math.min(1,t/0.25);var s=value[0]*(1+0.1*k);[s,s]";
            }
            if (p.out && p.out !== "none") { animOut(S, p.out, S.outPoint, 0.25); }
        }
        return n + " tile(s) added";
    };

    // avatar + gradient bar + typed message ("value...")
    T.message = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 3), size = num(p.size, 42), W = c.width * num(p.width, 62) / 100, h = size * 1.7, x = c.width * num(p.x, 52) / 100, y = c.height * num(p.y, 78) / 100;
        var B = shapeLayer(c, "Message Bar"), g = group(B, "Bar"); addRect(g, [W, h], [0, 0], h * 0.25); fill(g, p.c1 || "#7FB83A", 100);
        B.transform.position.setValue([x, y]); setSpan(B, t0, dur);
        gradient(B, p.c2 || "#17240F", p.c1 || "#7FB83A", 0);
        if (p.glow !== false) { glowFx(B, 30, 0.5, 35, "TC Glow"); }
        var A = null, src = c.selectedLayers.length ? c.selectedLayers[0] : null, av = h * 1.15;
        if (src && src.source && !(src instanceof TextLayer)) {
            A = c.layers.add(src.source);
            var sc = av / Math.min(src.source.width, src.source.height) * 100; A.transform.scale.setValue([sc, sc]);
            var mk = A.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape(), cx0 = src.source.width / 2, cy0 = src.source.height / 2, rr = Math.min(cx0, cy0), kk = rr * 0.5523;
            sh.vertices = [[cx0, cy0 - rr], [cx0 + rr, cy0], [cx0, cy0 + rr], [cx0 - rr, cy0]];
            sh.inTangents = [[-kk, 0], [0, -kk], [kk, 0], [0, kk]]; sh.outTangents = [[kk, 0], [0, kk], [-kk, 0], [0, -kk]]; sh.closed = true;
            mk.property("ADBE Mask Shape").setValue(sh);
            tag(A, "Message Avatar");
        } else if (p.avatar !== false) {
            A = shapeLayer(c, "Message Avatar"); var ag = group(A, "Avatar"); addEllipse(ag, [av, av], [0, 0]); fill(ag, p.avatarColor || "#D9D9D9", 100);
        }
        if (A) { A.transform.position.setValue([x - W / 2 - av * 0.35, y]); setSpan(A, t0, dur); A.moveBefore(B); animIn(A, "pop", t0, 0.35); }
        var L = makeText(c, p.text || "value...", { font: p.font || "Georgia-Italic", size: size, color: p.textColor || "#FFFFFF", just: "left" });
        tag(L, "Message Text"); liveAnchor(L, "left"); L.parent = B; L.transform.position.setValue([-W / 2 + h * 0.5, 0]);
        var tt = t0 + 0.3;
        if (p.dots) {
            var Dt = shapeLayer(c, "Typing Dots"), j, dg;
            for (j = 0; j < 3; j++) { dg = group(Dt, "Dot " + (j + 1)); addEllipse(dg, [size * 0.28, size * 0.28], [j * size * 0.45, 0]); fill(dg, "#FFFFFF", 90);
                dg.property("ADBE Vector Transform Group").property("ADBE Vector Position").expression = "[0,-" + (size * 0.12).toFixed(1) + "*Math.max(0,Math.sin((time-inPoint)*9-" + j + "))]"; }
            Dt.parent = B; Dt.transform.position.setValue([-W / 2 + h * 0.55, 0]);
            tt = t0 + num(p.dotsDur, 0.8);
            setSpan(Dt, t0, tt - t0);
        }
        setSpan(L, tt, Math.max(0.2, t0 + dur - tt));
        writeOn(L, tt, Math.max(0.15, String(p.text || "value...").length / num(p.cps, 14)));
        animIn(B, "fade", t0, 0.25);
        keys(B.transform.scale, [t0, t0 + 0.35], [[85, 85, 100], [100, 100, 100]], 80);
        if (p.out && p.out !== "none") { animOut(B, p.out, B.outPoint, 0.25); if (A) { animOut(A, p.out, A.outPoint, 0.25); } }
        return "Message bar added";
    };

    /* ---------- trending editor helpers ---------- */
    // text behind the person: duplicate the footage on top so you only Roto-Brush the copy
    T.behindSubject = function () {
        var c = comp(), sel = c.selectedLayers, i, F = null, D;
        for (i = 0; i < sel.length; i++) { if (sel[i].source && !(sel[i] instanceof TextLayer) && !(sel[i] instanceof ShapeLayer)) { F = sel[i]; break; } }
        if (!F) { throw new Error("Select the footage (talking-head) layer."); }
        D = F.duplicate();
        D.moveToBeginning();
        try { D.name = "TC | Cutout (Roto Brush this)"; } catch (e) {}
        try { D.label = 9; } catch (e2) {}
        return "Cutout copy is on top. Double-click it, use Roto Brush on the person: your text now sits behind them";
    };
    function adjLayer(c, name, t0, d) {
        var A = c.layers.addSolid([1, 1, 1], "TC | " + name, c.width, c.height, c.pixelAspect);
        A.adjustmentLayer = true; A.startTime = 0; A.inPoint = Math.max(0, t0); A.outPoint = Math.min(c.duration, t0 + d);
        return A;
    }
    T.blurTransition = function (p) {
        var c = comp(), t = c.time, d = Math.max(2, num(p.frames, 10)) * c.frameDuration, A = adjLayer(c, "Blur Transition", t - d / 2, d), z = num(p.zoom, 115);
        var b = fx(A, "ADBE Box Blur2", "TC Blur");
        try { b.property("ADBE Box Blur2-0002").setValue(num(p.iterations, 3)); } catch (e0) {}
        keys(b.property("ADBE Box Blur2-0001"), [t - d / 2, t, t + d / 2], [0, num(p.blur, 60), 0], 70);
        try {
            var tr = fx(A, "ADBE Geometry2", "TC Zoom");
            keys(tr.property(4), [t - d / 2, t, t + d / 2], [100, z, 100], 70);
        } catch (e1) {}
        if (p.flash) { var f = fx(A, "ADBE Exposure2", "TC Flash"); try { keys(f.property(3), [t - d / 4, t, t + d / 4], [0, 1.2, 0], 50); } catch (e2) {} }
        return "Blur transition added around " + t.toFixed(2) + "s";
    };
    T.flash = function (p) {
        var c = comp(), t = c.time, d = Math.max(2, num(p.frames, 6)) * c.frameDuration;
        var S = c.layers.addSolid(rgb(p.color || "#FFFFFF"), "TC | Flash", c.width, c.height, c.pixelAspect);
        S.startTime = 0; S.inPoint = Math.max(0, t - d / 2); S.outPoint = Math.min(c.duration, t + d / 2);
        try { S.blendingMode = BlendingMode.ADD; } catch (e) {}
        keys(S.transform.opacity, [t - d / 2, t, t + d / 2], [0, num(p.amount, 85), 0], 40);
        return "Flash added";
    };
    T.vignette = function (p) {
        var c = comp(), W = c.width, H = c.height;
        var S = c.layers.addSolid([0, 0, 0], "TC | Vignette", W, H, c.pixelAspect);
        var m = S.property("ADBE Mask Parade").addProperty("ADBE Mask Atom"), sh = new Shape(), rx = W * 0.62, ry = H * 0.6, kx = rx * 0.5523, ky = ry * 0.5523, cx = W / 2, cy = H / 2;
        sh.vertices = [[cx, cy - ry], [cx + rx, cy], [cx, cy + ry], [cx - rx, cy]];
        sh.inTangents = [[-kx, 0], [0, -ky], [kx, 0], [0, ky]]; sh.outTangents = [[kx, 0], [0, ky], [-kx, 0], [0, -ky]]; sh.closed = true;
        m.property("ADBE Mask Shape").setValue(sh);
        m.inverted = true;
        m.property("ADBE Mask Feather").setValue([W * 0.3, W * 0.3]);
        S.transform.opacity.setValue(num(p.amount, 55));
        return "Vignette added (lower its opacity to taste)";
    };
    T.camShake = function (p) {
        var c = comp(), t = c.time, d = num(p.dur, 0.6), A = adjLayer(c, "Camera Shake", t, d), amt = num(p.amount, 25) * c.width / 1080, fq = num(p.freq, 12);
        try {
            var tr = fx(A, "ADBE Geometry2", "TC Shake");
            tr.property(2).expression = "var k=1-Math.min(1,(time-inPoint)/Math.max(0.01,outPoint-inPoint));value+(wiggle(" + fq + "," + amt.toFixed(1) + ")-value)*k";
            tr.property(4).setValue(num(p.zoom, 106));
            try { tr.property(10).setValue(0); tr.property(11).setValue(180); } catch (e2) {}
        } catch (e) {}
        return "Camera shake added";
    };

    /* ================= v3: speed tools, trending motion, sound, finishing, QC ================= */
    function firstColor(e, hex) {
        var i;
        for (i = 1; i <= e.numProperties; i++) { try { if (e.property(i).propertyValueType === PropertyValueType.COLOR) { e.property(i).setValue(rgb(hex)); return e.property(i); } } catch (x) {} }
        return null;
    }
    function clearKeys(pr) { try { pr.expression = ""; } catch (e) {} try { while (pr.numKeys > 0) { pr.removeKey(1); } } catch (e2) {} }
    function findFolder(name) {
        var i;
        for (i = 1; i <= app.project.numItems; i++) { if (app.project.item(i) instanceof FolderItem && app.project.item(i).name === name) { return app.project.item(i); } }
        return app.project.items.addFolder(name);
    }
    // import a file only once per project (re-uses the item if it is already there)
    function importOnce(path, folderName) {
        var f = new File(path), i, it;
        if (!f.exists) { throw new Error("File not found: " + path); }
        for (i = 1; i <= app.project.numItems; i++) {
            it = app.project.item(i);
            try { if (it instanceof FootageItem && it.file && it.file.fsName === f.fsName) { return it; } } catch (e) {}
        }
        it = app.project.importFile(new ImportOptions(f));
        if (folderName) { try { it.parentFolder = findFolder(folderName); } catch (e2) {} }
        return it;
    }
    function anchorTL(L) { L.transform.anchorPoint.expression = "var r=sourceRectAtTime(time,false);[r.left,r.top]"; }
    function boxText(c, str, w, o) {
        var L = c.layers.addBoxText([w, 3000]);
        var tp = L.property("ADBE Text Properties").property("ADBE Text Document"), td = tp.value;
        td.text = str;
        if (o.font) { try { td.font = o.font; } catch (e1) {} }
        td.fontSize = o.size || 40; td.applyFill = true; td.fillColor = rgb(o.color || "#ffffff"); td.applyStroke = false;
        td.justification = ParagraphJustification.LEFT_JUSTIFY;
        if (o.leading) { try { td.autoLeading = false; td.leading = o.leading; } catch (e2) {} }
        tp.setValue(td);
        return L;
    }
    function uniq(base) { return base + " " + Math.floor(Math.random() * 9000 + 1000); }

    // 7. punchline zoom: smooth push-in on an adjustment layer (+ fading shake)
    T.punchZoom = function (p) {
        var c = comp(), t = c.time, zin = num(p.zoomIn, 0.25), hold = num(p.hold, 1.2), z = num(p.zoom, 125), d = zin + hold + (p.back ? zin : 0);
        var A = adjLayer(c, "Punchline Zoom", t, d), sel = c.selectedLayers;
        if (sel.length && !(sel[0] instanceof TextLayer)) { A.moveBefore(sel[0]); }
        var tr = fx(A, "ADBE Geometry2", "TC Zoom"), focus = [c.width * num(p.x, 50) / 100, c.height * num(p.y, 40) / 100];
        try { tr.property(1).setValue(focus); tr.property(2).setValue(focus); } catch (e) {}
        var tt = [t, t + zin], vv = [100, z];
        if (p.back) { tt.push(t + zin + hold); vv.push(z); tt.push(t + d); vv.push(100); }
        keys(tr.property(4), tt, vv, 85);
        if (p.shake) {
            tr.property(2).expression = "var a=" + num(p.shakeAmt, 12) + ";var t0=" + (t + zin * 0.6).toFixed(3) + ";var k=time<t0?0:Math.max(0,1-(time-t0)/0.45);value+(wiggle(16,a)-value)*k";
        }
        try { tr.property(10).setValue(0); tr.property(11).setValue(180); } catch (e2) {}
        return "Punchline zoom " + z + "% added" + (sel.length ? " (above " + sel[0].name + ")" : "");
    };

    // 8. glitch / RGB split
    function glitchLayer(c, L, p) {
        var amt = num(p.amount, 14), rate = num(p.rate, 12), ch = num(p.chance, 35) / 100, cols = [p.c1 || "#FF1F4B", p.c2 || "#00E5FF"], i, D, gate;
        gate = p.burst ? "&&(time-inPoint<0.5||outPoint-time<0.35)" : "";
        for (i = 0; i < 2; i++) {
            D = L.duplicate();
            try { D.name = "TC | Glitch " + (i ? "B" : "A"); } catch (e) {}
            clearKeys(D.transform.position); clearKeys(D.transform.scale); clearKeys(D.transform.property("ADBE Rotate Z")); clearKeys(D.transform.opacity);
            D.parent = L;
            D.transform.scale.setValue([100, 100, 100]); D.transform.property("ADBE Rotate Z").setValue(0);
            D.transform.position.expression = "seedRandom(Math.floor(time*" + rate + ")," + (i + 1) + ",true);var on=random()<" + ch + gate + ";var a=" + amt + ";var s=" + (i ? -1 : 1) +
                ";parent.transform.anchorPoint+(on?[s*random(a*0.3,a),random(-a/3,a/3)]:[s*a*0.12,0])";
            D.transform.opacity.expression = "parent.transform.opacity*0.9";
            firstColor(fx(D, "ADBE Fill", "TC Glitch Colour"), cols[i]);
            try { D.blendingMode = BlendingMode.SCREEN; } catch (e2) {}
            D.moveAfter(L);
        }
        try {
            var td = fx(L, "ADBE Turbulent Displace", "TC Glitch Slice");
            td.property(2).expression = "seedRandom(Math.floor(time*" + rate + "),true);(random()<" + ch + gate + ")?random(20,70):0";
            td.property(3).setValue(num(p.slice, 40));
            td.property(6).expression = "Math.floor(time*" + rate + ")*60";
        } catch (e3) {}
    }
    T.glitch = function (p) {
        var c = comp(), k = p.kit, i, list = [];
        if (p.newText) {
            var L = makeText(c, upper(p.text || "GLITCH", p.caps), { font: k.fontDisplay, size: num(p.size, 120), color: color(p, "text") });
            tag(L, "Glitch Text"); setSpan(L, c.time, num(p.dur, 2.5)); liveAnchor(L); place(c, L, num(p.x, 50) / 100, num(p.y, 45) / 100);
            textFinish(p, L); animIn(L, p.anim || "flicker", c.time, 0.35);
            list.push(L);
        } else {
            var sel = selectedLayers(c);
            for (i = 0; i < sel.length; i++) { list.push(sel[i]); }
        }
        for (i = 0; i < list.length; i++) { glitchLayer(c, list[i], p); }
        return "Glitch added to " + list.length + " layer(s)";
    };

    // 9. money / number ticker with a chart line
    T.ticker = function (p) {
        var c = comp(), t0 = c.time, dur = num(p.dur, 3.5), up = p.trend !== "down", col = p.chartColor || (up ? "#22E35C" : "#FF3B3B"), lw = num(p.lineW, 8) * c.width / 1080;
        T.counter(p);
        var W = c.width * num(p.chartW, 70) / 100, H = c.height * num(p.chartH, 16) / 100, n = Math.max(3, Math.round(num(p.points, 9))), pts = [], i, f, yv;
        for (i = 0; i < n; i++) {
            f = i / (n - 1);
            yv = (up ? 1 - f : f) * H * 0.85 + (i > 0 && i < n - 1 ? (Math.random() - 0.5) * H * 0.4 : 0);
            pts.push([-W / 2 + f * W, yv - H / 2]);
        }
        var S = shapeLayer(c, "Ticker Chart");
        if (p.area !== false) {
            var ga = group(S, "Area"), ap = pts.slice(0); ap.push([W / 2, H / 2 + H * 0.15]); ap.push([-W / 2, H / 2 + H * 0.15]);
            addPath(ga, ap, true); fill(ga, col, 100);
            var aop = ga.property("ADBE Vector Transform Group").property("ADBE Vector Group Opacity");
            keys(aop, [t0 + num(p.countDur, 0.9), t0 + num(p.countDur, 0.9) + 0.4], [0, 18], 60);
        }
        var g = group(S, "Line");
        addPath(g, pts, false);
        var tm = vecs(g).addProperty("ADBE Vector Filter - Trim");
        stroke(g, col, lw);
        keys(tm.property("ADBE Vector Trim End"), [t0, t0 + num(p.countDur, 0.9) + 0.25], [0, 100], 60);
        g.moveTo(1);
        var gd = group(S, "End Dot"), last = pts[n - 1], tg = gd.property("ADBE Vector Transform Group");
        addEllipse(gd, [lw * 3.2, lw * 3.2], last); fill(gd, col, 100);
        tg.property("ADBE Vector Anchor").setValue(last); tg.property("ADBE Vector Position").setValue(last);
        keys(tg.property("ADBE Vector Scale"), [t0 + num(p.countDur, 0.9) + 0.2, t0 + num(p.countDur, 0.9) + 0.45], [[0, 0], [100, 100]], 70);
        gd.moveTo(1);
        S.transform.position.setValue([c.width * num(p.x, 50) / 100, c.height * num(p.chartY, 64) / 100]);
        setSpan(S, t0, dur);
        if (p.glow !== false) { glowFx(S, 18, 0.9, 30, "TC Glow"); }
        if (p.out && p.out !== "none") { animOut(S, p.out, S.outPoint, 0.25); }
        return "Ticker added (number on the \"Count\" effect, chart drawn " + (up ? "up" : "down") + ")";
    };

    // 10. progress steps (Step 1 -> 2 -> 3)
    T.steps = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 4), raw = String(p.items || "Plan\nShoot\nEdit\nPost").replace(/\r/g, "").split("\n"), items = [], i;
        for (i = 0; i < raw.length; i++) { if (trim(raw[i])) { items.push(trim(raw[i])); } }
        var n = items.length; if (!n) { throw new Error("Type the steps, one per line."); }
        var W = c.width * num(p.width, 78) / 100, d = num(p.size, 70), y = c.height * num(p.y, 50) / 100, x0 = c.width * num(p.x, 50) / 100 - W / 2, per = num(p.per, 0.6);
        var acc = p.color || k.primary, base = p.baseColor || "#3A3B44", lw = Math.max(3, d * 0.09);
        var S = shapeLayer(c, "Steps Line"), gb = group(S, "Base"), gp = group(S, "Progress");
        addPath(gb, [[x0, y], [x0 + W, y]], false); stroke(gb, base, lw);
        addPath(gp, [[x0, y], [x0 + W, y]], false);
        var tm = vecs(gp).addProperty("ADBE Vector Filter - Trim"); stroke(gp, acc, lw);
        var te = tm.property("ADBE Vector Trim End"), tt = [], vv = [];
        for (i = 0; i < n; i++) { tt.push(t0 + 0.3 + i * per); vv.push(n > 1 ? i / (n - 1) * 100 : 100); }
        keys(te, tt, vv, 50);
        S.transform.anchorPoint.setValue([0, 0]); S.transform.position.setValue([0, 0]); setSpan(S, t0, dur);
        keys(S.transform.opacity, [t0, t0 + 0.25], [0, 100], 40);
        for (i = 0; i < n; i++) {
            var cx = n > 1 ? x0 + W * i / (n - 1) : x0 + W / 2, tr = t0 + 0.3 + i * per;
            var C = shapeLayer(c, "Step " + (i + 1)), go = group(C, "Ring"), gf = group(C, "Fill");
            addEllipse(go, [d, d], [0, 0]); stroke(go, base, lw * 0.8); fill(go, p.bg || "#16171B", 100);
            addEllipse(gf, [d, d], [0, 0]); fill(gf, acc, 100);
            var sc = gf.property("ADBE Vector Transform Group").property("ADBE Vector Scale");
            keys(sc, [tr - 0.05, tr + 0.2], [[0, 0], [100, 100]], 70);
            gf.moveTo(1);
            C.transform.position.setValue([cx, y]); setSpan(C, t0, dur);
            animIn(C, "pop", t0 + i * 0.08, 0.35);
            var N = makeText(c, p.checks ? "\u2713" : String(i + 1), { font: k.fontDisplay, size: Math.round(d * 0.45), color: p.numColor || k.onPrimary || "#ffffff" });
            tag(N, "Step Num " + (i + 1)); liveAnchor(N); N.parent = C; N.transform.position.setValue([0, 0]); setSpan(N, t0, dur);
            keys(N.transform.opacity, [tr, tr + 0.15], [0, 100], 40);
            var Lb = makeText(c, upper(items[i], p.caps), { font: k.fontBody, size: Math.round(d * num(p.labelSize, 40) / 100), color: k.text });
            tag(Lb, "Step Label " + (i + 1)); liveAnchor(Lb, "top"); Lb.parent = C; Lb.transform.position.setValue([0, d * 0.75]); setSpan(Lb, t0, dur);
            keys(Lb.transform.opacity, [tr - 0.1, tr + 0.2], [35, 100], 40);
            if (p.glow) { var gl = glowFx(C, d * 0.3, 1, 40, "TC Glow"); try { keys(gl.property("ADBE Glo2-0004"), [tr, tr + 0.2], [0, 1], 50); } catch (e) {} }
        }
        return n + " step(s) added";
    };

    // 11. social proof card (tweet, Instagram comment, Google review, WhatsApp)
    T.social = function (p) {
        var c = comp(), k = p.kit, t0 = c.time, dur = num(p.dur, 3.5), st = p.style || "tweet", dark = !!p.dark, W = c.width * num(p.width, 80) / 100, s = num(p.size, 34), pad = s * 0.9;
        var bg = dark ? "#15181C" : "#FFFFFF", ink = dark ? "#FFFFFF" : "#0F1419", sub = dark ? "#8B98A5" : "#536471";
        if (st === "whatsapp") { bg = dark ? "#005C4B" : "#DCF8C6"; ink = dark ? "#E9EDEF" : "#111B21"; sub = dark ? "#9FC1B8" : "#667781"; }
        var av = s * 2.2, hasHead = st !== "whatsapp", tx = -W / 2 + pad + (hasHead ? av + s * 0.5 : 0), bodyW = W - pad * 2 - (st === "comment" ? av + s * 0.5 : 0);
        var body = boxText(c, p.text || "This changed how I invest. Wish I'd found it sooner!", bodyW, { font: k.fontBody, size: s, color: ink, leading: s * 1.35 });
        tag(body, "Social Text"); anchorTL(body);
        var bh = body.sourceRectAtTime(t0, false).height, headH = hasHead ? av : 0, footH = (st === "tweet" || st === "comment" || st === "whatsapp") ? s * 1.4 : 0;
        if (st === "review") { headH = av; }
        var H = pad * 2 + headH + (headH ? s * 0.6 : 0) + bh + footH, top = -H / 2;
        var B = shapeLayer(c, "Social Card " + st), g = group(B, "Card");
        addRect(g, [W, H], [0, 0], s * (st === "whatsapp" ? 0.6 : 0.9)); fill(g, bg, 100);
        if (st === "whatsapp") { var tl = group(B, "Tail"); addPath(tl, [[W / 2 - s * 0.2, -H / 2], [W / 2 + s * 0.7, -H / 2], [W / 2 - s * 0.2, -H / 2 + s * 0.9]], true); fill(tl, bg, 100); }
        B.transform.position.setValue([c.width * num(p.x, 50) / 100, c.height * num(p.y, 50) / 100]);
        setSpan(B, t0, dur);
        if (p.shadow !== false) { shadow(B, k); }
        var kids = [body];
        if (hasHead) {
            var A = shapeLayer(c, "Social Avatar"), ag = group(A, "Avatar"); addEllipse(ag, [av, av], [0, 0]); fill(ag, p.avatarColor || k.primary, 100);
            A.parent = B; A.transform.position.setValue([-W / 2 + pad + av / 2, top + pad + av / 2]); kids.push(A);
            var ini = makeText(c, String(p.name || "Sarah M").charAt(0).toUpperCase(), { font: k.fontDisplay, size: Math.round(av * 0.45), color: "#FFFFFF" });
            tag(ini, "Social Initial"); liveAnchor(ini); ini.parent = A; ini.transform.position.setValue([0, 0]); kids.push(ini);
            var nm = makeText(c, p.name || "Sarah M", { font: k.fontDisplay, size: Math.round(s * 0.95), color: ink, just: "left" });
            tag(nm, "Social Name"); anchorTL(nm); nm.parent = B; nm.transform.position.setValue([tx, top + pad + (st === "review" ? 0 : av * 0.08)]); kids.push(nm);
            if (p.verified && st === "tweet") {
                var vb = makeText(c, "\u2714", { font: k.fontBody, size: Math.round(s * 0.7), color: "#1D9BF0", just: "left" });
                tag(vb, "Social Verified"); anchorTL(vb); vb.parent = B; vb.transform.position.setValue([tx + nm.sourceRectAtTime(t0, false).width + s * 0.3, top + pad + av * 0.12]); kids.push(vb);
            }
            var line2 = st === "review" ? repeatStr("\u2605", Math.max(1, Math.min(5, Math.round(num(p.stars, 5))))) + repeatStr("\u2606", 5 - Math.max(1, Math.min(5, Math.round(num(p.stars, 5))))) : (p.handle || "@sarah.invests");
            var h2 = makeText(c, line2, { font: k.fontBody, size: Math.round(s * (st === "review" ? 0.9 : 0.8)), color: st === "review" ? "#FBBC04" : sub, just: "left" });
            tag(h2, "Social Handle"); anchorTL(h2); h2.parent = B; h2.transform.position.setValue([tx, top + pad + av * 0.55]); kids.push(h2);
        }
        body.parent = B;
        body.transform.position.setValue([st === "comment" ? tx : -W / 2 + pad, top + pad + headH + (headH ? s * 0.6 : 0)]);
        if (footH) {
            var ft = st === "tweet" ? "\u2661 " + (p.likes || "12.4K") + "     \u21BB " + (p.reposts || "2,301") + "     " + (p.time || "9:41 AM") :
                (st === "comment" ? (p.time || "2h") + "     " + (p.likes || "1,204") + " likes     Reply" : (p.time || "12:41") + " \u2713\u2713");
            var F = makeText(c, ft, { font: k.fontBody, size: Math.round(s * 0.7), color: st === "whatsapp" ? (dark ? "#53BDEB" : "#53BDEB") : sub, just: st === "whatsapp" ? "right" : "left" });
            tag(F, "Social Footer"); F.parent = B;
            if (st === "whatsapp") { F.transform.anchorPoint.expression = "var r=sourceRectAtTime(time,false);[r.left+r.width,r.top+r.height]"; F.transform.position.setValue([W / 2 - pad * 0.6, H / 2 - pad * 0.4]); }
            else { anchorTL(F); F.transform.position.setValue([st === "comment" ? tx : -W / 2 + pad, H / 2 - pad - footH * 0.75]); }
            kids.push(F);
        }
        var i;
        for (i = 0; i < kids.length; i++) { setSpan(kids[i], t0, dur); }
        animIn(B, p.anim || "pop", t0, num(p.speed, 0.4));
        if (p.out && p.out !== "none") { animOut(B, p.out, B.outPoint, 0.25); for (i = 0; i < kids.length; i++) { if (kids[i].parent === B) { animOut(kids[i], "fade", kids[i].outPoint, 0.25); } } }
        return "Social card (" + st + ") added";
    };
    function repeatStr(s, n) { var o = "", i; for (i = 0; i < n; i++) { o += s; } return o; }

    // 12. before / after wipe between two selected layers (the upper one = AFTER)
    T.beforeAfter = function (p) {
        var c = comp(), sel = c.selectedLayers, t0 = c.time, W = c.width, H = c.height, k = p.kit;
        if (sel.length < 2) { throw new Error("Select 2 layers: the BEFORE and the AFTER footage."); }
        var top = sel[0].index < sel[1].index ? sel[0] : sel[1], bot = top === sel[0] ? sel[1] : sel[0];
        var name = uniq("TC | BA Divider");
        var D = shapeLayer(c, "x"); D.name = name;
        var gl = group(D, "Line"); addPath(gl, [[0, -H / 2], [0, H / 2]], false); stroke(gl, p.color || "#FFFFFF", num(p.width, 6) * W / 1080);
        if (p.handle !== false) {
            var gh = group(D, "Handle"), hs = W * 0.085;
            addEllipse(gh, [hs, hs], [0, 0]); fill(gh, p.color || "#FFFFFF", 100);
            var ga = group(D, "Arrows");
            addPath(ga, [[-hs * 0.12, -hs * 0.16], [-hs * 0.3, 0], [-hs * 0.12, hs * 0.16]], true); addPath(ga, [[hs * 0.12, -hs * 0.16], [hs * 0.3, 0], [hs * 0.12, hs * 0.16]], true);
            fill(ga, "#111111", 100); ga.moveTo(1);
        }
        var sl = fx(D, "ADBE Slider Control", "Split");
        var sv = sl.property(1), tA = t0, tB = t0 + num(p.sweep, 1.0), tC = tB + 0.5;
        keys(sv, [tA, tB, tC], [num(p.from, 100), num(p.to, 0) , num(p.end, 50)], 70);
        D.transform.position.expression = "[effect(\"Split\")(1)/100*thisComp.width," + (H / 2) + "]";
        D.inPoint = Math.max(top.inPoint, bot.inPoint, 0); D.outPoint = Math.min(top.outPoint, bot.outPoint);
        D.moveBefore(top);
        var m = top.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
        try { m.name = "TC Before/After"; } catch (e) {}
        m.property("ADBE Mask Shape").expression =
            "var s=thisComp.layer(\"" + name + "\").effect(\"Split\")(1)/100*thisComp.width;var W=thisComp.width,H=thisComp.height;" +
            "createPath([fromComp([s,-2]),fromComp([W+2,-2]),fromComp([W+2,H+2]),fromComp([s,H+2])],[],[],true)";
        if (p.labels !== false) {
            var ts = Math.round(W * 0.045), lb = [["BEFORE", 0.06, "left"], ["AFTER", 0.94, "right"]], i, L;
            for (i = 0; i < 2; i++) {
                L = makeText(c, p["label" + i] || lb[i][0], { font: k.fontDisplay, size: ts, color: "#FFFFFF", just: lb[i][2] });
                tag(L, "BA Label " + lb[i][0]); liveAnchor(L, lb[i][2]); L.transform.position.setValue([W * lb[i][1], H * num(p.labelY, 12) / 100]);
                L.inPoint = D.inPoint; L.outPoint = D.outPoint; shadow(L, k); L.moveBefore(D);
                keys(L.transform.opacity, [t0, t0 + 0.3], [0, 100], 40);
            }
        }
        return "Before/after added: drag the \"Split\" slider on the divider to change it";
    };

    // 13. map route between two points, with pins and a travelling dot
    T.route = function (p) {
        var c = comp(), t0 = c.time, dur = num(p.dur, 3.5), W = c.width, H = c.height, draw = num(p.draw, 1.2);
        var A = [W * num(p.x1, 25) / 100, H * num(p.y1, 65) / 100], B = [W * num(p.x2, 72) / 100, H * num(p.y2, 30) / 100];
        var mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], len = Math.sqrt(dx * dx + dy * dy) || 1, bend = num(p.curve, 30) / 100;
        var C = [mx - dy / len * len * bend, my + dx / len * len * bend];
        var o1 = [(C[0] - A[0]) * 2 / 3, (C[1] - A[1]) * 2 / 3], i2 = [(C[0] - B[0]) * 2 / 3, (C[1] - B[1]) * 2 / 3];
        var name = uniq("TC | Route"), S = shapeLayer(c, "x"); S.name = name;
        var g = group(S, "Route"), lw = num(p.width, 8) * W / 1080;
        addPath(g, [A, B], false, [[0, 0], i2], [o1, [0, 0]]);
        var tm = vecs(g).addProperty("ADBE Vector Filter - Trim");
        var stv = stroke(g, p.color || "#FFFFFF", lw);
        if (p.dashed !== false) { try { var ds = stv.property("ADBE Vector Stroke Dashes"); ds.addProperty("ADBE Vector Stroke Dash 1").setValue(lw * 2.4); ds.addProperty("ADBE Vector Stroke Gap 1").setValue(lw * 2); } catch (e) {} }
        keys(tm.property("ADBE Vector Trim End"), [t0 + 0.35, t0 + 0.35 + draw], [0, 100], 60);
        S.transform.anchorPoint.setValue([0, 0]); S.transform.position.setValue([0, 0]); setSpan(S, t0, dur);
        if (p.glow) { glowFx(S, 14, 0.7, 40, "TC Glow"); }
        var keep = c.time;
        c.time = t0; T.pin({ kit: p.kit, label: p.label1 || "", x: A[0] / W * 100, y: A[1] / H * 100, size: num(p.pinSize, 60), labelSize: num(p.labelSize, 40), caps: true, dur: dur, anim: "type", color: p.pinColor, useColor: !!p.pinColor });
        c.time = t0 + 0.35 + draw; T.pin({ kit: p.kit, label: p.label2 || "", x: B[0] / W * 100, y: B[1] / H * 100, size: num(p.pinSize, 60), labelSize: num(p.labelSize, 40), caps: true, dur: Math.max(0.4, dur - 0.35 - draw), anim: "type", color: p.pinColor, useColor: !!p.pinColor });
        c.time = keep;
        if (p.dot !== false) {
            var Dt = shapeLayer(c, "Route Dot"), dg = group(Dt, "Dot"); addEllipse(dg, [lw * 3, lw * 3], [0, 0]); fill(dg, p.dotColor || "#FFD064", 100);
            Dt.transform.position.expression = "try{var L=thisComp.layer(\"" + name + "\");var pth=L.content(\"Route\").content(1).path;var e=L.content(\"Route\").content(2).end/100;L.toComp(pth.pointOnPath(Math.max(0.001,Math.min(1,e))))}catch(err){value}";
            Dt.transform.position.setValue(A);
            setSpan(Dt, t0 + 0.35, Math.max(0.3, dur - 0.35)); glowFx(Dt, 20, 1, 30, "TC Glow");
        }
        return "Route added";
    };

    // 14. highlighter marker behind selected text
    T.highlight = function (p) {
        var c = comp(), sel = selectedLayers(c), i, L, S, g, n = 0, pad = num(p.pad, 14), hf = num(p.height, 55) / 100;
        for (i = 0; i < sel.length; i++) {
            L = sel[i]; if (!isText(L)) { continue; }
            S = shapeLayer(c, "Highlighter - " + L.name); g = group(S, "Marker");
            var r = vecs(g).addProperty("ADBE Vector Shape - Rect");
            var cy = p.full ? "r.top+r.height/2" : "r.top+r.height*" + (1 - hf / 2).toFixed(3);
            r.property("ADBE Vector Rect Size").expression = "var r=thisLayer.parent.sourceRectAtTime(time,false);[r.width+" + (2 * pad) + ",r.height*" + (p.full ? 1.1 : hf) + "]";
            r.property("ADBE Vector Rect Position").expression = "var r=thisLayer.parent.sourceRectAtTime(time,false);[r.left+r.width/2," + cy + "]";
            r.property("ADBE Vector Rect Roundness").setValue(num(p.round, 6));
            if (p.rough !== false) { try { var rg = vecs(g).addProperty("ADBE Vector Filter - Roughen"); rg.property("ADBE Vector Roughen Size").setValue(3); rg.property("ADBE Vector Roughen Detail").setValue(6); } catch (e) {} }
            fill(g, p.color || "#FFE45C", num(p.opacity, 85));
            var tr = g.property("ADBE Vector Transform Group"), anc = "var r=thisLayer.parent.sourceRectAtTime(time,false);[r.left-" + pad + "," + cy + "]";
            tr.property("ADBE Vector Anchor").expression = anc; tr.property("ADBE Vector Position").expression = anc;
            tr.property("ADBE Vector Rotation").setValue(num(p.tilt, -1.5));
            var t = Math.max(c.time, L.inPoint) + num(p.delay, 0.15);
            keys(tr.property("ADBE Vector Scale"), [t, t + num(p.draw, 0.35)], [[0, 100], [100, 100]], 75);
            S.parent = L; S.transform.position.setValue([0, 0]); S.moveAfter(L); S.inPoint = L.inPoint; S.outPoint = L.outPoint;
            n++;
        }
        if (!n) { throw new Error("Select text layer(s) to highlight."); }
        return n + " highlight(s) added";
    };

    // 15. emoji pop + float
    T.emoji = function (p) {
        var c = comp(), t0 = c.time, dur = num(p.dur, 2.5), list = trim(String(p.items || "")).split(/\s+/), i, L, n = 0, sz = num(p.size, 110), spread = num(p.spread, 22) / 100;
        if (!list.length || !list[0]) { throw new Error("Type or paste emojis, separated by spaces."); }
        for (i = 0; i < list.length; i++) {
            var ti = t0 + i * num(p.stagger, 0.12), s2 = Math.round(sz * (0.8 + Math.random() * 0.4));
            L = makeText(c, list[i], { font: p.font || "AppleColorEmoji", size: s2, color: "#FFFFFF" });
            tag(L, "Emoji " + (i + 1)); liveAnchor(L);
            var ang = (i / list.length) * Math.PI * 2 + Math.random() * 0.6, rad = Math.min(c.width, c.height) * spread * (0.5 + Math.random() * 0.5);
            L.transform.position.setValue([c.width * num(p.x, 50) / 100 + Math.cos(ang) * rad * (list.length > 1 ? 1 : 0), c.height * num(p.y, 45) / 100 + Math.sin(ang) * rad * 0.6 * (list.length > 1 ? 1 : 0)]);
            setSpan(L, ti, Math.max(0.3, t0 + dur - ti));
            animIn(L, "pop", ti, num(p.speed, 0.35));
            if (p.float !== false) {
                L.transform.position.expression = "var t=Math.max(0,time-inPoint);value+[Math.sin(t*2.2+" + i + ")*" + (s2 * 0.08).toFixed(1) + ",-t*" + num(p.rise, 40) + "]";
                L.transform.property("ADBE Rotate Z").expression = "Math.sin((time-inPoint)*3+" + i + ")*" + num(p.wobble, 8);
            }
            if (p.out !== "none") { animOut(L, p.out || "fade", L.outPoint, 0.3); }
            n++;
        }
        return n + " emoji(s) added" + (p.font ? "" : " (needs a colour-emoji font; AE 2023+)");
    };

    // 17. colour grade presets on one adjustment layer
    T.grade = function (p) {
        var c = comp(), k = p.kit, look = p.look || "teal", A = adjLayer(c, "Grade - " + look, 0, c.duration), tt, bc, vb;
        A.moveToBeginning();
        var sel = c.selectedLayers; if (sel.length && !(sel[0] instanceof TextLayer) && !(sel[0] instanceof ShapeLayer)) { A.moveBefore(sel[0]); }
        function tri(sh, mid, hi, blend) {
            tt = fx(A, "ADBE Tritone", "TC Grade Tone");
            tt.property("ADBE Tritone-0003").setValue(rgb(sh)); tt.property("ADBE Tritone-0002").setValue(rgb(mid)); tt.property("ADBE Tritone-0001").setValue(rgb(hi));
            try { tt.property(4).setValue(blend); } catch (e) {}
        }
        function bcon(b, ct) { bc = fx(A, "ADBE Brightness & Contrast 2", "TC Grade Contrast"); try { bc.property(1).setValue(b); bc.property(2).setValue(ct); } catch (e) {} }
        function vib(v, s) { try { vb = fx(A, "ADBE Vibrance", "TC Grade Vibrance"); vb.property(1).setValue(v); if (s !== undefined) { vb.property(2).setValue(s); } } catch (e) {} }
        if (look === "warm") { tri("#2B1A10", "#C98A4B", "#FFF3DD", 78); bcon(3, 8); vib(15); }
        else if (look === "teal") { tri("#0D3A44", "#8C7B6B", "#FFC48A", 80); bcon(0, 14); vib(10); }
        else if (look === "cool") { tri("#0B1A2E", "#6B8296", "#EAF4FF", 80); bcon(2, 8); }
        else if (look === "moody") { tri("#0A0A0F", "#4B4F57", "#D8D2C4", 65); bcon(-8, 20); vib(-15); }
        else if (look === "clean") { bcon(4, 12); vib(22); }
        else if (look === "bw") { fx(A, "ADBE Black&White", "TC Grade BW"); bcon(0, 25); }
        else if (look === "client") { tri(k.dark || "#000000", k.primary || "#888888", "#FFFFFF", 86); bcon(0, 10); }
        A.transform.opacity.setValue(num(p.amount, 100));
        if (p.vignette) { T.vignette({ amount: 45 }); }
        return "Grade \"" + look + "\" added (lower the layer opacity to soften it)";
    };

    // 18. client logo: watermark or outro card
    T.pickLogo = function () { var f = File.openDialog("Choose the client logo (PNG / SVG / AI / PSD)"); return f ? f.fsName : ""; };
    T.logo = function (p) {
        var c = comp(), k = p.kit, sel = c.selectedLayers, src = null, i;
        for (i = 0; i < sel.length; i++) { if (sel[i].source && !(sel[i] instanceof TextLayer) && !(sel[i] instanceof ShapeLayer)) { src = sel[i].source; break; } }
        if (!src && k.logo) { try { src = importOnce(k.logo, "TC Logos"); } catch (e) { src = null; } }
        if (!src) { var f = File.openDialog("Choose the client logo"); if (!f) { return "Cancelled"; } src = importOnce(f.fsName, "TC Logos"); }
        var L = c.layers.add(src), W = c.width, H = c.height, m = W * num(p.margin, 5) / 100;
        tag(L, "Logo " + (p.mode === "outro" ? "Outro" : "Watermark"));
        if (p.mode !== "outro") {
            var sc = W * num(p.size, 16) / 100 / src.width * 100; L.transform.scale.setValue([sc, sc]);
            var lw = src.width * sc / 100, lh = src.height * sc / 100, cn = p.corner || "top-right";
            L.transform.position.setValue([cn.indexOf("left") >= 0 ? m + lw / 2 : W - m - lw / 2, cn.indexOf("top") >= 0 ? m + lh / 2 : H - m - lh / 2]);
            L.transform.opacity.setValue(num(p.opacity, 70));
            L.startTime = 0; L.inPoint = p.fromHere ? c.time : 0; L.outPoint = c.duration;
            return "Watermark added";
        }
        var t0 = c.time, dur = num(p.dur, 3), items = [];
        if (p.bg !== false) {
            var B = shapeLayer(c, "Outro Background"), gb = group(B, "BG"); addRect(gb, [W, H], [0, 0], 0); fill(gb, p.bgColor || k.dark || "#000000", 100);
            B.transform.position.setValue([W / 2, H / 2]); setSpan(B, t0, dur); animIn(B, "fade", t0, 0.3); B.moveAfter(L);
        }
        var sc2 = W * num(p.size, 45) / 100 / src.width * 100; L.transform.scale.setValue([sc2, sc2]);
        L.transform.position.setValue([W / 2, H * num(p.y, 42) / 100]); setSpan(L, t0, dur);
        keys(L.transform.scale, [t0 + 0.1, t0 + 0.45, t0 + 0.6], [[0, 0], [sc2 * 1.08, sc2 * 1.08], [sc2, sc2]], 70);
        if (p.glow !== false) { glowFx(L, 30, 0.6, 50, "TC Glow"); }
        var y2 = H * num(p.y, 42) / 100 + src.height * sc2 / 200 + H * 0.05;
        if (p.title !== "") {
            var T1 = makeText(c, p.title || k.name, { font: k.fontDisplay, size: Math.round(W * 0.06), color: color(p, "text") });
            tag(T1, "Outro Title"); liveAnchor(T1); T1.transform.position.setValue([W / 2, y2]); setSpan(T1, t0 + 0.4, dur - 0.4); textFinish(p, T1); animIn(T1, "letters", t0 + 0.4, 0.4); items.push(T1);
        }
        if (p.handle) {
            var T2 = makeText(c, p.handle, { font: k.fontBody, size: Math.round(W * 0.035), color: "#FFFFFF" });
            tag(T2, "Outro Handle"); liveAnchor(T2); T2.transform.position.setValue([W / 2, y2 + W * 0.075]); setSpan(T2, t0 + 0.6, dur - 0.6); animIn(T2, "type", t0 + 0.6, 0.4); items.push(T2);
        }
        return "Logo outro added";
    };

    // 6. batch: same font / size / colour / look / animation on many layers at once
    T.batch = function (p) {
        var c = comp(), sel = selectedLayers(c), i, L, n = 0, tp, td, t;
        for (i = 0; i < sel.length; i++) {
            L = sel[i];
            if (isText(L)) {
                tp = L.property("ADBE Text Properties").property("ADBE Text Document");
                if (tp.numKeys === 0 && !tp.expressionEnabled) {
                    td = tp.value;
                    if (p.font) { try { td.font = p.font; } catch (e) {} }
                    if (num(p.size, 0) > 0) { td.fontSize = num(p.size, 0); }
                    if (p.setColor) { td.applyFill = true; td.fillColor = rgb(p.color || "#FFFFFF"); }
                    if (p.caps) { td.text = String(td.text).toUpperCase(); }
                    tp.setValue(td);
                }
            }
            if (p.lookData) { stripTC(L); applyLook(L, p.lookData, isText(L) ? tp.value.fontSize : 100); }
            if (p.shadow) { shadow(L, p.kit); }
            if (p.anim && p.anim !== "none") { t = p.usePlayhead ? c.time + num(p.stagger, 0) * i : L.inPoint; animIn(L, p.anim, t, num(p.speed, 0.35)); }
            if (p.out && p.out !== "none") { animOut(L, p.out, L.outPoint, 0.25); }
            n++;
        }
        return "Batch style on " + n + " layer(s)";
    };

    // 16. sound effects (files ship with the panel)
    T.sfx = function (p) {
        var c = comp(), it = importOnce(p.path, "TC SFX"), L = c.layers.add(it);
        L.startTime = c.time + num(p.offset, 0);
        try { var lv = L.property("ADBE Audio Group").property("ADBE Audio Levels"); lv.setValue([num(p.db, 0), num(p.db, 0)]); } catch (e) {}
        try { L.moveToEnd(); } catch (e2) {}
        return "Sound \"" + it.name + "\" at " + L.startTime.toFixed(2) + "s";
    };

    // 20. QC: safe zones, off-screen text, missing fonts / footage, simple spelling checks
    function layerBounds(L, t) {
        var e = L.property("ADBE Effect Parade").addProperty("ADBE Point Control"), pt = e.property(1), xs = [], ys = [], i, v,
            corners = ["[r.left,r.top]", "[r.left+r.width,r.top]", "[r.left,r.top+r.height]", "[r.left+r.width,r.top+r.height]"];
        try {
            for (i = 0; i < 4; i++) { pt.expression = "var r=thisLayer.sourceRectAtTime(time,false);thisLayer.toComp(" + corners[i] + ")"; v = pt.valueAtTime(t, false); xs.push(v[0]); ys.push(v[1]); }
        } finally { e.remove(); }
        return { l: Math.min.apply(null, xs), r: Math.max.apply(null, xs), t: Math.min.apply(null, ys), b: Math.max.apply(null, ys) };
    }
    var TYPOS = { "teh": "the", "recieve": "receive", "seperate": "separate", "definately": "definitely", "untill": "until", "wich": "which", "alot": "a lot", "occured": "occurred", "accomodate": "accommodate",
        "goverment": "government", "buisness": "business", "propety": "property", "investmant": "investment", "morgage": "mortgage", "profitt": "profit", "beleive": "believe", "freind": "friend",
        "tommorow": "tomorrow", "succesful": "successful", "begining": "beginning", "garantee": "guarantee", "independant": "independent", "occassion": "occasion", "reccomend": "recommend",
        "wierd": "weird", "thier": "their", "becuase": "because", "realy": "really", "finaly": "finally", "incase": "in case", "noone": "no one", "everytime": "every time" };
    function spell(txt) {
        var out = [], s = String(txt), w, i, m;
        if (/ {2,}/.test(s)) { out.push("double space"); }
        if (/\s[,.!?;:]/.test(s)) { out.push("space before punctuation"); }
        if (/(^|\s)i(\s|'|$)/.test(s)) { out.push("lowercase \"i\""); }
        m = s.toLowerCase().match(/\b([a-z']+)\s+\1\b/); if (m) { out.push("repeated word \"" + m[1] + "\""); }
        w = s.toLowerCase().match(/[a-z']+/g) || [];
        for (i = 0; i < w.length; i++) { if (TYPOS.hasOwnProperty(w[i])) { out.push("\"" + w[i] + "\" -> \"" + TYPOS[w[i]] + "\""); } }
        return out;
    }
    T.qc = function (p) {
        var c = comp(), W = c.width, H = c.height, out = [], i, L, t, b, td, txt, issues, j, k2;
        var zones = [[0, 0, W, H * 0.08, "under the top bar"], [0, H * 0.8, W, H, "under the caption area"], [W * 0.86, H * 0.22, W, H * 0.64, "under the like/comment buttons"]];
        for (i = 1; i <= c.numLayers; i++) {
            L = c.layer(i);
            if (!L.enabled || L.guideLayer) { continue; }
            try { if (L.source && L.source.footageMissing) { out.push(i + "|" + L.name + "|missing footage"); } } catch (e0) {}
            if (!isText(L)) { continue; }
            t = Math.max(0, Math.min(c.duration - c.frameDuration, (Math.max(L.inPoint, 0) + Math.min(L.outPoint, c.duration)) / 2));
            issues = [];
            try {
                td = L.property("ADBE Text Properties").property("ADBE Text Document").valueAtTime(t, false); txt = String(td.text);
                if (!trim(txt)) { issues.push("empty text"); }
                try { if (td.fontLocation !== undefined && td.fontLocation === "") { issues.push("font missing: " + td.font); } } catch (e1) {}
                if (p.spell !== false) { issues = issues.concat(spell(txt)); }
            } catch (e2) {}
            if (p.safe !== false) {
                try {
                    b = layerBounds(L, t);
                    if (b.r < 0 || b.l > W || b.b < 0 || b.t > H) { issues.push("off screen"); }
                    else {
                        if (b.l < W * 0.03 || b.r > W * 0.97) { issues.push("touches the side edge"); }
                        for (j = 0; j < zones.length; j++) { k2 = zones[j]; if (b.l < k2[2] && b.r > k2[0] && b.t < k2[3] && b.b > k2[1]) { issues.push(k2[4]); } }
                    }
                } catch (e3) {}
            }
            for (j = 0; j < issues.length; j++) { out.push(i + "|" + L.name + "|" + issues[j]); }
        }
        return "QC|" + out.length + (out.length ? "\n" + out.join("\n") : "");
    };
    T.selectLayer = function (p) {
        var c = comp(), i, L = c.layer(num(p.index, 1));
        for (i = 1; i <= c.numLayers; i++) { c.layer(i).selected = false; }
        L.selected = true;
        c.time = Math.max(0, Math.min(c.duration - c.frameDuration, (Math.max(L.inPoint, 0) + Math.min(L.outPoint, c.duration)) / 2));
        return "Selected " + L.name;
    };

    // 19. team folder: read / write the shared library file
    T.readPath = function (p) { var f = new File(p.path); if (!f.exists) { return ""; } f.encoding = "UTF-8"; f.open("r"); var s = f.read(); f.close(); return s; };
    T.writePath = function (p) { var f = new File(p.path); f.encoding = "UTF-8"; if (!f.open("w")) { throw new Error("Cannot write to " + p.path); } f.write(p.content); f.close(); return "Saved"; };

    /* ---------- files, fonts ---------- */
    T.listFonts = function () {
        var out = [], i, j, fam;
        try {
            var all = app.fonts.allFonts;
            for (i = 0; i < all.length; i++) {
                fam = all[i];
                for (j = 0; j < fam.length; j++) { out.push(fam[j].postScriptName + "|" + fam[j].familyName + " " + fam[j].styleName); }
            }
        } catch (e) { return ""; }
        return out.join("\n");
    };
    T.saveText = function (p) {
        var f = File.saveDialog("Save brand kits", "JSON:*.json");
        if (!f) { return "Cancelled"; }
        if (!/\.json$/i.test(f.name)) { f = new File(f.fsName + ".json"); }
        f.encoding = "UTF-8"; f.open("w"); f.write(p.content); f.close();
        return "Saved " + f.fsName;
    };
    T.openText = function () {
        var f = File.openDialog("Open brand kits (.json)");
        if (!f) { return ""; }
        f.encoding = "UTF-8"; f.open("r"); var s = f.read(); f.close();
        return s;
    };

    /* ---------- dispatcher ---------- */
    T.run = function (name, p) {
        if (!T[name]) { return "ERR: unknown preset " + name; }
        app.beginUndoGroup("Tahmid Cynha: " + name);
        try {
            var r = T[name](p || {});
            return r || "OK";
        } catch (e) {
            return "ERR: " + e.message + (e.line ? " (line " + e.line + ")" : "");
        } finally {
            app.endUndoGroup();
        }
    };
    return T;
})();
