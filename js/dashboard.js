(function (w) {
  const B = w.Barber, u = B.u, S = B.appts;
  B.dashboard = {
    render(root) {
      const t = u.today(), now = u.nowHM(), hoy = S.byDate(t), n = (e) => hoy.filter((a) => a.estado === e).length;
      const act = hoy.filter((a) => a.estado !== 'cancelado');
      const prox = S.sort(S.items.filter((a) => a.estado === 'confirmado' && (a.fecha > t || (a.fecha === t && a.hora >= now)))).slice(0, 6);
      const tot = hoy.length || 1;
      const row = (a) => `<button type="button" class="row" data-id="${u.esc(a.id)}"><span class="row-time">${a.fecha === t ? u.esc(a.hora) : u.esc(u.cap(u.fmtDate(a.fecha, { weekday: 'short', day: 'numeric' })) + ' ' + a.hora)}</span><span class="row-main"><b>${u.esc(a.nombre)}</b><small>${u.esc(a.servicio)}</small></span><span class="row-src">${u.origen(a.origen)}</span></button>`;
      const stat = (l, v, c) => `<div class="stat ${c || ''}"><b>${v}</b><span>${l}</span></div>`;
      const line = (k, v) => `<dt>${k}</dt><dd>${v}</dd>`;
      const head = !u.isOpenDay(t) ? 'Hoy no hay atención' : act.length ? 'Hoy tenés ' + act.length + (act.length === 1 ? ' turno' : ' turnos') : 'Hoy no tenés turnos';
      root.innerHTML = `<div class="dash-head"><div><p class="muted">${u.esc(u.cap(u.fmtDate(t, { weekday: 'long', day: 'numeric', month: 'long' })))}</p><h3 class="big">${head}</h3></div>
        <div class="actions"><button type="button" class="btn btn-primary" data-act="new">Nuevo turno</button><button type="button" class="btn btn-ghost" data-act="agenda">Ver agenda</button></div></div>
        <section class="stats" aria-label="Turnos de hoy">${stat('Turnos de hoy', hoy.length)}${stat('Confirmados', n('confirmado'), 'confirmado')}${stat('Completados', n('completado'), 'completado')}${stat('Cancelados', n('cancelado'), 'cancelado')}</section>
        <div class="dash-cols">
          <section class="panel"><h4>Próximos turnos</h4>${prox.length ? prox.map(row).join('') : '<p class="empty">No hay turnos confirmados por delante.</p>'}</section>
          <section class="panel"><h4>Resumen del día</h4>
            <div class="bar" role="img" aria-label="Distribución de estados">${['confirmado', 'completado', 'cancelado'].map((e) => `<span class="${e}" style="width:${hoy.length ? (n(e) / tot) * 100 : 0}%"></span>`).join('')}</div>
            <dl class="detail compact">${line('Por WhatsApp', hoy.filter((a) => a.origen === 'whatsapp').length)}${line('Cargados desde el panel', hoy.filter((a) => a.origen === 'panel').length)}
              ${line('Primer turno', act.length ? u.esc(act[0].hora + ' · ' + act[0].nombre) : '—')}${line('Último turno', act.length ? u.esc(act[act.length - 1].hora + ' · ' + act[act.length - 1].nombre) : '—')}
              ${line('Pendientes de hoy', hoy.filter((a) => a.estado === 'confirmado' && a.hora >= now).length)}</dl></section></div>`;
      root.onclick = (e) => {
        const r = e.target.closest('.row'), b = e.target.closest('[data-act]');
        if (r) S.openDetail(r.dataset.id);
        else if (b && b.dataset.act === 'new') B.forms.openCreate();
        else if (b && b.dataset.act === 'agenda') location.hash = '#/calendario';
      };
    }
  };
})(window);
