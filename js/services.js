/* Servicios y precios: se leen siempre del endpoint (Google Sheets vía n8n). No se editan ni se duplican acá. */
(function (w) {
  const B = w.Barber;
  B.services = {
    list: [],
    loaded: false,
    async load(force) {
      if (this.loaded && !force) return this.list;
      this.list = await B.api.listarServicios();
      this.loaded = true;
      return this.list;
    }
  };
})(window);
