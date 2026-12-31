/* Short "¿Y si perdieras 1 € por cada PALABRA?". Todo depende solo de t. */
const VR = 950, RESB = 4.2, BXN = RESB * VR, DX = BXN - SLIP * V; // carrera y resbalón
const XM = 5260;                                                  // donde aparece la madre
const G = Object.fromEntries(GUION.map((c) => [c.id, c]));
const en = (t, a, b) => t >= a && t < b;
/* Volumen de la voz de un personaje en t: mueve la boca. */
function voz(q, t) { for (const c of GUION) if (c.q === q && t >= c.t && t < c.t + c.d) { const i = (t - c.t) * 30, k = Math.floor(i); return lerp(c.e[k] || 0, c.e[k + 1] || 0, i - k); } return 0; }
function hablar(f, q, t, max = 1) { const e = voz(q, t); if (e > 0.1) { f.mouth = "shout"; f.m = 0.15 + e * max; } return f; }
const GASTOS = GUION.filter((c) => c.q === "L").flatMap((c) => c.w.map(([, s]) => s + 0.06));
const SALDO = GASTOS.length; // 14 palabras, 14 euros
const parp = (t, f, l) => { for (const a of l) if (Math.abs(t - a) < 0.07 && !f.wide) f.open = 0.02; return f; };

