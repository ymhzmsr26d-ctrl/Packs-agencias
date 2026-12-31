/* Personajes: el muñeco articulado de Leo (de ../escena.js) y los que comparten su esqueleto. */
const INK = "#241650";
const rad = (d) => (d * Math.PI) / 180, lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const E = {
  l: (k) => k, io: (k) => k * k * (3 - 2 * k), o: (k) => 1 - (1 - k) ** 3, i: (k) => k ** 3,
  b: (k) => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; }, h: () => 0,
};
function K(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) {
    const [a, va] = keys[i - 1], [b, vb, e] = keys[i];
    return lerp(va, vb, E[e || "io"]((t - a) / (b - a)));
  }
  return keys[keys.length - 1][1];
}
const n = (v) => v.toFixed(2);
const SLIP = 3.05, LAND = 4.35, V = 950, F = 2.9; // tiempos de la caída original (reloj "u")

/* ---------- pose ---------- */
function poseCaida(t) {
  const p = {};
  p.x = K([[0, 0], [SLIP, SLIP * V, "l"], [LAND, SLIP * V + 430, "o"], [4.75, SLIP * V + 500, "o"], [5.7, SLIP * V + 500], [6.15, SLIP * V + 520]], t);
  const run = t < SLIP;
  const ph = t * F * Math.PI * 2;
  p.head = 0; p.hair = 0; p.sx = p.sy = 1; p.puff = 0; p.shake = 0; p.lift = 0;
  if (run) {
    p.rot = 13 + 2 * Math.sin(ph * 2);
    const leg = (o) => {
      const s = Math.sin(ph + o), c = Math.cos(ph + o);
      return [52 * s + 10 + p.rot, 22 + 78 * clamp(0.25 + 0.75 * c) * 1 + (s < 0 ? 14 : 0)];
    };
    p.legF = leg(Math.PI); p.legN = leg(0);
    const arm = (o) => { const s = Math.sin(ph + o - 0.25); return [58 * s + p.rot * 0.6, 88 + 18 * s]; };
    p.armF = arm(0); p.armN = arm(Math.PI);
    p.lift = 26 * Math.max(0, Math.sin(ph * 2 + 0.9)) ;
    p.auto = true; p.side = 1;
    p.head = -9 - 3 * Math.sin(ph * 2 + 0.7);
    p.hair = -34 - 10 * Math.sin(ph * 2 + 1.6);
    p.sy = 1 + 0.035 * Math.sin(ph * 2 + 1.2); p.sx = 2 - p.sy;
  } else {
    p.side = K([[SLIP, 1], [5.4, 1], [6.1, 0]], t);
    p.rot = K([[SLIP, 13], [3.2, -18, "l"], [3.5, -78, "o"], [4.1, -96, "l"], [LAND, -72, "i"], [4.5, -80, "o"], [4.65, -72], [4.95, -72], [5.4, -4, "io"], [5.72, 20], [5.98, -5, "o"], [6.2, 0]], t);
    p.hip = K([[SLIP, 118], [3.2, 170, "o"], [3.5, 300, "o"], [3.85, 330], [4.1, 300, "i"], [LAND, 52, "i"], [4.5, 94, "o"], [4.65, 52, "i"], [4.95, 52], [5.3, 44]], t);
    p.auto = t > 5.3; p.floor = t > 4.95;
    const fl = Math.sin(t * 21) * K([[SLIP, 0], [3.3, 1], [4.2, 1], [LAND, 0]], t);
    p.legN = [K([[SLIP, 40], [3.2, 78, "l"], [3.5, 60], [4.1, 34], [LAND, 62, "i"], [4.5, 88, "o"], [4.7, 34], [4.95, 30], [5.4, 88], [5.72, 104], [5.95, 4, "o"], [6.2, -7]], t) + 14 * fl,
              K([[SLIP, 30], [3.2, 8], [3.5, 34], [4.1, 20], [LAND, 12], [4.7, 26], [4.95, 26], [5.4, 24], [5.72, 128], [5.95, 5, "o"], [6.2, 2]], t) + 12 * fl];
    p.legF = [K([[SLIP, -30], [3.2, 30, "l"], [3.5, 96], [4.1, 66], [LAND, 40, "i"], [4.55, 62, "o"], [4.75, 18], [4.95, 16], [5.4, 78], [5.72, 96], [5.95, -4, "o"], [6.2, 7]], t) - 16 * fl,
              K([[SLIP, 70], [3.5, 56], [4.1, 40], [LAND, 10], [4.75, 14], [4.95, 14], [5.4, 14], [5.72, 122], [5.95, 5, "o"], [6.2, 2]], t) - 14 * fl];
    p.armN = [K([[SLIP, -50], [3.2, 80], [3.5, 104], [4.1, 96], [LAND, 62, "i"], [4.55, 108, "o"], [4.8, 74], [4.95, 72], [5.35, 40], [5.72, 62], [5.95, 60, "o"], [6.3, 24]], t) + 30 * fl,
              K([[SLIP, 80], [3.5, 26], [4.95, 10], [5.35, 40], [5.72, 30], [6.3, 14]], t) + 14 * fl];
    p.armF = [K([[SLIP, 60], [3.2, -80], [3.5, -120], [4.1, -146], [LAND, -108, "i"], [4.55, -140, "o"], [4.8, -84], [4.95, -80], [5.35, -34], [5.72, -58], [5.95, -60, "o"], [6.3, -24]], t) - 30 * fl,
              K([[SLIP, 90], [3.5, -20], [4.95, -8], [5.35, -20], [5.72, -26], [6.3, -14]], t) - 14 * fl];
    p.head = K([[SLIP, -9], [3.3, 22], [4.1, 12], [LAND, -14, "i"], [4.5, 26, "o"], [4.7, 8], [5.4, 2], [5.72, 14], [5.98, -8, "o"], [6.2, 0], [6.9, -3], [7.35, -11, "o"], [7.62, -11], [7.78, 5, "o"], [7.95, 0]], t);
    p.hair = K([[SLIP, -40], [3.3, 46, "o"], [4.0, 26], [LAND, 60, "i"], [4.55, -42, "o"], [4.8, 8], [5.0, 0], [5.4, -26], [5.72, 20], [6.0, -20], [6.25, 5], [6.5, 0]], t);
    if (t > LAND - 0.02 && t < 4.75) { p.sy = K([[LAND - 0.02, 1], [LAND + 0.05, 0.72, "o"], [4.5, 1.1, "o"], [4.62, 1], [4.67, 0.88, "o"], [4.75, 1]], t); p.sx = 2 - p.sy; }
    if (t > 5.6 && t < 6.45) { p.sy = K([[5.6, 1], [5.72, 0.88], [5.92, 1.13, "o"], [6.1, 0.92], [6.28, 1.03], [6.45, 1]], t); p.sx = 2 - p.sy; }
    p.lift = K([[5.72, 0], [5.92, 46, "o"], [6.08, 0, "i"]], t);
    // rabia: coge aire
    p.puff = K([[6.35, 0], [6.9, 0.5], [7.4, 1, "o"], [7.66, 1], [7.84, 0.25, "o"], [8.6, 0.45], [9.0, 0.15], [9.6, 0.05]], t);
    if (t > 6.5 && t < 9.1) p.shake = K([[6.5, 0], [7.4, 1], [7.66, 1], [7.9, 0.75], [8.7, 0.45], [9.1, 0]], t);
    if (t > 6.4) p.sy *= 1 + 0.05 * p.puff + K([[7.64, 0], [7.8, -0.07, "o"], [8.0, 0]], t);
    if (t > 6.3) {
      const k = K([[6.3, 0], [6.8, 1], [7.4, 1.5], [10.3, 1.5], [10.62, -0.35, "o"], [10.8, 0]], t);
      p.armN[0] += 16 * k; p.armN[1] = lerp(14, 52, clamp(k)); p.armF[0] -= 16 * k; p.armF[1] = -lerp(14, 52, clamp(k));
      p.armN[1] *= -1 * 0 + 1;
    }
    p.ik = K([[7.6, 0], [7.78, 1, "o"], [10.3, 1], [10.55, 0, "io"]], t);
    if (t > 9.95) p.sy *= 1 - 0.02 * Math.sin((t - 9.95) * 2.6);
  }
  p.fist = t > 5.6 && t < 7.62;
  return p;
}

