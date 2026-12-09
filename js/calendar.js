/* Calendario compacto: Mes (con panel del día), Semana (7 días) y Día (turnos por hora). Sin scroll interno. */
(function (w) {
  const B = w.Barber, u = B.u, S = B.appts, fd = u.fmtDate, cap = u.cap, esc = u.esc;
  const st = { view: 'month', date: u.today() };
  let root;
  const SL = u.slots();
  const mondayOf = (s) => { const d = u.parse(s); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return u.ymd(d); };
  const act = (e) => e.estado !== 'cancelado';
  const base = (() => { const [h, m] = SL[0].split(':').map(Number); return h * 60 + m; })();
  const slotOf = (h) => { const [a, b] = h.split(':').map(Number); const i = Math.floor((a * 60 + b - base) / B.config.HORARIO.intervaloMin); return SL[Math.max(0, Math.min(SL.length - 1, i))]; };

  function rangeOf() {
    if (st.view === 'day') return [st.date, st.date];
    if (st.view === 'week') { const m = mondayOf(st.date); return [m, u.addDays(m, 6)]; }
    const d = u.parse(st.date), first = u.ymd(new Date(d.getFullYear(), d.getMonth(), 1)), last = u.ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    return [mondayOf(first), u.addDays(mondayOf(last), 6)];
  }
  function title() {
    if (st.view === 'day') return cap(fd(st.date, { weekday: 'long', day: 'numeric', month: 'long' }));
    if (st.view === 'week') { const [a, b] = rangeOf(); return fd(a, { day: 'numeric', month: 'short' }) + ' – ' + fd(b, { day: 'numeric', month: 'short', year: 'numeric' }); }
    return cap(u.parse(st.date).toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }));
  }
  function shift(n) {
    if (st.view === 'month') {
      const d = u.parse(st.date), t = new Date(d.getFullYear(), d.getMonth() + n, 1), td = u.parse(u.today());
      st.date = t.getFullYear() === td.getFullYear() && t.getMonth() === td.getMonth() ? u.today() : u.ymd(t);
    } else st.date = u.addDays(st.date, n * (st.view === 'week' ? 7 : 1));
    draw();
  }

  const turno = (a, k) => `<button type="button" class="trn ${a.estado}" data-id="${esc(a.id)}" style="--i:${k}"><time>${esc(a.hora)}</time><span class="nm"><b>${esc(a.nombre)}</b><small>${esc(a.servicio)}</small></span>${u.badge(a.estado)}</button>`;

  function month() {
    const [a, b] = rangeOf(), cur = u.parse(st.date).getMonth(), t = u.today(), idx = {};
    S.items.forEach((x) => { (idx[x.fecha] = idx[x.fecha] || []).push(x); });
    let h = '<div class="mgrid">' + ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<div class="mh">${d}</div>`).join(''), k = 0;
    for (let d = a; d <= b; d = u.addDays(d, 1), k++) {
      const ev = idx[d] || [], n = ev.filter(act).length, dt = u.parse(d);
      h += `<button type="button" class="mc${dt.getMonth() !== cur ? ' other' : ''}${d === t ? ' today' : ''}${d === st.date ? ' sel' : ''}${u.isOpenDay(d) ? '' : ' closed'}" data-d="${d}" style="--i:${k}"><span class="num">${dt.getDate()}</span>${n ? `<span class="cnt">${n}</span>` : ''}<span class="dots">${ev.slice(0, 6).map((e) => `<i class="${e.estado}"></i>`).join('')}</span></button>`;
    }
    return h + '</div>';
  }

  function side() {
    const d = st.date, t = u.today(), ev = S.byDate(d), open = u.isOpenDay(d), n = ev.filter(act).length;
    return `<div class="side-head"><div><p class="muted">${esc(cap(fd(d, { weekday: 'long' })))}</p><h3>${esc(fd(d, { day: 'numeric', month: 'long' }))}</h3></div>${open && d >= t ? `<button type="button" class="btn btn-primary" data-new="${d}">+ Turno</button>` : ''}</div>` +
      (!open ? '<p class="empty">Cerrado · día sin atención.</p>'
        : ev.length ? `<p class="muted small">${n} ${n === 1 ? 'turno' : 'turnos'}${ev.length > n ? ' · ' + (ev.length - n) + ' cancelado' + (ev.length - n > 1 ? 's' : '') : ''}</p><div class="tlist">${ev.map(turno).join('')}</div>`
        : '<p class="empty">Sin turnos este día.</p>');
  }

  function week() {
    const [a] = rangeOf(), t = u.today();
    let h = '<div class="wgrid">';
    for (let i = 0; i < 7; i++) {
      const d = u.addDays(a, i), ev = S.byDate(d), open = u.isOpenDay(d);
      h += `<section class="wcol${d === t ? ' today' : ''}${open ? '' : ' closed'}" style="--i:${i}"><button type="button" class="wh" data-goto="${d}"><span>${cap(fd(d, { weekday: 'short' }))}</span><b>${u.parse(d).getDate()}</b></button>` +
        (!open ? '<p class="none">Cerrado</p>' : ev.length ? ev.map((e) => `<button type="button" class="wev ${e.estado}" data-id="${esc(e.id)}"><time>${esc(e.hora)}</time><span>${esc(e.nombre)}</span></button>`).join('') : '<p class="none">Sin turnos</p>') + '</section>';
    }
    return h + '</div>';
  }

  function day() {
    const d = st.date, t = u.today(), now = u.nowHM(), map = {};
    if (!u.isOpenDay(d)) return '<p class="empty">Cerrado · día sin atención.</p>';
    S.byDate(d).forEach((x) => { (map[slotOf(x.hora)] = map[slotOf(x.hora)] || []).push(x); });
    return '<div class="slots">' + SL.map((s, i) => {
      const ev = map[s] || [], busy = ev.some(act), free = !busy && (d > t || (d === t && s > now));
      return `<div class="slot${busy ? ' busy' : ''}" style="--i:${i}"><time>${s}</time>` +
        ev.map((e) => `<button type="button" class="sev ${e.estado}" data-id="${esc(e.id)}"><b>${esc(e.nombre)}</b><small>${esc(e.servicio)}</small></button>`).join('') +
        (free ? `<button type="button" class="sfree" data-new="${d}" data-h="${s}">Libre</button>` : !ev.length ? '<span class="sx">—</span>' : '') + '</div>';
    }).join('') + '</div>';
  }

  function draw() {
    const [a, b] = rangeOf();
    const vb = (v, l) => `<button type="button" data-view="${v}" aria-pressed="${st.view === v}">${l}</button>`;
    root.innerHTML = `<div class="cal-bar"><div class="cal-nav"><button type="button" class="btn btn-ghost" data-nav="-1" aria-label="Anterior">‹</button><button type="button" class="btn btn-ghost" data-nav="0">Hoy</button><button type="button" class="btn btn-ghost" data-nav="1" aria-label="Siguiente">›</button><h3 class="cal-title">${esc(title())}</h3></div><div class="seg">${vb('month', 'Mes')}${vb('week', 'Semana')}${vb('day', 'Día')}</div></div>
      <div class="legend"><span class="badge confirmado">Confirmado</span><span class="badge completado">Completado</span><span class="badge cancelado">Cancelado</span></div>` +
      (st.view === 'month' ? `<div class="cal-split"><div class="mwrap">${month()}</div><aside class="dayside">${side()}</aside></div>` : `<div class="cal-single">${st.view === 'week' ? week() : day()}</div>`);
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
        else if (g('[data-new]')) B.forms.openCreate({ fecha: g('[data-new]').dataset.new, hora: g('[data-new]').dataset.h });
        else if (g('.mc')) {
          const d = g('.mc').dataset.d, sameMonth = u.parse(d).getMonth() === u.parse(st.date).getMonth();
          st.date = d;
          if (!sameMonth) return draw();
          u.$$('.mc', root).forEach((c) => c.classList.toggle('sel', c.dataset.d === d));
          const sd = u.$('.dayside', root);
          sd.innerHTML = side(); sd.classList.remove('pop'); void sd.offsetWidth; sd.classList.add('pop');
        }
        else if (g('[data-id]')) S.openDetail(g('[data-id]').dataset.id);
      };
      draw();
    }
  };
})(window);
