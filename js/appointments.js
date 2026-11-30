/* Estado de reservas (única fuente de verdad en el front) + modal de detalle. */
(function (w) {
  const B = w.Barber, u = B.u;
  const S = (B.appts = { items: [], range: null });
  const key = (a) => a.fecha + ' ' + a.hora;

  S.sort = (arr, dir) => arr.slice().sort((a, b) => (dir || 1) * (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
  S.find = (id) => S.items.find((a) => String(a.id) === String(id));
  S.byDate = (f) => S.sort(S.items.filter((a) => a.fecha === f));

  // Garantiza que el rango [desde,hasta] esté cargado. Devuelve true si hizo una carga (y avisó el cambio).
  S.ensure = async (desde, hasta, force) => {
    const t = u.today(), dd = u.addDays(t, -60), dh = u.addDays(t, 120), r = S.range;
    const want = { desde: [desde || dd, dd].sort()[0], hasta: [hasta || dh, dh].sort().pop() };
    if (r) { if (r.desde < want.desde) want.desde = r.desde; if (r.hasta > want.hasta) want.hasta = r.hasta; }
    if (!force && r && want.desde === r.desde && want.hasta === r.hasta) return false;
    S.items = await B.api.listarReservas(want);
    S.range = want;
    B.emit('appts:changed');
    return true;
  };
  const refresh = () => S.ensure(null, null, true).catch(() => B.modal.toast('Se guardó, pero no pudimos actualizar la agenda. Recargá la página.', 'error'));

  S.crear = async (d) => { const r = await B.api.crearReserva(Object.assign({}, d, { origen: 'panel' })); await refresh(); return r; };
  S.setEstado = async (id, estado) => { await B.api.actualizarEstado(id, estado); await refresh(); };

  S.openDetail = (id) => {
    const a = S.find(id);
    if (!a) return;
    const row = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
    const html = '<dl class="detail">' +
      row('Cliente', u.esc(a.nombre)) + row('Teléfono', u.esc(a.telefono)) + row('Servicio', u.esc(a.servicio)) +
      row('Fecha', u.esc(u.cap(u.fmtDate(a.fecha, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })))) +
      row('Hora', u.esc(a.hora)) + row('Estado', u.badge(a.estado)) + row('Origen', u.origen(a.origen)) +
      row('Creado', u.esc(u.fmtDateTime(a.created_at))) + '</dl>';
    const acts = a.estado === 'confirmado'
      ? [{ label: 'Cancelar turno', cls: 'btn-danger-ghost', onClick: () => change(a, 'cancelado') },
         { label: 'Marcar como completado', cls: 'btn-primary', onClick: () => change(a, 'completado') }]
      : [{ label: 'Cerrar', cls: 'btn-ghost', onClick: B.modal.close }];
    B.modal.open({ title: 'Detalle del turno', html, actions: acts });
  };

  async function change(a, estado) {
    const cancel = estado === 'cancelado';
    const ok = await B.modal.confirm({
      title: cancel ? '¿Cancelar este turno?' : '¿Marcar como completado?',
      message: (cancel ? 'Se cancelará el turno de ' : 'Se marcará como completado el turno de ') + a.nombre + ' (' + a.hora + '). El registro se conserva.',
      confirmText: cancel ? 'Sí, cancelar turno' : 'Sí, marcar completado', danger: cancel
    });
    if (!ok) return;
    try {
      await S.setEstado(a.id, estado);
      B.modal.close();
      B.modal.toast(cancel ? 'Turno cancelado' : 'Turno completado', 'ok');
    } catch (e) { B.modal.toast('No se pudo actualizar el turno: ' + e.message, 'error'); }
  }
})(window);