/* ---------- cara ---------- */
function caraCaida(t) {
  const f = { lx: 0, ly: 0, tL: 22, tR: -16, open: 1, wide: 0, mouth: "smile", m: 0, red: 0, brow: 0, bt: 0, wet: 0, sweat: 0, vein: 0 };
  f.lx = K([[0, 62], [SLIP, 62], [3.3, 20], [5.3, 20], [6.1, 0], [7.42, 0], [7.52, 34, "o"], [8.7, 30], [8.95, -34, "o"], [9.6, 0]], t);
  f.ly = K([[0, 0], [7.42, 0], [7.52, -26, "o"], [8.6, -22], [8.95, 0]], t);
  if (t < SLIP) {
    const a = (t > 0.35 && t < 0.95) || (t > 1.75 && t < 2.6);
    f.mouth = a ? "shout" : "grit"; f.m = a ? 0.72 + 0.28 * Math.sin(t * 34) : 0; f.tL = 16; f.tR = -20; f.brow = a ? -16 : 4; f.sweat = 1;
  } else if (t < LAND) { f.wide = 1; f.mouth = "shout"; f.m = 0.8 + 0.15 * Math.sin(t * 26); f.brow = -46; f.bt = -16; f.sweat = 1; }
  else if (t < 5.0) { f.open = 0.02; f.tL = 24; f.tR = -24; f.mouth = t < 4.85 ? "shout" : "grit"; f.m = 0.6; f.brow = 14; }
  else if (t < 7.45) {
    f.tL = K([[5, 24], [5.3, 4], [5.9, 14], [6.6, 27]], t); f.tR = -f.tL; f.open = K([[5, 0.05], [5.2, 0.55, "o"], [6, 0.8]], t);
    f.mouth = t > 7.0 ? "shout" : "grit"; f.m = K([[7.0, 0.15], [7.35, 1.25, "o"]], t); f.brow = K([[5, 0], [6.6, 18], [7.3, 10]], t); f.bt = K([[6, 0], [6.8, 14]], t);
    f.red = K([[6.2, 0], [7.3, 1]], t); f.vein = K([[6.55, 0], [6.75, 1, "b"]], t);
  } else if (t < 9.3) {
    f.wide = 1; f.mouth = "shout"; f.m = K([[7.45, 1.25], [7.75, 0.3]], t); f.red = K([[7.45, 1], [8.0, 0.75], [9.0, 0.35]], t); f.brow = -40; f.bt = -14; f.sweat = 1; f.vein = K([[7.7, 1], [7.85, 0]], t);
  } else {
    f.wet = 1; f.tL = 0; f.tR = 0; f.open = 0.42 + (t > 10.45 && t < 10.75 ? 0.0 : 0); f.mouth = "flat"; f.brow = 22;
    f.twitch = t > 10.35 && t < 11.0 ? 0.5 + 0.5 * Math.sin((t - 10.35) * 48) : 0;
  }
  const blink = (a) => Math.abs(t - a) < 0.07;
  if (blink(6.25) || blink(10.1)) f.open = 0.02;
  return f;
}

