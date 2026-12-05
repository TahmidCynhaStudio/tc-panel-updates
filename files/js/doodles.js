/* Hand-drawn doodles on the -50..50 grid. Each stroke is a list of points; "s" = smooth (curvy) stroke.
   They are turned into bezier parts here, so the preview and the After Effects shape are the same drawing. */
(function () {
  function smooth(pts, closed) {
    var n = pts.length, v = [], ii = [], oo = [], k, a, b, tx, ty;
    for (k = 0; k < n; k++) {
      a = pts[closed ? (k - 1 + n) % n : Math.max(0, k - 1)];
      b = pts[closed ? (k + 1) % n : Math.min(n - 1, k + 1)];
      tx = (b[0] - a[0]) / 6; ty = (b[1] - a[1]) / 6;
      v.push(pts[k]); ii.push([-tx, -ty]); oo.push([tx, ty]);
    }
    if (!closed) { ii[0] = [0, 0]; oo[n - 1] = [0, 0]; }
    return { v: v, i: ii, o: oo, c: !!closed };
  }
  function line(pts) { return { v: pts, c: false }; }
  function burst(n, r0, r1) { var out = [], k, a; for (k = 0; k < n; k++) { a = k * 2 * Math.PI / n - Math.PI / 2; out.push(line([[Math.round(Math.cos(a) * r0), Math.round(Math.sin(a) * r0)], [Math.round(Math.cos(a) * r1), Math.round(Math.sin(a) * r1)]])); } return out; }
  function ring() { var p = [], k, a; for (k = 0; k <= 8; k++) { a = -2.6 + k * 0.92; p.push([Math.round(Math.cos(a) * (50 - k * 0.6)), Math.round(Math.sin(a) * (30 - k * 0.3) - k * 0.4)]); } return [smooth(p)]; }

  window.TC_DOODLES = {
    strike: { name: "Strike-through", parts: [smooth([[-50, 6], [-10, 1], [20, -2], [50, -7]])] },
    underline: { name: "Underline", parts: [smooth([[-50, 3], [-15, -1], [20, 0], [50, -3]])] },
    double: { name: "Double underline", parts: [smooth([[-50, -2], [0, -4], [50, -3]]), smooth([[-38, 6], [10, 4], [42, 6]])] },
    circle: { name: "Circle", parts: ring() },
    hookArrow: { name: "Hook arrow", parts: [smooth([[-6, -50], [-18, -12], [-16, 26], [2, 44], [24, 30]]), line([[12, 24], [24, 30], [21, 17]])] },
    arrow: { name: "Arrow", parts: [smooth([[-50, 6], [-10, -4], [44, 0]]), line([[30, -11], [46, 0], [31, 11]])] },
    curveArrow: { name: "Curve arrow", parts: [smooth([[-46, 30], [-30, -10], [5, -30], [40, -18]]), line([[27, -30], [41, -18], [26, -8]])] },
    loop: { name: "Loop", parts: [smooth([[-50, 12], [-22, 6], [-2, -14], [-10, -30], [-24, -16], [-4, 8], [26, 8], [50, -6]])] },
    sparkle: { name: "Sparkle burst", parts: burst(8, 28, 48) },
    burst: { name: "Speed burst", parts: burst(14, 18, 50) },
    star: { name: "Star", parts: [line([[0, -46], [12, -12], [47, -12], [18, 9], [29, 44], [0, 22], [-29, 44], [-18, 9], [-47, -12], [-12, -12], [2, -44]])] },
    check: { name: "Tick", parts: [smooth([[-38, -2], [-22, 14], [-10, 26]]), smooth([[-10, 26], [12, -6], [40, -34]])] },
    cross: { name: "Cross", parts: [smooth([[-30, -32], [0, 2], [32, 32]]), smooth([[30, -34], [2, -2], [-28, 34]])] },
    heart: { name: "Heart", parts: [smooth([[2, 40], [-26, 12], [-40, -14], [-24, -36], [0, -18], [22, -38], [40, -16], [28, 12], [0, 40]])] },
    zigzag: { name: "Zigzag", parts: [line([[-50, 8], [-34, -8], [-18, 8], [-2, -8], [14, 8], [30, -8], [46, 8]])] },
    scribble: { name: "Scribble", parts: [smooth([[-46, 10], [-30, -14], [-34, 14], [-14, -16], [-18, 16], [2, -16], [-2, 16], [18, -16], [14, 14], [34, -14], [32, 10], [48, -6]])] },
    bracket: { name: "Bracket", parts: [smooth([[12, -48], [-10, -30], [-14, 0], [-10, 30], [12, 48]])] }
  };
})();
