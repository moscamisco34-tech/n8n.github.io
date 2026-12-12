/* API SIMULADA. Solo se usa con MODE:'mock'. Imita las reglas que debe aplicar n8n. Datos en localStorage del navegador. */
(function (w) {
  const B = w.Barber, u = B.u, KEY = 'barberia_mock_v1';
  const SERV = [
    { nombre: 'Corte clásico', precio: 9000, descripcion: 'Corte a tijera o máquina, terminado a navaja.' },
    { nombre: 'Corte + barba', precio: 14000, descripcion: 'Corte completo y perfilado de barba con toalla caliente.' },
    { nombre: 'Barba', precio: 7000, descripcion: 'Perfilado y recorte de barba.' },
    { nombre: 'Corte infantil', precio: 7500, descripcion: 'Para menores de 12 años.' },
    { nombre: 'Afeitado clásico', precio: 8500, descripcion: 'Afeitado a navaja con espuma y toalla caliente.' }
  ];
  const E = (m, s) => Object.assign(new Error(m), { status: s });
  const copy = (v) => JSON.parse(JSON.stringify(v));
  const wait = (v) => new Promise((r) => setTimeout(() => r(copy(v)), 220));
  const open = (off) => { let f = u.addDays(u.today(), off); while (!u.isOpenDay(f)) f = u.addDays(f, 1); return f; };

  function seed() {
    let id = 1;
    const mk = (off, hora, nombre, telefono, servicio, estado, origen) =>
      ({ id: id++, nombre, telefono, servicio, fecha: open(off), hora, estado, origen, created_at: new Date().toISOString() });
    const items = [
      mk(-3, '10:00', 'Lucas Ferreyra', '11 5521 4410', 'Corte clásico', 'completado', 'whatsapp'),
      mk(-1, '16:30', 'Matías Gómez', '11 6012 8890', 'Barba', 'cancelado', 'whatsapp'),
      mk(0, '09:00', 'Nicolás Paredes', '11 4433 2211', 'Corte + barba', 'completado', 'panel'),
      mk(0, '11:00', 'Joaquín Ríos', '11 5090 7765', 'Corte clásico', 'confirmado', 'whatsapp'),
      mk(0, '15:30', 'Tomás Acuña', '11 3322 1100', 'Afeitado clásico', 'confirmado', 'whatsapp'),
      mk(0, '17:00', 'Franco Medina', '11 6677 1234', 'Corte clásico', 'cancelado', 'panel'),
      mk(1, '10:30', 'Bruno Salas', '11 5544 9087', 'Corte + barba', 'confirmado', 'whatsapp'),
      mk(1, '14:00', 'Ezequiel Luna', '11 7788 4521', 'Barba', 'confirmado', 'panel'),
      mk(2, '09:30', 'Agustín Vera', '11 2299 3344', 'Corte infantil', 'confirmado', 'whatsapp'),
      mk(4, '12:00', 'Martín Quiroga', '11 6600 2288', 'Corte clásico', 'confirmado', 'whatsapp')
    ];
    return { nextId: id, items };
  }

  // ---- Chats simulados ----
  const ago = (m) => new Date(Date.now() - m * 60000).toISOString(), ahead = (m) => new Date(Date.now() + m * 60000).toISOString();
  let mid = 1;
  const mk = (t, e, m) => ({ id: mid++, emisor: e, texto: t, created_at: ago(m) });
  const CH = [
    { telefono: '5491155550101', nombre: 'Joaquín Ríos', bot_pausado: false, pausado_hasta: null, msgs: [mk('Buenas, tenés turno para mañana?', 'cliente', 42), mk('Buenas tardes, Joaquín, ¿cómo andás? Mañana a las 11 tengo libre, ¿te sirve?', 'bot', 41), mk('Dale, anotame', 'cliente', 40), mk('Listo, te espero mañana a las 11.', 'bot', 39)] },
    { telefono: '5491166660202', nombre: 'Tomás Acuña', bot_pausado: true, pausado_hasta: ahead(95), msgs: [mk('Quiero hablar con alguien por un reclamo', 'cliente', 25), mk('Dale, ya le aviso al encargado y te escribe por acá en un rato.', 'bot', 24), mk('Hola Tomás, soy Aurelio. Contame qué pasó.', 'humano', 10)] },
    { telefono: '5491177770303', nombre: '', bot_pausado: false, pausado_hasta: null, msgs: [mk('Hola', 'cliente', 300), mk('Buenas tardes, ¿cómo andás? Te escribe Don Aurelio. ¿En qué te puedo dar una mano?', 'bot', 299)] }
  ];
  const eff = (c) => c.bot_pausado && (!c.pausado_hasta || new Date(c.pausado_hasta) > new Date());
  const chatBy = (t) => CH.find((c) => c.telefono === t);
  const lastOf = (c) => c.msgs[c.msgs.length - 1];
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) { db = null; }
  if (!db || !db.items) db = seed();
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* sin persistencia */ } };
  const taken = (f, h) => db.items.some((a) => a.fecha === f && a.hora === h && a.estado !== 'cancelado');

  B.mockApi = {
    listarChats() {
      return wait(CH.map((c) => ({ telefono: c.telefono, nombre: c.nombre, bot_pausado: eff(c), pausado_hasta: c.pausado_hasta, ultimo_mensaje_at: lastOf(c).created_at, ultimo_mensaje: lastOf(c).texto, ultimo_emisor: lastOf(c).emisor }))
        .sort((a, b) => (a.ultimo_mensaje_at < b.ultimo_mensaje_at ? 1 : -1)));
    },
    listarMensajes(t) { const c = chatBy(t); return wait(c ? c.msgs : []); },
    pausarChat(t, pausar) {
      const c = chatBy(t); if (!c) return Promise.reject(E('El chat no existe.', 404));
      c.bot_pausado = !!pausar; c.pausado_hasta = pausar ? ahead(120) : null;
      return wait({ ok: true, bot_pausado: c.bot_pausado, pausado_hasta: c.pausado_hasta });
    },
    enviarMensaje(t, texto) {
      const c = chatBy(t); if (!c) return Promise.reject(E('El chat no existe.', 404));
      const m = { id: mid++, emisor: 'humano', texto, created_at: new Date().toISOString() };
      c.msgs.push(m); c.bot_pausado = true; c.pausado_hasta = ahead(120);
      return wait({ ok: true, mensaje: m, pausado_hasta: c.pausado_hasta });
    },
    reset() { db = seed(); persist(); location.reload(); },
    listarReservas({ desde, hasta }) {
      return wait(db.items.filter((a) => (!desde || a.fecha >= desde) && (!hasta || a.fecha <= hasta)));
    },
    listarServicios() { return wait(SERV); },
    disponibilidad({ fecha, hora }) {
      if (!fecha) return Promise.reject(E('Falta la fecha.', 400));
      if (hora) return wait({ fecha, hora, disponible: u.isOpenDay(fecha) && u.slots().includes(hora) && !taken(fecha, hora) });
      return wait({ fecha, ocupados: db.items.filter((a) => a.fecha === fecha && a.estado !== 'cancelado').map((a) => a.hora) });
    },
    crearReserva(d) {
      const bad = (m, s) => Promise.reject(E(m, s || 400));
      if (!d.nombre || !d.telefono || !d.servicio || !d.fecha || !d.hora) return bad('Faltan datos obligatorios.');
      if (d.fecha < u.today()) return bad('No se pueden crear turnos en fechas pasadas.');
      if (!u.isOpenDay(d.fecha) || !u.slots().includes(d.hora)) return bad('Fuera del horario de atención.');
      if (!SERV.some((s) => s.nombre === d.servicio)) return bad('El servicio no existe.');
      if (taken(d.fecha, d.hora)) return bad('Ese horario ya está ocupado.', 409);
      const r = { id: db.nextId++, nombre: d.nombre, telefono: d.telefono, servicio: d.servicio, fecha: d.fecha, hora: d.hora, estado: 'confirmado', origen: 'panel', created_at: new Date().toISOString() };
      db.items.push(r); persist();
      return wait({ ok: true, reserva: r });
    },
    actualizarEstado(id, estado) {
      if (!['cancelado', 'completado'].includes(estado)) return Promise.reject(E('Estado inválido.', 400));
      const a = db.items.find((x) => String(x.id) === String(id));
      if (!a) return Promise.reject(E('El turno no existe.', 404));
      if (a.estado !== 'confirmado') return Promise.reject(E('El turno ya no está confirmado.', 409));
      a.estado = estado; persist();
      return wait({ ok: true, reserva: a });
    }
  };
})(window);
