/* eslint-disable */
// Motor de los fondos animados del inicio (estrellas y cometas, galaxia, fondos de cada mundo y onda de voz).
// v9.4 · Corre dentro de un Web Worker (fondos.worker.js) con OffscreenCanvas: así el dibujo NO ocupa el hilo
// principal y el scroll queda libre. Si el navegador no tiene OffscreenCanvas, el mismo motor corre en la página.
//
// lienzos: [{ id: 'polvo' | 'gal' | 'onda' | 'm0'..'m3', c: canvas, m?: 'voz' | 'chat' | 'sis' | 'dat' }]
// crear(w, h): devuelve un canvas auxiliar (OffscreenCanvas en el worker, <canvas> en la página)
export function crearMotor(lienzos, DPR, crear) {
  var L = {}, visible = {};
  lienzos.forEach(function (l) { L[l.id] = { c: l.c, x: l.c.getContext('2d'), m: l.m, s: {} }; visible[l.id] = false });

  function lienzoAux(w, h) { var c = crear(w, h); return c }

  /* ---------- estrellas del inicio + cometas ---------- */
  var motas = [], cometas = [], proxCometa = 1.2, tPrev = 0;
  var TINTES = ['255,255,255', '255,244,228', '200,222,255', '255,214,180'];
  function hacerSprite(rgb, halo) {
    var c = lienzoAux(32, 32), x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    if (halo) { g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(1, 'rgba(' + rgb + ',0)') }
    else { g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(.45, 'rgba(' + rgb + ',1)'); g.addColorStop(.6, 'rgba(' + rgb + ',0)') }
    x.fillStyle = g; x.fillRect(0, 0, 32, 32); return c
  }
  var PUNTO = {}, HALO = {}; TINTES.forEach(function (c) { PUNTO[c] = hacerSprite(c, false); HALO[c] = hacerSprite(c, true) });
  for (var i = 0; i < 220; i++) { var capa = Math.random(); motas.push({ x: Math.random(), y: Math.random(), z: capa,
    r: .45 + capa * capa * 1.7, v: .004 + capa * .022, f: Math.random() * 6, tw: .6 + Math.random() * 2.2, c: TINTES[(Math.random() * TINTES.length) | 0] }) }
  function nuevoCometa(W, H) {
    var izq = Math.random() < .5, ang = (izq ? .35 : Math.PI - .35) + (Math.random() - .5) * .35, vel = (520 + Math.random() * 520) * DPR;
    cometas.push({ x: izq ? -.05 * W + Math.random() * W * .5 : W * .55 + Math.random() * W * .5, y: -.05 * H + Math.random() * H * .35,
      vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, larga: (200 + Math.random() * 220) * DPR, vida: 0, dur: 1.6 + Math.random() * 1.2, g: (1.1 + Math.random() * .8) * DPR });
  }
  function pintarPolvo(t) {
    var o = L.polvo, px = o.x, W = o.c.width, H = o.c.height, dt = Math.min(.05, Math.max(0, t - tPrev)); tPrev = t; px.clearRect(0, 0, W, H);
    for (var k = 0; k < motas.length; k++) {
      var m = motas[k];
      var x = ((m.x - t * m.v * .25) % 1 + 1) % 1 * W, y = ((m.y + Math.sin(t * .05 + m.f) * .004 * m.z + t * m.v * .06) % 1 + 1) % 1 * H;
      var b = .6 + .4 * Math.pow(.5 + .5 * Math.sin(t * m.tw * .6 + m.f), 2), r = m.r * DPR;
      px.globalAlpha = .18 + .5 * b * (.35 + .65 * m.z); var d = r * 2.2; px.drawImage(PUNTO[m.c], x - d, y - d, d * 2, d * 2);
      if (m.z > .85) {
        px.globalAlpha = .22 * b; px.drawImage(HALO[m.c], x - r * 4, y - r * 4, r * 8, r * 8);
        if (m.z > .97) { px.globalAlpha = .2 * b; px.fillStyle = 'rgb(' + m.c + ')'; var l = r * 5 * b, g = .3 * DPR; px.fillRect(x - l, y - g, l * 2, g * 2); px.fillRect(x - g, y - l, g * 2, l * 2) }
      }
    }
    px.globalAlpha = 1;
    if (t > proxCometa) { nuevoCometa(W, H); proxCometa = t + 4 + Math.random() * 5 }
    cometas = cometas.filter(function (c) {
      c.vida += dt; c.x += c.vx * dt; c.y += c.vy * dt; var a = Math.sin(Math.min(1, c.vida / c.dur) * Math.PI);
      var n = Math.hypot(c.vx, c.vy), tx = c.x - c.vx / n * c.larga, ty = c.y - c.vy / n * c.larga;
      a *= .55; var g = px.createLinearGradient(c.x, c.y, tx, ty); g.addColorStop(0, 'rgba(255,255,255,' + a + ')'); g.addColorStop(.15, 'rgba(170,205,255,' + (.45 * a) + ')'); g.addColorStop(1, 'rgba(120,150,255,0)');
      px.strokeStyle = g; px.lineWidth = c.g; px.lineCap = 'round'; px.beginPath(); px.moveTo(c.x, c.y); px.lineTo(tx, ty); px.stroke();
      var h = px.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.g * 4); h.addColorStop(0, 'rgba(255,255,255,' + a + ')'); h.addColorStop(.3, 'rgba(190,215,255,' + (.35 * a) + ')'); h.addColorStop(1, 'rgba(150,180,255,0)');
      px.fillStyle = h; px.beginPath(); px.arc(c.x, c.y, c.g * 4, 0, 7); px.fill();
      return c.vida < c.dur;
    });
  }

  /* ---------- galaxia del pie (tipo Andrómeda) ---------- */
  var estrellasG = [], polvoG = [], fondoG = [];
  function sprite(rgb) { var c = lienzoAux(64, 64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(.3, 'rgba(' + rgb + ',.3)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c }
  var SPR = { nucleo: sprite('255,226,170'), disco: sprite('150,175,230'), sat: sprite('240,200,130') };
  (function () {
    var anillos = [.3, .5, .68, .86];
    for (var i = 0; i < 5200; i++) {
      var u = Math.random(), d;
      if (u < .16) d = Math.pow(Math.random(), 2.2) * .22;
      else if (u < .78) { var k = anillos[(Math.random() * anillos.length) | 0]; d = k + (Math.random() + Math.random() - 1) * .07 }
      else d = .1 + Math.random() * .95;
      var a = Math.random() * Math.PI * 2 + d * 1.3;
      var bulbo = d < .22, rgb = bulbo ? (Math.random() < .7 ? '255,232,190' : '255,215,160') : (Math.random() < .82 ? '190,208,245' : '235,240,255');
      estrellasG.push({ d: d, a: a, r: bulbo ? .6 + Math.random() * .9 : .5 + Math.random() * 1.1, c: rgb, al: bulbo ? .28 + Math.random() * .35 : .2 + Math.random() * .5, f: Math.random() * 6 });
    }
    for (var k2 = 0; k2 < 360; k2++) { var d2 = .12 + Math.random() * .85; polvoG.push({ d: d2, a: Math.random() * Math.PI * 2, s: 20 + Math.random() * 40, al: .035 + Math.random() * .05 }) }
    for (var m = 0; m < 170; m++) fondoG.push({ x: Math.random(), y: Math.random(), r: .4 + Math.random() * 1.1, f: Math.random() * 6, c: Math.random() < .45 ? '255,214,140' : '225,232,255' });
  })();
  var capasG = null, tamG = '', grupos = null;
  function prepararGalaxia(W, H, R) {
    var S = Math.ceil(R * 2.3), m = S / 2; tamG = W + 'x' + H;
    capasG = [[0, .34], [.34, .62], [.62, 2]].map(function (cr) {
      var c = lienzoAux(S, S), x = c.getContext('2d'); x.globalCompositeOperation = 'lighter';
      polvoG.forEach(function (p) { if (p.d < cr[0] || p.d >= cr[1]) return; var z = p.s * DPR * (R / 700), px2 = m + Math.cos(p.a) * p.d * R, py2 = m + Math.sin(p.a) * p.d * R;
        x.globalAlpha = p.al; x.drawImage(SPR.disco, px2 - z, py2 - z * 1.6, z * 2, z * 3.2) });
      return c });
    if (!grupos) { grupos = {}; estrellasG.forEach(function (s) { (grupos[s.c] = grupos[s.c] || []).push(s) }) }
  }
  function pintarGalaxia(t) {
    var o = L.gal, gx = o.x, W = o.c.width, H = o.c.height; gx.clearRect(0, 0, W, H);
    var ancho = W < 700 * DPR, cx = W * .5, cy = H * (ancho ? .62 : .6), R = ancho ? W * .62 : Math.min(W * .4, H * 1.1), incl = .27, rot = ancho ? .5 : .42, cr = Math.cos(rot), sr = Math.sin(rot);
    if (!capasG || tamG !== W + 'x' + H) prepararGalaxia(W, H, R);
    fondoG.forEach(function (s) { gx.globalAlpha = .22 + .18 * Math.sin(t * .5 + s.f); gx.fillStyle = 'rgb(' + s.c + ')'; var r = s.r * DPR; gx.fillRect(s.x * W - r / 2, s.y * H - r / 2, r, r) });
    var giro = t * .012, vel = [1 / .55, 1 / .88, 1 / 1.15];
    gx.globalCompositeOperation = 'lighter'; gx.globalAlpha = 1;
    capasG.forEach(function (c, i) { var S = c.width; gx.save(); gx.translate(cx, cy); gx.rotate(rot); gx.scale(1, incl); gx.rotate(giro * vel[i]); gx.drawImage(c, -S / 2, -S / 2); gx.restore() });
    for (var col in grupos) { gx.fillStyle = 'rgb(' + col + ')'; var g = grupos[col];
      for (var n = 0; n < g.length; n++) { var s = g[n], a = s.a + giro / (.4 + s.d), rr = s.d * R, x = Math.cos(a) * rr, y = Math.sin(a) * rr * incl, r = s.r * DPR;
        gx.globalAlpha = s.al * (.85 + .15 * Math.sin(t * .8 + s.f)); gx.fillRect(cx + x * cr - y * sr - r / 2, cy + x * sr + y * cr - r / 2, r, r) } }
    gx.globalAlpha = .55; var nz = R * .2; gx.save(); gx.translate(cx, cy); gx.rotate(rot); gx.drawImage(SPR.nucleo, -nz, -nz * .55, nz * 2, nz * 1.1); gx.restore();
    gx.globalAlpha = .8; var bz = R * .035; gx.drawImage(SPR.nucleo, cx - bz, cy - bz, bz * 2, bz * 2);
    var sx = cx + R * .55 * Math.cos(rot - 1.25), sy = cy + R * .55 * Math.sin(rot - 1.25), sz = R * .045; gx.globalAlpha = .45; gx.drawImage(SPR.sat, sx - sz, sy - sz * .7, sz * 2, sz * 1.4);
    gx.globalAlpha = 1; gx.globalCompositeOperation = 'source-over';
    gx.save(); gx.translate(cx, cy); gx.rotate(rot); gx.scale(1, incl);
    [.41, .6, .77].forEach(function (k, i) { gx.beginPath(); gx.arc(0, 0, R * k, 0, 7); gx.strokeStyle = 'rgba(5,6,12,' + (.28 - .05 * i) + ')'; gx.lineWidth = R * .035; gx.stroke() });
    gx.restore();
  }

  /* ---------- fondos de los mundos ---------- */
  var escenas = {
    voz: function (x, W, H, t) {
      for (var c = 0; c < 6; c++) { var base = H * (.56 + c * .085), amp = H * (.05 + c * .012);
        x.beginPath(); x.moveTo(0, H);
        for (var p = 0; p <= W; p += 14) { var u = p / W; x.lineTo(p, base - Math.abs(Math.sin(u * (5 + c * 1.7) + t * (.5 + c * .12) + c)) * amp * (.5 + .5 * Math.sin(u * 2.3 + t * .3 + c * 2)) - Math.sin(u * 40 + t * 3 + c) * amp * .06) }
        x.lineTo(W, H); x.closePath();
        x.fillStyle = 'rgba(' + (120 - c * 18) + ',' + (34 - c * 4) + ',' + (18 + c * 2) + ',' + (.55 + c * .08) + ')'; x.fill();
        x.strokeStyle = 'rgba(255,150,90,' + (.35 - c * .045) + ')'; x.lineWidth = DPR; x.stroke() }
    },
    chat: function (x, W, H, t, s) {
      s.b = s.b || Array.apply(0, Array(26)).map(function (_, i) { return { x: Math.random(), y: Math.random(), w: .05 + Math.random() * .09, v: .012 + Math.random() * .03, l: i % 3 === 0 } });
      s.b.forEach(function (b) { var y = ((b.y - t * b.v) % 1.2 + 1.2) % 1.2 - .1, w = b.w * W, h = w * .42, X = b.x * W + Math.sin(t * .5 + b.w * 90) * 12 * DPR, Y = y * H, r = h / 2;
        x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h);
        x.fillStyle = b.l ? 'rgba(63,182,201,.22)' : 'rgba(237,232,224,.07)'; x.fill();
        x.strokeStyle = b.l ? 'rgba(120,225,240,.5)' : 'rgba(237,232,224,.16)'; x.lineWidth = DPR; x.stroke();
        x.fillStyle = 'rgba(237,232,224,.35)'; for (var d = 0; d < 3; d++) { x.beginPath(); x.arc(X + w * .3 + d * w * .2, Y + h / 2, h * .07, 0, 7); x.fill() } });
    },
    sis: function (x, W, H, t, s) {
      s.n = s.n || Array.apply(0, Array(46)).map(function () { return { x: Math.random(), y: Math.random(), a: Math.random() * 6, v: .25 + Math.random() * .5 } });
      var P = s.n.map(function (n) { return [(n.x + Math.cos(t * .12 * n.v + n.a) * .03) * W, (n.y + Math.sin(t * .1 * n.v + n.a) * .04) * H] });
      var lim = Math.min(W, H) * .2;
      x.lineWidth = DPR;
      for (var i = 0; i < P.length; i++) for (var j = i + 1; j < P.length; j++) { var d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]);
        if (d < lim) { x.beginPath(); x.moveTo(P[i][0], P[i][1]); x.lineTo(P[j][0], P[j][1]); x.strokeStyle = 'rgba(157,189,240,' + (.32 * (1 - d / lim)) + ')'; x.stroke() } }
      P.forEach(function (p, i) { x.beginPath(); x.arc(p[0], p[1], (i % 7 === 0 ? 3.2 : 1.6) * DPR, 0, 7); x.fillStyle = i % 7 === 0 ? '#E8621A' : 'rgba(220,231,251,.8)'; x.fill() });
    },
    dat: function (x, W, H, t) {
      var n = Math.ceil(W / (34 * DPR)), bw = W / n;
      for (var i = 0; i < n; i++) { var h = H * (.12 + .22 * (.5 + .5 * Math.sin(i * .55 + t * .6)) * (.6 + .4 * Math.sin(i * .17 + t * .23)));
        x.fillStyle = 'rgba(140,110,255,' + (.07 + .06 * Math.sin(i + t)) + ')'; x.fillRect(i * bw + bw * .18, H - h, bw * .64, h) }
      x.beginPath();
      for (var p = 0; p <= W; p += 8) { var u = p / W, y = H * (.72 - .25 * u - .05 * Math.sin(u * 9 + t * .8)); p ? x.lineTo(p, y) : x.moveTo(p, y) }
      x.strokeStyle = 'rgba(123,227,224,.45)'; x.lineWidth = 2 * DPR; x.stroke();
    }
  };

  /* ---------- onda de la llamada (panel LLAMA, nítida a 2x) ---------- */
  function pintarOnda(t) {
    var o = L.onda, ox = o.x, W = o.c.width, H = o.c.height, k = W / Math.max(1, o.c.width); ox.clearRect(0, 0, W, H);
    var esc = o.dpr || 2;
    [[1, 'rgba(237,232,224,.22)', 1], [1.7, 'rgba(237,232,224,.45)', 1], [2.6, '#E8621A', 1.8]].forEach(function (q, i) {
      ox.beginPath(); ox.lineWidth = q[2] * esc; ox.strokeStyle = q[1];
      for (var p = 0; p <= W; p += 4) { var u = p / W, env = Math.sin(u * Math.PI);
        var y = H / 2 + Math.sin(u * 9 * q[0] + t * (1 + i * .4) * 2) * Math.sin(u * 3 + t * 1.4) * H * .4 * env; p ? ox.lineTo(p, y) : ox.moveTo(p, y) }
      ox.stroke() });
  }

  return {
    // mensajes desde la página: tamaño de un lienzo o si está en pantalla
    mensaje: function (d) {
      if (d.tipo === 'tam' && L[d.id]) { L[d.id].c.width = d.w; L[d.id].c.height = d.h; if (d.dpr) L[d.id].dpr = d.dpr }
      if (d.tipo === 'ver') visible[d.id] = d.v;
    },
    cuadro: function (t) {
      if (visible.polvo && L.polvo) pintarPolvo(t); else tPrev = t;
      if (visible.onda && L.onda) pintarOnda(t);
      if (visible.gal && L.gal) pintarGalaxia(t);
      for (var id in L) { var o = L[id]; if (!o.m || !visible[id]) continue; o.x.clearRect(0, 0, o.c.width, o.c.height); escenas[o.m](o.x, o.c.width, o.c.height, t, o.s) }
    },
  };
}
