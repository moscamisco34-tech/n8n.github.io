(function (w) {
  const B = w.Barber;
  const pad = (n) => String(n).padStart(2, '0');
  const u = (B.u = {
    pad,
    ymd: (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()),
    parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); },
    today: () => u.ymd(new Date()),
    addDays(s, n) { const d = u.parse(s); d.setDate(d.getDate() + n); return u.ymd(d); },
    nowHM() { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); },
    esc: (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    cap: (s) => s.charAt(0).toUpperCase() + s.slice(1),
    fmtDate(s, o) { return u.parse(s).toLocaleDateString('es-AR', o || { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); },
    fmtDateTime(iso) { const d = new Date(iso); return isNaN(d) ? '—' : d.toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' }); },
    money: (n) => (n == null || n === '' || isNaN(Number(n)) ? '' : '$' + Number(n).toLocaleString('es-AR')),
    slots() {
      const c = B.config.HORARIO, [h1, m1] = c.apertura.split(':').map(Number), [h2, m2] = c.cierre.split(':').map(Number), out = [];
      for (let t = h1 * 60 + m1; t < h2 * 60 + m2; t += c.intervaloMin) out.push(pad(Math.floor(t / 60)) + ':' + pad(t % 60));
      return out;
    },
    isOpenDay: (s) => B.config.HORARIO.dias.includes(u.parse(s).getDay()),
    badge: (e) => `<span class="badge ${u.esc(e)}">${u.esc(B.ESTADOS[e] || e)}</span>`,
    origen: (o) => u.esc(B.ORIGENES[o] || o),
    $: (s, r) => (r || document).querySelector(s),
    $$: (s, r) => [...(r || document).querySelectorAll(s)]
  });
  const h = {};
  B.on = (e, f) => { (h[e] = h[e] || []).push(f); };
  B.emit = (e, p) => (h[e] || []).forEach((f) => f(p));
})(window);
