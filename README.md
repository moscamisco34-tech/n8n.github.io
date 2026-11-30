# Panel de turnos · Barbería

HTML + CSS + JavaScript puro. Sin build, sin dependencias (solo Google Fonts por CDN, con fuentes de respaldo).

## 1. Cómo ejecutarlo
Abrí `index.html` con doble clic, o servilo: `python3 -m http.server 8080` y entrá a http://localhost:8080.
Arranca en **modo simulado** (`MODE: 'mock'`): podés probar calendario, crear, cancelar y completar. Los datos simulados viven en el localStorage del navegador; para reiniciarlos, en la consola: `Barber.mockApi.reset()`.

## 2. Dónde está la configuración
Solo `js/config.js`:
- `MODE`: `'mock'` o `'real'`.
- `ENDPOINTS`: una URL completa de Webhook por operación (cada Webhook de n8n admite un solo método).
- `HORARIO`: días, apertura, cierre e intervalo de los turnos (30 min).
- `HEADERS` (opcional): ojo, todo lo que va en el front es visible; no pongas secretos.

La capa HTTP es `js/api.js`; el panel nunca toca Neon ni sus credenciales. En modo real, si un endpoint falla se muestra el error y **no** se simula ningún guardado.

## 3 y 4. Endpoints que necesita n8n y formato de datos

| Config | Método | Parámetros | Respuesta esperada |
|---|---|---|---|
| `reservasListar` | GET | `?desde=YYYY-MM-DD&hasta=YYYY-MM-DD` | Array de `{id,nombre,telefono,servicio,fecha,hora,estado,origen,created_at}` (o `{reservas:[...]}`) |
| `disponibilidad` | GET | `?fecha=YYYY-MM-DD` | `{ "ocupados": ["10:00","11:30"] }` (turnos con estado distinto de `cancelado`) |
| `disponibilidad` | GET | `?fecha=...&hora=HH:MM` | `{ "disponible": true }` |
| `servicios` | GET | — | Array de `{nombre,precio,descripcion}` (desde Google Sheets) |
| `reservasCrear` | POST | body JSON `{nombre,telefono,servicio,fecha,hora,origen:"panel"}` | `{ "ok": true, "reserva": {...} }`. Si el horario está ocupado: HTTP 409 con `{ "ok": false, "mensaje": "..." }` |
| `reservasEstado` | PATCH | body JSON `{id,estado}` con estado `cancelado` o `completado` | `{ "ok": true }` |

Notas de formato:
- `fecha` = `YYYY-MM-DD`, `hora` = `HH:MM` (el front recorta `HH:MM:SS` e ISO por las dudas).
- En el SQL de n8n conviene devolver `fecha::text` y `hora::text` para evitar corrimientos de zona horaria.
- Cualquier error debe responder HTTP 4xx/5xx o `{ "ok": false, "mensaje": "..." }`. El panel solo da por guardado un POST/PATCH si la respuesta trae `ok: true` (o `id`/`reserva`).
- Cancelar = `UPDATE reservas SET estado=...`. Nunca `DELETE`.
- **Importante:** `POST` debe revalidar en el servidor (fecha no pasada, lun–sáb 9–18, horario libre) con la misma lógica que usa WhatsApp, y evitar duplicados (idealmente con un índice único parcial sobre `fecha,hora` donde `estado <> 'cancelado'`).
- CORS: el Webhook debe permitir el origen donde sirvas el panel (opción *Allowed Origins* del nodo Webhook).

## 5. Qué falta para conectarlo a las reservas reales
1. Crear los 5 Webhooks en n8n (el GET de reservas ya existe: ajustarlo para aceptar `desde`/`hasta`).
2. Armar la consulta de disponibilidad y el servicio de servicios (lee Google Sheets) y reutilizar la misma validación en el flujo de WhatsApp.
3. Pegar las URLs en `js/config.js` y cambiar `MODE` a `'real'`.
4. Configurar CORS y, si se publica en internet, proteger el panel y los Webhooks (por ejemplo con autenticación del Webhook y/o acceso por contraseña a nivel hosting), porque el panel es público si se sube sin protección.