/* ---------- Leo ---------- */
const RELOJ = [[RESB, SLIP], [5.5, LAND, "l"], [6.2, 5.0, "l"], [7.6, 6.35, "l"], [8.95, 7.6, "l"], [9.95, 9.1, "l"], [11.3, 10.46, "l"]];
function correr(t) {
  const per = 8 / F, p = poseCaida(((t % per) + per) % per); p.x = VR * t;
  const f = cara0({ lx: 62, tL: 16, tR: -20, open: 1, mouth: "grit", brow: 4, sweat: 2 });
  if (voz("L", t) > 0.1) { hablar(f, "L", t); f.brow = -16; }
  return [p, f];
}
const ABRAZO = { armN: [24, -98], armF: [-24, 98] };
const PULPO = (t, o) => `<g transform="translate(0 -66) scale(.92)">${pulpo(t, o)}</g>`;
function leoEn(t) {
  if (t < RESB) return correr(t);
  if (t >= 38.4) { const r = correr(t - DUR); return r; }
  if (t < 11.3) { const u = K(RELOJ, t), p = poseCaida(u), f = caraCaida(u); p.x += DX; p.resp = u > 6.2; return [p, f]; }
  if (t < 15.2) { // panadería
    const d = t - 11.3, p = pose0({ x: -150 }), f = cara0({ lx: 46, mouth: "flat", tL: 6, tR: -6, open: 0.95, brow: -8 });
    const ola = K([[12.5, 0], [12.7, 1], [13.6, 1], [13.75, 0]], t), s = Math.sin(t * 15), c = Math.cos(t * 15);
    p.armN = [K([[11.3, 100], [11.45, 150, "b"], [11.8, 140], [12.0, 20], [12.3, 80, "b"], [12.5, 84], [12.7, 100], [13.6, 100], [13.8, 76], [14.15, 80], [14.4, 24, "b"]], t) + 24 * s * ola + (t < 11.9 ? 14 * Math.sin(t * 24) : 0), K([[11.9, 20], [12.0, -60], [12.3, 14, "b"], [13.7, 10], [14.15, 8], [14.4, -98, "b"]], t) + 50 * c * ola];
    p.armF = [K([[11.9, -24], [12.0, -20], [12.3, -80, "b"], [12.5, -84], [12.7, -100], [13.6, -100], [13.8, -30], [14.15, 40], [14.4, -24, "b"]], t) + 24 * s * ola, K([[11.9, -14], [12.0, 60], [12.3, -14, "b"], [13.7, -10], [14.15, 40], [14.4, 98, "b"]], t) + 50 * c * ola];
    p.rot = 7 * Math.sin(t * 7.5) * ola + K([[13.8, 0], [14.1, 8], [14.35, -5, "b"], [14.6, 0]], t);
    p.head = 6 * Math.sin(t * 7.5 + 1) * ola; p.hair = -10 * Math.sin(t * 7.5) * ola; p.lift = 14 * Math.abs(Math.sin(t * 7.5)) * ola;
    if (en(t, 12.0, 12.6)) { f.mouth = "smile"; f.tL = -4; f.tR = 4; f.brow = -20; }
    if (ola > 0.5) { f.mouth = "grit"; f.sweat = 1; f.tL = 20; f.tR = -20; }
    if (t > 14.25) { p.lleva = PULPO(t, { ojo: 0.5, mira: 0.8 }); f.wide = t < 14.75 ? 1 : 0; f.lx = t < 14.75 ? 0 : 0; f.ly = t < 14.75 ? 34 : 0; f.brow = t < 14.75 ? -36 : 12; f.open = 0.5; f.tL = 0; f.tR = 0; p.head = K([[14.25, 0], [14.4, 9, "b"], [14.75, 9], [14.9, 0]], t); }
    return [p, parp(t, f, [14.95])];
  }
  // Calle, con la madre
  const p = pose0({ x: XM, ...ABRAZO }), f = cara0({ lx: 44, open: 0.85, tL: 8, tR: -8, mouth: "flat" });
  let op = { ojo: 0.55, mira: 0.8 };
  if (t < 17.5) { f.wide = t < 16.0 ? 1 : 0; f.sweat = 1; p.head = t < 16 ? -5 : 0; if (t > 16.4) f.lx = -40; }
  else if (t < 18.9) { f.wide = 1; f.lx = 30; f.brow = -30; f.sweat = 1; op.mira = Math.sin(t * 7); p.rot = K([[17.5, 0], [18.0, -7]], t); }
  else if (t < 21.75) {
    const k = K([[18.9, 0.1], [19.9, 0.4], [20.8, 0.75], [21.5, 1.1]], t);
    p.puff = k; p.shake = k; f.red = k; f.lx = 10 * Math.sin(t * 30) * k; f.mouth = "grit"; f.tL = 12 + 14 * k; f.tR = -f.tL; f.open = 0.75; f.brow = 16 * k; f.bt = 12 * k; f.sweat = 1; f.vein = K([[19.9, 0], [20.1, 1, "b"]], t); op.hincha = k; op.ojo = 0.55 + 0.45 * k;
  } else if (t < 23.45) {
    f.tL = 26; f.tR = -26; f.open = 0.8; f.brow = 10; f.bt = 14; f.red = 1; f.vein = 1; f.mouth = "grit"; hablar(f, "L", t, 1.2); p.rot = K([[21.75, -8], [21.88, 13, "b"], [23.2, 11], [23.45, 4]], t); p.shake = 0.6; p.hair = 18 * Math.sin(t * 22); op.ojo = 1; op.mira = 0; op.boca = 1;
  } else if (t < 25.65) {
    p.puff = 0.25 + 0.25 * Math.sin(t * 9); f.lx = 0; f.open = 0.45; f.tL = 0; f.tR = 0; f.brow = 20; f.red = K([[23.5, 0.8], [25, 0]], t); f.mouth = t < 24.6 ? "shout" : "flat"; f.m = 0.2 + 0.1 * Math.sin(t * 9);
    op.hincha = K([[24.7, 0], [25.05, 1.6], [25.16, -0.5, "o"], [25.4, 0]], t); op.boca = t > 25.05; op.ojo = 0.4; op.mira = 0;
    if (t > 25.14) { p.head = K([[25.14, 0], [25.22, -14, "o"], [25.5, 0, "b"]], t); f.open = 0.02; }
  } else if (t < 30.0) {
    f.wide = t < 29.2 && t > 25.7 ? 1 : 0; f.open = t < 25.7 ? 0.02 : 0.9; f.lx = t < 28.3 ? 42 : t < 28.75 ? -42 : t < 29.15 ? 42 : 10; f.sweat = 1; f.tL = -4; f.tR = 4; f.brow = -12; f.mouth = "grit"; if (t > 29.2) { f.mouth = "flat"; f.tL = 0; f.tR = 0; f.open = 0.45; f.brow = 18; hablar(f, "L", t, 0.35); p.head = K([[29.2, 0], [29.4, 9], [29.9, 9]], t); }
  } else {
    // El pulpo se le ha subido a la cabeza y tiene las manos libres
    op = { ojo: 0.6, mira: Math.sin(t * 2), largo: 0.8 };
    if (t < 32.65) {
      p.x = XM; f.lx = 0; f.open = 0.9; f.tL = 10; f.tR = -2; f.mouth = "smile"; f.brow = -14; f.bt = 6 * Math.sin(t * 6); p.rot = 3 * Math.sin(t * 5);
      const k = K([[30.1, 0], [30.5, 1, "b"]], t); p.armN = [lerp(24, 118, k) + 5 * Math.sin(t * 9), lerp(14, 40, k)]; p.armF = [-24 - 22 * k, lerp(-14, 104, k)];
    } else if (t < 36.6) {
      f.wide = 1; f.lx = K([[32.7, 0], [33.0, 40]], t); f.ly = K([[32.7, 40], [33.0, 34], [33.6, 0]], t); f.brow = -36; f.mouth = "shout"; f.m = 0.35; p.armN = [70 + 12 * Math.sin(t * 20), 30]; p.armF = [-50 + 12 * Math.sin(t * 21), -30];
    } else {
      const k = K([[36.6, 0], [37.25, 1]], t); f.red = k; f.wide = t < 37.2 ? 1 : 0; f.brow = t < 37.2 ? -30 : 10; f.bt = 14; f.tL = 26; f.tR = -26; f.lx = 44; f.vein = K([[36.95, 0], [37.1, 1, "b"]], t); f.mouth = "grit"; p.shake = k * 0.8; hablar(f, "L", t, 1.25);
      p.x = XM + K([[37.25, 0], [37.5, 120, "o"]], t); p.rot = K([[37.2, -6], [37.4, 14, "b"], [38.4, 12]], t); p.armN = [K([[37.2, 30], [37.4, 92, "b"]], t) + 6 * Math.sin(t * 30), 8]; p.armF = [K([[37.2, -30], [37.4, 64, "b"]], t), 20]; p.legN = [16, 6]; p.legF = [-14, 8];
    }
    p.encima = `<g transform="translate(395 ${n(170 + 5 * Math.sin(t * 6))}) scale(2.35)">${pulpo(t, op)}</g>`;
    return [p, parp(t, f, [31.0, 32.1])];
  }
  p.lleva = PULPO(t, op);
  if (en(t, 25.14, 30)) p.encima = mancha(K([[25.14, 0], [25.24, 1.15, "o"], [25.4, 1]], t));
  return [p, parp(t, f, [16.9, 27.9, 29.7])];
}

