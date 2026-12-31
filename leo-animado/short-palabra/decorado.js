/* Decorado: la calle de ../escena.js (más larga), la panadería y el autobús con pasajera. */
const BASE = -235;
function buildings() {
  const cols = [["#e9b27a", "#c98d57", "#d9483b", "PAN"], ["#8f7bc7", "#6d59a6", "#3f9a6b", "FRUTA"], ["#6fb3c4", "#4c8fa1", "#e2a32e", "ZAPATOS"], ["#e08a80", "#bb655c", "#3d6fd0", "LIBROS"], ["#a9c178", "#86a055", "#c4518f", "FLORES"]];
  let s = "";
  for (let i = -8; i < 18; i++) {
    const c = cols[((i % 5) + 5) % 5], x = i * 430, h = 520 + ((i * 7 + 21) % 4) * 60;
    s += `<rect x="${x}" y="${BASE - h}" width="430" height="${h}" fill="${c[0]}"/><rect x="${x + 380}" y="${BASE - h}" width="50" height="${h}" fill="${c[1]}" opacity=".6"/><rect x="${x - 6}" y="${BASE - h - 22}" width="442" height="26" fill="${c[1]}"/>`;
    for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) { const wx = x + 38 + q * 126, wy = BASE - 480 + r * 142 - 20; s += `<rect x="${wx - 8}" y="${wy - 8}" width="92" height="114" fill="#fff" opacity=".85"/><rect x="${wx}" y="${wy}" width="76" height="98" fill="url(#win)"/><path d="M${wx + 38} ${wy}v98M${wx} ${wy + 46}h76" stroke="#fff" stroke-width="6"/><rect x="${wx - 13}" y="${wy + 104}" width="102" height="11" fill="${c[1]}"/>`; }
    s += `<rect x="${x + 34}" y="${BASE - 132}" width="236" height="118" fill="url(#shop)"/><rect x="${x + 34}" y="${BASE - 132}" width="236" height="118" fill="none" stroke="${INK}" stroke-width="5"/><rect x="${x + 300}" y="${BASE - 138}" width="84" height="138" fill="#5b3b33" stroke="${INK}" stroke-width="5"/><circle cx="${x + 370}" cy="${BASE - 66}" r="5" fill="#ffd45a"/>`;
    for (let a = 0; a < 8; a++) s += `<path d="M${x + 20 + a * 48} ${BASE - 178}h48l4 46q-28 18-56 0Z" fill="${a % 2 ? "#fff6ea" : c[2]}"/>`;
    s += `<g><rect x="${x + 110}" y="${BASE - 226}" width="200" height="42" rx="6" fill="#fff" stroke="${INK}" stroke-width="5"/><text x="${x + 210}" y="${BASE - 194}" font-size="32" text-anchor="middle" fill="${INK}">${c[3]}</text></g>`;
  }
  return s;
}
function trees() { let s = ""; for (let i = -5; i < 9; i++) { const x = i * 860 + 428; s += `<ellipse cx="${x}" cy="${BASE + 8}" rx="60" ry="9" fill="#1c1040" opacity=".25"/><path d="M${x - 11} ${BASE + 6}L${x - 7} ${BASE - 170}h14l4 176Z" fill="#7a4a32"/><circle cx="${x}" cy="${BASE - 220}" r="82" fill="#3f9450"/><circle cx="${x - 26}" cy="${BASE - 246}" r="52" fill="#5cb463"/><circle cx="${x + 46}" cy="${BASE - 190}" r="46" fill="#2f7a45"/>`; } return s; }
function ground() {
  let s = `<rect x="-4500" y="${BASE - 4}" width="13000" height="34" fill="#cdbfb6"/><rect x="-4500" y="${BASE + 28}" width="13000" height="10" fill="#8f8391"/><rect x="-4500" y="${BASE + 36}" width="13000" height="150" fill="url(#road)"/>`;
  for (let i = -26; i < 50; i++) s += `<path d="M${i * 170} -128h84l-6 12h-84Z" fill="#f3eee2" opacity=".85"/>`;
  s += `<rect x="-4500" y="-56" width="13000" height="16" fill="#efe4d8"/><rect x="-4500" y="-42" width="13000" height="10" fill="#a4959c"/><rect x="-4500" y="-33" width="13000" height="800" fill="url(#pave)"/>`;
  for (let i = -30; i < 56; i++) s += `<path d="M${i * 150} -33L${i * 150 - 190} 560" stroke="#a8969a" stroke-width="4" opacity=".7"/>`;
  for (const y of [30, 118, 250]) s += `<path d="M-4500 ${y}H8500" stroke="#a8969a" stroke-width="4" opacity=".7"/>`;
  return s + `<ellipse cx="4536" cy="-82" rx="250" ry="20" fill="#7fb7dd"/><ellipse cx="4506" cy="-86" rx="170" ry="9" fill="#cfeaff" opacity=".8"/>`;
}
function wheel(x, y, r, a) { let s = `<g transform="translate(${n(x)} ${y}) rotate(${n(a)})"><circle r="${r}" fill="#2c2742" stroke="${INK}" stroke-width="7"/><circle r="${r * 0.52}" fill="#dfe3ee"/>`; for (let i = 0; i < 5; i++) s += `<path d="M0 0V${-r * 0.48}" transform="rotate(${i * 72})" stroke="#7d8299" stroke-width="7"/>`; return s + "</g>"; }
function bus(x, t, dentro = "", oscuro = 0) {
  const b = 3 * Math.sin(t * 25);
  let s = `<ellipse cx="${n(x + 430)}" cy="-72" rx="480" ry="15" fill="#140a30" opacity=".4"/><g transform="translate(${n(x)} ${n(b)})"><path d="M22-448H830Q872-446 876-400V-120H0V-420Q2-448 22-448Z" fill="url(#busg)" stroke="${INK}" stroke-width="9"/><rect x="4" y="-232" width="868" height="26" fill="#fff3dc"/>`;
  for (let i = 0; i < 5; i++) s += `<rect x="${40 + i * 138}" y="-404" width="118" height="128" rx="10" fill="url(#win)" stroke="${INK}" stroke-width="7"/><path d="M${64 + i * 138}-296l50-100" stroke="#fff" stroke-width="12" opacity=".45"/>`;
  if (oscuro) for (let i = 0; i < 5; i++) s += `<rect x="${40 + i * 138}" y="-404" width="118" height="128" rx="10" fill="#2a1f55" stroke="${INK}" stroke-width="7"/><text x="${99 + i * 138}" y="-306" font-size="${n(92 + 12 * Math.sin(t * 8 + i))}" text-anchor="middle" fill="#ffd735">?</text>`;
  s += dentro + `<rect x="738" y="-404" width="100" height="280" rx="10" fill="url(#win)" stroke="${INK}" stroke-width="7"/><path d="M788-404v280" stroke="${INK}" stroke-width="6"/><rect x="250" y="-196" width="290" height="58" rx="8" fill="#221847"/><text x="395" y="-154" font-size="42" text-anchor="middle" fill="#ffd23f">LÍNEA 3</text><rect x="-4" y="-190" width="18" height="44" rx="5" fill="#ff4b4b" stroke="${INK}" stroke-width="5"/></g>`;
  return s + wheel(x + 170, -122, 50, x * 0.9) + wheel(x + 660, -122, 50, x * 0.9);
}
function car(x) {
  return `<ellipse cx="${n(x + 230)}" cy="-70" rx="270" ry="13" fill="#140a30" opacity=".4"/><g transform="translate(${n(x)} 0)"><path d="M0-118Q-4-196 58-200L128-206Q160-290 214-290H318Q352-288 384-206L446-192Q474-184 470-118Z" fill="#e5533b" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/><path d="M150-208Q176-268 216-270H254V-208ZM268-270H314Q338-268 360-208H268Z" fill="url(#win)" stroke="${INK}" stroke-width="6"/><circle cx="452" cy="-164" r="15" fill="#ffe78a" stroke="${INK}" stroke-width="5"/></g>` + wheel(x + 104, -112, 42, x) + wheel(x + 366, -112, 42, x);
}
function dust(t, t0, x, amt) {
  const k = (t - t0) / 0.6; if (k < 0 || k > 1) return "";
  let s = ""; for (let i = 0; i < 10; i++) { const d = i % 2 ? 1 : -1, a = 0.35 + ((i * 37) % 10) / 14; s += `<circle cx="${n(x + d * (40 + 190 * a * E.o(k)) * amt)}" cy="${n(-6 - (12 + ((i * 53) % 7) * 11) * E.o(k) * amt)}" r="${n((14 + 24 * a) * amt * (1 - k * 0.55))}" fill="#fff4e6" stroke="${INK}" stroke-width="4" opacity="${n(1 - k * k)}"/>`; } return s;
}

