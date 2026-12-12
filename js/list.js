/* Listado de turnos con búsqueda, filtros y orden cronológico. */
(function (w) {
  const B = w.Barber, u = B.u, S = B.appts;
  const f = { q: '', fecha: '', estado: '', origen: '', dir: -1 };
  const opts = (map, val, ph) => `<option value="">${ph}</option>` + Object.keys(map).map((k) => `<option value="${k}"${k === val ? ' selected' : ''}>${map[k]}</option>`).join('');

  B.list = {
    render(root) {
      root.innerHTML = `<div class="filters">
        <input type="search" id="f-q" placeholder="Buscar por nombre o teléfono" value="${u.esc(f.q)}" aria-label="Buscar">
        <input type="date" id="f-fecha" value="${f.fecha}" aria-label="Filtrar por fecha">
        <select id="f-estado" aria-label="Estado">${opts(B.ESTADOS, f.estado, 'Todos los estados')}</select>
        <select id="f-origen" aria-label="Origen">${opts(B.ORIGENES, f.origen, 'Todos los orígenes')}</select>
        <button type="button" class="btn btn-ghost" id="f-sort"></button>
        <button type="button" class="btn btn-ghost" id="f-clear">Limpiar</button></div>
        <p class="muted small" id="f-count"></p><div class="table-wrap" id="tbl"></div>`;
      const bind = (id, k, ev) => u.$(id, root).addEventListener(ev, (e) => { f[k] = e.target.value; draw(root); });
      bind('#f-q', 'q', 'input'); bind('#f-fecha', 'fecha', 'change'); bind('#f-estado', 'estado', 'change'); bind('#f-origen', 'origen', 'change');
      u.$('#f-sort', root).addEventListener('click', () => { f.dir = -f.dir; draw(root); });
      u.$('#f-clear', root).addEventListener('click', () => { Object.assign(f, { q: '', fecha: '', estado: '', origen: '' }); B.list.render(root); });
      u.$('#tbl', root).addEventListener('click', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr) S.openDetail(tr.dataset.id); });
      draw(root);
    }
  };

  function draw(root) {
    const q = f.q.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    const rows = S.sort(S.items.filter((a) =>
      (!q || a.nombre.toLowerCase().includes(q) || (qd && a.telefono.replace(/\D/g, '').includes(qd))) &&
      (!f.fecha || a.fecha === f.fecha) && (!f.estado || a.estado === f.estado) && (!f.origen || a.origen === f.origen)), f.dir);
    u.$('#f-sort', root).textContent = f.dir === -1 ? 'Más recientes primero' : 'Más antiguos primero';
    const r = S.range;
    u.$('#f-count', root).textContent = rows.length + ' de ' + S.items.length + ' turnos' + (r ? ' · período cargado: ' + u.fmtDate(r.desde, { day: 'numeric', month: 'short' }) + ' al ' + u.fmtDate(r.hasta, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
    u.$('#tbl', root).innerHTML = rows.length
      ? `<table><thead><tr><th>Cliente</th><th>Teléfono</th><th>Servicio</th><th>Fecha</th><th>Hora</th><th>Estado</th><th>Origen</th></tr></thead><tbody>` +
        rows.map((a) => `<tr data-id="${u.esc(a.id)}" tabindex="0"><td data-l="Cliente"><b>${u.esc(a.nombre)}</b></td><td data-l="Teléfono">${u.esc(a.telefono)}</td><td data-l="Servicio">${u.esc(a.servicio)}</td><td data-l="Fecha">${u.esc(u.fmtDate(a.fecha, { weekday: 'short', day: 'numeric', month: 'short' }))}</td><td data-l="Hora">${u.esc(a.hora)}</td><td data-l="Estado">${u.badge(a.estado)}</td><td data-l="Origen">${u.origen(a.origen)}</td></tr>`).join('') + '</tbody></table>'
      : '<p class="empty">No hay turnos que coincidan con los filtros.</p>';
    u.$$('tr[data-id]', root).forEach((tr) => tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') S.openDetail(tr.dataset.id); }));
  }
})(window);
