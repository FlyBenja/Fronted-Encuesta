# Frontend Encuesta Guatemala — producción v2.7
React + TypeScript + Tailwind + Leaflet + SweetAlert2. Independiente del backend, sin workspaces.

## Netlify
1. Subí el contenido de esta carpeta a un repositorio Git; `package.json` y `netlify.toml` deben estar en la raíz.
2. Importá el repositorio en Netlify. Build command: `npm run build`; publish directory: `dist`; Node 22. No fijes NODE_ENV=production durante la instalación de dependencias de compilación.
3. En Environment variables, agregá `VITE_API_URL=https://TU-BACKEND.onrender.com` (URL real de Render, sin necesidad de `/api`). Es la única variable del frontend. Las variables VITE_* son públicas: nunca pongas ADMIN_PASSWORD, SESSION_SECRET ni JWT_SECRET acá.
4. Copiá la URL HTTPS definitiva de Netlify y configurala como `FRONTEND_ORIGIN` en Render. Redesplegá el backend y el frontend si cambiaste sus variables. La compilación de producción exige una URL HTTPS válida de la API.
5. Abrí la página y entrá a Administración con las credenciales configuradas en Render. Agregá opciones y probá encuestas ficticias. El JWT se guarda en sessionStorage durante la sesión de la pestaña. F5 conserva el token y la ruta #/admin; el servidor valida el token con /admin/me. Se elimina al salir o recibir 401. sessionStorage es accesible a JavaScript; evitá inyectar HTML y revisá XSS antes de publicar. Las solicitudes admin envían Authorization: Bearer automáticamente. SweetAlert2 confirma envío, inicio/cierre de sesión, alta, edición, eliminación y cambios de disponibilidad; muestra errores de operación.

El mapa usa límites externos del repositorio minfin-bi/mapas como polígonos vectoriales, sin teselas OpenStreetMap. Sigue necesitando conectividad para descargar los límites. Las respuestas solo guardan conteos agregados por municipio; los datos de contacto se envían desde una sección voluntaria en la misma página, con envío HTTP independiente y confirmación común explícita, sin candidato ni ID de voto. Se puede solicitar geolocalización del navegador para sugerir el municipio localmente; no se transmiten ni guardan coordenadas.

## Local
Con el backend en desarrollo en localhost:4000, ejecutá `npm install` y `npm run dev`. Sin `.env`, Vite usa un proxy local `/api`. Si preferís URL directa, creá `.env.local` con `VITE_API_URL=http://127.0.0.1:4000`. El servidor admite localhost:5173 en desarrollo. `npm run typecheck` valida TypeScript. Para build de producción, necesitás la URL HTTPS real en el entorno (o `.env.local`).

No publiques la aplicación con datos reales hasta terminar pruebas integrales, revisar consentimiento, seguridad y controles de duplicados. Documentación oficial: https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/

## Actualización v2.1 — Render Free
La API ahora utiliza PostgreSQL externo (Neon), pero su contrato HTTP permanece igual. Conservá `VITE_API_URL` que ya configuraste en Netlify; no agregues DATABASE_URL al frontend. La pantalla de encuesta distingue carga, falta de conexión y listado vacío, y permite reintentar la carga. No se reenvían automáticamente encuestas POST, para evitar duplicados. Se conserva la corrección de tipado GeoJSON, JWT Bearer y SweetAlert2. Si Render está dormido, esperá a que responda y reintentá. Para probar, `npm run build` con la variable VITE_API_URL HTTPS real.

## Actualización v2.2
Desplegá primero el backend 2.2.0 para habilitar PUT y DELETE. Conservá VITE_API_URL actual si Render no cambia de dominio. Administración: /#/admin. En la encuesta se muestran dos formularios independientes en una misma tarjeta; no hay una solicitud conjunta. Solo se pueden eliminar opciones sin respuestas. Editar corrige el nombre, no sustituye la identidad del candidato.

