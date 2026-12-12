(function (w) {
  const B = w.Barber, u = B.u, S = B.appts, C = B.config;
  const routes = { dashboard: ['Dashboard', () => B.dashboard], calendario: ['Calendario', () => B.calendar], turnos: ['Turnos', () => B.list], chats: ['Chats / WhatsApp', () => B.chats] };
  let cur = 'dashboard', failed = false, shown = false;

  B.app = {
    showError(e) {
      failed = true;
      const b = u.$('#banner');
      b.hidden = false;
      b.innerHTML = `<span>No se pudieron cargar los turnos: ${u.esc(e.message)}</span><button type="button" class="btn btn-ghost" id="retry">Reintentar</button>`;
      u.$('#retry').onclick = () => S.ensure(null, null, true).catch(B.app.showError);
      if (!S.range) render();
    },
    clearError() { failed = false; u.$('#banner').hidden = true; }
  };

  function countUp(el) {
    u.$$('.stat b', el).forEach((b) => { const n = +b.textContent; if (!n) return; const t0 = performance.now(); (function f(t) { const p = Math.min(1, (t - t0) / 800); b.textContent = Math.round(n * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0); });
  }
  function render(anim) {
    const r = routes[cur], view = u.$('#view');
    u.$('#page-title').textContent = r[0];
    u.$$('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === cur));
    if (!S.range && cur !== 'chats') { view.innerHTML = `<p class="empty">${failed ? 'No hay datos para mostrar.' : 'Cargando turnos…'}</p>`; return; }
    anim = anim || !shown; shown = true;
    r[1]().render(view);
    if (anim) { view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); if (cur === 'dashboard') countUp(view); }
  }
  function route() { if (B.chats) B.chats.stop(); const k = location.hash.replace('#/', ''); cur = routes[k] ? k : 'dashboard'; render(true); }

  document.title = 'Agenda · ' + C.NOMBRE_LOCAL;
  u.$('#brand-name').textContent = C.NOMBRE_LOCAL;
  u.$('#mode').textContent = C.MODE === 'real' ? 'Conectado a n8n' : 'Modo simulado · datos de prueba';
  u.$('#mode').classList.toggle('sim', C.MODE !== 'real');
  u.$('#btn-new').addEventListener('click', () => B.forms.openCreate());
  B.on('appts:changed', () => { B.app.clearError(); if (cur !== 'chats') render(); });
  w.addEventListener('hashchange', route);
  route();
  S.ensure(null, null, true).catch(B.app.showError);
})(window);
