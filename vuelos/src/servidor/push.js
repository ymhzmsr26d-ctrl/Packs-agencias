import { createCipheriv, createECDH, createHmac, createPrivateKey, createPublicKey, generateKeyPairSync, randomBytes, sign } from 'node:crypto';

// Notificaciones del navegador sin dependencias: VAPID (RFC 8292) y cifrado aes128gcm (RFC 8291).
const b64 = b => Buffer.from(b).toString('base64url'), hmac = (k, d) => createHmac('sha256', k).update(d).digest();

export function crearClaves() {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' }); return privateKey.export({ format: 'jwk' });
}
export const clavePublica = jwk => b64(Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]));

// `sal` y `efimera` solo se pasan en las pruebas, para comparar con el ejemplo del RFC.
export function cifrar(texto, { p256dh, auth }, { sal = randomBytes(16), efimera } = {}) {
  const e = createECDH('prime256v1'); if (efimera) e.setPrivateKey(efimera); else e.generateKeys();
  const receptor = Buffer.from(p256dh, 'base64url'), emisor = e.getPublicKey(), secreto = e.computeSecret(receptor);
  const ikm = hmac(hmac(Buffer.from(auth, 'base64url'), secreto), Buffer.concat([Buffer.from('WebPush: info\0'), receptor, emisor, Buffer.from([1])]));
  const prk = hmac(sal, ikm), clave = hmac(prk, Buffer.from('Content-Encoding: aes128gcm\0\x01')).subarray(0, 16), nonce = hmac(prk, Buffer.from('Content-Encoding: nonce\0\x01')).subarray(0, 12);
  const c = createCipheriv('aes-128-gcm', clave, nonce), cuerpo = Buffer.concat([c.update(Buffer.concat([Buffer.from(texto), Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const tam = Buffer.alloc(4); tam.writeUInt32BE(4096);
  return Buffer.concat([sal, tam, Buffer.from([emisor.length]), emisor, cuerpo]);
}
export function autorizacion(endpoint, jwk, contacto, ahora = Date.now()) {
  const datos = `${b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(ahora / 1000) + 12 * 3600, sub: contacto }))}`;
  return `vapid t=${datos}.${b64(sign('sha256', Buffer.from(datos), { key: createPrivateKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }))}, k=${clavePublica(jwk)}`;
}

// El servidor hace peticiones a la dirección que manda el navegador: solo se aceptan los servicios de notificaciones conocidos.
const SERVICIOS = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];
export function suscripcionValida(s) {
  try {
    const u = new URL(s.endpoint), k = Buffer.from(s.keys.p256dh, 'base64url');
    if (u.protocol !== 'https:' || u.port || u.username || s.endpoint.length > 1000 || !SERVICIOS.some(r => r.test(u.hostname))) return false;
    if (k.length !== 65 || k[0] !== 4 || Buffer.from(s.keys.auth, 'base64url').length !== 16) return false;
    createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64(k.subarray(1, 33)), y: b64(k.subarray(33)) }, format: 'jwk' }); return true; // falla si el punto no está en la curva
  } catch { return false; }
}

export class Push {
  constructor({ almacen, claves, contacto, pedir = fetch, registro = console }) { Object.assign(this, { almacen, claves, contacto, pedir, registro }); this.publica = clavePublica(claves); }
  async enviar({ id, usuario, titulo, texto, url }) {
    let n = 0;
    await Promise.all(this.almacen.todos('suscripciones', { usuario }).map(async s => {
      try {
        const d = JSON.parse(s.datos), r = await this.pedir(d.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10_000), headers: { authorization: autorizacion(d.endpoint, this.claves, this.contacto), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '43200', urgency: 'high' }, body: cifrar(JSON.stringify({ id, titulo, texto, url }), d.keys) });
        if (r.status === 404 || r.status === 410) this.almacen.borrar('suscripciones', s.id); // el navegador la ha dado de baja
        else if (!r.ok) this.registro.error(`Notificación rechazada: HTTP ${r.status}`); else n++;
      } catch (e) { this.registro.error('Notificación no enviada:', e.message); }
    }));
    return n;
  }
}