/* La pasajera de la primera ventanilla: es la pista del vídeo. */
function pasajera(t) {
  CUR = MAMA;
  const f = cara0({ id: "w", tL: 6, tR: -6, open: 0.7, mouth: "smile", lx: -30, brow: -14 }), p = { hair: 4 * Math.sin(t * 9) };
  return `<clipPath id="vent"><rect x="44" y="-400" width="110" height="120" rx="8"/></clipPath><g clip-path="url(#vent)"><rect x="40" y="-404" width="118" height="128" fill="#ffeab8"/><g transform="translate(84 ${n(-322 + 2 * Math.sin(t * 13))}) scale(.135) translate(-400 -412)"><path d="M150 900Q160 640 400 640Q640 640 650 900Z" fill="#d63d6b" stroke="${INK}" stroke-width="15"/>${cabezaMama(t, p, f)}</g><g transform="translate(133 ${n(-272 + 3 * Math.sin(t * 16))}) scale(.62)">${abanico(1, t, 5)}</g></g><rect x="40" y="-404" width="118" height="128" rx="10" fill="none" stroke="${INK}" stroke-width="7"/>`;
}
function panaderia() {
  let s = `<rect x="-900" y="-1300" width="1800" height="1300" fill="#ffd9a0"/><rect x="-900" y="-1300" width="1800" height="560" fill="#f7bd78"/>`;
  for (let i = -9; i < 9; i++) s += `<rect x="${i * 100}" y="-1300" width="50" height="1300" fill="#fff" opacity=".13"/>`;
  s += `<g><rect x="-300" y="-800" width="600" height="150" rx="16" fill="#d9483b" stroke="${INK}" stroke-width="9"/><text y="-690" font-size="118" text-anchor="middle" fill="#fff6ea">PAN</text></g>`;
  for (const [j, y] of [-500, -330].entries()) {
    s += `<rect x="-560" y="${y}" width="1120" height="20" fill="#a8663a" stroke="${INK}" stroke-width="6"/>`;
    for (let i = 0; i < 11; i++) { const x = -510 + i * 102; s += (i + j) % 3 === 0 ? `<ellipse cx="${x}" cy="${y - 26}" rx="44" ry="27" fill="#d98b43" stroke="${INK}" stroke-width="6"/><path d="M${x - 20} ${y - 40}l10 16M${x} ${y - 44}l10 18M${x + 18} ${y - 42}l8 14" stroke="#ffe0ac" stroke-width="7" stroke-linecap="round"/>` : (i + j) % 3 === 1 ? [0, 1, 2].map((q) => `<rect x="${x - 36 + q * 25}" y="${y - 112}" width="22" height="112" rx="11" fill="#e2a050" stroke="${INK}" stroke-width="6"/>`).join("") : `<path d="M${x - 42} ${y - 4}Q${x - 46} ${y - 48} ${x} ${y - 52}Q${x + 46} ${y - 48} ${x + 42} ${y - 4}Q${x + 20} ${y - 26} ${x} ${y - 24}Q${x - 20} ${y - 26} ${x - 42} ${y - 4}Z" fill="#eab25e" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`; }
  }
  s += `<rect x="-900" y="-40" width="1800" height="900" fill="#c98f6c"/>`;
  for (let i = -8; i < 9; i++) s += `<path d="M${i * 130} -40L${i * 260} 860" stroke="#a76f52" stroke-width="5"/>`;
  return s + `<path d="M-900 60H900M-900 220H900" stroke="#a76f52" stroke-width="5"/>`;
}
const MOSTRADOR = `<ellipse cx="330" cy="6" rx="330" ry="16" fill="#1c1040" opacity=".3"/><rect x="24" y="-150" width="900" height="156" fill="#b8703e" stroke="${INK}" stroke-width="8"/><rect x="50" y="-118" width="250" height="96" fill="#a05d31" stroke="${INK}" stroke-width="5"/><rect x="326" y="-118" width="250" height="96" fill="#a05d31" stroke="${INK}" stroke-width="5"/><rect x="6" y="-170" width="930" height="28" rx="6" fill="#ffe9c9" stroke="${INK}" stroke-width="7"/>`;
