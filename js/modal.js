(function (w) {
  const B = w.Barber, u = B.u;
  const dlg = u.$('#dlg'), cdlg = u.$('#dlg-confirm');
  const M = (B.modal = {
    open({ title, html, node, actions, onClose }) {
      u.$('.dlg-title', dlg).textContent = title || '';
      const body = u.$('.dlg-body', dlg);
      body.innerHTML = '';
      if (node) body.append(node); else body.innerHTML = html || '';
      M.setActions(actions || []);
      dlg._onClose = onClose;
      if (!dlg.open) dlg.showModal();
      return body;
    },
    setActions(actions) {
      const box = u.$('.dlg-actions', dlg);
      box.innerHTML = '';
      box.hidden = !actions.length;
      actions.forEach((a) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn ' + (a.cls || 'btn-ghost'); b.textContent = a.label;
        b.addEventListener('click', () => a.onClick(b));
        box.append(b);
      });
    },
    close() { if (dlg.open) dlg.close(); },
    confirm({ title, message, confirmText, danger }) {
      return new Promise((res) => {
        u.$('.dlg-title', cdlg).textContent = title;
        u.$('.dlg-msg', cdlg).textContent = message;
        const ok = u.$('.c-ok', cdlg), no = u.$('.c-no', cdlg);
        ok.textContent = confirmText || 'Confirmar';
        ok.className = 'btn c-ok ' + (danger ? 'btn-danger' : 'btn-primary');
        const done = (v) => { ok.onclick = no.onclick = cdlg.onclose = null; cdlg.close(); res(v); };
        ok.onclick = () => done(true);
        no.onclick = () => done(false);
        cdlg.onclose = () => res(false);
        cdlg.showModal();
      });
    },
    toast(msg, type) {
      const t = document.createElement('div');
      t.className = 'toast ' + (type || ''); t.textContent = msg;
      u.$('#toasts').append(t);
      setTimeout(() => t.remove(), type === 'error' ? 6000 : 3500);
    }
  });
  dlg.addEventListener('close', () => { if (dlg._onClose) dlg._onClose(); dlg._onClose = null; });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) M.close(); });
  u.$('#dlg-x').addEventListener('click', M.close);
})(window);
