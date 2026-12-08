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

## Catálogo administrable de barrios y colonias

- Desplegar backend antes del frontend. No eliminar Neon: la inicialización crea `contactos.neighborhood_catalog` y agrega `contactos.contacts.neighborhood_id` (nullable).
- En Administración > Administrar barrios y colonias, seleccionar departamento/municipio, registrar el nombre y activar/desactivar. El catálogo comienza vacío; el selector público agrupa los nombres por territorio. No se cargan barrios de ejemplo.
- El registro voluntario puede indicar que su barrio no está listado. No se atribuye un barrio a partir del GPS: el reporte usa el barrio declarado solo cuando el municipio del catálogo coincide con el municipio calculado mediante coordenadas. Los contactos históricos conservan su texto previo.
- Los conteos electorales por candidato siguen siendo generales; los reportes de contactos y participación municipal permanecen separados, en rangos de diez y con mínimo de diez. No hay filtros por candidato y barrio.
- El catálogo público no incluye contactos ni resultados. Las rutas de administración requieren JWT. Las entradas se desactivan, no se eliminan.
- Si el catálogo municipal no carga, verificar acceso del backend a la fuente cartográfica MINFIN existente.