/* ---------- madre ---------- */
const JARRAS = { armN: [52, -104], armF: [-52, 104] };
function mamaEn(t) {
  if (!en(t, 15.2, 38.4) || en(t, 30, 32.65)) return null;
  const anda = t < 15.75, p = pose0({ x: XM + 262, flip: 1, ...JARRAS }), f = cara0({ lx: 42, open: 0.55, tL: 14, tR: -14, brow: 10, bt: 10, mouth: "flat" });
  if (anda) { const a = t * 17; p.x = XM + K([[15.2, 620], [15.75, 262, "o"]], t); p.legN = [30 * Math.sin(a), 14 + 14 * Math.cos(a)]; p.legF = [-30 * Math.sin(a), 14 - 14 * Math.cos(a)]; p.rot = 6; }
  p.hair = K([[15.2, 18], [15.75, 26], [15.95, -18, "o"], [16.2, 0]], t);
  if (t < 17.5) { f.ceja = t > 16.4 ? -26 : 0; p.rot += K([[16.4, 0], [16.7, 9, "b"]], t); p.head = K([[16.45, 0], [16.7, 7, "b"]], t); hablar(f, "M", t); }
  else if (t < 21.75) { f.wide = t < 18.9 ? 1 : 0; f.ly = t < 18.9 ? 40 : 0; f.brow = t < 18.9 ? -34 : 10; p.armN = [K([[17.5, 40], [17.75, 46, "b"]], t), K([[17.5, -60], [17.75, 44, "b"]], t)]; hablar(f, "M", t); }
  else if (t < 25.65) { const k = K([[21.8, 0], [22.0, 1, "o"], [23.2, 0.9], [23.6, 0]], t); p.rot = -14 * k; p.hair = 60 * k + 12 * Math.sin(t * 30) * k; f.wide = k > 0.3 ? 1 : 0; f.brow = -40 * k; f.mouth = k > 0.3 ? "grit" : "flat"; p.armN = [lerp(52, 150, k), lerp(-104, 14, k)]; p.armF = [lerp(-52, -96, k), lerp(104, -20, k)]; }
  else if (t < 30) { Object.assign(p, ABRAZO); f.brow = -18; f.bt = -14; f.open = 0.95; f.tL = -8; f.tR = 8; f.colorete = 0.9; f.mouth = "smile"; p.head = 8 + 3 * Math.sin(t * 3); p.rot = 3 * Math.sin(t * 3); hablar(f, "M", t, 0.7); }
  else {
    p.x = XM + 430; f.open = 0.6; f.tL = 4; f.tR = -4; f.brow = -10; f.bt = 8; f.ceja = -20; f.mouth = "smile"; f.colorete = 0.6;
    p.armN = [84 + 3 * Math.sin(t * 8), 50]; p.armF = [-52, 104]; p.head = 5 * Math.sin(t * 4.5); p.rot = 2 * Math.sin(t * 4.5);
    f.guino = en(t, 34.75, 35.15); hablar(f, "M", t, 0.8);
    if (t > 37.2) { p.x += K([[37.3, 0], [37.6, 60, "o"]], t); p.rot = K([[37.3, 0], [37.5, -11, "b"]], t); f.mouth = "smile"; }
    const h = mano(MAMA, p, 1), k = K([[33.4, 0.15], [34.3, 1, "b"]], t);
    const abre = t > 35.4 ? 1 + 0.12 * Math.sin((t - 35.4) * 11) : 1;
    p.delante = `<g transform="translate(${n(h[0] + 4)} ${n(h[1] + 6)}) rotate(36) scale(${n(0.95 * k + 0.01)})">${abanico(abre, t, 7)}</g><g transform="translate(-76 -4)"><path d="M-30-6Q-26-58 0-60Q26-58 30-6" fill="none" stroke="${INK}" stroke-width="13"/><path d="M-30-6Q-26-58 0-60Q26-58 30-6" fill="none" stroke="#f6c445" stroke-width="5"/>${t > 33.5 ? `<g transform="translate(-14 14) scale(.62)">${billete(-16)}</g><g transform="translate(14 14) scale(.62)">${billete(14)}</g>` : ""}<path d="M-44-8H44L52 52Q0 66-52 52Z" fill="#7a3fb0" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><circle cy="6" r="8" fill="#f6c445" stroke="${INK}" stroke-width="4"/></g>`;
  }
  return [p, parp(t, f, [16.2, 19.4, 26.9, 33.9, 36.3])];
}
function panaEn(t) {
  const p = pose0({ x: 185, flip: 1, armN: [40, -90], armF: [-40, 90] }), f = cara0({ lx: 44, open: 0.8, tL: 8, tR: -8, brow: 0 });
  p.head = K([[11.9, 0], [12.4, 12], [12.9, -11], [13.45, -9], [13.6, 0, "b"]], t); f.ceja = K([[11.9, 0], [12.4, -36], [13.4, -30], [13.55, 0]], t);
  if (t > 13.5) { f.open = 1; f.tL = -6; f.tR = 6; f.brow = -30; p.lift = 22 * Math.sin(Math.PI * clamp((t - 13.5) / 0.25)); }
  const k = K([[13.6, 0], [13.75, -0.4], [13.95, 1, "b"], [14.25, 1], [14.5, 0]], t);
  p.armN = [lerp(40, 82, k), lerp(-90, 6, k)]; p.armF = [lerp(-40, 40, Math.max(0, k)), lerp(90, 44, Math.max(0, k))]; p.rot = 9 * Math.max(0, k);
  if (t > 14.5) { f.open = 0.5; f.tL = 0; f.tR = 0; p.armN = [K([[14.5, 40], [14.7, 60, "b"]], t), K([[14.5, -90], [14.7, 100, "b"]], t)]; p.head = 6; }
  return [p, parp(t, f, [12.1, 14.9])];
}