## Actualización v2.3 — formulario único
Un solo formulario visible y botón «Enviar respuesta», ubicación general reutilizada y contacto opcional (todos los campos o ninguno). La confirmación describe ambos usos y la consulta local de ubicación. El navegador puede pedir permiso al marcarla, si los límites geográficos están disponibles; si se deniega, se continúa manualmente. No se transmiten coordenadas ni se relacionan los contactos con opciones electorales. Dos peticiones independientes: primero encuesta y, si fue confirmada, contacto opcional. Si falla el contacto, se informa que la encuesta se registró y que el contacto no está confirmado; no se reenvía el voto. Si se pierde la respuesta HTTP del servidor, no se puede garantizar que el envío no haya sido aplicado; no hay reintentos automáticos ni garantía de idempotencia. No hay cambios de tablas ni variables de entorno. Netlify permite geolocation=(self) para el cálculo local. Probar con datos ficticios: permiso concedido/denegado, contacto vacío/completo, fallo de contacto, F5 admin y mapa.

## Actualización v2.4 — mapa, consentimiento y ubicación
Compatible con el backend 2.3.0 sin modificaciones. El botón de envío está deshabilitado hasta marcar el consentimiento; el backend mantiene su validación obligatoria. Los marcadores municipales reales se muestran en rojo con el mínimo de cinco respuestas del servidor. El botón «Probar marcador ficticio» permite visualizar un marcador de una respuesta sintética sin consultar votos individuales ni escribir en PostgreSQL. La simulación solo afecta el mapa. La ubicación se solicita durante la interacción, distingue permiso denegado, posición no disponible y timeout, y permite reintentar desmarcando y marcando la casilla. HTTPS y permiso del dispositivo son necesarios; no se almacenan ni transmiten coordenadas GPS. La selección manual sigue disponible. Probar en el teléfono con permiso concedido y denegado y verificar el botón deshabilitado al desmarcar.

## Versión 2.5.0
- Mapa por opción con colores estables a partir del ID; se muestran grupos de al menos cinco respuestas por municipio y opción. Los grupos menores no generan marcadores individuales. Un total municipal agregado sin desglose puede verse en gris.
- El modo de prueba muestra dos opciones ficticias, sin escribir datos.
- Ubicación opcional del navegador con reintento explícito y diagnóstico de permisos. Solo se usa localmente para sugerir municipio. No se transmiten coordenadas ni se crean vínculos con datos personales.
- Desplegar primero el backend y luego el frontend; no se requieren migraciones ni nuevas variables de entorno.

## Versión 2.6.0
Compatible con backend 2.5.0. Se elimina el modo de simulación. Cada marcador municipal contiene pictogramas de conteo por color (hasta 20 círculos por grupo y total numérico exacto; no representan posiciones individuales). Se conserva el mínimo de cinco respuestas del servidor y la geolocalización local, sin persistir GPS. No hay migraciones ni cambios de entorno.


## Versión 2.7.0 — Google Maps opcional

El backend 2.5.0 no cambia. El mapa solo recibe totales agregados por municipio, nunca contactos ni coordenadas personales.

Por defecto, sin las dos variables de Google, se utiliza Leaflet vectorial gratuito. Para activar Google Maps:

1. Creá un proyecto de Google Cloud, habilitá Maps JavaScript API y configurá facturación. Google puede cobrar si superás sus cuotas gratuitas.
2. Creá una clave de navegador restringida a Maps JavaScript API y al sitio `https://encuesta2026elec.netlify.app` (restricción de sitios web; permití `https://encuesta2026elec.netlify.app/*`).
3. Creá un Map ID de tipo JavaScript en Google Maps Platform → Map Management.
4. Configurá `VITE_GOOGLE_MAPS_API_KEY` y `VITE_GOOGLE_MAPS_MAP_ID` en Netlify y volvé a compilar. Son variables públicas del frontend; no uses una clave de servidor.
5. El panel ofrece ambos mapas. Google puede mostrar calles y satélite; los polígonos y marcadores mantienen los filtros y los totales. Ante error de carga/autenticación, vuelve al mapa vectorial.

Se modificó Referrer-Policy a strict-origin-when-cross-origin para que la restricción por dominio de Google funcione; la ruta del panel y los parámetros no se envían al proveedor como Referer cross-origin. No se envían coordenadas de los encuestados a Google Maps. El SDK de Google es código de terceros ejecutado en el navegador administrativo, por lo que debe revisarse su riesgo y configuración antes de habilitarlo.

Documentación: https://developers.google.com/maps/documentation/javascript/get-api-key y https://developers.google.com/maps/documentation/javascript/usage-and-billing
