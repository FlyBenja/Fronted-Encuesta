# Frontend Pulso Ciudadano GT v3.0.0

React, TypeScript, Tailwind y Vite. Compatible con Backend v3.0.0.
- Encuesta: opción, consentimiento y envío agregado, sin departamento, municipio ni ubicación.
- Contacto: página independiente `#/contact`; autorización específica y botón Obtener mi ubicación actual. Usa Geolocation API del navegador, alta precisión y sin servicios externos de geocodificación. Permite continuar sin ubicación y quitarla antes de enviar. El navegador decide la precisión y solicita permiso. No se comparten datos con la encuesta.
- Administración: conteos generales por opción y cantidad de contactos, sin mapa geográfico ni datos personales.

## Netlify
Configurar `VITE_API_URL` con la URL HTTPS de Render sin `/api`. Node 22. Ejecutar `npm install` y `npm run build`; publicar `dist`. `netlify.toml` permite geolocalización únicamente del sitio. El dominio publicado debe usar HTTPS; localhost también permite pruebas. Guardá el lock regenerado si se actualiza.

## Pruebas
`npm run typecheck`; `npm run build`. Probar con datos ficticios en una instancia de pruebas: encuesta sin contacto, contacto sin ubicación, permiso concedido y denegado, quitar ubicación, revisar precisión, confirmar consentimiento y revisar Neon. No hay garantía de exactitud GPS, especialmente en computadoras de escritorio.