/* ---------- cámara: x, y, zoom, giro, desenfoque del fondo ---------- */
function camara(t, L) {
  const x = L.p.x, q = (a, b) => clamp((t - a) / (b - a)); let c;
  if (t < 3.02) { const k = q(0, 3.02); c = [x + 235 - 5 * k, -200 - 5 * Math.sin(t * 9), 1.3 + 0.07 * k, 0, 0]; }
  else if (t < 3.86) { const k = q(3.02, 3.86); c = [x + 34, -276, lerp(2.1, 2.35, k), -3, 3]; }
  else if (t < RESB) { const k = q(3.86, RESB); c = [BXN - 10, -70, lerp(2.7, 3.1, k), 3, 5]; }
  else if (t < 6.2) c = [x + K([[RESB, 60], [5.2, 20]], t), K([[RESB, -290], [5.3, -290], [5.6, -190, "o"], [6.2, -170]], t), K([[RESB, 1.25], [5.4, 1.4], [5.6, 1.62, "o"], [6.2, 1.72]], t), K([[RESB, 0], [5.2, -5], [5.5, 0, "i"]], t), 1.6];
  else if (t < 7.65) { const k = q(6.2, 7.65); c = [x, lerp(-190, -222, k), lerp(1.55, 1.75, k), 0, 2]; }
  else if (t < 8.95) { const k = E.i(q(7.65, 8.95)); c = [x, -282, lerp(1.95, 2.55, k), lerp(0, -4, k), 3.4]; }
  else if (t < 10.1) c = [x, -285, K([[8.95, 2.3], [9.1, 2.55, "o"], [10.1, 2.75]], t), 0, 3.4];
  else if (t < 11.3) { const k = q(10.1, 11.3); c = [x, lerp(-230, -262, k), lerp(1.6, 2.0, k), 0, 3]; }
  else if (t < 13.62) { const k = q(11.3, 13.62); c = [lerp(10, -20, k), -225, lerp(1.45, 1.66, k), 0, 0]; }
  else if (t < 14.3) { const k = q(13.62, 14.3); c = [lerp(40, 0, k), -215, lerp(1.72, 1.85, k), 1.5, 0]; }
  else if (t < 15.2) { const k = q(14.3, 15.2); c = [-150, -210, lerp(2.0, 2.35, E.o(k)), -2, 2.5]; }
  else if (t < 16.45) { const k = q(15.2, 16.45); c = [XM + 131, -235, lerp(1.5, 1.64, k), 0, 2]; }
  else if (t < 17.5) { const k = q(16.45, 17.5); c = [XM + 238, -305, lerp(2.05, 2.4, k), 2, 3.4]; }
  else if (t < 18.85) { const k = q(17.5, 18.85); c = [XM + 6, lerp(-190, -205, k), lerp(1.95, 2.3, k), -2, 3]; }
  else if (t < 21.75) { const z = t < 19.86 ? lerp(1.9, 2.05, q(18.85, 19.86)) : t < 20.72 ? lerp(2.3, 2.5, q(19.86, 20.72)) : lerp(2.8, 3.25, q(20.72, 21.75)); c = [x, -288, z, t < 19.86 ? 0 : t < 20.72 ? 3 : -3, 4]; }
  else if (t < 23.45) { const k = q(21.75, 23.45); c = [XM + 135, -250, lerp(1.62, 1.72, k), K([[21.75, 0], [22, -3, "o"], [23.45, 0]], t), 2]; }
  else if (t < 25.65) { const k = q(23.45, 25.65); c = [XM, lerp(-225, -240, k), lerp(1.7, 2.2, k), 0, 3]; }
  else if (t < 27.68) { const k = q(25.65, 27.68); c = [XM + 256, -300, lerp(1.95, 2.4, k), -1.5, 3.4]; }
  else if (t < 30.0) { const k = q(27.68, 30); c = [XM, -290, lerp(2.1, 2.6, k), 1.5, 3.4]; }
  else if (t < 32.65) { const k = q(30, 32.65); c = [XM + lerp(20, -10, k), -262, lerp(1.22, 1.42, k), 0, 0]; }
  else if (t < 34.25) c = [XM + K([[32.65, 20], [33.1, 60], [34.0, 400], [34.25, 418]], t), -240, K([[32.65, 1.75], [33.5, 1.5], [34.25, 1.85]], t), 0, 2];
  else if (t < 36.6) { const k = q(34.25, 36.6); c = [XM + 402, lerp(-250, -285, k), lerp(1.85, 2.25, k), lerp(0, 2.5, k), 3.2]; }
  else if (t < 37.25) { const k = q(36.6, 37.25); c = [XM, -300, lerp(1.9, 2.3, k), -3, 3.4]; }
  else if (t < 38.4) { const k = q(37.25, 38.4); c = [XM + 290, -255, lerp(1.36, 1.46, k), 0, 1.6]; }
  else { const k = q(38.4, DUR); c = [x + 235, -200 - 5 * Math.sin((t - DUR) * 9), lerp(1.2, 1.3, k), 0, 0]; }
  const sh = (t0, a) => (t >= t0 ? a * Math.exp(-(t - t0) * 8) : 0);
  const a = sh(5.5, 34) + sh(5.8, 9) + sh(9.1, 12) + sh(10.05, 18) + sh(14.27, 9) + sh(25.14, 12) + (en(t, 8.2, 8.95) ? 5 * (t - 8.2) : 0) + (en(t, 19.9, 21.75) ? 3 * (t - 19.9) : 0) + (en(t, 21.75, 23.3) ? 9 : 0) + (en(t, 37.35, 38.2) ? 8 : 0);
  c[2] *= 1.05;
  c[0] += (a * Math.sin(t * 71)) / c[2]; c[1] += (a * Math.cos(t * 83)) / c[2];
  return c;
}

