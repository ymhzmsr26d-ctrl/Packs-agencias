# Leo animado

Leo en 2D, dibujado y animado con código, para exportar con [HyperFrames](https://github.com/heygen-com/hyperframes) (gratis, sin cuenta). La escena de ejemplo dura 11,4 s: corre tras el bus, resbala, se cae y se traga el grito para no perder 1 € por palabra.

## Exportar

Necesita Node 22, Python 3 y FFmpeg:

    ./exportar.sh leo.mp4

## Archivos

- `escena.js`: todo el dibujo y la animación.
- `plantilla.html`: colores (degradados) y lienzo de 1920×1080.
- `construir.py`: lista de efectos de sonido, con su momento y volumen.

## Qué tocar en `escena.js`

| Función | Para qué |
|---|---|
| `pose(t)` | Cuerpo: carrera, caída, brazos, piernas, inclinación |
| `face(t)` | Cara: ojos, cejas, boca (`smile`, `flat`, `grit`, `shout`), rubor, sudor, pelo mojado |
| `head`, `leo` | Dibujo de Leo (pelo, tirita, sudadera) |
| `camera(t, L)` | Planos: x, y, zoom, giro, desenfoque del fondo |
| `WORDS`, `hud` | Bocadillos y contador de euros |
| `buildings`, `bus`, `car` | Escenario |

Los movimientos son claves `[segundo, valor, suavizado]`. Todo depende solo de `t`: no usar `Math.random()` ni la hora.

## Pendiente

- Leo se redibujó a partir de la foto de perfil y las miniaturas del canal; conviene compararlo con el diseño original.
- El fondo es 2D; falta probarlo sobre los escenarios 3D del canal.

## Licencias

- Fuente Lilita One: OFL (`assets/fonts/LICENSE-lilita-one.txt`).
- GSAP: licencia estándar gratuita (gsap.com/standard-license).
- Sonidos: Pixabay, con uso comercial permitido, tomados de HyperFrames; `splash.mp3` se generó con FFmpeg.
