"""Une plantilla.html + escena.js + sonidos en index.html."""
import pathlib
D = pathlib.Path(__file__).resolve().parent
# (archivo, inicio, duración, volumen)
A=[('whoosh-short',0.0,.57,.35),('pop',.36,.4,.8),('error',.47,.5,.4),('pop',1.76,.4,.8),('error',1.87,.5,.4),
('whoosh',3.05,.57,.8),('impact-bass-1',4.35,1.2,1),('pop',4.39,.4,.7),('error',4.5,.5,.4),('whoosh-short',5.75,.57,.5),
('riser',6.45,1.2,.6),('impact-bass-2',7.78,.9,.7),('ping',8.0,.6,.35),('whoosh-cinematic',8.85,1.2,.8),('splash',9.16,1.5,.9)]
audio = "\n".join(
    f'<audio id="fx{i}" src="assets/sfx/{f}.mp3" data-start="{a}" data-duration="{d}" data-track-index="{10 + i % 3}" data-volume="{v}"></audio>'
    for i, (f, a, d, v) in enumerate(A)
)
h = (D / "plantilla.html").read_text("utf8")
h = h.replace("@@AUDIO@@", audio).replace("@@JS@@", (D / "escena.js").read_text("utf8"))
(D / "index.html").write_text(h, "utf8")
print("index.html listo")
