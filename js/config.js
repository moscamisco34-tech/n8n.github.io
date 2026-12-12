/* Configuración del panel. Es el ÚNICO archivo que hay que tocar para conectar n8n. */
(function (w) {
  const B = (w.Barber = w.Barber || {});
  B.config = {
    NOMBRE_LOCAL: 'Don Aurelio',

    // 'mock' = datos simulados (js/mock-api.js) | 'real' = webhooks de n8n (js/api.js)
    MODE: 'real',

    // URLs completas de los Webhooks de n8n (una por operación, porque cada Webhook tiene un solo método HTTP).
    ENDPOINTS: {
      reservasListar: 'https://sulfate-proven-clover.ngrok-free.dev/webhook/reservas',  // GET    ?desde=YYYY-MM-DD&hasta=YYYY-MM-DD
      reservasCrear: 'https://sulfate-proven-clover.ngrok-free.dev/webhook/reservas-crear',   // POST   { nombre, telefono, servicio, fecha, hora, origen:'panel' }
      reservasEstado: 'https://sulfate-proven-clover.ngrok-free.dev/webhook/reservas-estado',  // PATCH  { id, estado }
      disponibilidad: 'https://sulfate-proven-clover.ngrok-free.dev/webhook/disponibilidad',  // GET    ?fecha=YYYY-MM-DD   |   ?fecha=YYYY-MM-DD&hora=HH:MM
      servicios: 'https://sulfate-proven-clover.ngrok-free.dev/webhook/servicios',        // GET
      chats: 'https://sulfate-proven-clover.ngrok-free.dev/webhook/chats',  // GET  -> { chats: [...] }
      chatMensajes: 'https://sulfate-proven-clover.ngrok-free.dev/webhook/chat-mensajes',  // GET ?telefono=... -> { mensajes: [...] }
      chatPausar: 'https://sulfate-proven-clover.ngrok-free.dev/webhook/chat-pausar',  // POST { telefono, pausar }
      chatEnviar: 'https://sulfate-proven-clover.ngrok-free.dev/webhook/chat-enviar'  // POST { telefono, texto }
    },

    // Cabeceras extra opcionales. Ojo: todo lo que pongas acá es visible en el navegador.
    HEADERS: {
  'ngrok-skip-browser-warning': 'true'
},
    TIMEOUT_MS: 15000,

    // Horario de atención (0 = domingo ... 6 = sábado)
    HORARIO: { dias: [1, 2, 3, 4, 5, 6], apertura: '09:00', cierre: '18:00', intervaloMin: 30 }
  };
  B.ESTADOS = { confirmado: 'Confirmado', cancelado: 'Cancelado', completado: 'Completado' };
  B.ORIGENES = { whatsapp: 'WhatsApp', panel: 'Panel' };
})(window);
