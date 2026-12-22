// Solo notificaciones: no guarda nada en caché, para no enseñar precios viejos.
self.addEventListener('push', e => { const d = e.data?.json() ?? {}; e.waitUntil(self.registration.showNotification(d.titulo ?? 'Bajavuelo', { body: d.texto, icon: '/icono-192.png', tag: d.id, data: { url: d.url ?? '/' } })); });
self.addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL(e.notification.data.url, self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async l => { const c = l[0]; if (c) { await c.focus(); return c.navigate(url).catch(() => self.clients.openWindow(url)); } return self.clients.openWindow(url); }));
});
