# Frontend Pulso Ciudadano GT — actualización v5

Compatible con Backend v4. No requiere cambios en Neon ni Render.

- Formulario único: preferencia electoral y contacto opcional.
- Una casilla de consentimiento y un botón de envío. Si los datos de contacto están completos, al marcar la casilla se solicita geolocalización del navegador, salvo que el usuario elija continuar sin ubicación. Sin ubicación no se bloquea el envío. Se puede quitar la ubicación o cancelar la solicitud pendiente.
- El backend recibe el envío combinado y conserva los datos en tablas separadas; esto no equivale a anonimato garantizado.
- La ubicación requiere HTTPS y permiso del navegador/dispositivo. La precisión varía.

## Netlify
Mantener `VITE_API_URL` y `NODE_VERSION=22`. Ejecutar `npm install` y `npm run build`; publicar `dist`.

## Pruebas
Usar datos ficticios: encuesta sin contacto; contacto con permiso concedido, denegado, omitido y retirado; desmarcar durante la solicitud; modificar datos tras confirmar; revisar que no se guarden coordenadas si no se autorizaron.
