/* Vista "Chats / WhatsApp": bandeja de conversaciones + intervención humana. Polling suave cada 5 s mientras está abierta. */
(function (w) {
  const B = w.Barber, u = B.u, esc = u.esc, TZ = 'America/Argentina/Buenos_Aires';
  const st = { chats: [], sel: null, msgs: [], timer: null, sigC: '', sigM: '', sending: false, ticking: false };
  let root = null;
  const hm = (i) => new Date(i).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
  const dk = (i) => new Date(i).toLocaleDateString('en-CA', { timeZone: TZ });
  const dlabel = (i) => { const k = dk(i); if (k === dk(Date.now())) return 'Hoy'; if (k === dk(Date.now() - 864e5)) return 'Ayer'; return u.cap(new Date(i).toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ })); };
  const when = (i) => !i ? '' : dk(i) === dk(Date.now()) ? hm(i) : new Date(i).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', timeZone: TZ });
  const name = (c) => c.nombre || '+' + c.telefono;
  const cur = () => st.chats.find((c) => c.telefono === st.sel);
  const who = { cliente: '', bot: 'Bot: ', humano: 'Local: ' };
  const pill = (c) => `<span class="pill ${c.bot_pausado ? 'pause' : 'ok'}">${c.bot_pausado ? 'Pausado / Manual' : 'Bot activo'}</span>`;
  const err = (m) => { const e = u.$('.chat-err', root); if (e) { e.textContent = m || ''; e.hidden = !m; } };

  function renderList() {
    u.$('.clist', root).innerHTML = st.chats.length ? st.chats.map((c) =>
      `<button type="button" class="chat-item${c.telefono === st.sel ? ' sel' : ''}" data-t="${esc(c.telefono)}"><span class="av">${esc(c.nombre ? c.nombre.charAt(0).toUpperCase() : '#')}</span><span class="ci-main"><span class="ci-top"><b>${esc(name(c))}</b><time>${esc(when(c.ultimo_mensaje_at))}</time></span><span class="ci-prev">${esc((who[c.ultimo_emisor] || '') + c.ultimo_mensaje)}</span>${pill(c)}</span></button>`).join('')
      : '<p class="empty">Todavía no hay conversaciones.</p>';
  }
  function renderHead() {
    const c = cur(); if (!c) return;
    u.$('.who b', root).textContent = name(c);
    u.$('.who small', root).textContent = '+' + c.telefono;
    const p = u.$('.conv-head .pill', root); p.className = 'pill ' + (c.bot_pausado ? 'pause' : 'ok'); p.textContent = c.bot_pausado ? 'Pausado / Manual' : 'Bot activo';
    const t = u.$('[data-act=toggle]', root); t.textContent = c.bot_pausado ? 'Reactivar bot' : 'Pausar bot'; t.className = 'btn ' + (c.bot_pausado ? 'btn-primary' : 'btn-ghost');
    u.$('.conv-note', root).textContent = c.bot_pausado
      ? 'El bot no responde' + (c.pausado_hasta ? ' hasta las ' + hm(c.pausado_hasta) : '') + '. Los mensajes del cliente siguen llegando acá.'
      : 'El bot responde solo. Si escribís desde acá, se pausa 2 horas para no pisarse.';
  }
  function renderMsgs(first) {
    const box = u.$('.msgs', root), prev = box.scrollTop, near = box.scrollHeight - box.scrollTop - box.clientHeight < 80;
    let last = '', h = '';
    st.msgs.forEach((m) => {
      const k = dk(m.created_at);
      if (k !== last) { h += `<div class="day"><span>${esc(dlabel(m.created_at))}</span></div>`; last = k; }
      h += `<div class="msg ${esc(m.emisor)}">${m.emisor === 'cliente' ? '' : `<span class="tag">${m.emisor === 'bot' ? 'Bot' : 'Local'}</span>`}<div class="bub">${esc(m.texto)}<time>${esc(hm(m.created_at))}</time></div></div>`;
    });
    box.classList.toggle('anim', !!first);
    box.innerHTML = h || '<p class="empty">Sin mensajes todavía.</p>';
    box.scrollTop = first || near ? box.scrollHeight : prev;
  }

  async function loadChats() {
    try {
      const list = await B.api.listarChats();
      err('');
      const sig = JSON.stringify(list);
      if (sig !== st.sigC) { st.sigC = sig; st.chats = list; renderList(); renderHead(); }
    } catch (e) { err('No se pudieron cargar los chats: ' + e.message); }
  }
  async function loadMsgs(first) {
    const t = st.sel; if (!t) return;
    try {
      const list = await B.api.listarMensajes(t);
      if (t !== st.sel) return;
      err('');
      const sig = JSON.stringify(list);
      if (first || sig !== st.sigM) { st.sigM = sig; st.msgs = list; renderMsgs(first); }
    } catch (e) { err('No se pudo cargar la conversación: ' + e.message); }
  }
  async function tick() {
    if (st.ticking || document.hidden || !root || !u.$('.chats', root)) return;
    st.ticking = true;
    try { await Promise.all([loadChats(), loadMsgs(false)]); } finally { st.ticking = false; }
  }

  function select(t) {
    st.sel = t; st.sigM = ''; st.msgs = [];
    u.$('.chats', root).classList.add('has-sel');
    renderList(); renderHead();
    u.$('.msgs', root).innerHTML = '<p class="empty">Cargando…</p>';
    loadMsgs(true);
    if (!matchMedia('(pointer:coarse)').matches) u.$('textarea', root).focus();
  }
  function back() { st.sel = null; u.$('.chats', root).classList.remove('has-sel'); renderList(); }

  async function toggle() {
    const c = cur(); if (!c) return;
    const btn = u.$('[data-act=toggle]', root), pausar = !c.bot_pausado;
    btn.disabled = true;
    try {
      await B.api.pausarChat(c.telefono, pausar);
      await loadChats();
      B.modal.toast(pausar ? 'Bot pausado por 2 horas' : 'Bot reactivado', 'ok');
    } catch (e) { B.modal.toast('No se pudo cambiar el estado del bot: ' + e.message, 'error'); }
    finally { btn.disabled = false; }
  }
  async function send() {
    const ta = u.$('textarea', root), btn = u.$('.composer .btn', root), texto = ta.value.trim();
    if (!texto || !st.sel || st.sending) return;
    st.sending = true; btn.disabled = true; btn.textContent = 'Enviando…';
    try {
      await B.api.enviarMensaje(st.sel, texto);
      ta.value = ''; ta.style.height = '';
      await Promise.all([loadMsgs(false), loadChats()]);
      const box = u.$('.msgs', root); box.scrollTop = box.scrollHeight;
    } catch (e) { B.modal.toast('El mensaje NO se envió: ' + e.message, 'error'); }
    finally { st.sending = false; btn.disabled = false; btn.textContent = 'Enviar'; ta.focus(); }
  }

  B.chats = {
    render(el) {
      root = el; clearInterval(st.timer);
      root.innerHTML = `<div class="chats${st.sel ? ' has-sel' : ''}"><aside class="clist" aria-label="Conversaciones"></aside>
        <section class="conv"><div class="conv-empty"><p>Elegí una conversación para ver los mensajes.</p></div>
          <div class="conv-main"><header class="conv-head"><button type="button" class="icon-btn back" data-act="back" aria-label="Volver">‹</button><div class="who"><b></b><small></small></div><span class="pill"></span><button type="button" class="btn btn-ghost" data-act="toggle"></button></header>
            <p class="conv-note"></p><div class="msgs" aria-live="polite"></div>
            <form class="composer"><textarea rows="1" maxlength="1000" placeholder="Escribí un mensaje…" aria-label="Mensaje"></textarea><button type="submit" class="btn btn-primary">Enviar</button></form></div></section></div>
        <p class="chat-err" role="alert" hidden></p>`;
      root.onclick = (e) => {
        if (!u.$('.chats', root)) return;
        const it = e.target.closest('.chat-item'), a = e.target.closest('[data-act]');
        if (it) select(it.dataset.t); else if (a && a.dataset.act === 'back') back(); else if (a && a.dataset.act === 'toggle') toggle();
      };
      const ta = u.$('textarea', root);
      u.$('.composer', root).addEventListener('submit', (e) => { e.preventDefault(); send(); });
      ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; });
      ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer:coarse)').matches) { e.preventDefault(); send(); } });
      st.sigC = ''; renderList(); if (st.sel) { renderHead(); loadMsgs(true); }
      loadChats();
      st.timer = setInterval(tick, 5000);
    },
    stop() { clearInterval(st.timer); st.timer = null; }
  };
})(window);
