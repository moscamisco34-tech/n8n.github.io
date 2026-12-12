/* Capa de comunicación. Toda petición HTTP del panel pasa por acá.
   B.api expone siempre la misma interfaz, sea mock o real:
   listarReservas({desde,hasta}) · disponibilidad({fecha,hora?}) · listarServicios() · crearReserva(datos) · actualizarEstado(id,estado) */
(function (w) {
  const B = w.Barber, C = B.config;
  const err = (m, s) => Object.assign(new Error(m), { status: s });

  async function request(name, { method = 'GET', params, body } = {}) {
    const url = C.ENDPOINTS[name];
    if (!url) throw err('El endpoint "' + name + '" no está configurado en js/config.js.');
    const q = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '')).toString() : '';
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), C.TIMEOUT_MS);
    let res;
    try {
      res = await fetch(url + (q ? (url.includes('?') ? '&' : '?') + q : ''), {
        method,
        headers: Object.assign({ Accept: 'application/json', 'ngrok-skip-browser-warning': 'true' }, body ? { 'Content-Type': 'application/json' } : {}, C.HEADERS),
        body: body ? JSON.stringify(body) : undefined,
        signal: ctl.signal
      });
    } catch (e) {
      throw err(e.name === 'AbortError' ? 'El servidor tardó demasiado en responder.' : 'No se pudo conectar con el servidor.');
    } finally { clearTimeout(timer); }
    const txt = await res.text();
    let data = null;
    if (txt) { try { data = JSON.parse(txt); } catch (e) { if (res.ok) throw err('El servidor devolvió una respuesta que no es JSON.'); } }
    if (!res.ok || (data && data.ok === false)) throw err((data && (data.mensaje || data.error || data.message)) || 'Error ' + res.status + ' del servidor.', res.status);
    return data;
  }

  const list = (d) => Array.isArray(d) ? d : (d && (d.reservas || d.servicios || d.chats || d.mensajes || d.data || d.items)) || (d && d.id ? [d] : []);
  // Postgres/n8n pueden devolver fecha como ISO y hora como HH:MM:SS: se normaliza el formato.
  const norm = (r) => ({
    id: r.id, nombre: r.nombre || '', telefono: r.telefono || '', servicio: r.servicio || '',
    fecha: String(r.fecha).slice(0, 10), hora: String(r.hora).slice(0, 5),
    estado: String(r.estado || 'confirmado').toLowerCase(), origen: String(r.origen || 'whatsapp').toLowerCase(), created_at: r.created_at
  });

  const chat = (c) => ({ telefono: String(c.telefono), nombre: c.nombre || '', bot_pausado: c.bot_pausado === true || c.bot_pausado === 'true', pausado_hasta: c.pausado_hasta || null, ultimo_mensaje_at: c.ultimo_mensaje_at || null, ultimo_mensaje: c.ultimo_mensaje || '', ultimo_emisor: c.ultimo_emisor || '' });
  const msg = (m) => ({ id: m.id, emisor: m.emisor, texto: m.texto || '', created_at: m.created_at });
  const real = {
    async listarChats() { return list(await request('chats')).map(chat); },
    async listarMensajes(telefono) { return list(await request('chatMensajes', { params: { telefono } })).map(msg); },
    async pausarChat(telefono, pausar) {
      const d = await request('chatPausar', { method: 'POST', body: { telefono, pausar: !!pausar } });
      if (!d || d.ok !== true) throw err('El servidor no confirmó el cambio.');
      return d;
    },
    async enviarMensaje(telefono, texto) {
      const d = await request('chatEnviar', { method: 'POST', body: { telefono, texto } });
      if (!d || d.ok !== true) throw err('El servidor no confirmó el envío del mensaje.');
      return d;
    },
    async listarReservas({ desde, hasta }) { return list(await request('reservasListar', { params: { desde, hasta } })).map(norm); },
    async listarServicios() {
      return list(await request('servicios')).map((s) => ({ nombre: s.nombre || s.servicio, precio: s.precio, descripcion: s.descripcion || '' })).filter((s) => s.nombre);
    },
    async disponibilidad({ fecha, hora }) {
      const d = await request('disponibilidad', { params: { fecha, hora } });
      if (hora) {
        if (!d || typeof d.disponible !== 'boolean') throw err('La respuesta de disponibilidad no es válida.');
        return { disponible: d.disponible };
      }
      if (!d || !Array.isArray(d.ocupados)) throw err('La respuesta de disponibilidad no es válida.');
      return { ocupados: d.ocupados.map((h) => String(h).slice(0, 5)) };
    },
    async crearReserva(datos) {
      const d = await request('reservasCrear', { method: 'POST', body: Object.assign({}, datos, { origen: 'panel' }) });
      if (!d || !(d.ok === true || d.id || d.reserva)) throw err('El servidor no confirmó que el turno se guardó.');
      return d;
    },
    async actualizarEstado(id, estado) {
      const d = await request('reservasEstado', { method: 'PATCH', body: { id, estado } });
      if (!d || !(d.ok === true || d.id || d.reserva)) throw err('El servidor no confirmó el cambio de estado.');
      return d;
    }
  };

  B.api = C.MODE === 'real' ? real : B.mockApi;
})(window);
