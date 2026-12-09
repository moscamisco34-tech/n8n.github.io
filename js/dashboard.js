
(function (w) {
  const B = w.Barber, u = B.u, S = B.appts;

  B.dashboard = {
    render(root) {
      const t = u.today();
      const now = u.nowHM();
      const hoy = S.byDate(t);

      // Calcular el rango de la semana (lunes a domingo)
      const dia = new Date(t + 'T12:00:00');
      const lunes = new Date(dia);
      lunes.setDate(dia.getDate() - ((dia.getDay() + 6) % 7));

      const domingo = new Date(lunes);
      domingo.setDate(lunes.getDate() + 6);

      const formato = (d) => {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      };

      const semana = S.items.filter(
        (a) => a.fecha >= formato(lunes) && a.fecha <= formato(domingo)
      );

      const n = (e) => semana.filter((a) => a.estado === e).length;

      const act = hoy.filter((a) => a.estado !== 'cancelado');

      const prox = S.sort(
        S.items.filter(
          (a) =>
            a.estado === 'confirmado' &&
            (a.fecha > t || (a.fecha === t && a.hora >= now))
        )
      ).slice(0, 6);

      const tot = hoy.length || 1;

      const row = (a) =>
        `<button type="button" class="row" data-id="${u.esc(a.id)}">
          <span class="row-time">${a.fecha === t
            ? u.esc(a.hora)
            : u.esc(u.cap(u.fmtDate(a.fecha, {
                weekday: 'short',
                day: 'numeric'
              })) + ' ' + a.hora)}
          </span>
          <span class="row-main">
            <b>${u.esc(a.nombre)}</b>
            <small>${u.esc(a.servicio)}</small>
          </span>
          <span class="row-src">${u.origen(a.origen)}</span>
        </button>`;

      const stat = (l, v, c) =>
        `<div class="stat ${c || ''}"><b>${v}</b><span>${l}</span></div>`;

      const line = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;

      const head = !u.isOpenDay(t)
        ? 'Hoy no hay atención'
        : act.length
          ? 'Hoy tenés ' + act.length +
            (act.length === 1 ? ' turno' : ' turnos')
          : 'Hoy no tenés turnos';

      root.innerHTML = `
        <div class="dash-head">
          <div>
            <p class="muted">${u.esc(u.cap(u.fmtDate(t, {
              weekday: 'long',
              day: 'numeric',
              month: 'long'
            })))}</p>
            <h3 class="big">${head}</h3>
          </div>
          <div class="actions">
            <button type="button" class="btn btn-primary" data-act="new">Nuevo turno</button>
            <button type="button" class="btn btn-ghost" data-act="agenda">Ver agenda</button>
          </div>
        </div>

        <section class="stats" aria-label="Turnos">
          ${stat('Turnos de hoy', hoy.length)}
          ${stat('Confirmados (semana)', n('confirmado'), 'confirmado')}
          ${stat('Completados (semana)', n('completado'), 'completado')}
          ${stat('Cancelados (semana)', n('cancelado'), 'cancelado')}
        </section>

        <div class="dash-cols">
          <section class="panel">
            <h4>Próximos turnos</h4>
            ${prox.length
              ? prox.map(row).join('')
              : '<p class="empty">No hay turnos confirmados por delante.</p>'}
          </section>

          <section class="panel">
            <h4>Resumen del día</h4>
            <div class="bar" role="img" aria-label="Distribución de estados">
              ${['confirmado', 'completado', 'cancelado']
                .map((e) =>
                  `<span class="${e}" style="width:${
                    hoy.length ? (hoy.filter(a => a.estado === e).length / tot) * 100 : 0
                  }%"></span>`
                ).join('')}
            </div>

            <dl class="detail compact">
              ${line('Por WhatsApp', hoy.filter((a) => a.origen === 'whatsapp').length)}
              ${line('Cargados desde el panel', hoy.filter((a) => a.origen === 'panel').length)}
              ${line('Primer turno', act.length ? u.esc(act[0].hora + ' · ' + act[0].nombre) : '—')}
              ${line('Último turno', act.length ? u.esc(act[act.length - 1].hora + ' · ' + act[act.length - 1].nombre) : '—')}
              ${line('Pendientes de hoy', hoy.filter((a) => a.estado === 'confirmado' && a.hora >= now).length)}
            </dl>
          </section>
        </div>`;

      root.onclick = (e) => {
        const r = e.target.closest('.row');
        const b = e.target.closest('[data-act]');

        if (r) S.openDetail(r.dataset.id);
        else if (b && b.dataset.act === 'new') B.forms.openCreate();
        else if (b && b.dataset.act === 'agenda') location.hash = '#/calendario';
      };
    }
  };
})(window);