/* ---------- textos ---------- */
const HUDX = 504, borde = (w) => `stroke="${INK}" stroke-width="${w}" paint-order="stroke" stroke-linejoin="round"`;
// id: líneas, x, y, tamaño, color, quién habla, dientes
const BOCAS = {
  L1: [["¡ESPERA!"], 340, 645, 82, "#d9202e", "leo", 1], L2: [["¡ESPERAAA!"], 504, 560, 104, "#d9202e", "leo", 1], L3: [["¡AY!"], 690, 690, 120, "#d9202e", "leo", 1],
  M1: [["¿DE DÓNDE", "VIENES?"], 500, 545, 66, INK, "mama"], M2: [["¿Y CON QUIÉN?"], 480, 530, 78, INK, "mama"], M3: [["¿Y ESE PULPO?"], 504, 530, 78, INK, "fuera"],
  M4: [["AY, HIJO…", "TE QUIERO"], 440, 535, 68, "#d63d6b", "mama"], L5: [["Y yo."], 690, 590, 74, "#d9202e", "leo"],
  M5: [["TÚ HABLA, HIJO.", "TÚ HABLA."], 504, 520, 66, INK, "mama"], L6: [["¡DEVUÉLVEMELO!"], 504, 560, 88, "#d9202e", "leo", 1],
};
function globo(b, k, t, cab) {
  const [lin, x, y, tam, col, , picos] = b, W = Math.max(...lin.map((l) => l.length)) * tam * 0.265 + 48, H = lin.length * tam * 0.55 + 30;
  let d = "";
  if (picos) { const N = 30; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = i % 2 ? 1.24 : 1.02; d += (i ? "L" : "M") + n(Math.cos(a) * W * r) + " " + n(Math.sin(a) * H * 1.15 * r); } d += "Z"; }
  else d = `M${-W + 44} ${-H}H${W - 44}Q${W} ${-H} ${W} ${-H + 44}V${H - 44}Q${W} ${H} ${W - 44} ${H}H${-W + 44}Q${-W} ${H} ${-W} ${H - 44}V${-H + 44}Q${-W} ${-H} ${-W + 44} ${-H}Z`;
  const cx = clamp(cab[0] - x, -W * 0.6, W * 0.6), dx = clamp(cab[0] - x - cx, -60, 60), ty = H + 62;
  const cola = `M${n(cx - 30)} ${H * 0.6}L${n(cx + dx)} ${ty}L${n(cx + 30)} ${H * 0.6}Z`;
  const wob = Math.sin(t * (picos ? 40 : 6)) * (picos ? 1 : 0.6);
  return `<g transform="translate(${x} ${y}) rotate(${n(wob - 2)}) scale(${n(k)})"><path d="${cola}" fill="#fff" stroke="${INK}" stroke-width="22" stroke-linejoin="round"/><path d="${d}" fill="#fff" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/><path d="${cola}" fill="#fff"/>${lin.map((l, i) => `<text y="${n((i - (lin.length - 1) / 2) * tam * 1.02 + tam * 0.35)}" font-size="${tam}" text-anchor="middle" fill="${col}">${l}</text>`).join("")}</g>`;
}
function globos(t, cabs) {
  let s = "";
  for (const id in BOCAS) { const c = G[id], fin = id === "L2" ? 3.86 : c.t + c.d + (id[0] === "M" ? 0.03 : 0.1); if (en(t, c.t, fin)) s += globo(BOCAS[id], E.b(clamp((t - c.t + 0.03) / 0.16)) * (1 - E.i(clamp((t - fin + 0.08) / 0.08))), t, cabs[BOCAS[id][5]] || [900, 900]); }
  const w = G.L4.w; for (let i = 0; i < w.length; i++) { const a = w[i][1], b = i + 1 < w.length ? w[i + 1][1] : G.L4.t + G.L4.d + 0.12; if (en(t, a, b)) s += globo([[w[i][0].toUpperCase()], 504, 600, 150, "#d9202e", "leo", 1], lerp(0.8, 1.06, E.o(clamp((t - a) / 0.09))), t, cabs.leo); }
  return s;
}
/* Subtítulos del narrador, por grupos cortos y con la palabra que suena en amarillo. */
const SUBS = GUION.filter((c) => c.q === "N").flatMap((c) => {
  const gr = []; let g = [];
  c.w.forEach((p, i) => { g.push(p); const sig = c.w[i + 1]; if (!sig || /[.,…!?]$/.test(p[0]) || (g.map((q) => q[0]).join(" ") + " " + sig[0]).length > 17) { gr.push(g); g = []; } });
  return gr.map((q, i) => ({ q, a: q[0][1] - 0.04, b: i + 1 < gr.length ? gr[i + 1][0][1] - 0.04 : c.t + c.d + 0.12 }));
});
function subtitulo(t) {
  const g = SUBS.find((x) => en(t, x.a, x.b)); if (!g) return "";
  const act = g.q.filter((w) => t >= w[1] - 0.04).length - 1, k = lerp(0.86, 1, E.b(clamp((t - g.a) / 0.13)));
  return `<g transform="translate(504 1222) scale(${n(k)})"><text font-size="86" text-anchor="middle" fill="#fff" ${borde(22)}>${g.q.map((w, i) => `<tspan fill="${i === act ? "#ffd735" : "#fff"}">${w[0].toUpperCase()}</tspan>`).join(" ")}</text></g>`;
}
function marcador(t) {
  let dinero = SALDO, golpe = -9; for (const g of GASTOS) if (t >= g) { dinero--; golpe = g; }
  const k = clamp((t - golpe) / 0.4), pop = k < 1 ? 1 + 0.2 * Math.sin(Math.PI * k) : 1, j = k < 1 ? 12 * (1 - k) * Math.sin(t * 90) : 0;
  const col = k < 1 ? "#ff4b55" : dinero > 4 ? "#35d07f" : dinero > 0 ? "#ffb02e" : "#ff4b55";
  const z = K([[2.8, 0], [3.0, 1]], t), y = lerp(456, 362, z);
  let s = z < 1 ? `<g opacity="${n(1 - z)}" transform="translate(504 374) rotate(-1)"><text font-size="80" text-anchor="middle" fill="#ffd735" ${borde(22)}>CADA PALABRA = −1 €</text></g>` : "";
  s += `<g transform="translate(${n(HUDX + j)} ${n(y)}) scale(${n(pop * 1.18)})"><rect x="-150" y="-50" width="300" height="100" rx="50" fill="#1b1238" stroke="${col}" stroke-width="8"/><circle cx="-92" r="33" fill="#ffc928" stroke="#a86a00" stroke-width="6"/><text x="-92" y="14" font-size="40" text-anchor="middle" fill="#7a4a00">€</text><text x="38" y="25" font-size="72" text-anchor="middle" fill="#fff">${dinero} €</text></g>`;
  const frase = GUION.find((c) => c.q === "L" && golpe >= c.t && golpe < c.t + c.d + 0.2), q = (t - golpe) / 0.75; // lo que lleva gastado en esta frase
  if (frase && q < 1) s += `<text x="${HUDX + 278}" y="${n(y + 34 - 46 * E.o(q))}" font-size="84" text-anchor="middle" fill="#ff4b55" ${borde(18)} opacity="${n(1 - q ** 3)}">−${GASTOS.filter((g) => g >= frase.t && g <= golpe).length} €</text>`;
  return s;
}

