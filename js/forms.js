/* Formulario "Nuevo turno": validar → consultar disponibilidad → confirmar → guardar (origen: panel). */
(function (w) {
  const B = w.Barber, u = B.u;
  const F = (B.forms = {});

  function validate(d) {
    const e = {};
    if (d.nombre.trim().length < 2) e.nombre = 'Ingresá el nombre del cliente.';
    const dig = d.telefono.replace(/\D/g, '');
    if (!dig) e.telefono = 'Ingresá el teléfono.';
    else if (dig.length < 8 || dig.length > 15) e.telefono = 'El teléfono debe tener entre 8 y 15 dígitos.';
    if (!d.servicio) e.servicio = 'Elegí un servicio.';
    if (!d.fecha) e.fecha = 'Elegí una fecha.';
    else if (d.fecha < u.today()) e.fecha = 'No se pueden crear turnos en fechas pasadas.';
    else if (!u.isOpenDay(d.fecha)) e.fecha = 'Atendemos de lunes a sábado.';
    if (!d.hora) e.hora = 'Elegí un horario.';
    else if (d.fecha === u.today() && d.hora <= u.nowHM()) e.hora = 'Ese horario ya pasó.';
    else if (!u.slots().includes(d.hora)) e.hora = 'Fuera del horario de atención (9:00 a 18:00).';
    return e;
  }

  F.openCreate = (pref) => {
    pref = pref || {};
    const root = document.createElement('div');
    const data = { nombre: '', telefono: '', servicio: '', fecha: pref.fecha || '', hora: pref.hora || '' };
    let token = 0;
    const err = (n, m) => { const el = u.$('[data-for="' + n + '"]', root); if (el) el.textContent = m || ''; };
    const formError = (m) => { const el = u.$('.form-error', root); if (el) { el.textContent = m; el.hidden = !m; } };
    B.modal.open({ title: 'Nuevo turno', node: root, onClose: () => { token++; } });

    function boot() {
      root.innerHTML = '<p class="muted">Cargando servicios…</p>';
      B.modal.setActions([{ label: 'Cancelar', onClick: B.modal.close }]);
      B.services.load().then(() => {
        if (!B.services.list.length) throw new Error('La lista de servicios está vacía.');
        step1();
      }).catch((e) => {
        root.innerHTML = '<div class="form-error">No pudimos cargar los servicios: ' + u.esc(e.message) + '</div>';
        B.modal.setActions([{ label: 'Cerrar', onClick: B.modal.close }, { label: 'Reintentar', cls: 'btn-primary', onClick: () => { B.services.loaded = false; boot(); } }]);
      });
    }

    function step1() {
      const opts = B.services.list.map((s) => `<option value="${u.esc(s.nombre)}">${u.esc(s.nombre)}${s.precio != null && s.precio !== '' ? ' — ' + u.esc(u.money(s.precio)) : ''}</option>`).join('');
      root.innerHTML = `<form class="form" novalidate>
        <label>Nombre del cliente<input name="nombre" autocomplete="off"><small class="err" data-for="nombre"></small></label>
        <label>Teléfono<input name="telefono" inputmode="tel" autocomplete="off" placeholder="Ej: 11 5555 1234"><small class="err" data-for="telefono"></small></label>
        <label>Servicio<select name="servicio"><option value="">Elegí un servicio</option>${opts}</select><small class="err" data-for="servicio"></small></label>
        <div class="row2">
          <label>Fecha<input type="date" name="fecha" min="${u.today()}"><small class="err" data-for="fecha"></small></label>
          <label>Hora<select name="hora" disabled></select><small class="err" data-for="hora"></small></label>
        </div>
        <p class="hint" data-slot-msg></p>
        <div class="form-error" role="alert" hidden></div></form>`;
      const el = u.$('form', root).elements;
      ['nombre', 'telefono', 'servicio', 'fecha'].forEach((k) => { el[k].value = data[k]; });
      el.fecha.addEventListener('change', () => { data.hora = ''; loadSlots(); });
      u.$('form', root).addEventListener('submit', (e) => { e.preventDefault(); review(u.$('.btn-primary', u.$('.dlg-actions'))); });
      B.modal.setActions([{ label: 'Cancelar', onClick: B.modal.close }, { label: 'Revisar turno', cls: 'btn-primary', onClick: review }]);
      loadSlots();
    }

    async function loadSlots() {
      const el = u.$('form', root).elements, sel = el.hora, msg = u.$('[data-slot-msg]', root), fecha = el.fecha.value, my = ++token;
      sel.disabled = true; msg.textContent = ''; err('hora', ''); err('fecha', '');
      const none = (t) => { sel.innerHTML = `<option value="">${t}</option>`; };
      if (!fecha) return none('Elegí una fecha primero');
      if (fecha < u.today()) { err('fecha', 'No se pueden crear turnos en fechas pasadas.'); return none('—'); }
      if (!u.isOpenDay(fecha)) { err('fecha', 'Atendemos de lunes a sábado.'); return none('—'); }
      none('Consultando disponibilidad…');
      try {
        const r = await B.api.disponibilidad({ fecha });
        if (my !== token) return;
        const occ = new Set(r.ocupados), now = u.nowHM(), isToday = fecha === u.today();
        let free = 0;
        sel.innerHTML = '<option value="">Elegí un horario</option>' + u.slots().map((h) => {
          const busy = occ.has(h), past = isToday && h <= now;
          if (!busy && !past) free++;
          return `<option value="${h}"${busy || past ? ' disabled' : ''}>${h}${busy ? ' · ocupado' : past ? ' · ya pasó' : ''}</option>`;
        }).join('');
        sel.disabled = false;
        if (data.hora) sel.value = data.hora;
        msg.textContent = free ? free + (free === 1 ? ' horario libre' : ' horarios libres') : 'No quedan horarios libres este día.';
      } catch (e) {
        if (my !== token) return;
        none('No disponible');
        err('hora', 'No pudimos consultar la disponibilidad: ' + e.message);
      }
    }

    async function review(btn) {
      const el = u.$('form', root).elements;
      ['nombre', 'telefono', 'servicio', 'fecha', 'hora'].forEach((k) => { data[k] = el[k].value; });
      const e = validate(data);
      ['nombre', 'telefono', 'servicio', 'fecha', 'hora'].forEach((k) => err(k, e[k]));
      formError('');
      if (Object.keys(e).length) { const f = u.$('.err:not(:empty)', root); if (f) f.previousElementSibling.focus(); return; }
      btn.disabled = true; btn.textContent = 'Verificando…';
      try {
        const r = await B.api.disponibilidad({ fecha: data.fecha, hora: data.hora });
        if (!r.disponible) { err('hora', 'Ese horario ya no está disponible. Elegí otro.'); data.hora = ''; loadSlots(); }
        else step2();
      } catch (x) { formError('No pudimos verificar la disponibilidad: ' + x.message); }
      finally { btn.disabled = false; btn.textContent = 'Revisar turno'; }
    }

    function step2() {
      const row = (k, v) => `<dt>${k}</dt><dd>${u.esc(v)}</dd>`;
      const s = B.services.list.find((x) => x.nombre === data.servicio);
      root.innerHTML = '<p class="lead">Revisá los datos antes de guardar.</p><dl class="detail">' +
        row('Cliente', data.nombre.trim()) + row('Teléfono', data.telefono.trim()) +
        row('Servicio', data.servicio + (s && s.precio != null && s.precio !== '' ? ' — ' + u.money(s.precio) : '')) +
        row('Fecha', u.cap(u.fmtDate(data.fecha, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))) +
        row('Hora', data.hora) + row('Origen', 'Panel') + '</dl><div class="form-error" role="alert" hidden></div>';
      B.modal.setActions([{ label: 'Volver', onClick: step1 }, { label: 'Confirmar y guardar', cls: 'btn-primary', onClick: save }]);
    }

    async function save(btn) {
      btn.disabled = true; btn.textContent = 'Guardando…';
      try {
        await B.appts.crear({ nombre: data.nombre.trim(), telefono: data.telefono.trim(), servicio: data.servicio, fecha: data.fecha, hora: data.hora });
        B.modal.close();
        B.modal.toast('Turno guardado', 'ok');
      } catch (x) {
        if (x.status === 409) { data.hora = ''; step1(); formError('Ese horario se acaba de ocupar. Elegí otro.'); }
        else { formError('El turno NO se guardó: ' + x.message); btn.disabled = false; btn.textContent = 'Confirmar y guardar'; }
      }
    }

    boot();
  };
})(window);