const HAIR = [[85,320],[150,305],[90,210],[185,220],[175,88],[265,160],[300,0],[370,135],[435,-15],[487,148],[580,40],[577,185],[682,142],[632,258],[718,268],[650,345],[700,388],[640,425],[590,295],[530,310],[475,255],[395,293],[330,245],[262,295],[210,265],[145,400]];
function hairPts(h, wet) {
  return HAIR.map(([x, y], i) => {
    if (i < 18) {
      x += (h * (330 - y)) / 200;
      if (wet) { const tip = [0,2,4,6,8,10,12,14,16].includes(i); if (y < 260) y = 215 + (y - 215) * 0.32; if (tip && (i <= 2 || i >= 12)) { y += 110; x += i <= 2 ? 34 : -34; } }
    } else if (wet && [19, 21, 23].includes(i)) { y += 62; }
    return n(x) + "," + n(y);
  }).join(" ");
}
function eye(id, cx, cy, tilt, open, f) {
  if (f.wide) {
    return `<circle cx="${cx}" cy="${cy - 8}" r="66" fill="#fff" stroke="${INK}" stroke-width="13"/><circle cx="${n(cx + f.lx * 0.5)}" cy="${n(cy - 8 + f.ly * 0.75)}" r="19" fill="#2b1d63"/><circle cx="${n(cx + f.lx * 0.5 - 6)}" cy="${n(cy - 15 + f.ly * 0.75)}" r="6" fill="#fff"/>`;
  }
  const ly = cy + 40 - 82 * open;
  let s = "";
  if (open > 0.12) s = `<clipPath id="${id}"><rect x="-90" y="0" width="180" height="170" transform="translate(${cx} ${n(ly)}) rotate(${n(tilt)})"/></clipPath><g clip-path="url(#${id})"><ellipse cx="${cx}" cy="${cy}" rx="35" ry="45" fill="url(#pup)"/><ellipse cx="${cx - 10}" cy="${cy + 8}" rx="8" ry="10" fill="#cfc6ff"/><ellipse cx="${cx + 10}" cy="${cy - 22}" rx="12" ry="15" fill="#fff"/></g>`;
  return s + `<line x1="-66" x2="66" y1="0" y2="0" transform="translate(${cx} ${n(ly)}) rotate(${n(tilt)})" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>`;
}
function mouth(f) {
  const x = 418, y = 512;
  if (f.mouth === "smile") return `<path d="M380 508Q425 528 462 492" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>`;
  if (f.mouth === "flat") return `<path d="M385 512L452 508" stroke="${INK}" stroke-width="12" stroke-linecap="round"/>`;
  if (f.mouth === "grit") return `<path d="M358 497Q418 482 478 497Q490 520 476 538Q418 526 360 538Q346 518 358 497Z" fill="#fff" stroke="${INK}" stroke-width="11" stroke-linejoin="round"/><path d="M388 492V531M418 489V529M448 492V531M352 515H484" stroke="${INK}" stroke-width="5"/>`;
  const o = Math.max(0.12, f.m), w = 56 + 14 * o, h = 92 * o, yt = y - 26 - 8 * o, yb = yt + h;
  const d = `M${n(x - w)} ${n(yb)}Q${n(x - w * 0.86)} ${n(yt)} ${x} ${n(yt)}Q${n(x + w * 0.86)} ${n(yt)} ${n(x + w)} ${n(yb)}Q${x} ${n(yb + 26 * o)} ${n(x - w)} ${n(yb)}Z`;
  return `<clipPath id="${f.id}mo"><path d="${d}"/></clipPath><g clip-path="url(#${f.id}mo)"><rect x="300" y="400" width="240" height="280" fill="#6d1230"/><ellipse cx="${x}" cy="${n(yb + 16 * o)}" rx="44" ry="${n(30 * o + 4)}" fill="#f0697d"/><rect x="${x - 80}" y="${n(yt - 10)}" width="160" height="${n(12 + 18 * o)}" fill="#fff"/></g><path d="${d}" fill="none" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>`;
}
function head(t, p, f) {
  const lx = f.lx, ly = f.ly * 0.6;
  const tw = (f.twitch || 0) * 7;
  const hp = hairPts(p.hair, f.wet);
  const dr = (x, y, s) => `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" d="M0-26Q22 6 12 18A16 16 0 0 1-12 18Q-22 6 0-26Z" fill="#9fdcff" stroke="${INK}" stroke-width="8"/>`;
  let sweat = "";
  if (f.sweat) for (let i = 0; i < 3; i++) {
    const k = (t * 1.7 + i / 3) % 1, run = f.sweat === 2;
    sweat += `<g opacity="${n(1 - k)}">${dr(run ? 150 - k * 230 : (i % 2 ? 690 + k * 80 : 110 - k * 80), run ? 260 + i * 60 - k * 40 : 250 + i * 45 + k * 130, 1.25)}</g>`;
  }
  let drips = "";
  if (f.wet) for (let i = 0; i < 5; i++) { const k = (t * 0.95 + i * 0.37) % 1; drips += dr([140, 262, 395, 530, 655][i], [430, 370, 370, 385, 480][i] + k * k * 420, 0.8 * (1 - k * 0.4)); }
  return `<ellipse cx="${n(152 - lx * 0.5)}" cy="425" rx="42" ry="50" fill="url(#skin)" stroke="${INK}" stroke-width="13"/><path d="M${n(136 - lx * 0.5)} 405q26 0 20 38" fill="none" stroke="#cf7f56" stroke-width="8" stroke-linecap="round"/>
  <ellipse cx="${n(648 - lx * 0.5)}" cy="432" rx="42" ry="50" fill="url(#skin)" stroke="${INK}" stroke-width="13"/><path d="M${n(664 - lx * 0.5)} 412q-26 0-20 38" fill="none" stroke="#cf7f56" stroke-width="8" stroke-linecap="round"/>
  <path d="M165 380Q170 610 400 612Q632 610 634 380Q630 190 400 185Q170 190 165 380Z" fill="url(#skin)"/>
  <path d="M590 230Q640 420 440 610Q632 600 634 380Q630 280 590 230Z" fill="#f3b9a5" opacity=".45"/>
  <path d="M165 380Q170 610 400 612Q632 610 634 380Q630 190 400 185Q170 190 165 380Z" fill="url(#redg)" opacity="${n(f.red * 0.85)}"/>
  <path d="M165 380Q170 610 400 612Q632 610 634 380Q630 190 400 185Q170 190 165 380Z" fill="none" stroke="${INK}" stroke-width="15"/>
  <g transform="translate(${n(lx)} ${n(ly)})">
    ${eye(f.id + "eL", 312, 415, f.tL, f.open, f)}${eye(f.id + "eR", 488, 418, f.tR, f.open + tw * -0.03, f)}
    <path d="M394 446q16 12 2 24" fill="none" stroke="#6d4a6c" stroke-width="8" stroke-linecap="round"/>
    ${mouth(f)}
    <g transform="translate(${n(556 - Math.max(0, lx) * 0.3)} 497) rotate(-30)"><rect x="-50" y="-22" width="100" height="44" rx="22" fill="#e7a266" stroke="${INK}" stroke-width="10"/><rect x="-18" y="-17" width="36" height="34" fill="#f7cf9c"/></g>
  </g>
  <polygon points="${hp}" fill="url(#hairg)" stroke="${INK}" stroke-width="15" stroke-linejoin="round"/>
  ${f.wet ? "" : `<path d="M${n(200 + p.hair * 0.9)} 190L${n(300 + p.hair * 1.55)} 30L${n(362 + p.hair)} 150L${n(430 + p.hair * 1.55)} 20L${n(452 + p.hair)} 140L330 205Z" fill="#a4794f" opacity=".55"/>`}
  <g transform="translate(${n(lx * 0.9)} ${n(f.brow + ly)})"><path transform="rotate(${n(f.bt)} 312 300)" d="M256 322Q300 262 358 266L368 302Q305 290 256 322Z" fill="#33211c"/><path transform="rotate(${n(-f.bt)} 498 240)" d="M550 ${322 - 36}Q506 ${262 - 36} 448 ${266 - 36}L440 ${302 - 36}Q500 ${290 - 36} 550 ${322 - 36}Z" fill="#33211c"/></g>
  ${f.vein ? `<g transform="translate(590 215) scale(${n(1.25 * f.vein)})" fill="none" stroke="#e3202f" stroke-width="14" stroke-linecap="round"><path d="M-12-34Q-10-12-34-12M12-34Q10-12 34-12M-12 34Q-10 12-34 12M12 34Q10 12 34 12"/></g>` : ""}
  ${sweat}${drips}`;
}