/* ---------- efectos ---------- */
function platano(t) {
  const k = clamp((t - RESB) / 0.9), x = BXN + 26 + (t > RESB ? -430 * E.o(k) : 0), y = t > RESB ? -315 * Math.sin(Math.PI * k) : 0;
  return `<g transform="translate(${n(x)} ${n(y - 3)}) rotate(${n(t > RESB ? -560 * E.o(k) : 0)}) scale(1.05)"><path d="M-6-38Q-14-20-46-2Q-52 6-38 6Q-14 2-2-14Q0 4 12 10Q22 10 18 0Q12-12 12-20Q26-6 46-2Q58-4 50-12Q24-22 8-40Z" fill="#ffd735" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M-8-38l2-14h12l3 13Z" fill="#7a5320" stroke="${INK}" stroke-width="5"/></g>`;
}
function pasos(t, u) { let s = ""; for (let i = Math.floor(u * 2 * F) - 3; i <= u * 2 * F; i++) { const t0 = (i + 0.25) / (2 * F), k = (u - t0) / 0.32; if (k > 0 && k < 1 && t0 < RESB) s += `<circle cx="${n(t0 * VR - 20 - 46 * k)}" cy="${n(-6 - 26 * k)}" r="${n(17 * (1 - k * 0.5))}" fill="#fff4e6" opacity="${n(0.8 * (1 - k))}"/>`; } return s; }
function salpicon(t) {
  if (!en(t, 9.95, 11.0)) return ""; const u = t - 9.95 + 9.1, top = K([[9.1, 2100], [9.28, 150, "o"], [9.38, 130], [9.85, 2300, "i"]], u); let s = "";
  for (let i = 0; i < 24; i++) { const x = (i * 197) % 1080, v = 1000 + ((i * 131) % 700), k = u - 9.16; if (k > 0) s += `<circle cx="${n(x + ((i % 5) - 2) * 110 * k)}" cy="${n(1750 - v * 2.6 * k + 3600 * k * k)}" r="${14 + ((i * 7) % 22)}" fill="#bfe6ff" stroke="${INK}" stroke-width="6"/>`; }
  const capa = (o, col, sd) => { let d = "M-80 2400"; for (let i = 0; i <= 14; i++) { const x = -80 + i * 90, y = top + o + 105 * Math.sin(i * 1.7 + sd + t * 6) + 60 * Math.sin(i * 0.8 + sd * 2); d += i ? `Q${x - 45} ${n(y - 80)} ${x} ${n(y)}` : `L${x} ${n(y)}`; } return `<path d="${d}L1200 2400Z" fill="${col}" stroke="${INK}" stroke-width="8"/>`; };
  s += capa(-80, "#d9f1ff", 1) + capa(70, "#8fcdf2", 2.4) + capa(330, "#5fa9df", 4);
  for (let i = 0; i < 12; i++) s += `<path d="M${(i * 233) % 1060} ${n(top + 620 + ((i * 167) % 800))}q16 ${90 + (i % 4) * 30} -6 ${190 + (i % 3) * 60}" stroke="#d9f1ff" stroke-width="${10 + (i % 3) * 6}" stroke-linecap="round" fill="none" opacity=".75"/>`;
  return s;
}
function rayas(t) { let s = ""; if (t < 3.86 || t >= 38.4) { const u = t >= 38.4 ? t - DUR : t; for (let i = 0; i < 9; i++) { const v = 2600 + i * 170, x = 1500 - ((((u * v + i * 577) % 2100) + 2100) % 2100); s += `<rect x="${n(x)}" y="${480 + ((i * 173) % 640)}" width="${200 + ((i * 91) % 240)}" height="6" rx="3" fill="#fff" opacity=".5"/>`; } } return s; }
/* Grito: rayos detrás de Leo */
function rayos(t, x, y) { let s = ""; for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2 + Math.floor(t * 14) * 0.13, r = 210 + 40 * ((i * 7 + Math.floor(t * 14)) % 3); s += `<path d="M${n(x + r * Math.cos(a))} ${n(y + r * Math.sin(a))}L${n(x + 1500 * Math.cos(a - 0.035))} ${n(y + 1500 * Math.sin(a - 0.035))}L${n(x + 1500 * Math.cos(a + 0.035))} ${n(y + 1500 * Math.sin(a + 0.035))}Z" fill="#fff" opacity=".5"/>`; } return s; }
function corazones(t) { let s = ""; for (let i = 0; i < 6; i++) { const q = (t - 25.8 - i * 0.24) / 1.3; if (q > 0 && q < 1) s += `<path transform="translate(${n(XM + 262 + [-120, 118, -84, 130, -132, 92][i] + 10 * Math.sin(q * 9 + i))} ${n(-230 - 130 * q)}) scale(${n(0.9 * E.b(clamp(q * 4)) * (1 - q ** 4))})" d="M0 22Q-34-4-24-20Q-12-34 0-16Q12-34 24-20Q34-4 0 22Z" fill="#ff4b7d" stroke="${INK}" stroke-width="5"/>`; } return s; }
function monedas(t) {
  let s = ""; if (!en(t, 32.8, 35)) return s;
  for (let i = 0; i < 12; i++) { const k = (t - 32.95 - i * 0.085) / 0.72; if (k > 0 && k < 1) { const x = lerp(XM + 40, XM + 500, k), y = lerp(-90, -95, k) - (230 + (i % 4) * 34) * 4 * k * (1 - k) * 0.8; s += `<g transform="translate(${n(x)} ${n(y)}) scale(${n(Math.max(0.15, Math.abs(Math.cos(t * 13 + i))))} 1)"><circle r="22" fill="#ffc928" stroke="${INK}" stroke-width="6"/><text y="10" font-size="28" text-anchor="middle" fill="#7a4a00">€</text></g>`; } }
  return s;
}
function chorro(t) { if (!en(t, 25.05, 25.3)) return ""; const k = E.o(clamp((t - 25.05) / 0.1)), o = 1 - clamp((t - 25.18) / 0.12); return `<path d="M${XM - 6} -142Q${XM - 40 * k} ${n(-142 - 70 * k)} ${XM - 44 * k} ${n(-142 - 165 * k)}Q${XM} ${n(-142 - 190 * k)} ${XM + 44 * k} ${n(-142 - 165 * k)}Q${XM + 40 * k} ${n(-142 - 70 * k)} ${XM + 6} -142Z" fill="#6a48e0" stroke="${INK}" stroke-width="5" opacity="${n(o)}"/>`; }
/* Lo que entiende el panadero */
function idea(t) {
  if (!en(t, 12.55, 13.75)) return ""; const k = E.b(clamp((t - 12.55) / 0.2)) * (1 - E.i(clamp((t - 13.65) / 0.1))), ya = t > 13.45;
  return `<g transform="translate(178 -490) scale(${n(k * 0.92)})"><circle cx="20" cy="106" r="11" fill="#fff" stroke="${INK}" stroke-width="6"/><circle cx="6" cy="82" r="17" fill="#fff" stroke="${INK}" stroke-width="6"/><path d="M-84 34Q-122 0-86-32Q-70-80-16-66Q30-92 62-54Q112-42 92 4Q100 50 42 50Q0 76-34 50Q-66 60-84 34Z" fill="#fff" stroke="${INK}" stroke-width="8"/>${ya ? `<g transform="translate(0 16) scale(.62)">${pulpo(t, { ojo: 1, largo: 0.7 })}</g>` : `<text y="34" font-size="96" text-anchor="middle" fill="${INK}">?</text>`}</g>`;
}

