(function (w) {
  const B = w.Barber, u = B.u, S = B.appts, C = B.config;
  const routes = { dashboard: ['Dashboard', () => B.dashboard], calendario: ['Calendario', () => B.calendar], turnos: ['Turnos', () => B.list] };
  let cur = 'dashboard', failed = false;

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

  function render() {
    const r = routes[cur], view = u.$('#view');
    u.$('#page-title').textContent = r[0];
    u.$$('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === cur));
    if (!S.range) { view.innerHTML = `<p class="empty">${failed ? 'No hay datos para mostrar.' : 'Cargando turnos…'}</p>`; return; }
    r[1]().render(view);
  }
  function route() { const k = location.hash.replace('#/', ''); cur = routes[k] ? k : 'dashboard'; render(); }

  document.title = 'Agenda · ' + C.NOMBRE_LOCAL;
  u.$('#brand-name').textContent = C.NOMBRE_LOCAL;
  u.$('#mode').textContent = C.MODE === 'real' ? 'Conectado a n8n' : 'Modo simulado · datos de prueba';
  u.$('#mode').classList.toggle('sim', C.MODE !== 'real');
  u.$('#btn-new').addEventListener('click', () => B.forms.openCreate());
  B.on('appts:changed', () => { B.app.clearError(); render(); });
  w.addEventListener('hashchange', route);
  route();
  S.ensure(null, null, true).catch(B.app.showError);
})(window);
