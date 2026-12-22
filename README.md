# Pack para clínicas y centros con cita previa

Un sistema completo que se instala por cliente: web, asistente que da citas, recordatorios, reseñas y panel.

| Carpeta | Qué hay |
|---|---|
| `comercial/demo.html` | Demo para enseñar en una reunión. Se abre con doble clic, sin instalar nada |
| `comercial/` | Oferta y precios, guion de venta, alta de un cliente |
| `prospeccion/` | Buscador de centros que pagan anuncios en Meta con la web floja, y lista inicial |
| `app/` | El producto que se instala a cada clínica |

## Qué incluye

- **Web** rápida y adaptada al móvil, con precios, equipo, reserva y textos para Google.
- **Asistente** en la web y en WhatsApp: da, cambia y cancela citas, resuelve dudas y pasa con una persona. No inventa: solo responde con los datos de la clínica.
- **Mensajes automáticos:** confirmación, recordatorio 24 h antes (con botón de confirmar o cambiar), aviso 2 h antes y petición de reseña 2 h después de terminar.
- **Lista de espera:** si alguien cancela, avisa a quien quería ese hueco.
- **Contactos de anuncios de Meta:** contesta por WhatsApp al momento y hace un seguimiento a las 24 h.
- **Próxima sesión:** avisa cuando toca repetir, solo a quien lo aceptó.
- **Panel de recepción:** agenda, bloqueos, «no vino», mensajes, chat con pacientes y borrado de datos.
- **Para clínicas que no quieren cambiar de web:** `widget.js` pone el asistente en la que ya tienen.

## Probarlo

Hace falta Node 22.13 o superior. No hay dependencias que instalar.

```bash
cd app
PANEL_CLAVE=una-clave-de-prueba npm start   # http://localhost:3000 y http://localhost:3000/panel
npm test                                    # pruebas
npm run demo                                # regenera comercial/demo.html
```

Sin claves de WhatsApp funciona en modo simulado: registra los mensajes y no envía nada.
Para poner en marcha a un cliente real, sigue `comercial/alta-cliente.md`.

## Otro proyecto en este repositorio

`vuelos/` es una aplicación independiente: buscador de vuelos con avisos de bajada de precio e itinerarios. Tiene su propio README.