/* ---------- cuerpo ---------- */
let CUR;
const limb = (pts, w, col) => { const d = "M" + pts.map((q) => n(q[0]) + " " + n(q[1])).join("L"); return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 11}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; };
const at = (j, L, a) => [j[0] + L * Math.sin(rad(a)), j[1] + L * Math.cos(rad(a))];
const T1 = 48, T2 = 46, A1 = 56, A2 = 50;
function legPts(j, L) { const k = at(j, T1, L[0]), a = at(k, T2, L[0] - L[1]); return [j, k, a, L[0] - L[1]]; }
function leg(j, L, dark) {
  const [h, k, a, sh] = legPts(j, L);
  return limb([h, k, a], 33, dark ? CUR.pierna[1] : CUR.pierna[0]) + `<g transform="translate(${n(a[0])} ${n(a[1])}) rotate(${n(-sh)})"><path d="M-20-9Q-22 18-18 19H34Q46 18 40 4Q30-8 14-10Z" fill="${dark ? "#c3c6d6" : "#eceef6"}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M-18 11H40" stroke="#9aa0bb" stroke-width="4"/></g>`;
}
function hand(x, y, a, fist, flip) {
  let s = `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(-a)}) scale(${flip ? -1 : 1} 1)">`;
  if (fist) return s + `<rect x="-20" y="-14" width="40" height="38" rx="16" fill="#fff1e4" stroke="${INK}" stroke-width="6"/><path d="M-7 12V23M5 12V23M-14 4Q0 10 14 2" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
  const fs = [[-13, 26, -22], [-4, 31, -6], [6, 30, 8], [14, 24, 24]].map(([fx, l, r]) => `<g transform="translate(${fx} 8) rotate(${-r})"><path d="M0 0V${l}" stroke="${INK}" stroke-width="17" stroke-linecap="round"/></g>`).join("");
  const fi = [[-13, 26, -22], [-4, 31, -6], [6, 30, 8], [14, 24, 24]].map(([fx, l, r]) => `<g transform="translate(${fx} 8) rotate(${-r})"><path d="M0 0V${l}" stroke="#fff1e4" stroke-width="9" stroke-linecap="round"/></g>`).join("");
  return s + `<path d="M14-2L31 9" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>` + fs + `<circle r="19" cy="2" fill="#fff1e4" stroke="${INK}" stroke-width="6"/><path d="M14-2L31 9" stroke="#fff1e4" stroke-width="10" stroke-linecap="round"/>` + fi + `</g>`;
}
function arm(sh, A, target, ik, sign, dark, fist) {
  let el = at(sh, A1, A[0]), ha = at(el, A2, A[0] + A[1]), ang = A[0] + A[1];
  if (ik > 0.01) {
    el = [lerp(el[0], sh[0] + sign * 25, ik), lerp(el[1], sh[1] + 36, ik)];
    ha = [lerp(ha[0], target[0], ik), lerp(ha[1], target[1], ik)]; ang = lerp(ang, sign > 0 ? -104 : 104, clamp(ik));
  }
  const w = [lerp(el[0], ha[0], 0.78), lerp(el[1], ha[1], 0.78)];
  return limb([sh, el, w], 33, dark ? CUR.manga[1] : CUR.manga[0]) + `<g transform="translate(${n(w[0])} ${n(w[1])}) rotate(${n((-Math.atan2(ha[0] - el[0], ha[1] - el[1]) * 180) / Math.PI)})"><rect x="-20" y="-7" width="40" height="14" rx="6" fill="${CUR.puno}" stroke="${INK}" stroke-width="5"/></g>` + hand(ha[0], ha[1], ang, fist, sign < 0);
}
function hipHeight(p) {
  let m = 0;
  for (const L of [p.legF, p.legN]) { const a = L[0] - p.rot, b = L[0] - L[1] - p.rot; m = Math.max(m, T1 * Math.cos(rad(a)) + T2 * Math.cos(rad(b)) + 21); }
  return Math.max(m, 44);
}

/* ---------- aspectos ---------- */
const gotas = (t, f) => { let s = ""; if (f.sweat) for (let i = 0; i < 3; i++) { const k = (t * 1.7 + i / 3) % 1; s += `<path opacity="${n(1 - k)}" transform="translate(${n(i % 2 ? 690 + k * 80 : 110 - k * 80)} ${n(250 + i * 45 + k * 130)}) scale(1.25)" d="M0-26Q22 6 12 18A16 16 0 0 1-12 18Q-22 6 0-26Z" fill="#9fdcff" stroke="${INK}" stroke-width="8"/>`; } return s; };
const CARA = "M165 380Q170 610 400 612Q632 610 634 380Q630 190 400 185Q170 190 165 380Z";
const oreja = (x) => `<ellipse cx="${n(x)}" cy="430" rx="38" ry="46" fill="url(#skin)" stroke="${INK}" stroke-width="13"/>`;
function cabezaMama(t, p, f) {
  const lx = f.lx, ly = f.ly * 0.6, h = p.hair, id = f.id;
  const pest = (cx, cy, d) => f.wide ? "" : [0, 1, 2].map((i) => `<path d="M${cx + d * (44 + i * 9)} ${n(cy + 40 - 82 * f.open + i * 5 + d * Math.tan(rad(d > 0 ? f.tR : f.tL)) * 50)}l${d * 26} ${-24 + i * 13}" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>`).join("");
  return `<g transform="translate(${n(-h * 0.8)} 0)"><circle cx="${n(410 - h)}" cy="62" r="92" fill="#7a2f1d" stroke="${INK}" stroke-width="15"/><path d="M${n(340 - h)} 60q70-60 140 6" fill="none" stroke="#a8492c" stroke-width="16" stroke-linecap="round"/></g>
  <path d="M112 420Q50 100 400 96Q750 100 690 420Q${n(745 - h)} 560 ${n(660 - h)} 640Q400 680 ${n(140 - h)} 640Q${n(60 - h)} 560 112 420Z" fill="#7a2f1d" stroke="${INK}" stroke-width="15" stroke-linejoin="round"/>
  ${oreja(152 - lx * 0.5)}${oreja(648 - lx * 0.5)}
  <circle cx="${n(150 - lx * 0.5)}" cy="${n(496 + Math.abs(h) * 0.2)}" r="19" fill="#ffd23f" stroke="${INK}" stroke-width="8"/><circle cx="${n(650 - lx * 0.5)}" cy="${n(496 + Math.abs(h) * 0.2)}" r="19" fill="#ffd23f" stroke="${INK}" stroke-width="8"/>
  <path d="${CARA}" fill="url(#skin)"/><path d="M590 230Q640 420 440 610Q632 600 634 380Q630 280 590 230Z" fill="#f3b9a5" opacity=".45"/>
  <path d="${CARA}" fill="none" stroke="${INK}" stroke-width="15"/>
  <g transform="translate(${n(lx)} ${n(ly)})"><ellipse cx="250" cy="490" rx="42" ry="22" fill="#ff8a86" opacity="${f.colorete || 0.35}"/><ellipse cx="556" cy="490" rx="42" ry="22" fill="#ff8a86" opacity="${f.colorete || 0.35}"/>
  ${pest(312, 415, -1)}${pest(488, 418, 1)}${eye(id + "eL", 312, 415, f.tL, f.open, f)}${eye(id + "eR", 488, 418, f.tR, f.guino ? 0.02 : f.open, f)}
  <path d="M394 446q16 12 2 24" fill="none" stroke="#6d4a6c" stroke-width="8" stroke-linecap="round"/>${mouth(f)}</g>
  <path d="M148 385Q160 158 400 156Q648 160 656 388Q612 330 566 246Q430 330 238 282Q186 316 148 385Z" fill="#8d3a22" stroke="${INK}" stroke-width="15" stroke-linejoin="round"/><path d="M250 236Q400 280 540 212" fill="none" stroke="#b5573a" stroke-width="14" stroke-linecap="round" opacity=".8"/>
  <g transform="translate(${n(lx * 0.9)} ${n(f.brow + ly)})" fill="none" stroke="#3d1710" stroke-width="22" stroke-linecap="round"><path transform="rotate(${n(f.bt)} 312 318)" d="M258 330Q300 296 362 312"/><path transform="rotate(${n(-f.bt)} 498 ${n(318 + (f.ceja || 0))})" d="M548 ${n(330 + (f.ceja || 0))}Q506 ${n(296 + (f.ceja || 0))} 444 ${n(312 + (f.ceja || 0))}"/></g>${gotas(t, f)}`;
}
function cabezaPanadero(t, p, f) {
  const lx = f.lx, ly = f.ly * 0.6;
  return `${oreja(152 - lx * 0.5)}${oreja(648 - lx * 0.5)}<path d="${CARA}" fill="url(#skin)"/><path d="M590 230Q640 420 440 610Q632 600 634 380Q630 280 590 230Z" fill="#f3b9a5" opacity=".45"/><path d="${CARA}" fill="none" stroke="${INK}" stroke-width="15"/>
  <g transform="translate(${n(lx)} ${n(ly)})">${eye(f.id + "eL", 312, 405, f.tL, f.open, f)}${eye(f.id + "eR", 488, 408, f.tR, f.open, f)}
  <ellipse cx="400" cy="462" rx="38" ry="30" fill="#ffc2ae" stroke="${INK}" stroke-width="11"/>${f.mouth === "shout" ? `<g transform="translate(0 38)">${mouth(f)}</g>` : ""}
  <path d="M400 492Q330 470 262 522Q250 548 226 534Q236 584 306 566Q370 560 400 520Q430 560 494 566Q564 584 574 534Q550 548 538 522Q470 470 400 492Z" fill="#33211c" stroke="${INK}" stroke-width="10" stroke-linejoin="round"/></g>
  <g transform="translate(${n(lx * 0.9)} ${n(f.brow + ly)})" fill="none" stroke="#33211c" stroke-width="30" stroke-linecap="round"><path transform="rotate(${n(f.bt)} 312 310)" d="M252 320Q300 290 364 308"/><path transform="rotate(${n(-f.bt)} 498 ${n(310 + (f.ceja || 0))})" d="M550 ${n(320 + (f.ceja || 0))}Q506 ${n(290 + (f.ceja || 0))} 440 ${n(308 + (f.ceja || 0))}"/></g>
  <g transform="rotate(${n(-p.hair * 0.4)} 400 220)"><path d="M190 190Q80 150 120 50Q170-40 280-6Q340-90 440-50Q540-90 590 0Q710-20 700 90Q690 170 612 192Z" fill="#fff" stroke="${INK}" stroke-width="15" stroke-linejoin="round"/><path d="M178 176H622V262Q400 226 178 262Z" fill="#eef0fb" stroke="${INK}" stroke-width="15" stroke-linejoin="round"/><path d="M300 150Q290 90 310 50M480 150Q500 90 486 44" fill="none" stroke="#c9cce4" stroke-width="13" stroke-linecap="round"/></g>`;
}
const LEO = { id: "l", torso: "url(#hood)", sombra: "#12276f", manga: ["#2f63dd", "#1f47ad"], puno: "#254fbd", pierna: ["#454c72", "#363c5c"], cabeza: head, capucha: 1 };
const MAMA = { id: "m", torso: "#d63d6b", sombra: "#6d1240", manga: ["#e2517c", "#b02b58"], puno: "#f6c445", pierna: ["#3f8f8a", "#2f6f70"], cabeza: cabezaMama, cuello: 1 };
const PANA = { id: "b", torso: "#f7f4ee", sombra: "#8b86a8", manga: ["#f7f4ee", "#d8d4e4"], puno: "#d9483b", pierna: ["#6b5a72", "#574a5e"], cabeza: cabezaPanadero, delantal: 1, ancho: 1.22 };

/* Pose y cara neutras: cada plano cambia solo lo que necesita. */
const pose0 = (o) => ({ x: 0, rot: 0, side: 0, legN: [-7, 2], legF: [7, 2], armN: [24, 14], armF: [-24, -14], head: 0, hair: 0, sx: 1, sy: 1, puff: 0, shake: 0, lift: 0, auto: true, ik: 0, resp: 1, ...o });
const cara0 = (o) => ({ lx: 0, ly: 0, tL: 14, tR: -14, open: 0.8, wide: 0, mouth: "flat", m: 0, red: 0, brow: 0, bt: 0, wet: 0, sweat: 0, vein: 0, ...o });

/* Dibuja un personaje; devuelve su dibujo, su sombra y dónde está la cabeza. */
function persona(L, t, p, f) {
  CUR = L; f.id = L.id;
  const hip = p.auto ? hipHeight(p) + p.lift : p.floor ? Math.max(p.hip, hipHeight(p)) : p.hip;
  const jx = p.shake * 4 * Math.sin(t * 95), hx = p.shake * 3 * Math.sin(t * 118 + 1);
  const an = L.ancho || 1, sw = (lerp(46, 26, p.side) + 7 * p.puff) * an, lw = lerp(25, 9, p.side) * an;
  const W = lerp(56, 50, p.side) * (1 + 0.16 * p.puff) * an;
  const ny = -124 - 8 * p.puff + (p.resp ? 1.5 * Math.sin(t * 5) : 0);
  const hc = [lerp(0, 10, p.side) + hx, ny - 62], mouthY = hc[1] + 42;
  const torso = `<path d="M${n(-W * 0.9)} 14Q${n(-W * 1.14)} -50 ${n(-W * 0.86)} ${n(ny + 12)}Q0 ${n(ny - 10)} ${n(W * 0.86)} ${n(ny + 12)}Q${n(W * 1.14)} -50 ${n(W * 0.9)} 14Q0 26 ${n(-W * 0.9)} 14Z"`;
  const body = `<clipPath id="${L.id}tc">${torso}/></clipPath>${torso} fill="${L.torso}"/><g clip-path="url(#${L.id}tc)">${L.capucha ? `<rect x="-100" y="-68" width="200" height="27" fill="#f4f7ff"/>` : ""}${L.delantal ? `<path d="M-46-110H46L62 40H-62Z" fill="#d9483b" stroke="${INK}" stroke-width="5"/>` : ""}<path d="M${n(W * 0.35)} -140Q${n(W * 0.7)} -50 ${n(W * 0.25)} 30H100V-140Z" fill="${L.sombra}" opacity=".28"/></g>${torso} fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` + (L.capucha ? `<path d="M-27 -30H27L36 2H-36Z" fill="#2453c4" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>` : "");
  const sway = p.side ? -p.hair * 0.22 : 0;
  let cuello = "";
  if (L.capucha) cuello = `<path d="M${n(-W * 0.8)} ${n(ny + 20)}Q${n(-W * 0.98)} ${n(ny - 12)} -30 ${n(ny - 18)}H30Q${n(W * 0.98)} ${n(ny - 12)} ${n(W * 0.8)} ${n(ny + 20)}Q0 ${n(ny + 40)} ${n(-W * 0.8)} ${n(ny + 20)}Z" fill="#2a5bd2" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>` + [-14, 14].map((x) => { const d = `M${x} ${n(ny + 24)}Q${n(x - sway * 0.3)} ${n(ny + 42)} ${n(x - sway)} ${n(ny + 60)}`; return `<path d="${d}" stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#fff" stroke-width="6.5" stroke-linecap="round" fill="none"/>`; }).join("");
  if (L.cuello) cuello = `<path d="M-30 ${n(ny + 4)}Q0 ${n(ny + 46)} 30 ${n(ny + 4)}Z" fill="url(#skin)" stroke="${INK}" stroke-width="6"/>` + [-24, -13, 0, 13, 24].map((x) => `<circle cx="${x}" cy="${n(ny + 34 - x * x * 0.025)}" r="7" fill="#fff" stroke="${INK}" stroke-width="4"/>`).join("");
  const hd = `<g transform="translate(${n(hc[0])} ${n(hc[1])}) rotate(${n(p.head)} 0 60) scale(.38) translate(-400 -412)">${L.cabeza(t, p, f)}${p.encima || ""}</g>`;
  const ik = p.ik || 0;
  const aF = arm([-sw, ny + 28], p.armF, [hc[0] - 24 + f.lx * 0.3, mouthY + 14], ik, -1, p.side > 0.5, p.fist);
  const aN = arm([sw, ny + 28], p.armN, [hc[0] + 25 + f.lx * 0.3, mouthY + 9], ik, 1, false, p.fist);
  const lF = leg([-lw, 4], p.legF, true), lN = leg([lw, 4], p.legN, false), front = ik > 0.05;
  const inner = `${front || p.side < 0.5 ? "" : aF}${lF}${lN}${body}${cuello}${p.lleva || ""}${!front && p.side < 0.5 && !p.brazosDelante ? aF + aN : ""}${hd}${front || p.brazosDelante ? aF + aN : p.side >= 0.5 ? aN : ""}${p.delante || ""}`;
  const air = clamp(hip / 330), fl = p.flip ? -1 : 1, r = rad(p.rot);
  return {
    p, f, hip,
    shadow: `<ellipse cx="${n(p.x - 95 * clamp((Math.abs(p.rot) - 30) / 40))}" cy="8" rx="${n(lerp(86, 60, air) * an + (Math.abs(p.rot) > 50 ? 70 : 0))}" ry="${n(lerp(15, 9, air))}" fill="#1c1040" opacity="${n(lerp(0.42, 0.18, air))}"/>`,
    svg: `<g transform="translate(${n(p.x + jx)} 0) scale(${n(p.sx * fl)} ${n(p.sy)}) translate(0 ${n(-hip)}) rotate(${n(p.rot)})">${inner}</g>`,
    cab: [p.x + fl * (hc[0] * Math.cos(r) - hc[1] * Math.sin(r)), -hip + hc[0] * Math.sin(r) + hc[1] * Math.cos(r)],
  };
}
/* Punto de la mano dentro del cuerpo (para que lo que lleva vaya agarrado). */
const mano = (L, p, lado) => { const an = L.ancho || 1, s = [lado * lerp(46, 26, p.side) * an, -96], A = lado > 0 ? p.armN : p.armF; return at(at(s, A1, A[0]), A2, A[0] + A[1]); };

