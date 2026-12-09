# PulsoCiudadano GT — Frontend v11

Compatible con backend v8. No requiere cambios en Neon ni en Render. Netlify: mantener VITE_API_URL, NODE_VERSION=22, build `npm run build`, publish `dist`.

La encuesta y el registro voluntario de contacto comparten una pantalla y un solo selector territorial (departamento → municipio → barrio o colonia, si está disponible). No solicita domicilio ni GPS. La sección de contacto solo solicita nombre, apellidos y teléfono, todos necesarios si se desea registrar contacto, y los tres pueden omitirse para responder la encuesta. El consentimiento electoral mantiene su texto; el aviso del bloque de contacto explica el consentimiento al completar y enviar los datos voluntariamente.

Un solo botón envía dos solicitudes independientes: primero POST /survey (opción y territorio, sin datos personales), y solo si se confirma el guardado de la encuesta y hay contacto voluntario completo, POST /contacts (nombre, apellidos, teléfono y territorio, sin opción electoral). No hay identificador compartido. La separación de tablas y solicitudes no garantiza anonimato absoluto: los metadatos de red y horarios, y grupos pequeños, pueden permitir correlación. Evitar registros de cuerpos de solicitudes y restringir acceso a datos personales. Se mantienen los filtros y umbrales de privacidad del backend v8. Si falla la confirmación de contacto, no se reenvía la encuesta. No borrar Neon.

Pruebas manuales con datos ficticios: comprobar cascada y reinicio de los tres selectores, envío sin contacto, envío con los tres campos, rechazo de contacto incompleto, ausencia de GPS/dirección, fallo de encuesta sin envío de contacto, y fallo de contacto sin duplicar encuesta. Verificar los dos cuerpos HTTP independientes. Probar en un ambiente de pruebas, no en producción.

## Actualización del panel
Estadísticas geográficas muestra solo participación general, con los tres filtros y exportación CSV. Los grupos de menos de diez respuestas no se muestran. Se admiten nombres de sectores como Calle 8 mediante el backend actualizado.
