# Alta de un cliente

## 1. Pídele

- [ ] Tratamientos con precio, duración y minutos de limpieza entre pacientes
- [ ] Quién hace qué y su horario, festivos y vacaciones
- [ ] Las 10 preguntas que más les hacen, con su respuesta
- [ ] Logo, colores y fotos propias (con permiso firmado de quien salga)
- [ ] Datos fiscales y n.º de registro sanitario
- [ ] Un número para WhatsApp. Pregunta antes si quieren conservar la app en el móvil: un número conectado a la API no se usa igual
- [ ] Acceso a Meta Business, al dominio y a la ficha de Google

## 2. Crea su ficha

```bash
cd app
npm run cliente -- clinica-perez "Clínica Pérez"
```

Edita `clientes/clinica-perez.json`. En `horario`, 0 es domingo y 6 sábado. Las fotos van en `publico/img/`. El servidor no arranca si queda un dato `PENDIENTE`, un tratamiento sin profesional o un horario mal escrito.

## 3. Conecta WhatsApp

1. En [developers.facebook.com](https://developers.facebook.com) crea una app de tipo empresa y añade WhatsApp.
2. Verifica la empresa y añade el número y una forma de pago, a nombre de la clínica.
3. Crea un usuario del sistema con token permanente y permisos `whatsapp_business_messaging` y `whatsapp_business_management`.
4. Copia `.env.ejemplo` como `.env` y rellénalo. Los nombres coinciden con los del panel de Meta.
5. `npm run plantillas` envía los textos a revisión. Meta puede cambiar la categoría, y con ella el precio.
6. En la app de Meta configura el webhook: `https://SU-WEB/webhook/meta`, con tu `META_VERIFY_TOKEN`, y suscríbete a `messages`.
7. **Anuncios con formulario:** añade el campo `leadgen` del objeto Page, los permisos `leads_retrieval` y `pages_manage_metadata`, y `META_PAGE_TOKEN`. Suscribe la página a la app. Si se complica, conecta el formulario con Zapier o Make a `POST /api/leads` (cabecera `x-clave`).

El formulario del anuncio debe decir que se contactará por WhatsApp. El seguimiento a las 24 h solo se envía si entra `marketing: true`; los contactos directos de Meta entran sin ese permiso.

## 4. Publica

Hace falta un servidor con disco persistente y **una sola instancia** por clínica:

```bash
docker build -t pack-clinicas .
docker run -d --restart unless-stopped --env-file .env -e DATOS=/datos -p 3000:3000 -v clinica-perez:/datos pack-clinicas
```

Delante, un proxy con https (Caddy, Nginx o el de tu proveedor) y `DETRAS_DE_PROXY=1`. Hay copia diaria en `/datos/copias` durante 14 días: descárgala también a otro sitio.

**Solo el asistente en su web actual:** `<script src="https://citas.suclinica.es/widget.js" data-color="#4b1232" async></script>`

## 5. Prueba con tu móvil antes de entregar

- [ ] Reservar por web, por chat y por WhatsApp
- [ ] Cambiar y cancelar desde el WhatsApp
- [ ] Que lleguen el recordatorio y la reseña, y que el enlace abra **su** ficha de Google
- [ ] Pedir una persona y contestar desde el panel
- [ ] La agenda en el móvil: suscribir `https://SU-WEB/agenda/CLAVE_CALENDARIO.ics`

## 6. Legal

No es asesoramiento jurídico. Que lo revise un profesional antes del primer cliente.

- **Contrato de encargado del tratamiento** (art. 28 RGPD) entre la clínica y tú. Puede haber datos de salud: pide poco y no uses el chat para historiales.
- **Textos legales:** la app los genera con los datos de la ficha, como punto de partida.
- **Publicidad sanitaria:** algunas comunidades exigen autorización previa y número de registro. No se anuncian medicamentos con receta al público: di «arrugas de expresión», no la marca ni el principio activo.
- **Testimonios y «antes y después»:** consulta la norma autonómica antes de publicarlos.
