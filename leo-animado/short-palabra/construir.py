"""Une plantilla.tpl + guion.js + personajes.js + decorado.js + escena.js + sonidos en index.html."""
import json, pathlib, re
D = pathlib.Path(__file__).resolve().parent
lee = lambda f: (D / f).read_text("utf8")
g = lee("guion.js"); DUR = re.search(r"DUR = ([\d.]+)", g)[1]; G = json.loads(re.search(r"GUION = (\[.*\]);", g, re.S)[1])
T = {c["id"]: c for c in G}
# (efecto, inicio, duración, volumen)
A = [("whoosh-short",0,.57,.3),("whoosh-short",4.2,.57,.6),("impact-bass-1",5.48,.55,.42),("whoosh-short",7.2,.57,.35),("riser",7.95,1.15,.35),("impact-bass-2",9.06,.5,.28),
 ("whoosh-cinematic",9.6,1.2,.5),("splash",10.0,1.5,.5),("whoosh-short",11.95,.57,.3),("ping",13.45,.6,.4),("pop",14.24,.4,.8),("whoosh-short",15.2,.57,.45),
 ("riser",20.64,1.15,.35),("impact-bass-1",21.76,.5,.25),("splash",25.08,.9,.5),("pop",25.8,.4,.3),("whoosh-short",29.95,.57,.35),
 ("ping",33.65,.6,.3),("ping",33.95,.6,.3),("ping",34.2,.6,.3),("whoosh-short",33.0,.57,.4),("impact-bass-2",37.32,.5,.28),("whoosh-short",38.35,.57,.5)]
i = 0
for c in G:
    if c["q"] == "L":
        for _, s in c["w"]:
            A.append(("error", round(s + .06, 3), .12 if c["id"] == "L4" else .5, .35 if c["id"] == "L4" else .4)); i += 1
A.sort(key=lambda a: a[1])
au = [f'<audio id="musica" src="assets/musica.mp3" data-start="0" data-duration="{DUR}" data-track-index="20" data-volume="0.17"></audio>']
au += [f'<audio id="voz-{c["id"]}" src="assets/voz/{c["id"]}.mp3" data-start="{c["t"]}" data-duration="{c["d"]}" data-track-index="{30 + k % 2}" data-volume="1"></audio>' for k, c in enumerate(G)]
fin = [0] * 20
for k, (f, a, d, v) in enumerate(A):
    tr = next(j for j in range(20) if fin[j] <= a); d = min(d, round(float(DUR) - a, 3)); fin[tr] = a + d
    au.append(f'<audio id="fx{k}" src="assets/sfx/{f}.mp3" data-start="{a}" data-duration="{d}" data-track-index="{40 + tr}" data-volume="{v}"></audio>')
h = lee("plantilla.tpl").replace("@@DUR@@", DUR).replace("@@AUDIO@@", "\n".join(au)).replace("@@JS@@", "\n".join(map(lee, ["guion.js", "personajes.js", "decorado.js", "escena.js"])))
(D / "index.html").write_text(h, "utf8"); print("index.html listo")
