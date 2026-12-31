/* Leo: escena de prueba. Todo es función del tiempo t (determinista). */
const DUR = 11.4, INK = "#241650";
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
const SLIP = 3.05, LAND = 4.35, V = 950, F = 2.9;

/* ---------- pose ---------- */
function pose(t) {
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
function face(t) {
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
  return `<clipPath id="mo"><path d="${d}"/></clipPath><g clip-path="url(#mo)"><rect x="300" y="400" width="240" height="280" fill="#6d1230"/><ellipse cx="${x}" cy="${n(yb + 16 * o)}" rx="44" ry="${n(30 * o + 4)}" fill="#f0697d"/><rect x="${x - 80}" y="${n(yt - 10)}" width="160" height="${n(12 + 18 * o)}" fill="#fff"/></g><path d="${d}" fill="none" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>`;
}
function head(t, p, f) {
  const lx = f.lx, ly = f.ly * 0.6;
  const tw = (f.twitch || 0) * 7;
  const hp = hairPts(p.hair, f.wet);
  const dr = (x, y, s) => `<path transform="translate(${n(x)} ${n(y)}) scale(${s})" d="M0-26Q22 6 12 18A16 16 0 0 1-12 18Q-22 6 0-26Z" fill="#9fdcff" stroke="${INK}" stroke-width="8"/>`;
  let sweat = "";
  if (f.sweat) for (let i = 0; i < 3; i++) {
    const k = (t * 1.7 + i / 3) % 1, run = t < SLIP;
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
    ${eye("eL", 312, 415, f.tL, f.open, f)}${eye("eR", 488, 418, f.tR, f.open + tw * -0.03, f)}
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
const limb = (pts, w, col) => { const d = "M" + pts.map((q) => n(q[0]) + " " + n(q[1])).join("L"); return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 11}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; };
const at = (j, L, a) => [j[0] + L * Math.sin(rad(a)), j[1] + L * Math.cos(rad(a))];
const T1 = 48, T2 = 46, A1 = 56, A2 = 50;
function legPts(j, L) { const k = at(j, T1, L[0]), a = at(k, T2, L[0] - L[1]); return [j, k, a, L[0] - L[1]]; }
function leg(j, L, dark) {
  const [h, k, a, sh] = legPts(j, L);
  return limb([h, k, a], 33, dark ? "#363c5c" : "#454c72") + `<g transform="translate(${n(a[0])} ${n(a[1])}) rotate(${n(-sh)})"><path d="M-20-9Q-22 18-18 19H34Q46 18 40 4Q30-8 14-10Z" fill="${dark ? "#c3c6d6" : "#eceef6"}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M-18 11H40" stroke="#9aa0bb" stroke-width="4"/></g>`;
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
  return limb([sh, el, w], 33, dark ? "#1f47ad" : "#2f63dd") + `<g transform="translate(${n(w[0])} ${n(w[1])}) rotate(${n((-Math.atan2(ha[0] - el[0], ha[1] - el[1]) * 180) / Math.PI)})"><rect x="-20" y="-7" width="40" height="14" rx="6" fill="#254fbd" stroke="${INK}" stroke-width="5"/></g>` + hand(ha[0], ha[1], ang, fist, sign < 0);
}
function hipHeight(p) {
  let m = 0;
  for (const L of [p.legF, p.legN]) { const a = L[0] - p.rot, b = L[0] - L[1] - p.rot; m = Math.max(m, T1 * Math.cos(rad(a)) + T2 * Math.cos(rad(b)) + 21); }
  return Math.max(m, 44);
}
function leo(t) {
  const p = pose(t), f = face(t);
  const hip = p.auto ? hipHeight(p) + p.lift : p.floor ? Math.max(p.hip, hipHeight(p)) : p.hip;
  const jx = p.shake * 4 * Math.sin(t * 95), hx = p.shake * 3 * Math.sin(t * 118 + 1);
  const sw = lerp(46, 26, p.side) + 7 * p.puff, lw = lerp(25, 9, p.side);
  const g = 1 + 0.16 * p.puff, W = lerp(56, 50, p.side) * g;
  const breathe = t > 6.2 ? 1.5 * Math.sin(t * 5) : 0;
  const ny = -124 - 8 * p.puff + breathe;
  const hc = [lerp(0, 10, p.side) + hx, ny - 62];
  const mouthY = hc[1] + 42;
  const torso = `<path d="M${n(-W * 0.9)} 14Q${n(-W * 1.14)} -50 ${n(-W * 0.86)} ${n(ny + 12)}Q0 ${n(ny - 10)} ${n(W * 0.86)} ${n(ny + 12)}Q${n(W * 1.14)} -50 ${n(W * 0.9)} 14Q0 26 ${n(-W * 0.9)} 14Z"`;
  const body = `<clipPath id="tc">${torso}/></clipPath>${torso} fill="url(#hood)"/><g clip-path="url(#tc)"><rect x="-100" y="-68" width="200" height="27" fill="#f4f7ff"/><path d="M${n(W * 0.35)} -140Q${n(W * 0.7)} -50 ${n(W * 0.25)} 30H100V-140Z" fill="#12276f" opacity=".28"/></g>${torso} fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
  <path d="M-27 -30H27L36 2H-36Z" fill="#2453c4" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>`;
  const hoodC = `<path d="M${n(-W * 0.8)} ${n(ny + 20)}Q${n(-W * 0.98)} ${n(ny - 12)} -30 ${n(ny - 18)}H30Q${n(W * 0.98)} ${n(ny - 12)} ${n(W * 0.8)} ${n(ny + 20)}Q0 ${n(ny + 40)} ${n(-W * 0.8)} ${n(ny + 20)}Z" fill="#2a5bd2" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
  const sway = p.side ? -p.hair * 0.22 : 0;
  const strings = [-14, 14].map((x) => { const d = `M${x} ${n(ny + 24)}Q${n(x - sway * 0.3)} ${n(ny + 42)} ${n(x - sway)} ${n(ny + 60)}`; return `<path d="${d}" stroke="${INK}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="${d}" stroke="#fff" stroke-width="6.5" stroke-linecap="round" fill="none"/>`; }).join("");
  const hd = `<g transform="translate(${n(hc[0])} ${n(hc[1])}) rotate(${n(p.head)} 0 60) scale(.38) translate(-400 -412)">${head(t, p, f)}</g>`;
  const ik = p.ik || 0;
  const aF = arm([-sw, ny + 28], p.armF, [hc[0] - 24 + f.lx * 0.3, mouthY + 14], ik, -1, p.side > 0.5, p.fist);
  const aN = arm([sw, ny + 28], p.armN, [hc[0] + 25 + f.lx * 0.3, mouthY + 9], ik, 1, false, p.fist);
  const lF = leg([-lw, 4], p.legF, true), lN = leg([lw, 4], p.legN, false);
  const front = ik > 0.05;
  const inner = `${front || p.side < 0.5 ? "" : aF}${lF}${lN}${body}${hoodC}${strings}${!front && p.side < 0.5 ? aF + aN : ""}${hd}${front ? aF + aN : p.side >= 0.5 ? aN : ""}`;
  const air = clamp(hip / 330);
  return {
    p, f, hip,
    shadow: `<ellipse cx="${n(p.x - 95 * clamp((Math.abs(p.rot) - 30) / 40))}" cy="8" rx="${n(lerp(86, 60, air) + (Math.abs(p.rot) > 50 ? 70 : 0))}" ry="${n(lerp(15, 9, air))}" fill="#1c1040" opacity="${n(lerp(0.42, 0.18, air))}"/>`,
    svg: `<g transform="translate(${n(p.x + jx)} 0) scale(${n(p.sx)} ${n(p.sy)}) translate(0 ${n(-hip)}) rotate(${n(p.rot)})">${inner}</g>`,
    headW: (() => { const r = rad(p.rot), x = hc[0], y = hc[1]; return [p.x + x * Math.cos(r) - y * Math.sin(r), -hip + x * Math.sin(r) + y * Math.cos(r)]; })(),
  };
}

/* ---------- decorado ---------- */
const BASE = -235;
function buildings() {
  const cols = [["#e9b27a", "#c98d57", "#d9483b", "PAN"], ["#8f7bc7", "#6d59a6", "#3f9a6b", "FRUTA"], ["#6fb3c4", "#4c8fa1", "#e2a32e", "ZAPATOS"], ["#e08a80", "#bb655c", "#3d6fd0", "LIBROS"], ["#a9c178", "#86a055", "#c4518f", "FLORES"]];
  let s = "";
  for (let i = -3; i < 14; i++) {
    const c = cols[((i % 5) + 5) % 5], x = i * 430, h = 520 + ((i * 7 + 21) % 4) * 60;
    s += `<rect x="${x}" y="${BASE - h}" width="430" height="${h}" fill="${c[0]}"/><rect x="${x + 380}" y="${BASE - h}" width="50" height="${h}" fill="${c[1]}" opacity=".6"/><rect x="${x - 6}" y="${BASE - h - 22}" width="442" height="26" fill="${c[1]}"/>`;
    for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) { const wx = x + 38 + q * 126, wy = BASE - 480 + r * 142 - 20; s += `<rect x="${wx - 8}" y="${wy - 8}" width="92" height="114" fill="#fff" opacity=".85"/><rect x="${wx}" y="${wy}" width="76" height="98" fill="url(#win)"/><path d="M${wx + 38} ${wy}v98M${wx} ${wy + 46}h76" stroke="#fff" stroke-width="6"/><rect x="${wx - 13}" y="${wy + 104}" width="102" height="11" fill="${c[1]}"/>`; }
    s += `<rect x="${x + 34}" y="${BASE - 132}" width="236" height="118" fill="url(#shop)"/><rect x="${x + 34}" y="${BASE - 132}" width="236" height="118" fill="none" stroke="${INK}" stroke-width="5"/><rect x="${x + 300}" y="${BASE - 138}" width="84" height="138" fill="#5b3b33" stroke="${INK}" stroke-width="5"/><circle cx="${x + 370}" cy="${BASE - 66}" r="5" fill="#ffd45a"/>`;
    for (let a = 0; a < 8; a++) s += `<path d="M${x + 20 + a * 48} ${BASE - 178}h48l4 46q-28 18-56 0Z" fill="${a % 2 ? "#fff6ea" : c[2]}"/>`;
    s += `<g><rect x="${x + 110}" y="${BASE - 226}" width="200" height="42" rx="6" fill="#fff" stroke="${INK}" stroke-width="5"/><text x="${x + 210}" y="${BASE - 194}" font-size="32" text-anchor="middle" fill="${INK}">${c[3]}</text></g>`;
  }
  return s;
}
function trees() { let s = ""; for (let i = -2; i < 12; i++) { const x = i * 860 + 428; s += `<ellipse cx="${x}" cy="${BASE + 8}" rx="60" ry="9" fill="#1c1040" opacity=".25"/><path d="M${x - 11} ${BASE + 6}L${x - 7} ${BASE - 170}h14l4 176Z" fill="#7a4a32"/><circle cx="${x}" cy="${BASE - 220}" r="82" fill="#3f9450"/><circle cx="${x - 26}" cy="${BASE - 246}" r="52" fill="#5cb463"/><circle cx="${x + 46}" cy="${BASE - 190}" r="46" fill="#2f7a45"/>`; } return s; }
function ground() {
  let s = `<rect x="-2000" y="${BASE - 4}" width="9000" height="34" fill="#cdbfb6"/><rect x="-2000" y="${BASE + 28}" width="9000" height="10" fill="#8f8391"/><rect x="-2000" y="${BASE + 36}" width="9000" height="150" fill="url(#road)"/>`;
  for (let i = -8; i < 40; i++) s += `<path d="M${i * 170} -128h84l-6 12h-84Z" fill="#f3eee2" opacity=".85"/>`;
  s += `<rect x="-2000" y="-56" width="9000" height="16" fill="#efe4d8"/><rect x="-2000" y="-42" width="9000" height="10" fill="#a4959c"/><rect x="-2000" y="-33" width="9000" height="800" fill="url(#pave)"/>`;
  for (let i = -14; i < 48; i++) s += `<path d="M${i * 150} -33L${i * 150 - 190} 560" stroke="#a8969a" stroke-width="4" opacity=".7"/>`;
  for (const y of [30, 118, 250]) s += `<path d="M-2000 ${y}H7000" stroke="#a8969a" stroke-width="4" opacity=".7"/>`;
  return s + `<ellipse cx="3440" cy="-82" rx="250" ry="20" fill="#7fb7dd"/><ellipse cx="3410" cy="-86" rx="170" ry="9" fill="#cfeaff" opacity=".8"/>`;
}
function wheel(x, y, r, a) { let s = `<g transform="translate(${n(x)} ${y}) rotate(${n(a)})"><circle r="${r}" fill="#2c2742" stroke="${INK}" stroke-width="7"/><circle r="${r * 0.52}" fill="#dfe3ee"/>`; for (let i = 0; i < 5; i++) s += `<path d="M0 0V${-r * 0.48}" transform="rotate(${i * 72})" stroke="#7d8299" stroke-width="7"/>`; return s + "</g>"; }
function bus(x, t) {
  const b = 3 * Math.sin(t * 25);
  let s = `<ellipse cx="${n(x + 430)}" cy="-72" rx="480" ry="15" fill="#140a30" opacity=".4"/><g transform="translate(${n(x)} ${n(b)})"><path d="M22-448H830Q872-446 876-400V-120H0V-420Q2-448 22-448Z" fill="url(#busg)" stroke="${INK}" stroke-width="9"/><rect x="4" y="-232" width="868" height="26" fill="#fff3dc"/>`;
  for (let i = 0; i < 5; i++) s += `<rect x="${40 + i * 138}" y="-404" width="118" height="128" rx="10" fill="url(#win)" stroke="${INK}" stroke-width="7"/><path d="M${64 + i * 138}-296l50-100" stroke="#fff" stroke-width="12" opacity=".45"/>`;
  s += `<rect x="738" y="-404" width="100" height="280" rx="10" fill="url(#win)" stroke="${INK}" stroke-width="7"/><path d="M788-404v280" stroke="${INK}" stroke-width="6"/><rect x="250" y="-196" width="290" height="58" rx="8" fill="#221847"/><text x="395" y="-154" font-size="42" text-anchor="middle" fill="#ffd23f">LÍNEA 3</text><rect x="-4" y="-190" width="18" height="44" rx="5" fill="#ff4b4b" stroke="${INK}" stroke-width="5"/></g>`;
  return s + wheel(x + 170, -122, 50, x * 0.9) + wheel(x + 660, -122, 50, x * 0.9);
}
function car(x) {
  return `<ellipse cx="${n(x + 230)}" cy="-70" rx="270" ry="13" fill="#140a30" opacity=".4"/><g transform="translate(${n(x)} 0)"><path d="M0-118Q-4-196 58-200L128-206Q160-290 214-290H318Q352-288 384-206L446-192Q474-184 470-118Z" fill="#e5533b" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M150-208Q176-268 216-270H254V-208ZM268-270H314Q338-268 360-208H268Z" fill="url(#win)" stroke="${INK}" stroke-width="6"/><circle cx="452" cy="-164" r="15" fill="#ffe78a" stroke="${INK}" stroke-width="5"/></g>` + wheel(x + 104, -112, 42, x) + wheel(x + 366, -112, 42, x);
}
const BX = SLIP * V;
function banana(t) {
  const k = clamp((t - SLIP) / 0.9);
  const x = BX + 26 + (t > SLIP ? -430 * E.o(k) : 0), y = t > SLIP ? -300 * Math.sin(Math.PI * k) * 1.05 : 0;
  return `<g transform="translate(${n(x)} ${n(y - 3)}) rotate(${n(t > SLIP ? -560 * E.o(k) : 0)}) scale(1.05)"><path d="M-6-38Q-14-20-46-2Q-52 6-38 6Q-14 2-2-14Q0 4 12 10Q22 10 18 0Q12-12 12-20Q26-6 46-2Q58-4 50-12Q24-22 8-40Z" fill="#ffd735" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/><path d="M-8-38l2-14h12l3 13Z" fill="#7a5320" stroke="${INK}" stroke-width="5"/></g>`;
}
function dust(t, t0, x, amt) {
  const k = (t - t0) / 0.6; if (k < 0 || k > 1) return "";
  let s = ""; for (let i = 0; i < 10; i++) { const d = i % 2 ? 1 : -1, a = 0.35 + ((i * 37) % 10) / 14; s += `<circle cx="${n(x + d * (40 + 190 * a * E.o(k)) * amt)}" cy="${n(-6 - (12 + ((i * 53) % 7) * 11) * E.o(k) * amt)}" r="${n((14 + 24 * a) * amt * (1 - k * 0.55))}" fill="#fff4e6" stroke="${INK}" stroke-width="4" opacity="${n(1 - k * k)}"/>`; } return s;
}
function steps(t) { let s = ""; if (t < SLIP + 0.3) for (let i = 0; i < 20; i++) { const t0 = (i + 0.25) / (2 * F); if (t0 < SLIP) { const k = (t - t0) / 0.32; if (k > 0 && k < 1) s += `<circle cx="${n(t0 * V - 20 - 46 * k)}" cy="${n(-6 - 26 * k)}" r="${n(17 * (1 - k * 0.5))}" fill="#fff4e6" opacity="${n(0.8 * (1 - k))}"/>`; } } return s; }

/* ---------- cámara ---------- */
function camera(t, L) {
  const x = L.p.x; let c;
  if (t < 1.55) c = [x + lerp(400, 470, t / 1.55), -262 - 6 * Math.sin(t * 9), lerp(1.12, 1.2, t / 1.55), 0, 1.2];
  else if (t < 2.72) { const k = (t - 1.55) / 1.17; c = [x + lerp(60, 90, k), -262, lerp(1.95, 2.12, k), -2.5, 3]; }
  else if (t < SLIP) { const k = (t - 2.72) / (SLIP - 2.72); c = [BX - 10, -96, lerp(3.0, 3.35, k), 3, 5]; }
  else if (t < 4.95) { const k = K([[SLIP, 0], [4.1, 1, "o"], [LAND, 1.25], [4.95, 1.6]], t); c = [BX + 180 + 110 * k, lerp(-310, -235, clamp(k - 0.6)), 1.36 + 0.16 * k, K([[SLIP, 0], [4.1, -5], [LAND, 0, "i"]], t), 1.6]; }
  else if (t < 6.45) { const k = (t - 4.95) / 1.5; c = [BX + 505, lerp(-205, -235, k), lerp(1.75, 1.88, k), 0, 2.2]; }
  else if (t < 7.6) { const k = E.i((t - 6.45) / 1.15); c = [BX + 520, lerp(-268, -300, k), lerp(2.15, 2.65, k), lerp(0, -3, k), 3.6]; }
  else { c = [BX + 520, -K([[7.6, 292], [9.3, 300], [11.4, 296]], t), K([[7.6, 2.35], [7.8, 2.62, "o"], [9.1, 2.8], [9.12, 2.1, "l"], [9.7, 2.15], [10.2, 2.25], [11.4, 2.6]], t), 0, 3.6]; }
  const sh = (t0, a) => (t >= t0 ? a * Math.exp(-(t - t0) * 8) : 0);
  const a = sh(LAND, 34) + sh(4.65, 9) + sh(7.78, 12) + sh(9.2, 15) + (t > 6.8 && t < 7.62 ? 4 * (t - 6.8) : 0);
  c[0] += (a * Math.sin(t * 71)) / c[2]; c[1] += (a * Math.cos(t * 83)) / c[2];
  return c;
}

/* ---------- textos de pantalla ---------- */
const WORDS = [[0.35, 0.95, "¡ESPERA!", 74], [1.75, 2.62, "¡ESPERAAA!", 86], [LAND + 0.03, 4.95, "¡AY!", 92]];
const MONEY0 = 12;
function bubble(t, L, c) {
  let w = WORDS.find((q) => t >= q[0] && t < q[1]), empty = false, k, out = 1;
  if (!w && t > 7.0 && t < 7.86) { w = [7.0, 7.86, "", 0]; empty = true; }
  if (!w) return "";
  k = E.b(clamp((t - w[0]) / 0.16)); out = 1 - E.i(clamp((t - (w[1] - 0.1)) / 0.1));
  if (empty) { k = K([[7.0, 0], [7.45, 1, "b"], [7.68, 1.08], [7.84, 0, "i"]], t); out = 1; }
  const hx = 960 + (L.headW[0] - c[0]) * c[2], hy = 540 + (L.headW[1] - c[1]) * c[2];
  const first = t < 2.72;
  const bx = empty ? hx - 560 : first ? Math.max(330, hx - (t < 1.55 ? 330 : 520)) : hx + 60, by = empty ? hy - 170 : first ? Math.max(300, hy - (t < 1.55 ? 190 : 150)) : hy - 330;
  const W = empty ? 240 : 60 + w[2].length * w[3] * 0.27, H = empty ? 130 : w[3] * 0.95;
  const jag = empty || w[2] !== "¡AY!" ? 0 : 1;
  let d = "", N = 26; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = i % 2 ? 1.24 : 0.98; d += (i ? "L" : "M") + n(Math.cos(a) * W * r) + " " + n(Math.sin(a) * H * r); }
  const tail = Math.atan2(hy - by, hx - bx), tx = Math.cos(tail) * (W + 70), ty = Math.sin(tail) * (H + 60);
  const nx = -Math.sin(tail) * 34, ny = Math.cos(tail) * 34, mx = Math.cos(tail) * W * 0.6, my = Math.sin(tail) * H * 0.6;
  const tl = `M${n(mx + nx)} ${n(my + ny)}L${n(tx)} ${n(ty)}L${n(mx - nx)} ${n(my - ny)}Z`;
  const wob = Math.sin(t * 40) * (empty ? 1.5 : 0.8);
  return `<g transform="translate(${n(bx)} ${n(by)}) rotate(${n(wob - 3)}) scale(${n(Math.max(0, k * out))})">${jag ? "" : `<path d="${tl}" fill="#fff" stroke="${INK}" stroke-width="22" stroke-linejoin="round"/>`}<path d="${d}" fill="#fff" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>${jag ? "" : `<path d="${tl}" fill="#fff"/>`}<text y="${n(w[3] * 0.36)}" font-size="${w[3]}" text-anchor="middle" fill="#d9202e">${w[2]}</text></g>`;
}
function hud(t) {
  let money = MONEY0, hit = -9; for (const w of WORDS) if (t >= w[0] + 0.12) { money--; hit = w[0] + 0.12; }
  const k = clamp((t - hit) / 0.45), pop = k < 1 ? 1 + 0.22 * Math.sin(Math.PI * k) : 1;
  const look = t > 7.4 && t < 8.7 ? 1 + 0.13 * Math.abs(Math.sin((t - 7.4) * 9)) : 1;
  const col = k < 1 || look > 1 ? "#ff4b55" : "#35d07f";
  const j = k < 1 ? 12 * (1 - k) * Math.sin(t * 90) : 0;
  let s = `<g transform="translate(${n(1690 + j)} 104) scale(${n(pop * look)})"><rect x="-172" y="-50" width="344" height="100" rx="50" fill="#1b1238" stroke="${col}" stroke-width="8"/><circle cx="-112" r="33" fill="#ffc928" stroke="#a86a00" stroke-width="6"/><text x="-112" y="14" font-size="40" text-anchor="middle" fill="#a86a00">€</text><text x="34" y="24" font-size="70" text-anchor="middle" fill="#fff">${money} €</text></g>`;
  const q = (t - hit) / 0.8; if (q >= 0 && q < 1) s += `<text x="1690" y="${n(236 + 60 * E.o(q))}" font-size="92" text-anchor="middle" fill="#ff4b55" stroke="${INK}" stroke-width="16" paint-order="stroke" stroke-linejoin="round" opacity="${n(1 - q ** 3)}">−1 €</text>`;
  const a = E.b(clamp((t + 0.35) / 0.35)), z = K([[2.55, 0], [2.72, 1, "i"]], t);
  if (z < 1) s += `<g transform="translate(${n(-900 * z + 70)} 58) rotate(-2) scale(${n(a)})"><text y="80" font-size="86" fill="#ffd735" stroke="${INK}" stroke-width="20" paint-order="stroke" stroke-linejoin="round">CADA PALABRA = −1 €</text></g>`;
  return s;
}
function splash(t) {
  if (t < 9.1 || t > 10.15) return "";
  const top = K([[9.1, 1200], [9.28, -190, "o"], [9.36, -190], [9.8, 1300, "i"]], t), bot = 1300;
  const layer = (off, col, op, sd) => { let d = `M-60 ${bot}`; for (let i = 0; i <= 22; i++) { const x = -60 + i * 93, y = top + off + 95 * Math.sin(i * 1.7 + sd + t * 6) + 60 * Math.sin(i * 0.8 + sd * 2); d += i ? `Q${x - 46} ${n(y - 74)} ${x} ${n(y)}` : `L${x} ${n(y)}`; } return `<path d="${d}L2000 ${bot}Z" fill="${col}" stroke="${INK}" stroke-width="8" opacity="${op}"/>`; };
  let s = "";
  for (let i = 0; i < 26; i++) { const x = (i * 197) % 1920, v = 700 + ((i * 131) % 600), k = t - 9.16; if (k > 0) { const y = 1000 - v * 2.6 * k + 2600 * k * k; s += `<circle cx="${n(x + ((i % 5) - 2) * 160 * k)}" cy="${n(y)}" r="${12 + ((i * 7) % 20)}" fill="#bfe6ff" stroke="${INK}" stroke-width="6"/>`; } }
  s += layer(-70, "#d9f1ff", 1, 1) + layer(60, "#8fcdf2", 1, 2.4) + layer(250, "#5fa9df", 1, 4);
  for (let i = 0; i < 16; i++) s += `<path d="M${(i * 233) % 1900} ${n(top + 520 + ((i * 167) % 700))}q16 ${90 + (i % 4) * 30} -6 ${190 + (i % 3) * 60}" stroke="#d9f1ff" stroke-width="${10 + (i % 3) * 6}" stroke-linecap="round" fill="none" opacity=".75"/>`;
  return s;
}
function lines(t) {
  if (t >= 2.72) return ""; let s = "";
  for (let i = 0; i < 9; i++) { const y = 210 + ((i * 173) % 640), w = 240 + ((i * 91) % 300), x = 2300 - ((t * (2600 + i * 170) + i * 577) % 2900); s += `<rect x="${n(x)}" y="${y}" width="${w}" height="6" rx="3" fill="#fff" opacity=".5"/>`; } return s;
}