/* ---------- montaje ---------- */
const $ = (id) => document.getElementById(id);
$("far").innerHTML = (() => { let s = ""; for (let i = -6; i < 14; i++) s += `<g transform="translate(${i * 620 + 90} ${-900 - (i & 1) * 130})" fill="#fff" opacity=".9"><ellipse rx="120" ry="34"/><circle cx="-36" cy="-24" r="42"/><circle cx="30" cy="-30" r="54"/></g>`; return s; })();
$("blds").innerHTML = buildings() + trees(); $("gnd").innerHTML = ground(); $("pan").innerHTML = panaderia();
function render(t) {
  t = clamp(t, 0, DUR - 0.001);
  const pan = en(t, 11.3, 15.2), u = t >= 38.4 ? t - DUR : t, corre = t < 3.86 || t >= 38.4;
  const L = persona(LEO, t, ...leoEn(t)), mm = mamaEn(t), M = mm && persona(MAMA, t, ...mm), B = pan ? persona(PANA, t, ...panaEn(t)) : null;
  const c = camara(t, L), m = (k) => `translate(540 975) rotate(${n(c[3])}) scale(${n(c[2])}) translate(${n(-c[0] * k)} ${n(-c[1])})`;
  $("far").setAttribute("transform", m(0.25));
  for (const id of ["blds", "gnd", "pan", "mid", "act"]) $(id).setAttribute("transform", m(1));
  for (const id of ["far", "blds", "gnd"]) $(id).style.display = pan ? "none" : ""; $("pan").style.display = pan ? "" : "none";
  $("bgblur").style.filter = c[4] > 2 ? `blur(${c[4]}px)` : "none";
  const cx = K([[9.55, BXN - 900], [10.4, BXN + 1900, "l"]], t);
  $("mid").innerHTML = (corre ? bus(VR * u + 330 + 55 * u * u, u, pasajera(u)) : "") + (en(t, 9.55, 10.4) ? car(cx) : "") + (en(t, 30, 32.65) ? bus(XM - 440 + 12 * (t - 30), t, "", 1) : "");
  const bas = (p) => p.shadow;
  let a = (corre ? pasos(t, u) : "") + (en(t, 0, 5.8) ? platano(t) : "");
  if (pan) a += B.svg + MOSTRADOR + bas(L) + L.svg + (en(t, 13.72, 14.25) ? `<g transform="translate(${n(K([[13.72, 60], [13.95, 30], [14.25, -140, "i"]], t))} ${n(K([[13.72, -120], [13.95, -205, "b"], [14.25, -150]], t))}) scale(.8)">${pulpo(t, { ojo: 1, mira: -1 })}</g>` : "") + idea(t);
  else a += bas(L) + (M ? bas(M) : "") + dust(t, 5.48, L.p.x - 60, 1.15) + dust(t, 7.25, L.p.x, 0.6) + (M ? M.svg : "") + L.svg + corazones(t) + monedas(t) + chorro(t) + (en(t, 10.3, 11.3) ? `<ellipse cx="${n(L.p.x)}" cy="14" rx="150" ry="16" fill="#8fcdf2" opacity=".55"/>` : "");
  $("act").innerHTML = a;
  const pan2 = (h) => { const r = rad(c[3]), x = (h[0] - c[0]) * c[2], y = (h[1] - c[1]) * c[2]; return [540 + x * Math.cos(r) - y * Math.sin(r), 975 + x * Math.sin(r) + y * Math.cos(r)]; };
  const cab = { leo: pan2(L.cab), mama: M && pan2(M.cab) };
  $("scr").innerHTML = rayas(t) + (en(t, 21.8, 23.35) || en(t, 37.35, 38.25) ? rayos(t, ...cab.leo) : "") + salpicon(t) + globos(t, cab) + subtitulo(t) + marcador(t);
  $("flash").setAttribute("opacity", n(en(t, 5.5, 5.62) ? 0.55 * (1 - (t - 5.5) / 0.12) : 0));
}
