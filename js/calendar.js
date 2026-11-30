/* Calendario propio (sin librerías): vistas día, semana y mes. */
(function (w) {
  const B = w.Barber, u = B.u, S = B.appts;
  const st = { view: 'week', date: u.today() };
  let root;
  const mondayOf = (s) => { const d = u.parse(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return u.ymd(d); };

  function rangeOf() {
    if (st.view === 'day') return [st.date, st.date];
    if (st.view === 'week') { const m = mondayOf(st.date); return [m, u.addDays(m, 6)]; }
    const d = u.parse(st.date), first = u.ymd(new Date(d.getFullYear(), d.getMonth(), 1)), last = u.ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    return [mondayOf(first), u.addDays(mondayOf(last), 6)];
  }
  function title() {
    if (st.view === 'day') return u.cap(u.fmtDate(st.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
    if (st.view === 'week') { const [a, b] = rangeOf(); return u.fmtDate(a, { day: 'numeric', month: 'short' }) + ' – ' + u.fmtDate(u.addDays(b, -1), { day: 'numeric', month: 'short', year: 'numeric' }); }
    return u.cap(u.parse(st.date).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }));
  }
  function shift(n) {
    if (st.view === 'month') { const d = u.parse(st.date); d.setDate(1); d.setMonth(d.getMonth() + n); st.date = u.ymd(d); }
    else st.date = u.addDays(st.date, n * (st.view === 'week' ? 7 : 1));
    draw();
  }

  const SL = u.slots(), base = (() => { const [h, m] = SL[0].split(':').map(Number); return h * 60 + m; })();
  const slotOf = (h) => { const [a, b] = h.split(':').map(Number); const i = Math.floor((a * 60 + b - base) / B.config.HORARIO.intervaloMin); return SL[Math.max(0, Math.min(SL.length - 1, i))]; };
  const chip = (a, full) => `<button type="button" class="ev ${a.estado}" data-id="${u.esc(a.id)}" title="${u.esc(a.hora + ' · ' + a.nombre + ' · ' + a.servicio)}">${full ? `<b>${u.esc(a.hora)}</b> ` : ''}<span>${u.esc(a.nombre)}</span>${full ? `<i>${u.esc(a.servicio)}</i>` : ''}</button>`;

  function grid() {
    const t = u.today(), now = u.nowHM(), [a] = rangeOf();
    const days = st.view === 'day' ? [st.date] : [0, 1, 2, 3, 4, 5, 6].map((i) => u.addDays(a, i)).filter(u.isOpenDay);
    const map = {};
    S.items.forEach((x) => { if (days.includes(x.fecha)) (map[x.fecha + '|' + slotOf(x.hora)] = map[x.fecha + '|' + slotOf(x.hora)] || []).push(x); });
    let h = `<div class="grid" style="--cols:${days.length}"><div class="gh"></div>` +
      days.map((d) => `<div class="gh${d === t ? ' today' : ''}"><span>${u.cap(u.fmtDate(d, { weekday: 'short' }))}</span><b>${u.parse(d).getDate()}</b></div>`).join('');
    SL.forEach((s) => {
      h += `<div class="gt">${s}</div>`;
      days.forEach((d) => {
        const evs = S.sort(map[d + '|' + s] || []), closed = !u.isOpenDay(d), past = d < t || (d === t && s <= now);
        const free = !closed && !past && !evs.some((e) => e.estado !== 'cancelado');
        h += `<div class="cell${closed ? ' closed' : ''}${past ? ' past' : ''}${free ? ' free' : ''}" data-fecha="${d}" data-hora="${s}">${evs.map((e) => chip(e, st.view === 'day')).join('')}</div>`;
      });
    });
    return h + '</div>';
  }

  function month() {
    const [a, b] = rangeOf(), cur = u.parse(st.date).getMonth(), t = u.today();
    let h = '<div class="month">' + ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<div class="mh">${d}</div>`).join('');
    for (let d = a; d <= b; d = u.addDays(d, 1)) {
      const evs = S.byDate(d), dt = u.parse(d);
      h += `<div class="mc${dt.getMonth() !== cur ? ' other' : ''}${d === t ? ' today' : ''}${u.isOpenDay(d) ? '' : ' closed'}"><button type="button" class="mday" data-goto="${d}">${dt.getDate()}</button>` +
        evs.slice(0, 3).map((e) => `<button type="button" class="ev ${e.estado}" data-id="${u.esc(e.id)}"><b>${u.esc(e.hora)}</b> <span>${u.esc(e.nombre)}</span></button>`).join('') +
        (evs.length > 3 ? `<button type="button" class="more" data-goto="${d}">+${evs.length - 3} más</button>` : '') + '</div>';
    }
    return h + '</div>';
  }

  function draw() {
    const [a, b] = rangeOf();
    const vb = (v, l) => `<button type="button" data-view="${v}" aria-pressed="${st.view === v}">${l}</button>`;
    root.innerHTML = `<div class="cal-bar"><div class="cal-nav"><button type="button" class="btn btn-ghost" data-nav="-1" aria-label="Anterior">‹</button><button type="button" class="btn btn-ghost" data-nav="0">Hoy</button><button type="button" class="btn btn-ghost" data-nav="1" aria-label="Siguiente">›</button><h3 class="cal-title">${u.esc(title())}</h3></div>
      <div class="seg">${vb('day', 'Día')}${vb('week', 'Semana')}${vb('month', 'Mes')}</div></div>
      <div class="legend"><span class="badge confirmado">Confirmado</span><span class="badge completado">Completado</span><span class="badge cancelado">Cancelado</span></div>
      <div class="cal-body">${st.view === 'month' ? month() : grid()}</div>`;
    S.ensure(a, b).catch((e) => B.app.showError(e));
  }

  B.calendar = {
    render(el) {
      root = el;
      root.onclick = (e) => {
        const g = (s) => e.target.closest(s);
        if (g('[data-nav]')) { const n = +g('[data-nav]').dataset.nav; if (n === 0) { st.date = u.today(); draw(); } else shift(n); }
        else if (g('[data-view]')) { st.view = g('[data-view]').dataset.view; draw(); }
        else if (g('[data-goto]')) { st.date = g('[data-goto]').dataset.goto; st.view = 'day'; draw(); }
        else if (g('.ev')) S.openDetail(g('.ev').dataset.id);
        else if (g('.cell.free')) B.forms.openCreate({ fecha: g('.cell.free').dataset.fecha, hora: g('.cell.free').dataset.hora });
      };
      draw();
    }
  };
})(window);