/* ---------- montaje ---------- */
const $ = (id) => document.getElementById(id);
$("far").innerHTML = (() => { let s = ""; for (let i = -3; i < 14; i++) s += `<g transform="translate(${i * 620 + 90} -940)" fill="#fff" opacity=".9"><ellipse rx="120" ry="34"/><circle cx="-36" cy="-24" r="42"/><circle cx="30" cy="-30" r="54"/></g>`; return s; })();
$("blds").innerHTML = buildings() + trees(); $("gnd").innerHTML = ground();
function render(t) {
  t = clamp(t, 0, DUR - 0.001);
  const L = leo(t), c = camera(t, L);
  const m = (p, cy) => `translate(960 540) rotate(${n(c[3])}) scale(${n(c[2])}) translate(${n(-c[0] * p)} ${n(-c[1])})`;
  $("far").setAttribute("transform", m(0.25));
  for (const id of ["blds", "gnd", "mid", "act"]) $(id).setAttribute("transform", m(1));
  $("bgblur").style.filter = c[4] > 2 ? `blur(${c[4]}px)` : "none";
  const by = t < 2.72 ? bus(470 + 950 * t + 150 * t * t, t) : "";
  const cx = K([[8.85, BX - 700], [9.5, BX + 1700, "l"]], t);
  $("mid").innerHTML = by + (t > 8.85 && t < 9.5 ? car(cx) : "");
  $("act").innerHTML = steps(t) + (t < 4.6 ? banana(t) : "") + L.shadow + dust(t, 4.33, L.p.x - 60, 1.15) + dust(t, 6.08, L.p.x, 0.6) + L.svg +
    (t > 9.6 ? `<ellipse cx="${n(L.p.x)}" cy="14" rx="150" ry="16" fill="#8fcdf2" opacity=".55"/>` : "");
  $("scr").innerHTML = lines(t) + bubble(t, L, c) + splash(t) + hud(t);
  $("flash").setAttribute("opacity", n(t >= LAND && t < LAND + 0.12 ? 0.55 * (1 - (t - LAND) / 0.12) : 0));
}
