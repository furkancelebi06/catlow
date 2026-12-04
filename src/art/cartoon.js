// Catlow — çizgi film kedi çizimi (vektör)
// Koordinatlar: (0,0) ayak hizasının ortası, yukarı negatif. Kedi sağa bakar.
// Referans: yürürken ~120 birim genişlik. Desenler (tekir, üç renkli, siyam, van,
// smokin) her parçanın içine kırpılarak çizilir.
(function (root) {
  const TAU = Math.PI * 2;
  const LW = 2.6;

  // ---------- temel yardımcılar ----------
  function ellPath(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  }
  function stroke(ctx, C, w) {
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = w || LW;
    ctx.stroke();
  }
  // Bir parçayı çiz: doldur → deseni içine kırp → dış çizgi
  function part(ctx, C, path, fill, kind, box) {
    path();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.save();
    path();
    ctx.clip();
    coat(ctx, C, kind, box);
    ctx.restore();
    path();
    stroke(ctx, C);
  }
  function blob(ctx, color, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function line(ctx, color, w, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    if (pts.length === 6) ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    else ctx.lineTo(pts[2], pts[3]);
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // ---------- desenler ----------
  // box: { cx, cy, rx, ry }
  function coat(ctx, C, kind, b) {
    const P = C.pattern, P2 = C.pattern2;
    switch (C.coat) {
      case "tabby":
        if (kind === "body") {
          if (b.ry > b.rx) {
            // oturan gövde: yanlarda yatay çizgiler
            for (let j = 0; j < 4; j++) {
              const y = b.cy - b.ry * 0.55 + j * b.ry * 0.3;
              for (const s of [-1, 1]) line(ctx, P, 4.5, [b.cx + s * (b.rx + 2), y, b.cx + s * b.rx * 0.6, y + 3, b.cx + s * b.rx * 0.38, y + 9]);
            }
          } else {
            for (let i = -3; i <= 3; i++) {
              const x = b.cx + i * b.rx * 0.27;
              line(ctx, P, 5, [x - 3, b.cy - b.ry - 2, x + 5, b.cy - b.ry * 0.2, x + 1, b.cy + b.ry * 0.35]);
            }
          }
        } else if (kind === "head") {
          const r = b.ry;
          line(ctx, P, 3, [b.cx - 7, b.cy - r * 0.95, b.cx - 5, b.cy - r * 0.5]);
          line(ctx, P, 3, [b.cx, b.cy - r * 1.05, b.cx, b.cy - r * 0.55]);
          line(ctx, P, 3, [b.cx + 7, b.cy - r * 0.95, b.cx + 5, b.cy - r * 0.5]);
          for (const s of [-1, 1]) {
            line(ctx, P, 2.6, [b.cx + s * b.rx * 1.05, b.cy - 1, b.cx + s * b.rx * 0.8, b.cy + 1, b.cx + s * b.rx * 0.66, b.cy + 4]);
            line(ctx, P, 2.6, [b.cx + s * b.rx * 1.05, b.cy + 6, b.cx + s * b.rx * 0.85, b.cy + 7, b.cx + s * b.rx * 0.74, b.cy + 10]);
          }
        } else if (kind === "leg") {
          for (let k = 0; k < 3; k++) line(ctx, P, 3.4, [b.cx - 9, b.cy - b.ry * 0.5 + k * 8, b.cx + 9, b.cy - b.ry * 0.5 + k * 8 + 2]);
        } else if (kind === "haunch") {
          for (let k = 0; k < 3; k++) line(ctx, P, 3.4, [b.cx - b.rx, b.cy - b.ry * 0.6 + k * 8, b.cx, b.cy - b.ry * 0.4 + k * 8, b.cx + b.rx, b.cy - b.ry * 0.6 + k * 8]);
        }
        break;

      case "calico":
        if (kind === "body") {
          if (b.ry > b.rx) {
            blob(ctx, P, b.cx - b.rx * 0.7, b.cy - b.ry * 0.3, b.rx * 0.6, b.ry * 0.45, 0.3);
            blob(ctx, P2, b.cx + b.rx * 0.75, b.cy + b.ry * 0.1, b.rx * 0.5, b.ry * 0.4, -0.3);
          } else {
            blob(ctx, P, b.cx - b.rx * 0.45, b.cy - b.ry * 0.55, b.rx * 0.42, b.ry * 0.65, 0.2);
            blob(ctx, P2, b.cx + b.rx * 0.3, b.cy - b.ry * 0.75, b.rx * 0.32, b.ry * 0.5, -0.2);
            blob(ctx, P, b.cx + b.rx * 0.72, b.cy - b.ry * 0.25, b.rx * 0.2, b.ry * 0.35, 0);
          }
        } else if (kind === "head") {
          blob(ctx, P, b.cx - b.rx * 0.6, b.cy - b.ry * 0.55, b.rx * 0.62, b.ry * 0.62, 0.3);
          blob(ctx, P2, b.cx + b.rx * 0.65, b.cy - b.ry * 0.65, b.rx * 0.5, b.ry * 0.5, -0.3);
        } else if (kind === "haunch") {
          blob(ctx, b.cx < 0 ? P : P2, b.cx, b.cy - b.ry * 0.4, b.rx * 0.9, b.ry * 0.6, 0);
        }
        break;

      case "point": {
        if (kind === "head") {
          const g = ctx.createRadialGradient(b.cx, b.cy + b.ry * 0.3, 0, b.cx, b.cy + b.ry * 0.3, b.ry * 1.05);
          g.addColorStop(0, P);
          g.addColorStop(0.45, P);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.fillRect(b.cx - b.rx * 2, b.cy - b.ry * 2, b.rx * 4, b.ry * 4);
        } else if (kind === "leg" || kind === "haunch") {
          const top = b.cy - b.ry, bot = b.cy + b.ry;
          const g = ctx.createLinearGradient(0, top, 0, bot);
          g.addColorStop(0, "rgba(0,0,0,0)");
          g.addColorStop(kind === "leg" ? 0.45 : 0.6, P);
          g.addColorStop(1, P);
          ctx.fillStyle = g;
          ctx.globalAlpha = kind === "leg" ? 1 : 0.55;
          ctx.fillRect(b.cx - b.rx * 2, top, b.rx * 4, bot - top);
          ctx.globalAlpha = 1;
        } else if (kind === "body") {
          const g = ctx.createLinearGradient(0, b.cy - b.ry, 0, b.cy + b.ry);
          g.addColorStop(0, C.shade);
          g.addColorStop(0.6, "rgba(0,0,0,0)");
          ctx.fillStyle = g;
          ctx.globalAlpha = 0.5;
          ctx.fillRect(b.cx - b.rx, b.cy - b.ry, b.rx * 2, b.ry * 2);
          ctx.globalAlpha = 1;
        }
        break;
      }

      case "van":
        if (kind === "head") {
          blob(ctx, P, b.cx - b.rx * 0.6, b.cy - b.ry * 0.8, b.rx * 0.55, b.ry * 0.5, 0.25);
          blob(ctx, P, b.cx + b.rx * 0.6, b.cy - b.ry * 0.8, b.rx * 0.55, b.ry * 0.5, -0.25);
        } else if (kind === "body") {
          blob(ctx, P, b.cx + b.rx * 0.2, b.cy - b.ry * 0.85, Math.min(b.rx, b.ry) * 0.25, Math.min(b.rx, b.ry) * 0.2, 0);
        }
        break;

      case "tuxedo":
        if (kind === "head") {
          ctx.beginPath();
          ctx.moveTo(b.cx, b.cy - b.ry * 0.35);
          ctx.quadraticCurveTo(b.cx - b.rx * 0.45, b.cy + b.ry * 0.3, b.cx - b.rx * 0.7, b.cy + b.ry);
          ctx.lineTo(b.cx + b.rx * 0.7, b.cy + b.ry);
          ctx.quadraticCurveTo(b.cx + b.rx * 0.45, b.cy + b.ry * 0.3, b.cx, b.cy - b.ry * 0.35);
          ctx.fillStyle = C.light;
          ctx.fill();
        } else if (kind === "leg") {
          ctx.fillStyle = C.light;
          ctx.fillRect(b.cx - 20, b.cy + b.ry * 0.25, 40, b.ry * 2);
        }
        break;
    }
  }

  function earColor(C, side) {
    if (C.coat === "point" || C.coat === "van") return C.pattern;
    if (C.coat === "calico") return side < 0 ? C.pattern : C.pattern2;
    return C.base;
  }
  function tailColor(C) {
    if (C.coat === "point" || C.coat === "van") return C.pattern;
    if (C.coat === "calico") return C.pattern2;
    return C.base;
  }

  // ---------- kuyruk ----------
  function tail(ctx, C, pts) {
    const w = C.fur === "fluffy" ? 19 : 12;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      ctx.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
    };
    ctx.lineCap = "round";
    path();
    ctx.strokeStyle = C.outline;
    ctx.lineWidth = w + LW * 2;
    ctx.stroke();
    path();
    ctx.strokeStyle = tailColor(C);
    ctx.lineWidth = w;
    ctx.stroke();
    let ring = null;
    if (C.coat === "tabby") ring = C.pattern;
    else if (C.coat === "van") ring = C.pattern2;
    else if (C.coat === "calico") ring = C.pattern;
    if (ring) {
      path();
      ctx.setLineDash([5, 7]);
      ctx.lineCap = "butt";
      ctx.strokeStyle = ring;
      ctx.lineWidth = w;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineCap = "round";
    }
  }

  // ---------- kafa ----------
  // eyes: "open" | "closed" | "blink"
  function head(ctx, C, hx, hy, r, eyes) {
    const k = r / 26;
    const rx = r * 1.08;

    // yanak tüyleri (uzun tüy)
    if (C.fur === "fluffy") {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(hx + s * rx * 0.85, hy - 6 * k);
        ctx.lineTo(hx + s * rx * 1.22, hy + 1 * k);
        ctx.lineTo(hx + s * rx * 0.98, hy + 6 * k);
        ctx.lineTo(hx + s * rx * 1.2, hy + 12 * k);
        ctx.lineTo(hx + s * rx * 0.9, hy + 15 * k);
        ctx.lineTo(hx + s * rx * 1.02, hy + 21 * k);
        ctx.lineTo(hx + s * rx * 0.6, hy + 20 * k);
        ctx.closePath();
        ctx.fillStyle = C.coat === "point" ? C.pattern : C.base;
        ctx.fill();
        stroke(ctx, C);
      }
    }

    // kulaklar
    for (const s of [-1, 1]) {
      let a, b, c, ai, bi, ci;
      if (C.ears === "folded") {
        a = [hx + s * 20 * k, hy - 15 * k]; b = [hx + s * 17 * k, hy - 28 * k]; c = [hx + s * 6 * k, hy - 23 * k];
        ai = null;
      } else if (C.ears === "large") {
        a = [hx + s * 25 * k, hy - 6 * k]; b = [hx + s * 27 * k, hy - 44 * k]; c = [hx + s * 3 * k, hy - 24 * k];
        ai = [hx + s * 21 * k, hy - 11 * k]; bi = [hx + s * 24 * k, hy - 37 * k]; ci = [hx + s * 8 * k, hy - 22 * k];
      } else if (C.ears === "tufted") {
        a = [hx + s * 23 * k, hy - 9 * k]; b = [hx + s * 23 * k, hy - 42 * k]; c = [hx + s * 4 * k, hy - 24 * k];
        ai = [hx + s * 19 * k, hy - 13 * k]; bi = [hx + s * 21 * k, hy - 34 * k]; ci = [hx + s * 8 * k, hy - 22 * k];
      } else {
        a = [hx + s * 22 * k, hy - 10 * k]; b = [hx + s * 21 * k, hy - 38 * k]; c = [hx + s * 4 * k, hy - 24 * k];
        ai = [hx + s * 18 * k, hy - 14 * k]; bi = [hx + s * 19 * k, hy - 31 * k]; ci = [hx + s * 8 * k, hy - 22 * k];
      }
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      if (C.ears === "folded") {
        ctx.quadraticCurveTo(hx + s * 24 * k, hy - 30 * k, b[0], b[1]);
        ctx.quadraticCurveTo(hx + s * 12 * k, hy - 22 * k, c[0], c[1]);
      } else {
        ctx.quadraticCurveTo((a[0] + b[0]) / 2 - s, (a[1] + b[1]) / 2, b[0], b[1]);
        ctx.quadraticCurveTo((b[0] + c[0]) / 2 + s, (b[1] + c[1]) / 2, c[0], c[1]);
      }
      ctx.closePath();
      ctx.fillStyle = earColor(C, s);
      ctx.fill();
      stroke(ctx, C);
      if (ai) {
        ctx.beginPath();
        ctx.moveTo(ai[0], ai[1]);
        ctx.lineTo(bi[0], bi[1]);
        ctx.lineTo(ci[0], ci[1]);
        ctx.closePath();
        ctx.fillStyle = C.pink;
        ctx.fill();
      }
      if (C.ears === "tufted") {
        line(ctx, C.outline, 2.2, [b[0], b[1], b[0] + s * 1 * k, b[1] - 9 * k]);
        line(ctx, C.outline, 1.6, [b[0], b[1], b[0] + s * 4 * k, b[1] - 6 * k]);
        line(ctx, C.light, 1.6, [ci[0] + s * 2 * k, ci[1] + 2 * k, ci[0] + s * 7 * k, ci[1] - 6 * k]);
      }
    }

    part(ctx, C, () => ellPath(ctx, hx, hy, rx, r), C.base, "head", { cx: hx, cy: hy, rx, ry: r });

    // ağız çevresi
    ellPath(ctx, hx, hy + 10 * k, 12 * k, 8 * k);
    ctx.fillStyle = C.light;
    ctx.fill();
    // yanaklar
    ctx.globalAlpha = 0.4;
    blob(ctx, C.pink, hx - 17 * k, hy + 7 * k, 4.5 * k, 3 * k);
    blob(ctx, C.pink, hx + 17 * k, hy + 7 * k, 4.5 * k, 3 * k);
    ctx.globalAlpha = 1;

    // gözler
    for (const s of [-1, 1]) {
      const ex = hx + s * 10 * k;
      const ey = hy - 2 * k;
      const col = s < 0 ? C.eyeL : C.eyeR;
      if (eyes === "open") {
        ellPath(ctx, ex, ey, 4.8 * k, 6.2 * k);
        ctx.fillStyle = col;
        ctx.fill();
        if (window.CatlowBreeds.luma(col) > 0.22) {
          ctx.lineWidth = 1;
          ctx.strokeStyle = "rgba(0,0,0,.35)";
          ctx.stroke();
          ellPath(ctx, ex, ey + 0.4 * k, 2.3 * k, 4.8 * k);
          ctx.fillStyle = "#15141a";
          ctx.fill();
        }
        blob(ctx, C.eyeLight, ex + 1.7 * k, ey - 2.5 * k, 1.8 * k, 1.8 * k);
      } else {
        ctx.beginPath();
        if (eyes === "closed") ctx.arc(ex, ey - 2 * k, 4.5 * k, 0.15 * Math.PI, 0.85 * Math.PI);
        else {
          ctx.moveTo(ex - 4.5 * k, ey);
          ctx.lineTo(ex + 4.5 * k, ey);
        }
        ctx.strokeStyle = C.outline;
        ctx.lineWidth = LW;
        ctx.lineCap = "round";
        ctx.stroke();
      }
    }
    // burun + ağız
    ctx.beginPath();
    ctx.moveTo(hx - 3 * k, hy + 5 * k);
    ctx.lineTo(hx + 3 * k, hy + 5 * k);
    ctx.lineTo(hx, hy + 8 * k);
    ctx.closePath();
    ctx.fillStyle = C.pink;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(hx, hy + 8 * k);
    ctx.quadraticCurveTo(hx - 1 * k, hy + 12 * k, hx - 4.5 * k, hy + 11 * k);
    ctx.moveTo(hx, hy + 8 * k);
    ctx.quadraticCurveTo(hx + 1 * k, hy + 12 * k, hx + 4.5 * k, hy + 11 * k);
    stroke(ctx, C, 1.6);
    // bıyıklar
    ctx.beginPath();
    for (const s of [-1, 1]) {
      ctx.moveTo(hx + s * 14 * k, hy + 8 * k);
      ctx.lineTo(hx + s * 30 * k, hy + 5 * k);
      ctx.moveTo(hx + s * 14 * k, hy + 11 * k);
      ctx.lineTo(hx + s * 29 * k, hy + 13 * k);
    }
    ctx.globalAlpha = 0.7;
    stroke(ctx, C, 1.1);
    ctx.globalAlpha = 1;
  }

  function leg(ctx, C, x, y, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    part(ctx, C, () => {
      ctx.beginPath();
      ctx.roundRect(-6.5, -4, 13, 34, 6.5);
    }, color, "leg", { cx: 0, cy: 13, rx: 6.5, ry: 17 });
    blob(ctx, C.coat === "point" ? C.pattern : C.light, 0, 27, 6, 3.6);
    ctx.restore();
  }

  // Uzun tüylü kedilerde boyun/göğüs tüyü. Gövdenin içine kırpılır, sadece
  // tırtıklı alt kenarı çizilir; ardından gövdenin dış çizgisi yeniden çizilir
  // ki kafaya giden çizgi kaybolmasın.
  function ruff(ctx, C, x, y, w, h, bodyPath) {
    const n = 5;
    const edge = () => {
      ctx.moveTo(x + w, y - h * 0.2);
      for (let i = n; i >= 0; i--) {
        const px = x - w + (2 * w * i) / n;
        ctx.lineTo(px + w / n, y + h * (i % 2 ? 0.55 : 1));
        ctx.lineTo(px, y + h * (i % 2 ? 1 : 0.55));
      }
      ctx.lineTo(x - w, y - h * 0.2);
    };
    ctx.save();
    bodyPath();
    ctx.clip();
    ctx.beginPath();
    edge();
    ctx.lineTo(x - w, y - h * 3);
    ctx.lineTo(x + w, y - h * 3);
    ctx.closePath();
    ctx.fillStyle = C.coat === "point" ? C.base : C.light;
    ctx.fill();
    ctx.beginPath();
    edge();
    stroke(ctx, C, LW * 0.8);
    ctx.restore();
    bodyPath();
    stroke(ctx, C);
  }

  // ---------- pozlar ----------
  function walk(ctx, C, t) {
    const c = C.chonk;
    const ph = t * TAU * 1.7;
    const bob = Math.abs(Math.sin(ph)) * -2;
    const sw = 0.38;
    const rx = 46 * c, ry = 22 * (1 + (c - 1) * 0.8);
    const cy = -24 - ry + bob;
    const sway = Math.sin(t * 3);
    tail(ctx, C, [-rx * 0.83, cy - 4, -rx * 1.3, cy - 8, -rx * 1.55, -82 + sway * 6, -rx * 1.2 + sway * 4, -98 + bob]);
    const shadeLeg = C.coat === "tuxedo" ? C.base : C.shade;
    leg(ctx, C, -rx * 0.52, -30 + bob, Math.sin(ph + Math.PI) * sw, shadeLeg);
    leg(ctx, C, rx * 0.6, -30 + bob, Math.sin(ph) * sw, shadeLeg);
    part(ctx, C, () => ellPath(ctx, 0, cy, rx, ry), C.base, "body", { cx: 0, cy, rx, ry });
    ctx.save();
    ellPath(ctx, 0, cy, rx - LW / 2, ry - LW / 2);
    ctx.clip();
    blob(ctx, C.light, 8 * c, cy + ry * 0.82, rx * 0.74, 9);
    ctx.restore();
    leg(ctx, C, -rx * 0.35, -30 + bob, Math.sin(ph) * sw, C.base);
    leg(ctx, C, rx * 0.78, -30 + bob, Math.sin(ph + Math.PI) * sw, C.base);
    if (C.fur === "fluffy") ruff(ctx, C, rx * 0.8, cy - 4, 15, 11, () => ellPath(ctx, 0, cy, rx, ry));
    head(ctx, C, rx * 0.96, cy - 24 + bob * 0.4, 25, "open");
  }

  function sit(ctx, C, t) {
    const c = C.chonk;
    const sway = Math.sin(t * 1.6) * 7;
    const blinking = t % 3.6 < 0.16;
    const rx = 29 * c, ry = 36;
    tail(ctx, C, [rx * 0.6, -10, rx * 1.7, -8, rx * 1.75 + sway * 0.4, -38, rx * 1.35 + sway, -56]);
    for (const s of [-1, 1])
      part(ctx, C, () => ellPath(ctx, s * 19 * c, -17, 15 * c, 17), C.base, "haunch", { cx: s * 19 * c, cy: -17, rx: 15 * c, ry: 17 });
    part(ctx, C, () => ellPath(ctx, 0, -38, rx, ry), C.base, "body", { cx: 0, cy: -38, rx, ry });
    ctx.save();
    ellPath(ctx, 0, -38, rx - LW / 2, ry - LW / 2);
    ctx.clip();
    blob(ctx, C.light, 0, -42, 15 * c, 24);
    ctx.restore();
    if (C.fur === "fluffy") ruff(ctx, C, 0, -62, 18, 11, () => ellPath(ctx, 0, -38, rx, ry));
    for (const s of [-1, 1]) {
      ellPath(ctx, s * 9, -4.5, 8.5, 5.5);
      ctx.fillStyle = C.coat === "point" ? C.pattern : C.light;
      ctx.fill();
      stroke(ctx, C);
    }
    ctx.save();
    ctx.translate(0, -66);
    ctx.rotate(Math.sin(t * 0.7) * 0.06);
    head(ctx, C, 0, -16, 27, blinking ? "blink" : "open");
    ctx.restore();
  }

  function sleep(ctx, C, t) {
    const c = C.chonk;
    const br = 1 + Math.sin((t * TAU) / 2.6) * 0.04;
    const rx = 48 * c, ry = 22 * (1 + (c - 1) * 0.6) * br;
    part(ctx, C, () => ellPath(ctx, -6, -ry, rx, ry), C.base, "body", { cx: -6, cy: -ry, rx, ry });
    tail(ctx, C, [-rx - 2, -14, -rx + 4, 4, 6, 2, 26, -5]);
    ellPath(ctx, rx * 0.83, -6, 9, 5.5);
    ctx.fillStyle = C.coat === "point" ? C.pattern : C.light;
    ctx.fill();
    stroke(ctx, C);
    head(ctx, C, rx * 0.62, -26 * br - (ry - 22) * 0.6, 21, "closed");
  }

  // Merdivende tırmanma: gövde dik, yüz bize dönük, patiler sağdaki basamaklarda.
  // Merdivenin orta çizgisi kedinin ~18 birim sağında olmalı.
  function climb(ctx, C, t) {
    const c = C.chonk;
    const ph = t * TAU * 1.6;
    const s1 = Math.sin(ph), s2 = Math.sin(ph + Math.PI);
    const rx = 21 * c, ry = 34;
    // aşağı sarkan kuyruk
    tail(ctx, C, [-8, -14, -26, -4, -30 + Math.sin(t * 2.4) * 5, 14, -20 + Math.sin(t * 2.4) * 7, 26]);
    // arka bacaklar: aşağı-sağa, basamaklara basıyor (uzak olan koyu)
    leg(ctx, C, 6, -18, -0.5 + s2 * 0.18, C.coat === "tuxedo" ? C.base : C.shade);
    // gövde
    part(ctx, C, () => ellPath(ctx, 0, -42, rx, ry), C.base, "body", { cx: 0, cy: -42, rx, ry });
    ctx.save();
    ellPath(ctx, 0, -42, rx - LW / 2, ry - LW / 2);
    ctx.clip();
    blob(ctx, C.light, 8 * c, -46, 9 * c, 22);
    ctx.restore();
    leg(ctx, C, 10, -16, -0.4 + s1 * 0.18, C.base);
    // ön bacaklar: yukarı-sağa uzanıp üst basamakları tutuyor
    leg(ctx, C, 6, -62, -2.55 + s1 * 0.22, C.coat === "tuxedo" ? C.base : C.shade);
    leg(ctx, C, 12, -58, -2.45 + s2 * 0.22, C.base);
    if (C.fur === "fluffy") ruff(ctx, C, 0, -66, 15, 10, () => ellPath(ctx, 0, -42, rx, ry));
    head(ctx, C, -2, -86 + Math.abs(s1) * -1.5, 25, t % 3.2 < 0.15 ? "blink" : "open");
  }

  function drawZzz(ctx, t, x, y, C, flip) {
    ctx.save();
    ctx.font = "bold 16px ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif";
    ctx.textAlign = "center";
    for (let i = 0; i < 3; i++) {
      const k = (t / 3 + i / 3) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI);
      const s = 0.6 + k * 0.6;
      ctx.save();
      ctx.translate(x + (flip ? -1 : 1) * k * 22 + Math.sin(k * 6) * 3, y - k * 40);
      ctx.scale(s, s);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#ffffff";
      ctx.strokeText("z", 0, 0);
      ctx.fillStyle = "#5b4a3d";
      ctx.fillText("z", 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  /**
   * opts: { pose: "walk"|"sit"|"sleep", t (saniye), x, y (ayak hizası), size (px, ~genişlik), cat, flip }
   * cat: CatlowBreeds yapılandırması (resolve edilmemiş de olabilir)
   */
  function draw(ctx, opts) {
    const C = opts.cat.outline ? opts.cat : window.CatlowBreeds.resolve(opts.cat);
    const k = (opts.size * (C.size || 1)) / 120;
    ctx.save();
    ctx.translate(opts.x, opts.y);
    ctx.scale(opts.flip ? -k : k, k);
    ctx.lineJoin = "round";
    if (opts.pose === "walk") walk(ctx, C, opts.t);
    else if (opts.pose === "sleep") sleep(ctx, C, opts.t);
    else if (opts.pose === "climb") climb(ctx, C, opts.t);
    else sit(ctx, C, opts.t);
    ctx.restore();
    if (opts.pose === "sleep") drawZzz(ctx, opts.t, opts.x + (opts.flip ? -1 : 1) * 50 * k * C.chonk, opts.y - 52 * k, C, opts.flip);
  }

  root.CatlowCartoon = { draw };
})(typeof window !== "undefined" ? window : globalThis);
