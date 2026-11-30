# Frontend Encuesta Guatemala — producción v2.1
React + TypeScript + Tailwind + Leaflet + SweetAlert2. Independiente del backend, sin workspaces.

## Netlify
1. Subí el contenido de esta carpeta a un repositorio Git; `package.json` y `netlify.toml` deben estar en la raíz.
2. Importá el repositorio en Netlify. Build command: `npm run build`; publish directory: `dist`; Node 22. No fijes NODE_ENV=production durante la instalación de dependencias de compilación.
3. En Environment variables, agregá `VITE_API_URL=https://TU-BACKEND.onrender.com` (URL real de Render, sin necesidad de `/api`). Es la única variable del frontend. Las variables VITE_* son públicas: nunca pongas ADMIN_PASSWORD, SESSION_SECRET ni JWT_SECRET acá.
4. Copiá la URL HTTPS definitiva de Netlify y configurala como `FRONTEND_ORIGIN` en Render. Redesplegá el backend y el frontend si cambiaste sus variables. La compilación de producción exige una URL HTTPS válida de la API.
5. Abrí la página y entrá a Administración con las credenciales configuradas en Render. Agregá opciones y probá encuestas ficticias. El JWT se guarda solo en memoria, por lo que recargar la página vuelve a pedir login. Las solicitudes admin envían Authorization: Bearer automáticamente. SweetAlert2 confirma envío, inicio/cierre de sesión, alta y cambios de disponibilidad; muestra errores de operación.

El mapa usa límites externos del repositorio minfin-bi/mapas y teselas OpenStreetMap, por lo que necesita conectividad. Las respuestas solo guardan conteos agregados por municipio; los datos de contacto se envían desde otra pantalla voluntaria, sin candidato ni ID de voto. No se solicita GPS.

## Local
Con el backend en desarrollo en localhost:4000, ejecutá `npm install` y `npm run dev`. Sin `.env`, Vite usa un proxy local `/api`. Si preferís URL directa, creá `.env.local` con `VITE_API_URL=http://127.0.0.1:4000`. El servidor admite localhost:5173 en desarrollo. `npm run typecheck` valida TypeScript. Para build de producción, necesitás la URL HTTPS real en el entorno (o `.env.local`).

No publiques la aplicación con datos reales hasta terminar pruebas integrales, revisar consentimiento, seguridad y controles de duplicados. Documentación oficial: https://docs.netlify.com/build/frameworks/framework-setup-guides/vite/

## Actualización v2.1 — Render Free
La API ahora utiliza PostgreSQL externo (Neon), pero su contrato HTTP permanece igual. Conservá `VITE_API_URL` que ya configuraste en Netlify; no agregues DATABASE_URL al frontend. La pantalla de encuesta distingue carga, falta de conexión y listado vacío, y permite reintentar la carga. No se reenvían automáticamente encuestas POST, para evitar duplicados. Se conserva la corrección de tipado GeoJSON, JWT Bearer y SweetAlert2. Si Render está dormido, esperá a que responda y reintentá. Para probar, `npm run build` con la variable VITE_API_URL HTTPS real.
