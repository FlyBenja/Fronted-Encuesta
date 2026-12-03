# Frontend Pulso Ciudadano GT — v8

Compatible con backend v6. Formulario único con contacto opcional; para registrar contacto se solicita ubicación automática tras consentimiento.

## Netlify
Mantener `VITE_API_URL` y `NODE_VERSION=22`. Ejecutar `npm install` y `npm run build`; publicar `dist`.

## Pruebas
Usar datos ficticios: encuesta sin contacto; contacto con permiso concedido o denegado; desmarcar durante la solicitud; modificar datos tras confirmar; revisar que no se guarden coordenadas si no se autorizaron.


## Estadísticas geográficas (backend v6 / frontend v8)

- Se elimina Google Maps. No se requiere clave ni facturación de Google.
- El backend descarga únicamente la cartografía pública de municipios del MINFIN (https://github.com/minfin-bi/Mapas-TopoJSON-Guatemala), la conserva en memoria y clasifica las coordenadas localmente. Si las fuentes no están disponibles, el reporte devuelve 503; las respuestas siguen registrándose, pero su conteo territorial puede quedar sin clasificar.
- La migración no destructiva crea `encuesta.territory_totals` sin candidato ni identificadores de contacto. Solo cuenta nuevas respuestas con ubicación autorizada y consentimiento territorial; las antiguas no se reconstruyen. Los registros sin ubicación se cuentan solo en el total general.
- Los contactos existentes se clasifican al solicitar el reporte. Los barrios son los nombres declarados por cada participante, normalizados y sin calles ni datos de vivienda; no se verifica su pertenencia geográfica exacta. El reporte no incluye coordenadas ni registros individuales.
- Los reportes requieren JWT, muestran rangos de diez a partir de diez registros y nunca permiten filtros por candidato. CSV compatible con Excel únicamente con agregados visibles.
- Desplegar primero backend, después frontend. No borrar Neon. Mantener las variables existentes, excepto `VITE_GOOGLE_MAPS_API_KEY`, que ya no se usa.
- Probar en Render la disponibilidad de cartografía, consultar `/api/admin/territories` con JWT y verificar grupos de prueba ficticios de al menos diez registros. Probar también registros sin contacto y errores de GPS.