/* ---------- pulpo, billetes, tinta ---------- */
function pulpo(t, o = {}) {
  const col = "#e8703f", osc = "#b9472a"; let s = "";
  const tent = (i) => { const k = i - 3.5, b = k * 11, w = Math.sin(t * 5 + i * 1.3) * 11, l = o.largo || 1; return `M${n(b)} 8Q${n(b + k * 8)} ${n(34 * l)} ${n(b + k * 9 + w)} ${n(54 * l)}T${n(b + k * 14 - w * 0.6)} ${n((80 - Math.abs(k) * 7) * l)}`; };
  for (let i = 0; i < 8; i++) s += `<path d="${tent(i)}" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/>`;
  for (let i = 0; i < 8; i++) s += `<path d="${tent(i)}" fill="none" stroke="${i % 2 ? osc : col}" stroke-width="13" stroke-linecap="round"/>`;
  const hi = 1 + 0.05 * Math.sin(t * 6) + (o.hincha || 0) * 0.25, ab = o.ojo ?? 0.55;
  s += `<path d="M-46 14Q-70-20-52-62Q-34-108 0-108Q34-108 52-62Q70-20 46 14Q0 30-46 14Z" transform="scale(${n(hi)} ${n(2 - hi)})" fill="${col}" stroke="${INK}" stroke-width="7"/><ellipse cx="-20" cy="-80" rx="10" ry="15" fill="#ffb58c" transform="rotate(24 -20 -80)"/><circle cx="26" cy="-76" r="6" fill="${osc}"/><circle cx="36" cy="-58" r="4" fill="${osc}"/>`;
  for (const x of [-21, 21]) s += `<circle cx="${x}" cy="-26" r="18" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="${n(x + (o.mira || 0) * 7)}" cy="-23" r="8" fill="${INK}"/><path d="M${x - 19} -30A19 19 0 0 1 ${x + 19} -30L${x + 19} ${n(-44 + 30 * (1 - ab))}H${x - 19}Z" fill="${osc}" stroke="${INK}" stroke-width="4"/>`;
  return s + (o.boca ? `<ellipse cx="0" cy="4" rx="9" ry="11" fill="${INK}"/>` : `<path d="M-8 4Q0-2 9 4" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`);
}
const billete = (r) => `<g transform="rotate(${n(r)})"><rect x="-21" y="-92" width="42" height="84" rx="4" fill="#63c487" stroke="${INK}" stroke-width="5"/><rect x="-14" y="-85" width="28" height="70" rx="3" fill="none" stroke="#d9ffe6" stroke-width="3"/><circle cy="-50" r="11" fill="#d9ffe6"/><text y="-43" font-size="20" text-anchor="middle" fill="#2b7a4b">€</text></g>`;
const abanico = (k, t, m = 6) => { let s = ""; for (let i = 0; i < m; i++) s += billete((i - (m - 1) / 2) * 21 * k + 2 * Math.sin(t * 9 + i)); return s; };
const mancha = (k) => `<g transform="translate(400 330) scale(${n(k)}) translate(-400 -330)" fill="#6a48e0" stroke="${INK}" stroke-width="9" stroke-linejoin="round"><path d="M420 250Q470 205 530 236Q604 214 612 286Q640 340 590 352V398a14 14 0 0 1-28 0V356Q530 372 508 346Q440 362 440 306Q400 290 420 250Z"/><path d="M196 470Q230 440 268 466Q306 470 294 508Q290 540 254 532V566a12 12 0 0 1-24 0V528Q186 518 196 470Z"/><circle cx="350" cy="262" r="20"/><circle cx="330" cy="566" r="13"/><circle cx="600" cy="452" r="12"/></g>`;
