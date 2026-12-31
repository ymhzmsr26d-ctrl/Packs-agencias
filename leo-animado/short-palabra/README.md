# Short: ¿Y si perdieras 1 € por cada PALABRA?

Vertical (1080×1920), 40,7 s, hecho con HyperFrames a partir de `../escena.js`. El último plano enlaza con el primero.

    ./exportar.sh salida.mp4    # Node 22, Python 3 y FFmpeg

| Archivo | Para qué |
|---|---|
| `guion.js` | Frases, segundos, palabras y volumen de la voz (mueve las bocas). Lo genera `preparar_voz.py` |
| `personajes.js` | Leo, la madre, el panadero y el pulpo, todos con el mismo esqueleto |
| `decorado.js` | Calle, panadería y autobús |
| `escena.js` | Poses, cámara, bocadillos, subtítulos y contador |
| `construir.py` | Efectos de sonido y montaje de `index.html` |

El contador resta solo cada palabra que dice Leo: empieza en 14 € porque dice 14 palabras. Si cambia el guion, el saldo inicial se ajusta solo.

Voces y música: ElevenLabs (las de siempre del canal). Efectos: los de `../assets/sfx`, recortados.
